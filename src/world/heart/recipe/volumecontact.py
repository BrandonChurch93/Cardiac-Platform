"""The demonstrated contact-only solver, separately isolated from prior mesh/material.
Imported by stromal.py; never reads any rendered or reference image.
"""
import json,sys,struct,hashlib
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from scipy.fft import dctn,idctn
from scipy.spatial import cKDTree
from scipy.interpolate import RegularGridInterpolator
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from vasculature import centreline

root=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]).resolve();assert str(out).startswith('/tmp/') and not out.exists()
out.mkdir(mode=0o700);sha=lambda b:hashlib.sha256(b).hexdigest()
b=(root/'cardiac-atlas.glb').read_bytes();modelhash=sha(b);assert modelhash=='923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc'
j=struct.unpack_from('<I',b,12)[0];doc=json.loads(b[20:20+j]);buf=b[28+j:]
def attr(i):
    a=doc['accessors'][i];w=doc['bufferViews'][a['bufferView']];n={'VEC3':3,'VEC4':4,'SCALAR':1}[a['type']]
    return np.frombuffer(buf,{5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']],count=a['count']*n,offset=w['byteOffset']).reshape(-1,n)
def primitive(prefix):return next(m for m in doc['meshes'] if m['name'].startswith(prefix))['primitives'][0]
def geom(q):return attr(q['attributes']['POSITION']).astype(float),attr(q['indices']).reshape(-1,3).astype(int)
sh=primitive('Fused');P,F=geom(sh);N=attr(sh['attributes']['NORMAL']);fat=attr(sh['attributes']['_FAT']).ravel()
cap=attr(sh['attributes']['_CROWN'])/255;norm=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-12)
parent,pr=centreline(*geom(primitive('FJ2631')));daughter,dr=centreline(*geom(primitive('FJ2645')))
kt=cKDTree(parent);d0,idx=kt.query(daughter[0]);assert d0<.3
origin=parent[idx].copy();ix=cKDTree(P).query(origin,k=50)[1];nw=norm(N[ix].mean(0))
dx=daughter[min(28,len(daughter)-1)]-daughter[0];ex=norm(dx-nw*np.dot(dx,nw));ey=norm(np.cross(nw,ex));basis=np.stack([ex,ey,nw],axis=1)
U=(P-origin)@basis;pc=(parent-origin)@basis;dc=(daughter-origin)@basis
def sm(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def geo(p):return np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
ss=geo(dc);dc+=(pc[idx]-dc[0])*(1-sm(ss/.91))[:,None]
# Monge chart grounded in EXACT front-intersection triangles of the real shell.
# Coordinate origin is the native junction; centering down the daughter shows
# both its submergence and re-emergence in one 48 px/mm sample.
cx,cy=7.85,-.65;grid=.09;n=247;axes=[(np.arange(n)-(n-1)/2)*grid+a for a in [cx,cy]]
X,Y=np.meshgrid(*axes,indexing='ij');XY=np.stack([X,Y],axis=-1);rxy=np.hypot(X-cx,Y-cy)
H=np.full(X.shape,-np.inf);A=np.zeros_like(H)
T=U[F];bound=(np.max(T[:,:,0],1)>axes[0][0])&(np.min(T[:,:,0],1)<axes[0][-1])&(np.max(T[:,:,1],1)>axes[1][0])&(np.min(T[:,:,1],1)<axes[1][-1])&(np.max(T[:,:,2],1)>-9)
for face in F[bound]:
    t=U[face];p=t[0];e=t[1]-p;v=t[2]-p;det=e[0]*v[1]-v[0]*e[1]
    if det<1e-10:continue
    lim=np.stack([np.floor((t.min(0)[:2]-[a[0] for a in axes])/grid),np.ceil((t.max(0)[:2]-[a[0] for a in axes])/grid)+1]).astype(int).clip(0,n)
    if (lim[0]>=lim[1]).any():continue
    sl=tuple(slice(a,b) for a,b in zip(*lim));x=X[sl]-p[0];y=Y[sl]-p[1];i=(x*v[1]-y*v[0])/det;k=(e[0]*y-e[1]*x)/det
    z=p[2]+i*e[2]+k*v[2];ok=(i>=-1e-8)&(k>=-1e-8)&(i+k<=1.00000001)&(z>H[sl])
    H[sl][ok]=z[ok];l=fat[face];A[sl][ok]=(l[0]+i*(l[1]-l[0])+k*(l[2]-l[0]))[ok]
assert np.isfinite(H).all()
def smooth(im,mm):return nd.gaussian_filter(im,mm/grid,mode='nearest')
def interp(im):return RegularGridInterpolator(axes,im,bounds_error=False,fill_value=None)
# Decompress the old embossed crest to its broad native substrate before
# fitting the elastic sheet. Original coordinates are kept outside the join.
H0=smooth(H,2.4);FA=smooth(A,1.35)
def samplepath(points,r):
    s=geo(points);q=np.linspace(0,s[-1],1+int(s[-1]/.034))
    return np.stack([np.interp(q,s,points[:,i]) for i in range(3)],axis=1),np.interp(q,s,r),q
pc,pr,ps=samplepath(pc,pr);dc,dr,ds=samplepath(dc,dr);ip=np.linalg.norm(pc[:,:2]-dc[0,:2],axis=1).argmin()
dc[0,:2]=pc[ip,:2];inside=lambda c:(c[:,0]>axes[0][0]-.9)&(c[:,0]<axes[0][-1]+.9)&(c[:,1]>axes[1][0]-.9)&(c[:,1]<axes[1][-1]+.9)
ii=inside(pc);pc,pr=pc[ii],pr[ii];ip=np.argmin(np.linalg.norm(pc[:,:2]-dc[0,:2],axis=1));dc[0,:2]=pc[ip,:2]
ii=inside(dc);dc,dr,ds=dc[ii],dr[ii],ds[ii]
def nearest(c):
    d,i=cKDTree(c[:,:2]).query(XY.reshape(-1,2));return d.reshape(X.shape),i.reshape(X.shape)
dp,pii=nearest(pc);dd,dii=nearest(dc)
# A single fatty bank, with a nonzero continuous concentration into the lean
# host. Native fat covariance and a signed side of the real parent control it.
tangent=norm(np.gradient(pc[:,:2],axis=0));side=np.stack([-tangent[:,1],tangent[:,0]],1)
sidecoord=((XY-pc[pii,:2])*side[pii]).sum(2)
bank=.5+.5*np.tanh((sidecoord+.44+.19*Y)/2.05)
bed=H0-.18*np.exp(-(dp/2.0)**2);bedat=interp(bed)
# Original registered calibres taper with native path length, not new painted
# line segments. A short passage dips the daughter within the continuous bed.
rp=np.clip(pr,.38,.91);rd=np.clip(dr,.20,.53)*(.98-.26*sm((ds-.6)/7))
parentc=bedat(pc[:,:2])-.15+.055*np.sin(pc[:,1]*.47)
coverdip=.95*np.exp(-((ds-8.55)/1.03)**2)
childc=bedat(dc[:,:2])-.075-coverdip-.23*sm((ds-12)/2.8)
w=1-sm(ds/.85);childc=childc*(1-w)+parentc[ip]*w
pc[:,2]=parentc;dc[:,2]=childc;assert np.linalg.norm(dc[0]-pc[ip])<1e-7
def roof(rad,d,ii,c):
    return np.where(d<rad[ii],c[ii,2]+np.sqrt(np.maximum(0,rad[ii]**2-d*d)),-1e3)
upper=np.maximum(roof(rp,dp,pii,pc),roof(rd,dd,dii,dc))
minimum=np.maximum(0,upper+.13-bed)
# Unilateral obstacle solve. The energy has bed adherence, membrane tension
# (first derivatives) and bending (second derivatives); it bridges the cleft
# without a separate film, bead, tube or per-point radial emboss.
freq=2*(1-np.cos(np.pi*np.arange(n)/n))/grid**2;L=freq[:,None]+freq[None,:]
op=1+.48*L+.018*L**2;rho=22.;z=minimum.copy();lag=np.zeros_like(z)
for it in range(180):
    h=idctn(rho*dctn(z-lag,norm='ortho')/(op+rho),norm='ortho');old=z;z=np.maximum(minimum,h+lag);lag+=h-z
res=float(np.max(abs(h-z)));assert res<.008
skin=bed+z
