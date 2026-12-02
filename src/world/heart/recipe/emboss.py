"""Fit raised subepicardial coronary routes into a single adaptive indexed sheet."""
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d
from vasculature import centreline,norm

def refine(p,f,attributes,routes):
    """Conforming local bisections. Opposite faces always share the split edge."""
    for passNo in range(2):
        ed,inv=np.unique(np.sort(f[:,[[0,1],[1,2],[2,0]]],axis=2).reshape(-1,2),axis=0,return_inverse=True)
        a,b=ed.T
        amt,dist=routes((p[a]+p[b])*.5,True)
        el=np.linalg.norm(p[a]-p[b],axis=1)
        take=(dist<1.6+1.7*amt)&(el>(.53 if passNo==0 else .40))
        # A bisected interior edge adds two triangles on this closed sheet.
        # Spend both rounds on the actual crests/contact edges, including the
        # narrow daughter transitions; retain the live 150k triangle budget.
        available=max(0,((124000 if passNo==0 else 149500)-len(f))//2)
        cand=np.where(take)[0]
        if len(cand)>available:
            rank=el[cand]/(.62+abs(dist[cand]-.65*amt[cand])/(.40+amt[cand]))
            take[:]=False;take[cand[np.argsort(-rank,kind='stable')[:available]]]=True
        idx=np.full(len(ed),-1);idx[take]=len(p)+np.arange(take.sum())
        um=idx[inv].reshape(-1,3)
        p=np.vstack([p,(p[a[take]]+p[b[take]])*.5])
        attributes=np.vstack([attributes,(attributes[a[take]]+attributes[b[take]])*.5])
        m=um>=0;mask=m@np.array([1,2,4]);faces=[f[mask==0]]
        for i in range(3):
            j=(i+1)%3;k=(i+2)%3
            sel=mask==2**i
            A,B,C=f[sel][:,[i,j,k]].T;M=um[sel,i]
            faces.extend([np.stack([A,M,C],1),np.stack([M,B,C],1)])
            sel=mask==(2**i+2**j)
            A,B,C=f[sel][:,[i,j,k]].T;M,N=um[sel][:,[i,j]].T
            faces.extend([np.stack([A,M,C],1),np.stack([M,N,C],1),np.stack([M,B,N],1)])
        sel=mask==7;A,B,C=f[sel].T;M,N,O=um[sel].T
        faces.extend([np.stack(q,1) for q in [[A,M,O],[M,B,N],[O,N,C],[M,N,O]]])
        f=np.vstack(faces)
    return p,f,attributes

def sculpt(p,f,normal,fat,region,meshes):
    pt=cKDTree(p)
    def drape(c):
        for _ in range(3):
            dd,ii=pt.query(c,k=9)
            w=1/(.25+dd)**2;w/=w.sum(1,keepdims=True)
            xyz=(p[ii]*w[:,:,None]).sum(1);nn=norm((normal[ii]*w[:,:,None]).sum(1))
            c=c-nn*np.sum((c-xyz)*nn,axis=1)[:,None]
        return c
    trunks={2631:1.75,2723:1.55,2737:1.45,2649:1.25,2656:1.02,2655:1.22,
        2633:.81,2635:.75,2642:.76,2644:.66,2650:.79,2672:.88,2675:.67,2692:1.10,
        2694:.72,2727:.78,2671:.72,2638:.64,2652:.67}
    curves=[];candidates=[]
    for name,k,v,face,_ in meshes:
        if k not in ('vein','artery'):continue
        id=int(name.split()[0][2:])
        if id not in trunks:continue
        path=centreline(v,face)
        if path is None:continue
        c,r=path;c=drape(gaussian_filter1d(c,3.8,axis=0,mode='nearest'))
        # Source surface calibre defines the taper, limited to a sensible range.
        frac=np.clip(gaussian_filter1d(r,5.)/max(np.percentile(r,85),.1),.29,1.18)
        s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))]
        fade=np.clip(np.minimum(s,s[-1]-s)/(3.3+2.15*trunks[id]),0,1)
        fade=fade*fade*(3-2*fade)
        rad=trunks[id]*frac*(.035+.965*np.sqrt(fade))
        candidates.append((id,c,rad,1 if k=='artery' else 0))
    for id,c,r,k in sorted(candidates,key=lambda v:-trunks[v[0]]):
        basal=id in (2631,2723,2737,2649,2655,2656,2692)
        parents=[(a,b) for a,b,kk in curves if kk==k]
        if parents and not basal:
            pts=np.concatenate([a for a,_ in parents]);widths=np.concatenate([b for _,b in parents])
            ptree=cKDTree(pts)
            d,ix=ptree.query(c[[0,-1]])
            end=int(np.argmin(d));distance=d[end];parent=pts[ix[end]];cal=widths[ix[end]]
            if distance>5.5 or cal<.24 or np.linalg.norm(np.diff(c,axis=0),axis=1).sum()<7.:
                # This unjoined minor route remains in the subdermal optical field.
                continue
            if end: c,r=c[::-1],r[::-1]
            vec=c[min(9,len(c)-1)]-c[0];u=np.linspace(0,1,max(4,int(distance/.16)))[:,None]
            # Hermite transition from the parent's centre to the fitted daughter.
            dest=c[0];v0=dest-parent;v1=norm(vec)*distance*.75
            join=(2*u**3-3*u*u+1)*parent+(u**3-2*u*u+u)*v0+(-2*u**3+3*u*u)*dest+(u**3-u*u)*v1
            rr=min(cal*.56,max(.23,np.percentile(r,65)))
            r=np.maximum(r,rr*np.exp(-np.arange(len(r))*.18/3.5))
            c=np.vstack([drape(join[:-1]),c]);r=np.r_[np.full(len(join)-1,rr),r]
        curves.append((c,r,k))
    cloud=np.vstack([c for c,r,k in curves]);radii=np.concatenate([r for c,r,k in curves])
    kinds=np.concatenate([np.full(len(r),k) for c,r,k in curves])
    t=cKDTree(cloud)
    def profile(x,distOnly=False):
        d,idx=t.query(x,k=7)
        near=np.argmin(d/np.maximum(.025,radii[idx]),axis=1);row=np.arange(len(x))
        i=idx[row,near];radius=radii[i];dist=d[row,near]
        if distOnly:return radius,dist
        s=dist/np.maximum(radius,.025);tr=np.exp(-1.3*s**2)
        contact=np.exp(-((s-1.42)/.51)**2)*np.minimum(1,radius/.48)
        # A broad shoulder and lifted crest volume intersect in the same vertices.
        lift=radius*(.37*np.exp(-.32*s*s)+.85*tr-.105*contact)
        return lift,tr*np.clip(radius/.42,0,1),kinds[i],contact
    p,f,attr=refine(p,f,np.column_stack([normal,fat,region]),profile)
    lift,crest,artery,contact=profile(p)
    normal=norm(attr[:,:3]);fat=attr[:,3];region=attr[:,4:8]
    keep=1-np.clip((region[:,1]-.12)/.5,0,1)
    p+=normal*(lift*keep)[:,None]
    cap=np.column_stack([crest*artery*keep,crest*(1-artery)*keep,contact*keep, np.minimum(1,lift)*keep])
    return p,f,fat,region,cap
