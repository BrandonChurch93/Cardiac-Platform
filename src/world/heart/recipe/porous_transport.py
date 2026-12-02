"""Numerical, neutral-band light-transport experiment. Prints text, never an image.
Independent of all closed material studies. No product modifications.
"""
import json,time,sys
import numpy as np
from scipy import ndimage as nd
from section_geometry import primary,Hc,HF,Pc,PF,Dc,DF,unit,sha,chart,daughter
from scipy.spatial import cKDTree

step=.12
axes=[np.arange(l,u+.01,step) for l,u in [(-7,17),(-8,7),(-8,6)]]
origin=np.array([a[0] for a in axes]);shape=tuple(map(len,axes))
def deposit(a,xyz,wt):
    p=(xyz-origin)/step;i=np.floor(p).astype(int);q=p-i
    valid=((i>=0)&(i+1<shape)).all(1);i=i[valid];q=q[valid]
    for offset in np.ndindex(2,2,2):
        j=(i+offset).T;w=np.prod(np.where(offset,q,1.-q),axis=1)
        np.add.at(a,tuple(j),wt*w)

def original_volume(seed=73519):
    # A finite arbor of individual strands descends through x,y AND z. Lipid
    # flows locally from clustered sources through this permeable scaffold.
    # No cells are outlined, extruded, elevated or converted into geometry.
    rng=np.random.default_rng(seed);st=np.zeros(shape,'f');src=np.zeros_like(st)
    count=0;roots=620;daughters=0
    for j in range(roots):
        start=rng.uniform(origin,[a[-1] for a in axes]);a=rng.uniform(0,2*np.pi)
        t=unit(np.array([np.cos(a),np.sin(a),rng.normal(0,.52)]));u=unit(np.cross(t,[0.,0.,1.]));v=np.cross(t,u)
        length=rng.uniform(1.7,5.1);s=np.linspace(0,length,int(length/.055)+1)
        phase=rng.uniform(0,6.28,3);bend=rng.uniform(.15,.55,2)
        trunk=start+s[:,None]*t+(bend[0]*(np.sin(s*.87+phase[0])-np.sin(phase[0])))[:,None]*u+(bend[1]*(np.sin(s*1.1+phase[1])-np.sin(phase[1])))[:,None]*v
        group=[(trunk,s,u,v)]
        for at,sign in [(int(len(s)*.36),1.),(int(len(s)*.65),-1.)]:
            tt=unit(t+sign*rng.uniform(.35,1.)*u+rng.uniform(-.75,.75)*v)
            uu=unit(np.cross(tt,v));vv=np.cross(tt,uu);z=s[:int(len(s)*rng.uniform(.26,.55))]
            line=trunk[at]+z[:,None]*tt+(.15*np.sin(1.4*z))[:,None]*vv
            group.append((line,z,uu,vv));daughters+=1
        for line,z,uu,vv in group:
            for _ in range(rng.integers(3,8)):
                a,b=rng.normal(0,[.11,.07]);h=rng.uniform(0,6.28)
                fiber=line+(a+.085*np.sin(z*1.5+h))[:,None]*uu+(b+.052*np.cos(z*2.2+h))[:,None]*vv
                deposit(st,fiber,.55/len(group));count+=1
    st=nd.gaussian_filter(st,.72);fiber=1.-np.exp(-st/(np.percentile(st,93)+1e-6));del st
    for _ in range(550):
        p=rng.uniform(origin,[a[-1] for a in axes]);t=unit(rng.normal(size=3));u=unit(np.cross(t,[0.,0.,1.]));v=np.cross(t,u)
        a=rng.normal(size=(20,3));pts=p+(a[:,0]*.63)[:,None]*t+(a[:,1]*.32)[:,None]*u+(a[:,2]*.23)[:,None]*v
        deposit(src,pts,1.)
    src=nd.gaussian_filter(src,1.3);src/=np.percentile(src,97)+1e-9;src=np.minimum(src,6.)
    # Finite-volume flux uses the weaker neighboring permeability across
    # each shared face. No painted boundaries or surface height offsets.
    permeability=.07+.93*(1-fiber)**2;lip=np.zeros_like(fiber)
    for _ in range(45):
        flux=np.zeros_like(lip)
        for axis in range(3):
            a,b=[slice(None)]*3,[slice(None)]*3;a[axis]=slice(None,-1);b[axis]=slice(1,None);a,b=tuple(a),tuple(b)
            dq=(lip[b]-lip[a])*np.minimum(permeability[a],permeability[b]);flux[a]+=dq;flux[b]-=dq
        lip+=.155*flux+.044*src*(1-lip)-(.006+.061*fiber)*lip
    return fiber,lip,dict(originalRoots=roots,originalBranches=daughters,finiteStrands=count,clusters=550,gridStepMm=step,shape=shape,seed=seed,fieldSHA256=[sha(x.astype('<f4').tobytes()) for x in [fiber,lip]])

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
    return dict(contrast=C.tolist(),se=se.tolist(),paths=N,baseline=float(ref.mean()),terminatedAtCap=len(ids),lostAtBox=int(lost),unreturnedWeightOverBaseline=float((lostw+W.sum())/baseline.sum()),blocks=batch,seed=seed)

