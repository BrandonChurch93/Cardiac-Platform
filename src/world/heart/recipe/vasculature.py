"""Continuous frozen-position relief and pigment from registered FJ coronary paths."""
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.ndimage import gaussian_filter1d
from scipy.interpolate import CubicSpline
from lamina import pack
def norm(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-10)
def centreline(p,f):
    edge=np.unique(np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),axis=1),axis=0)
    g=coo_matrix((np.maximum(np.linalg.norm(p[edge[:,0]]-p[edge[:,1]],axis=1),.0001),(edge[:,0],edge[:,1])),shape=(len(p),len(p))).tocsr()
    d=dijkstra(g,directed=False,indices=0);start=np.argmax(np.where(np.isfinite(d),d,-1))
    d=dijkstra(g,directed=False,indices=start);ok=np.isfinite(d);d,p=d[ok],p[ok]
    if len(p)<5 or d.max()<1:return None
    nb=max(5,int(d.max()/1.15));out=[];r=[]
    for t in np.linspace(0,d.max(),nb):
        k=abs(d-t)<max(.92,d.max()/nb*.95)
        if not k.any():continue
        out.append(p[k].mean(0));r.append(np.percentile(np.linalg.norm(p[k]-out[-1],axis=1),55))
    c=gaussian_filter1d(np.array(out),1.,axis=0,mode='nearest')
    l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))]
    ok=np.r_[True,np.diff(l)>.01];l,c,r=l[ok],c[ok],np.array(r)[ok]
    if len(l)<3 or l[-1]<.5:return None
    s=np.linspace(0,l[-1],max(8,int(l[-1]/.18)))
    return CubicSpline(l,c)(s),np.clip(np.interp(s,l,gaussian_filter1d(r,1.15)),.16,2.1)*.70

def bake(fp,fnorm,meshes,center,extent,shape):
    rng=np.random.default_rng(223897);tree=cKDTree(fp);dirs=norm(fp-center)
    def project(p):
        d,ii=tree.query(p,k=8);w=1/(.4+d)**2;w/=w.sum(1,keepdims=True)
        piv=np.sum(fp[ii]*w[:,:,None],axis=1);n=norm(np.sum(fnorm[ii]*w[:,:,None],axis=1))
        return p-n*np.sum((p-piv)*n,axis=1)[:,None]
    traces=[];rads=[];kinds=[]
    for name,k,p,f,mask in meshes:
        if k not in ('vein','artery'):continue
        cs=centreline(p,f)
        if cs is None:continue
        c,r=cs;c=project(c)
        # Fade closed source endcaps over a few diameters instead of a sheared end.
        g=np.arange(len(c));fade=np.minimum(np.minimum(g,(len(c)-1)-g)*.18/(r*2.9+.3),1)
        r*=.13+.87*np.sqrt(fade)
        traces.append(c);rads.append(r);kinds.append(np.ones(len(c))*(1 if k=='artery' else 2))
        # Sparse original subcutaneous daughters branch from the actual route and
        # follow its local surface tangent, fading in calibre, not a global net.
        if len(c)>46:
            for j in range(19+rng.integers(10),len(c)-15,38+rng.integers(14)):
                point=c[j];n=fnorm[tree.query(point)[1]];t=norm(c[j+4]-c[j-4]);side=norm(np.cross(t,n))*rng.choice([-1.,1.])
                leng=rng.uniform(3.0,12.);s=np.linspace(0,1,1+int(leng/.15));ang=rng.uniform(.40,1.15);direction=norm(t*np.cos(ang)+side*np.sin(ang))
                bend=side*(rng.uniform(-1.35,1.35));child=point+leng*s[:,None]*direction+((s**2)*1.3+.24*s*np.sin(s*6.4))[:,None]*bend
                child=project(child);radius=rng.uniform(.12,.31)*(1-s)**.79+.014
                traces.append(child);rads.append(radius);kinds.append(np.ones(len(s))*(1 if k=='artery' else 2))
    pos=np.vstack(traces);r=np.concatenate(rads);ks=np.concatenate(kinds);vtrees=[cKDTree(pos[ks==k]) for k in (1,2)]
    rad=[r[ks==k] for k in (1,2)]
    def evalp(pix):
        channels=[]
        for t,rr in zip(vtrees,rad):
            d,ix=t.query(pix,k=5);ratio=d/np.maximum(rr[ix],.07)
            profile=np.max(np.exp(-1.4*ratio**2),axis=1)
            halo=np.max(np.exp(-.32*ratio**2),axis=1)
            height=np.max(rr[ix]*np.exp(-1.12*ratio**2),axis=1)
            channels.extend([profile,halo,height])
        a,h,z,v,hv,zv=channels
        return np.stack([a,v,np.maximum(h,hv),np.clip((z+zv)*.70,0,1)],axis=-1)
    # A warped polar chart for the ventricular surface; only outward-facing
    # samples compete, so a posterior vessel does not bleed onto the front.
    valid=np.einsum('ij,ij->i',dirs,fnorm)>.22
    cloud=fp[valid];dt=cKDTree(dirs[valid]);rs=np.linalg.norm(cloud-center,axis=1)
    W,H=shape;field=np.zeros((H,W,4),dtype='f4');lon=(np.arange(W)+.5)/W*2*np.pi-np.pi
    for j in range(0,H,8):
        la=((np.arange(j,min(H,j+8))+.5)/H-.5)*np.pi
        ds=np.stack(np.broadcast_arrays(np.cos(la)[:,None]*np.cos(lon),np.sin(la)[:,None],np.cos(la)[:,None]*np.sin(lon)),axis=-1).reshape(-1,3)
        d,ix=dt.query(ds,k=5);w=1/(.002+d)**2;w/=w.sum(1,keepdims=True)
        xyz=center+ds*np.sum(w*rs[ix],axis=1)[:,None];field[j:j+len(la)]=evalp(xyz).reshape(len(la),W,4)
    pack('vascular.field',field)
    return evalp(fp)[:,3]
