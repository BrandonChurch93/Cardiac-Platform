"""Numerical polygon-column and paired-flight controls, kept from 109f0bd.
No material generator, prior volume or seed is imported. Do not render.
"""
import numpy as np
from scipy import ndimage as nd
from section_geometry import unit
step=.12
axes=[np.arange(l,u+.01,step) for l,u in [(-7,17),(-8,7),(-8,6)]]
origin=np.array([a[0] for a in axes]);shape=tuple(map(len,axes))
xyStep=.06;xx,yy=[np.arange(a[0],a[-1]+.01,xyStep) for a in axes[:2]]
def polygon_columns(points,faces):
    # Highest two distinct intersections define the first closed lumen interval
    # from above; no convex-hull bridge across multiple disconnected intervals.
    hi=np.full((len(xx),len(yy)),-np.inf);second=hi.copy();cnt=np.zeros_like(hi,dtype=np.int16)
    tri=points[faces];good=(tri.max(1)[:,:2]>[xx[0],yy[0]]).all(1)&(tri.min(1)[:,:2]<[xx[-1],yy[-1]]).all(1)&(tri.max(1)[:,2]>-10)
    for t in tri[good]:
        p=t[0];a=t[1]-p;e=t[2]-p;det=a[0]*e[1]-a[1]*e[0]
        if abs(det)<1e-12:continue
        bounds=np.clip(np.stack([np.floor((t.min(0)[:2]-origin[:2])/xyStep),1+np.ceil((t.max(0)[:2]-origin[:2])/xyStep)]).astype(int),0,hi.shape)
        l,h=bounds;sl=np.s_[l[0]:h[0],l[1]:h[1]]
        px=xx[l[0]:h[0],None]-p[0];py=yy[None,l[1]:h[1]]-p[1]
        i=(px*e[1]-py*e[0])/det;k=(a[0]*py-a[1]*px)/det;z=p[2]+i*a[2]+k*e[2]
        val=(i>=-1.e-10)&(k>=-1.e-10)&(i+k<=1.0000000001)&(abs(z-hi[sl])>.000001)&(abs(z-second[sl])>.000001)
        second[sl]=np.where(val,np.maximum(second[sl],np.minimum(hi[sl],z)),second[sl]);hi[sl]=np.where(val,np.maximum(hi[sl],z),hi[sl]);cnt[sl]+=val
    return hi,second,cnt
def plane(a,x,y):
    return nd.map_coordinates(a,[(x-xx[0])/xyStep,(y-yy[0])/xyStep],order=1,mode='nearest',prefilter=False)
def vol(a,pos):
    return nd.map_coordinates(a,((pos-origin)/step).T,order=1,mode='nearest',prefilter=False)
def interval(top,bot,count):
    # Extend the edge height to neighboring empty cells for interpolation; the
    # independent coverage mask excludes those cells from the absorber.
    inside=(count>=2)&np.isfinite(bot);ix=nd.distance_transform_edt(~inside,return_distances=False,return_indices=True)
    return top[tuple(ix)],bot[tuple(ix)],inside.astype('f')

def run(station,off,kind,host,intervals,fiber,lip,seed,batch=16,nb=640):
    xy=np.array(station['center'][:2]);t=np.array(station['t']);cross=np.array([-t[1],t[0]])
    xy+=off*station['width']*cross;top,bot,mask=intervals
    native=station['nativeAxisCover'];shifts=np.array([0.] if kind=='native' else [native-.12,native-.42,native-.85])
    # The canonical lumen alone translates rigidly in chart-z for controls.
    # All contrast pairs, and all controlled depths, share every path exactly.
    rng=np.random.default_rng(seed);N=batch*nb;ids=np.arange(N);xyz=np.tile(np.r_[xy,plane(host,xy[:1],xy[1:])[0]-.095],(N,1));L=len(shifts)
    W=np.ones(N);B=np.zeros((N,L));ref=np.zeros(N);test=np.zeros((N,L));lost=0;lostw=0.
    for n in range(450):
        if len(ids)==0:break
        f=vol(fiber,xyz);l=vol(lip,xyz);direction=unit(rng.normal(size=(len(ids),3)))
        # Isotropic scattering random flight, shorter paths in dense stroma.
        dist=np.minimum(rng.exponential(.24/(.80+1.25*f+.22*l)),1.6);end=xyz+direction*dist[:,None]
        startH=plane(host,xyz[:,0],xyz[:,1]);endH=plane(host,end[:,0],end[:,1]);da=startH-xyz[:,2];db=endH-end[:,2]
        escape=db<=0;fraction=np.where(escape,np.clip(da/np.maximum(da-db,1.e-12),0,1),1.);dist*=fraction
        W*=np.exp(-dist*(.17+.19*f+.09*(1-l)))
        # Four interior evaluations bound midpoint/lumen aliasing without
        # redrawing a path for the different vessel depths.
        for frac in [.125,.375,.625,.875]:
            q=xyz+direction*(dist*frac)[:,None];x,y,z=q.T;vtop=plane(top,x,y);vbot=plane(bot,x,y);inside=plane(mask,x,y)>.5
            B+=((z[:,None]<=vtop[:,None]+shifts)&(z[:,None]>=vbot[:,None]+shifts)&inside[:,None])*(.25*dist[:,None])
        ref[ids[escape]]=W[escape];test[ids[escape]]=W[escape,None]*np.exp(-2.2*B[escape]);outside=((end<origin+.15)|(end>[a[-1]-.15 for a in axes])).any(1)
        lost+=np.count_nonzero(outside&~escape);lostw+=W[outside&~escape].sum();keep=~(escape|outside);ids,xyz,W,B=ids[keep],end[keep],W[keep],B[keep]
    baseline=ref.reshape(batch,nb).sum(1);absorbed=(ref[:,None]-test).reshape(batch,nb,L).sum(1)
    C=absorbed.sum(0)/baseline.sum();jb=(absorbed.sum(0)-absorbed)/(baseline.sum()-baseline)[:,None]
    se=np.sqrt((batch-1)/batch*((jb-jb.mean(0))**2).sum(0))
    testBlocks=test.reshape(batch,nb,L).mean(1);refBlocks=ref.reshape(batch,nb).mean(1)
    return dict(contrast=C.tolist(),se=se.tolist(),paths=N,baseline=float(ref.mean()),baselineSE=float(refBlocks.std(ddof=1)/np.sqrt(batch)),returned=testBlocks.mean(0).tolist(),returnSE=(testBlocks.std(0,ddof=1)/np.sqrt(batch)).tolist(),terminatedAtCap=len(ids),lostAtBox=int(lost),unreturnedWeightOverBaseline=float((lostw+W.sum())/baseline.sum()),blocks=batch,seed=seed)