def main(seed,batch,nb):
    numbers=primary();fiber,lip,stats=original_volume();host=polygon_columns(Hc,HF)[0];assert np.isfinite(host).all()
    D=interval(*polygon_columns(Dc,DF));P=interval(*polygon_columns(Pc,PF))
    # Depth probes use true XYZ with varying z of the actual top-of-host.
    x,y=np.meshgrid(np.linspace(2,13,76),np.linspace(-4,3,44),indexing='ij');x,y=x.ravel(),y.ravel();z=plane(host,x,y);corr={}
    for a,key in [(fiber,'fiber'),(lip,'lipid')]:
        def below(d):return vol(a,np.stack([x,y,z-d],axis=1))
        p,q=below(.2),below(1.0);corr[key]=dict(correlation=float(np.corrcoef(p,q)[0,1]),nearP05P50P95=np.percentile(p,[5,50,95]).tolist(),farP05P50P95=np.percentile(q,[5,50,95]).tolist())
    report=dict(native=numbers,volume=stats,depth=corr,neutralBand=True,transportSeed=seed,batches=batch,pathsPerBatch=nb,nativeRuns=[],sweep=[])
    for i,station in enumerate(numbers['daughter']+numbers['parent']):
        v=P if i==7 else D
        report['nativeRuns'].append(dict(s=station['s'],course='parent' if i==7 else 'daughter',**run(station,0,'native',host,v,fiber,lip,seed+20*i,batch,nb)))
    station=numbers['daughter'][3]
    for i,off in enumerate([-.65,0.,.65]):
        report['sweep'].append(dict(transverseOffsetWidths=off,**run(station,off,'sweep',host,D,fiber,lip,seed+300+i,batch,nb)))
    # Ablation: at each x/y, repeat precisely the near-surface phase values
    # through z. Geometry, control puts, random-flight law and opacity stay put.
    mx,my=np.meshgrid(*axes[:2],indexing='ij');near=np.stack([mx.ravel(),my.ravel(),plane(host,mx.ravel(),my.ravel())-.2],axis=1)
    def flattened(a):return np.repeat(vol(a,near).reshape(shape[:2])[:,:,None],shape[2],axis=2)
    report['ablatedCenter']=run(station,0,'sweep',host,D,flattened(fiber),flattened(lip),seed+801,batch,nb)
    # The return numbers are area statistics on measurement sites, not pixels.
    nearLayer=np.stack([x,y,z-.2],axis=1);w=vol(lip,nearLayer);f=vol(fiber,nearLayer);report['surfaceComposition']=dict(n=len(w),lipidAbovePoint35=float(np.mean(w>.35)),fiberAbovePoint35=float(np.mean(f>.35)),bothAbovePoint35=float(np.mean((w>.35)&(f>.35))))
    # Check topology in the actual above-vessel bed, not only the wide chart.
    # Clipping to this ROI can split pockets; these are not whole-host counts.
    foot=(mx>=4.5)&(mx<=8.75)&(cKDTree(chart(daughter)[:,:2]).query(np.c_[mx.ravel(),my.ravel()])[0].reshape(mx.shape)<1.3)
    dd=plane(host,mx.ravel(),my.ravel()).reshape(mx.shape)[:,:,None]-axes[2][None,None,:];roi=foot[:,:,None]&(dd>=.05)&(dd<=1.25);local=[]
    fiberDX=nd.distance_transform_edt(fiber<.35,sampling=step)
    for level in [.20,.35,.50]:
        sel=roi&(lip>=level);labels,n=nd.label(sel);counts=np.bincount(labels[sel]) if n else []
        local.append(dict(threshold=level,occupiedFraction=float(sel.sum()/roi.sum()),clippedComponents=int(n),componentVoxelCounts=sorted(map(int,counts[1:]),reverse=True),lipidMedianDistanceToFiber35Mm=float(np.median(fiberDX[sel])) if n else None))
    report['restrictedBed']=dict(gridPoints=int(roi.sum()),voxelVolumeMm3=step**3,fiberAbovePoint35=float(np.mean(fiber[roi]>.35)),lipidThresholds=local)
    return report
if __name__=='__main__':print(json.dumps(main(*([int(x) for x in sys.argv[1:]] or [137809,16,640])),indent=2))
