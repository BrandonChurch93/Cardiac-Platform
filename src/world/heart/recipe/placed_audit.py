"""Post-freeze numerical diagnostics; never used to place or tune the bodies."""
import json
import numpy as np
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from section_geometry import H,HF,Hc,unit
from placed_bed import frame
from placed_extinction import build
from section_flights import vol

def topology():
    # Each source vertex's link has one connected cycle iff it has one
    # incident fan (given paired edges). Connect corners on like endpoints
    # of each paired edge and check every non-orphan vertex.
    F=HF.astype(int);n=len(F);corners=np.arange(3*n).reshape(n,3)
    a=corners.ravel();b=np.roll(corners,-1,axis=1).ravel();p=F.ravel()[a];q=F.ravel()[b]
    sort=np.lexsort(np.array([np.maximum(p,q),np.minimum(p,q)]));a,b,p,q=[v[sort] for v in [a,b,p,q]]
    assert np.array_equal(p[::2],q[1::2]) and np.array_equal(p[1::2],q[::2])
    i=np.r_[a[::2],b[::2]];j=np.r_[b[1::2],a[1::2]];G=coo_matrix((np.ones(len(i),'?'),(i,j)),shape=(3*n,3*n))
    k,lab=connected_components(G,directed=False);v=F.ravel()
    allfans=np.unique(np.c_[v,lab],axis=0);cnt=np.bincount(allfans[:,0],minlength=len(H))
    T=coo_matrix((np.ones(len(a)//2,'?'),(a[::2]//3,a[1::2]//3)),shape=(n,n));parts,_=connected_components(T,directed=False)
    pinches=[]
    for ind in np.flatnonzero(cnt>1):
        triangles=F[(F==ind).any(1)];link={}
        for tri in triangles:
            u,w=tri[tri!=ind];link.setdefault(int(u),set()).add(int(w));link.setdefault(int(w),set()).add(int(u))
        groups=[];unseen=set(link)
        while unseen:
            todo=[unseen.pop()];bfs=0
            while todo:
                root=todo.pop();bfs+=1
                for child in link[root]&unseen:unseen.remove(child);todo.append(child)
            groups.append(bfs)
        assert len(groups)==cnt[ind]
        pinches.append(dict(index=int(ind),chartXYZ=Hc[ind].tolist(),linkCycles=sorted(groups)))
    return dict(faceComponents=int(parts),multipleFans=int((cnt>1).sum()),multiFanVertices=pinches,unusedVertexCount=int((cnt==0).sum()),oneFanVertices=int((cnt==1).sum()),closedDirectedEdgePairs=len(a)//2)

def main():
    c,fields=build()
    ax=np.arange(4.5,8.751,.045);ay=np.arange(-3.9,2.251,.045);x,y=np.meshgrid(ax,ay,indexing='ij')
    dep=np.arange(.05,1.251,.045);h=np.broadcast_to(dep,(*x.shape,len(dep)));host,l=c.supports(x,y,True);s,b=frame(x,y);roi=np.broadcast_to((abs(b)<=1.30)[...,None],h.shape)
    a,f,idx,raw,veil,*_=c.material(s[...,None],b[...,None],h,[tuple(n[...,None] for n in lum) for lum in l])
    result={'topology':topology(),'thresholdDiagnostic':{}}
    for level in [.35,.5,.65,.8,.9]:
        sel=(a>=level)&roi;labs,k=nd.label(sel);sizes=np.bincount(labs[sel]);result['thresholdDiagnostic'][str(level)]=dict(components=int(k),largestVolumesMm3=sorted((sizes[1:]*.045**3).tolist(),reverse=True)[:12])
    result['coarseInterpolationLeak']={}
    fd,ld=fields['full']
    for key,z,mask in [('outsideHost002',host+.02,abs(b)<=1.3),('outsideHost006',host+.06,abs(b)<=1.3),('insideDaughter002',host-l[0][0]-.02,l[0][2]&(l[0][1]-l[0][0]>.04)),('insideDaughter006',host-l[0][0]-.06,l[0][2]&(l[0][1]-l[0][0]>.12))]:
        pos=np.stack([x[mask],y[mask],z[mask]],1);lv,fv=vol(ld,pos),vol(fd,pos)
        result['coarseInterpolationLeak'][key]=dict(n=len(pos),maxLipid=float(lv.max()),maxVeil=float(fv.max()),fractionAnyOverPoint03=float(np.mean(np.maximum(lv,fv)>.03)),fractionAnyOverPoint35=float(np.mean(np.maximum(lv,fv)>.35)))
    return result
if __name__=='__main__':print(json.dumps(main(),indent=2))
