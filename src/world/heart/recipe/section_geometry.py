"""Numerical sections only. Read the native host and actual vessel polygons.
No experiment geometry, texture, prior recipe output, raster or reference input.
"""
import struct,json,hashlib
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from vasculature import centreline

root=Path(__file__).resolve().parents[1]
sha=lambda b:hashlib.sha256(b).hexdigest()
b=(root/'cardiac-atlas.glb').read_bytes()
assert sha(b)=='923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc'
j=struct.unpack_from('<I',b,12)[0];doc=json.loads(b[20:20+j]);buf=b[28+j:]
def attr(i):
    a=doc['accessors'][i];w=doc['bufferViews'][a['bufferView']];n={'VEC3':3,'SCALAR':1}[a['type']]
    return np.frombuffer(buf,{5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']],count=n*a['count'],offset=w['byteOffset']).reshape(-1,n)
def source(prefix):
    mesh=next(m for m in doc['meshes'] if m['name'].startswith(prefix));p=mesh['primitives'][0]
    return mesh['name'],attr(p['attributes']['POSITION']).astype(float),attr(p['indices']).reshape(-1,3),attr(p['attributes']['NORMAL']) if 'NORMAL' in p['attributes'] else None
def unit(x):return x/np.linalg.norm(x,axis=-1,keepdims=True).clip(1.e-12)
hn,H,HF,HN=source('Fused');pn,P,PF,_=source('FJ2631');dn,D,DF,_=source('FJ2645')
parent,pr=centreline(P,PF);daughter,dr=centreline(D,DF);gap,idx=cKDTree(parent).query(daughter[0]);origin=parent[idx]
ez=unit(HN[cKDTree(H).query(origin,k=50)[1]].mean(0));u=daughter[28]-daughter[0];ex=unit(u-ez*(u@ez));ey=unit(np.cross(ez,ex));basis=np.stack([ex,ey,ez],axis=1)
chart=lambda p:(p-origin)@basis
Hc,Pc,Dc=map(chart,(H,P,D))
def rays(tri,xy,lo=False):
    # Highest (or lowest) exact triangle intersection along fixed chart z.
    # Include both oriented faces; do not infer thickness from centreline radii.
    if not len(tri):return np.full(len(xy),np.inf if lo else -np.inf)
    a=tri[:,0];f=tri[:,1]-a;e=tri[:,2]-a;det=f[:,0]*e[:,1]-f[:,1]*e[:,0]
    det=np.where(abs(det)<1.e-12,np.nan,det);v=xy[:,None,:]-a[None,:,:2]
    i=(v[:,:,0]*e[:,1]-v[:,:,1]*e[:,0])/det;k=(f[:,0]*v[:,:,1]-f[:,1]*v[:,:,0])/det
    valid=(i>=-1.e-8)&(k>=-1.e-8)&(i+k<=1.00000001)
    z=a[:,2]+i*f[:,2]+k*e[:,2]
    return np.min(np.where(valid,z,np.inf),axis=1) if lo else np.max(np.where(valid,z,-np.inf),axis=1)
def near(tri,xy,pad=1.):
    return tri[(tri[:,:,:2].max(1)>=xy.min(0)-pad).all(1)&(tri[:,:,:2].min(1)<=xy.max(0)+pad).all(1)&(tri[:,:,2].max(1)>-9)]
def sampled(tri,xy,lo=False):
    return np.concatenate([rays(near(tri,p,.02),p,lo) for p in np.array_split(xy,1+len(xy)//36)])
def cut(course,sections,tool):
    p=chart(course);length=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
    result=[]
    for s in sections:
        c=np.array([np.interp(s,length,p[:,k]) for k in range(3)])
        t=unit(np.gradient(p,axis=0)[abs(s-length).argmin(),:2]);y=np.array([-t[1],t[0]])
        off=np.linspace(-2,2,161);xy=c[:2]+off[:,None]*y
        top=sampled(tool,xy);bottom=sampled(tool,xy,True);host=sampled(Hc[HF],xy)
        mask=np.isfinite(top)&np.isfinite(bottom)&(top-bottom>.015);assert mask[80]
        # Report only the contiguous component containing the native centreline.
        l=h=80
        while l>0 and mask[l-1]:l-=1
        while h<160 and mask[h+1]:h+=1
        ids=np.arange(l,h+1);cover=host[ids]-top[ids]
        result.append(dict(s=float(s),center=c.tolist(),t=t.tolist(),width=float(off[h]-off[l]),nativeAxisCover=float(host[80]-top[80]),nativeMinCover=float(cover.min()),nativeLumenAxisChord=float(top[80]-bottom[80])))
    return result
def primary():
    return dict(modelSHA256=sha(b),triangles=int(len(HF)),indexSHA256=sha(HF.tobytes()),positionSHA256=sha(H.astype('<f4').tobytes()),meshes=[hn,pn,dn],nativeJoinGapMm=float(gap),daughter=cut(daughter,[3.5,5.,6.5,8.,9.5,11.,12.5],Dc[DF]),parent=cut(parent,[np.linalg.norm(np.diff(parent[:idx+1],axis=0),axis=1).sum()+2.],Pc[PF]))
if __name__=='__main__':print(json.dumps(primary(),indent=2))
