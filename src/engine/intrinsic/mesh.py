"""Pinned exterior and 2D triangle bins. Standard library + NumPy only."""
from pathlib import Path
import hashlib, json, struct
import numpy as np

HERE=Path(__file__).resolve().parent
SPEC=json.loads((HERE/'construction.json').read_text())
EPS=1e-9
def unit(v):
    return v/np.linalg.norm(v)
def cross2(a,b):
    return a[...,0]*b[...,1]-a[...,1]*b[...,0]
def exterior():
    raw=(HERE.parent.parent/'world/heart/cardiac-atlas.glb').read_bytes()
    if hashlib.sha256(raw).hexdigest()!=SPEC['glbSha256']: raise ValueError('pinned exterior changed')
    jl=struct.unpack_from('<I',raw,12)[0]; doc=json.loads(raw[20:20+jl])
    m=next(m for m in doc['meshes'] if m['name']==SPEC['mesh'] and m['extras']['layer']=='muscle')
    p=m['primitives'][0]
    def arr(key,dtype,width):
        a=doc['accessors'][key];v=doc['bufferViews'][a['bufferView']]
        return np.frombuffer(raw,dtype=dtype,offset=28+jl+v.get('byteOffset',0)+a.get('byteOffset',0),
                             count=a['count']*width).reshape(-1,width)
    return arr(p['attributes']['POSITION'],'<f4',3).astype(float),arr(p['indices'],'<u4',1).reshape(-1,3).astype(int)

class Bins:
    """Uniform bins, with exact barycentric containment and line clipping."""
    def __init__(self,vertices,faces,bin_mm=3):
        self.tri=vertices[faces];self.a=self.tri[:,0]
        self.e=self.tri[:,1]-self.a;self.f=self.tri[:,2]-self.a
        self.den=cross2(self.e,self.f);self.step=bin_mm;self.bins={}
        lo=np.floor(self.tri.min(1)/bin_mm).astype(int);hi=np.floor(self.tri.max(1)/bin_mm).astype(int)
        for i,((x,y),(X,Y)) in enumerate(zip(lo,hi)):
            for j in range(x,X+1):
                for k in range(y,Y+1):self.bins.setdefault((j,k),[]).append(i)
        self.bins={k:np.asarray(v,dtype=int) for k,v in self.bins.items()}
    def candidate(self,p,q=None):
        x,y=np.floor(p/self.step).astype(int)
        if q is None:return self.bins.get((x,y),np.empty(0,dtype=int))
        X,Y=np.floor(q/self.step).astype(int)
        arr=[self.bins[(i,j)] for i in range(min(x,X),max(x,X)+1) for j in range(min(y,Y),max(y,Y)+1) if (i,j) in self.bins]
        return np.unique(np.concatenate(arr)) if arr else np.empty(0,dtype=int)
    def weights(self,p,ii):
        d=np.asarray(p)-self.a[ii];den=self.den[ii]
        with np.errstate(divide='ignore',invalid='ignore'):
            w=cross2(d,self.f[ii])/den;z=cross2(self.e[ii],d)/den
        return np.stack((1-w-z,w,z),axis=-1)
    def hits(self,p):
        ii=self.candidate(p);w=self.weights(p,ii)
        keep=(np.abs(self.den[ii])>1e-12)&(w.min(axis=1)>=-EPS)
        return ii[keep],w[keep]
    def clipped(self,a,b):
        ii=self.candidate(a,b);ii=ii[np.abs(self.den[ii])>1e-12]
        wa=self.weights(a,ii);wb=self.weights(b,ii);s=wb-wa
        with np.errstate(divide='ignore',invalid='ignore'):cross=-wa/s
        enter=np.maximum(0,np.where(s>1e-12,cross,-np.inf).max(axis=1))
        exit=np.minimum(1,np.where(s< -1e-12,cross,np.inf).min(axis=1))
        valid=(enter<=exit+1e-11)&~np.any((np.abs(s)<=1e-12)&(wa< -EPS),axis=1)
        return ii[valid],np.clip(enter[valid],0,1),np.clip(exit[valid],0,1),wa[valid],s[valid]

def coincident(faces,weights):
    """Coincident interior hits on different triangles are not equivalent."""
    if len(faces)<=1:return True
    supports=[tuple(sorted(f[w>EPS])) for f,w in zip(faces,weights)]
    return len(supports[0]) in (1,2) and all(s==supports[0] for s in supports)

class Sight:
    def __init__(self,p,f):
        self.p=p;self.f=f;n=unit(np.array(SPEC['outward']));u=unit(np.cross([0,1,0],n))
        self.basis=np.stack((u,np.cross(n,u)));self.n=n
        self.bins=Bins(p@self.basis.T,f);self.depth=p@n
    def visible(self,point,face=None):
        faces,w=self.bins.hits(self.basis@point)
        if not len(faces):return 'ray-miss',None,None
        depth=(w*self.depth[self.f[faces]]).sum(axis=1);top=depth.max()
        if abs(point@self.n-top)>1e-5:return 'not-visible-or-off-surface',None,None
        near=np.abs(depth-top)<1e-5
        if np.any((top-depth< SPEC['localAmbiguityDepthMm'])&~near):return 'ambiguous-local-sheet',None,None
        if not coincident(self.f[faces[near]],w[near]):return 'ambiguous-front',None,None
        if face is not None and not np.any(faces[near]==face):return 'different-face',None,None
        j=np.flatnonzero(near)[0];return None,int(faces[j]),w[j]
