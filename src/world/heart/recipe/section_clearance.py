"""Exhaustive closest triangle features in a bounded section of FJ2645.
Rectangular chart-x slabs clip source polygons, never the canonical asset.
"""
import json
import numpy as np
from section_geometry import Hc,HF,Dc,DF,cut,daughter

def clip(poly,x,sign):
    p=[]
    for a,b in zip(poly,np.roll(poly,-1,axis=0)):
        u=sign*(a[0]-x);v=sign*(b[0]-x)
        if u>=0:p.append(a)
        if (u<0)!=(v<0):p.append(a+(u/(u-v))*(b-a))
    return np.array(p).reshape(-1,3)
def inside(p,t):
    a=t[:,1]-t[:,0];b=t[:,2]-t[:,0];r=p-t[:,0]
    dot=lambda x,y:(x*y).sum(-1)
    aa,bb,ab,ra,rb=dot(a,a),dot(b,b),dot(a,b),dot(r,a),dot(r,b);den=aa*bb-ab*ab
    valid=den>1e-18;i=(bb*ra-ab*rb)/np.maximum(den,1e-18);j=(aa*rb-ab*ra)/np.maximum(den,1e-18)
    return valid&(i>=-2e-8)&(j>=-2e-8)&(i+j<=1+2e-8)
def probe(t,other,best,hits):
    a,b,c=np.moveaxis(other,1,0);n=np.cross(b-a,c-a);n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
    def dot(u,v):return (u*v).sum(-1)
    for i in range(3):
        x,y=t[:,i],t[:,(i+1)%3];d1=dot(x-a,n);d2=dot(y-a,n);p=x-d1[:,None]*n
        np.minimum(best,np.where(inside(p,other),d1**2,np.inf),out=best)
        denom=d1-d2;u=d1/np.where(abs(denom)>1e-15,denom,1.);q=x+u[:,None]*(y-x)
        hit=(abs(denom)>1e-15)&(u>=-1e-9)&(u<=1+1e-9)&inside(q,other);hits.extend(q[hit].tolist());best[hit]=0
        for j in range(3):
            v,w=other[:,j],other[:,(j+1)%3];k=w-v;l=y-x;lk=dot(l,k);ll=dot(l,l);kk=dot(k,k);r=x-v
            # Endpoint versus bounded opposing edge (both directions via caller).
            f=np.clip(dot(r,k)/np.maximum(kk,1e-15),0,1);z=r-f[:,None]*k;np.minimum(best,dot(z,z),out=best)
            # Interior versus interior for nonparallel segment pairs.
            den=ll*kk-lk**2;ok=den>1e-16;u=(lk*dot(r,k)-kk*dot(r,l))/np.maximum(den,1e-16);v2=(dot(r,k)+lk*u)/np.maximum(kk,1e-16)
            z=r+u[:,None]*l-v2[:,None]*k;np.minimum(best,np.where(ok&(u>=0)&(u<=1)&(v2>=0)&(v2<=1),dot(z,z),np.inf),out=best)
def check(lo,hi):
    host=Hc[HF];hmin,hmax=host.min(1),host.max(1);vessel=Dc[DF];cand=vessel[(vessel[:,:,0].min(1)<=hi)&(vessel[:,:,0].max(1)>=lo)]
    best=np.inf;hits=[];pairCount=0;clippedFaces=0
    for face in cand:
        p=clip(clip(face,lo,1),hi,-1)
        for j in range(1,len(p)-1):
            t=p[[0,j,j+1]]
            if np.linalg.norm(np.cross(t[1]-t[0],t[2]-t[0]))<1e-12:continue
            # Any omitted exact closest pair is farther than 2 mm on an axis.
            mask=((hmax>=t.min(0)-2.)&(hmin<=t.max(0)+2.)).all(1);oth=host[mask];t=np.broadcast_to(t,oth.shape)
            if not len(oth):continue
            b=np.full(len(oth),np.inf);probe(t,oth,b,hits);probe(oth,t,b,hits);best=min(best,b.min());pairCount+=len(oth);clippedFaces+=1
    v=np.unique(np.round(hits,6),axis=0) if hits else np.empty((0,3))
    assert best<4
    return dict(chartXSlab=[lo,hi],minimumUnsignedSurfaceDistanceMm=float(np.sqrt(best)),clippedVesselTriangles=clippedFaces,candidateTrianglePairs=pairCount,intersectionWitnessCount=len(v),intersectionChartXExtent=[float(v[:,0].min()),float(v[:,0].max())] if len(v) else None)
def inside_witness():
    # Odd upward ray intersections, deduplicated at shared triangle edges.
    # Uses a point on the source course inside the restricted slab.
    c=np.array(cut(daughter,[6.5],Dc[DF])[0]['center']);tri=Hc[HF];a=tri[:,0];f=tri[:,1]-a;e=tri[:,2]-a
    r=c[:2]-a[:,:2];d=f[:,0]*e[:,1]-f[:,1]*e[:,0];ok=abs(d)>1e-12;d=np.where(ok,d,1.)
    i=(r[:,0]*e[:,1]-r[:,1]*e[:,0])/d;k=(f[:,0]*r[:,1]-f[:,1]*r[:,0])/d
    z=a[:,2]+i*f[:,2]+k*e[:,2];keep=ok&(i>=0)&(k>=0)&(i+k<=1)&(z>c[2])
    levels=np.unique(np.round(z[keep],7));e,cnt=np.unique(np.sort(HF[:,[[0,1],[1,2],[2,0]]],axis=2).reshape(-1,2),axis=0,return_counts=True)
    return dict(chartXYZ=c.tolist(),upwardIntersections=levels.tolist(),insideByOddParity=bool(len(levels)%2),hostEdgesWithoutTwoFaces=int(np.count_nonzero(cnt!=2)))
def selftest():
    a=np.array([[[0.,0.,0.],[1,0,0],[0,1,0]]])
    for other,expected in [(a+[0,0,.25],.25),(a+[2,0,0],1.),(np.array([[[.25,.25,-1.],[.25,.25,1.],[1.,.25,0.]]]),0.)]:
        best=np.full(1,np.inf);hits=[];probe(a,other,best,hits);probe(other,a,best,hits);assert abs(float(np.sqrt(best[0]))-expected)<1e-10
if __name__=='__main__':
    selftest();print(json.dumps(dict(slabs=[check(4.5,8.75),check(3.4,12.1)],witness=inside_witness()),indent=2))
