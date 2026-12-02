"""Case-blind intrinsic calibration. Does not read case JSON or plan paths."""
from collections import defaultdict,deque
import hashlib,json
import numpy as np
from scipy import sparse
from scipy.sparse.linalg import spsolve
from mesh import SPEC,Bins,exterior,unit

def edges(faces):
    out=defaultdict(list)
    for i,tri in enumerate(faces):
        for j in range(3):out[tuple(sorted((tri[(j+1)%3],tri[(j+2)%3])))].append(i)
    return out

def build():
    p,f=exterior();raw=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])
    normals=raw/np.linalg.norm(raw,axis=1)[:,None]
    xyz=np.array(SPEC['xyzBoundsMm']);good=((p>=xyz[:,0])&(p<=xyz[:,1])).all(1)
    mask=good[f].all(1)&((normals@unit(np.array(SPEC['outward'])))>=SPEC['minFacingCosine'])
    # The first positive-Z hit from a fixed rest-space origin, not nearest vertex.
    xy=np.array(SPEC['originRayXY']);ii,w=Bins(p[:,:2],f).hits(xy)
    zz=(w*p[f[ii],2]).sum(1);order=np.argsort(zz);s=order[0]
    if zz[s]<SPEC['originRayStartsAtZMm'] or (len(order)>1 and zz[order[1]]-zz[s]<1e-6):raise ValueError('ambiguous origin ray')
    sf=int(ii[s]);sw=w[s];start=sw@p[f[sf]]
    if not mask[sf] or normals[sf,2]>=0:raise ValueError('first origin ray hit ineligible')
    eligible=np.flatnonzero(mask);ei=edges(f[eligible]);seed_local=int(np.searchsorted(eligible,sf))
    seen={seed_local};todo=[seed_local]
    while todo:
        j=todo.pop()
        for k in range(3):
            edge=tuple(sorted((f[eligible[j],(k+1)%3],f[eligible[j],(k+2)%3])))
            for l in ei[edge]:
                if l not in seen:seen.add(l);todo.append(l)
    ids=eligible[sorted(seen)];ff=f[ids];vertices,local=np.unique(ff,return_inverse=True);lf=local.reshape(-1,3)
    e=edges(ff);face=int(np.searchsorted(ids,sf));pos=start.copy();bary=sw.copy();direction=np.array(SPEC['positiveUHint'],dtype=float)
    direction=unit(direction-normals[sf]*(direction@normals[sf]));remaining=SPEC['scalePinArcMm'];legs=[]
    while remaining>1e-9:
        tri=p[ff[face]];one,two=tri[1]-tri[0],tri[2]-tri[0]
        d=np.linalg.lstsq(np.stack((one,two),axis=1),direction,rcond=None)[0];db=np.array([-d.sum(),*d])
        options=sorted((-bary[j]/db[j],j) for j in range(3) if db[j]<-1e-12 and -bary[j]/db[j]>1e-8)
        if not options:raise ValueError('geodesic pole or grazing start')
        dist,k=options[0]
        if dist<remaining and len(options)>1 and options[1][0]-dist<1e-7:raise ValueError('geodesic hit vertex pole')
        travel=min(dist,remaining);legs.append((int(ids[face]),float(travel)));bary=bary+travel*db
        pos=bary@tri;remaining-=travel
        if remaining<=1e-9:break
        edge=tuple(sorted((ff[face,(k+1)%3],ff[face,(k+2)%3])));nb=e[edge]
        if len(nb)!=2:raise ValueError('geodesic hit ambiguous or open boundary')
        face=next(i for i in nb if i!=face)
        le=unit(p[edge[1]]-p[edge[0]]);third=next(v for v in ff[face] if v not in edge)
        inward=p[third]-p[edge[0]];inward=unit(inward-le*(le@inward));along=le@direction
        direction=along*le+np.sqrt(max(0,1-along*along))*inward
        tri=p[ff[face]];w12=np.linalg.lstsq((tri[1:]-tri[0]).T,pos-tri[0],rcond=None)[0]
        bary=np.array([1-w12.sum(),*w12])
        if len(legs)>10000:raise ValueError('unexpected geodesic path')
    # Intrinsic local coordinates from the three edge lengths. Each complex
    # Cauchy-Riemann residual is area-weighted; no external distances enter LS.
    tri=p[ff];a=np.linalg.norm(tri[:,1]-tri[:,0],axis=1);b=np.linalg.norm(tri[:,2]-tri[:,0],axis=1)
    c=np.linalg.norm(tri[:,2]-tri[:,1],axis=1);x=(a*a+b*b-c*c)/(2*a);y=np.sqrt(np.maximum(0,b*b-x*x))
    if y.min()<1e-9:raise ValueError('degenerate intrinsic triangle')
    gx=np.stack((-1/a,1/a,np.zeros_like(a)),axis=1)
    gy=np.stack(((x/a-1)/y,-x/a/y,1/y),axis=1)
    scale=np.sqrt(a*y/2)[:,None];gx*=scale;gy*=scale
    nt=len(lf);nv=len(vertices);rows=np.repeat(np.arange(nt),6)
    cols=np.column_stack((lf,lf+nv)).reshape(-1)
    A=sparse.coo_matrix((np.concatenate((np.column_stack((gx,-gy)).ravel(),np.column_stack((gy,gx)).ravel())),
        (np.concatenate((rows,rows+nt)),np.tile(cols,2))),shape=(2*nt,2*nv)).tocsc()
    pfaces=[int(np.searchsorted(ids,sf)),face];pw=[sw,bary];C=sparse.lil_matrix((4,2*nv))
    for k in range(2):
        for ax in range(2):C[k*2+ax,lf[pfaces[k]]+nv*ax]=pw[k]
    C=C.tocsc();M=sparse.bmat([[A.T@A,C.T],[C,None]],format='csc')
    sol=spsolve(M,np.r_[np.zeros(2*nv),0,0,SPEC['scalePinArcMm'],0]);q=sol[:2*nv].reshape(2,-1).T
    if not np.isfinite(q).all():raise ValueError('singular conformal solve')
    q0=q[lf[pfaces[0]]];vgrad=np.linalg.lstsq((tri[pfaces[0],1:]-tri[pfaces[0],0]),q0[1:,1]-q0[0,1],rcond=None)[0]
    sign=1 if vgrad@SPEC['positiveVHint']>0 else -1
    q=q.copy();q[:,1]*=sign;q+=SPEC['chartOrigin']
    boundary=[k for k,inc in e.items() if len(inc)==1];bd=defaultdict(set)
    for i,j in boundary:bd[i].add(j);bd[j].add(i)
    unseen=set(bd);components=0
    while unseen:
        todo=[unseen.pop()];components+=1
        while todo:
            for j in bd[todo.pop()]:
                if j in unseen:unseen.remove(j);todo.append(j)
    pinErrors=[np.linalg.norm(pw[k]@q[lf[pfaces[k]]]-np.array(SPEC['chartOrigin'])-[k*SPEC['scalePinArcMm'],0]) for k in range(2)]
    facts={'seedFace':sf,'seedRest':start.tolist(),'endFace':int(ids[face]),'endRest':pos.tolist(),'geodesicMm':sum(z for _,z in legs),
       'geodesicLegs':len(legs),'geodesic':legs,'pinErrorMaxMm':max(pinErrors),'vOrientation':sign,'triangleCount':nt,
       'vertexCount':nv,'edgeCount':len(e),'eulerCharacteristic':nv-len(e)+nt,'boundaryComponents':components,
       'nonmanifoldEdges':sum(len(v)>2 for v in e.values()),'boundaryVerticesNotDegree2':sum(len(v)!=2 for v in bd.values()),
       'atlasHashQuantizedMicron':hashlib.sha256(np.round(q*1000).astype('<i4').tobytes()).hexdigest()}
    return p,f,ids,vertices,lf,q,facts

if __name__=='__main__':print(json.dumps(build()[-1],indent=2))
