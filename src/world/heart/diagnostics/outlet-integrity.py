"""Strict transverse triangle-intersection and rest/beat audit; no pixels.
This rejects newly intersecting non-neighbor faces, not just open edge counts.
Coplanar tangencies and exact boundary contacts are not counted as penetration.
"""
import hashlib,json,struct,subprocess
import numpy as np
from pathlib import Path
from scipy.spatial import cKDTree
base='2a0b02cc95d106cac57e968debfe8de1de819f14';here=Path(__file__).resolve().parents[1]
src=subprocess.check_output(['git','show',base+':src/world/heart/cardiac-atlas.glb'])
candidate=(here/'cardiac-atlas.glb').read_bytes()
def decode(b):
    j=struct.unpack_from('<I',b,12)[0];doc=json.loads(b[20:20+j]);buf=b[28+j:]
    def attr(i):
        a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']];return buf[v['byteOffset']:v['byteOffset']+v['byteLength']]
    pr=doc['meshes'][-1]['primitives'][0];p=np.frombuffer(attr(pr['attributes']['POSITION']),'<f4').reshape(-1,3).astype(float);f=np.frombuffer(attr(pr['indices']),'<u4').reshape(-1,3)
    return p,f,doc,[attr(i) for i in range(len(doc['accessors']))]
P,F,ds,arr=decode(src);Q,FF,dt,aq=decode(candidate);assert np.array_equal(F,FF)
pr=ds['meshes'][-1]['primitives'][0];assert [i for i in range(len(arr)) if arr[i]!=aq[i]]==sorted([pr['attributes']['POSITION'],pr['attributes']['NORMAL']])
move=np.where((P!=Q).any(1))[0];changed=np.where(np.isin(F,move).any(1))[0]
def collide(P):
    t=P[F];lo=t.min(1);hi=t.max(1);center=(lo+hi)/2;rad=np.linalg.norm(hi-center,axis=1)
    # Size buckets prevent a few long triangles from inflating every query.
    cs=[np.where((rad>=l)&(rad<h))[0] for l,h in [(0,1),(1,2),(2,4),(4,8),(8,np.inf)]]
    trees=[cKDTree(center[k]) if len(k) else None for k in cs];pairs=set();mult=lambda a,b:np.einsum('ij,ij->i',a,b)
    def cross(a,b):
        e1=b[:,1]-b[:,0];e2=b[:,2]-b[:,0];hit=np.zeros(len(a),bool)
        for i,j in [(0,1),(1,2),(2,0)]:
            d=a[:,j]-a[:,i];h=np.cross(d,e2);det=mult(e1,h);ok=abs(det)>1e-10
            inv=np.divide(1.,det,out=np.zeros_like(det),where=ok);s=a[:,i]-b[:,0];u=mult(s,h)*inv;q=np.cross(s,e1);v=mult(d,q)*inv;z=mult(e2,q)*inv
            hit|=ok&(u>1e-7)&(v>1e-7)&(u+v<1-1e-7)&(z>1e-7)&(z<1-1e-7)
        return hit
    for k,tr in zip(cs,trees):
        if tr is None:continue
        for o in range(0,len(changed),500):
            ii=changed[o:o+500];near=tr.query_ball_point(center[ii],rad[ii]+rad[k].max()+1e-8)
            a=np.repeat(ii,[len(x) for x in near]);bb=np.concatenate(near).astype(int);b=k[bb]
            use=(a!=b)&np.all((lo[a]<=hi[b])&(lo[b]<=hi[a]),axis=1);a,b=a[use],b[use]
            use=~(F[a,:,None]==F[b,None,:]).any(axis=(1,2));a,b=a[use],b[use]
            yes=cross(t[a],t[b])|cross(t[b],t[a])
            pairs.update((min(i,j),max(i,j)) for i,j in zip(a[yes],b[yes]))
    return pairs
old=collide(P);new=collide(Q);extra=new-old
def closure(f):
    e=np.vstack((f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]));_,ii,n=np.unique(np.sort(e,axis=1),axis=0,return_inverse=True,return_counts=True)
    return bool((n==2).all() and (np.bincount(ii.ravel(),weights=2*(e[:,0]<e[:,1])-1)==0).all())
cfg=json.loads(Path('config/showcase.json').read_text())['heart']['beat']
def posed(p,t):
    clip=lambda a:np.clip(a,0,1)
    def sm(a,b,x):
        u=clip((x-a)/(b-a));return u*u*(3-2*u)
    x,y,z=p.T;h=clip((y+57)/76);u=sm(7,38,y)
    ph=t*cfg['restBpm']/60;pulse=lambda p,e:np.sin(np.pi*clip((p%1)/e))**1.6
    v=pulse(ph,.53);a=pulse(ph+cfg['upperLeadMs']*cfg['restBpm']/60000,.38)
    r=np.deg2rad(cfg['tipTurnDeg']+(cfg['baseTurnDeg']-cfg['tipTurnDeg'])*h)*v*(1-.64*u)
    axis=12-20*h;cy=x-axis;rr=1-.075*v*np.sin(np.pi*h)-.034*a*u
    ring=cfg['ringToTipMm']['septum']+(cfg['ringToTipMm']['sideWall']-cfg['ringToTipMm']['septum'])*sm(-15,30,x)
    return np.c_[axis+(cy*np.cos(r)+z*np.sin(r))*rr,y-h*(.42*76*cfg['longAxisShortening']+.58*ring)*v*(1-.73*u)-2.4*a*u,(-cy*np.sin(r)+z*np.cos(r))*rr]
vol=lambda t:float(np.einsum('ij,ij->i',t[F[:,0]],np.cross(t[F[:,1]],t[F[:,2]])).sum()/6)
signed={}
for m in ds['meshes']:
    if m['extras']['layer'] not in ['muscle','cavity']:continue
    i=m['primitives'][0]['indices'];typ=ds['accessors'][i]['componentType'];signed[m['name']]=closure(np.frombuffer(arr[i],'<u4' if typ==5125 else '<u2').reshape(-1,3))
result=dict(baseline=hashlib.sha256(src).hexdigest(),candidate=hashlib.sha256(candidate).hexdigest(),allVerifiedAttributesIdenticalExcept=['exterior.POSITION','exterior.NORMAL'],signedEdgeIncidence=signed,changedTriangleSet=len(changed),oldStrictCrossingPairs=len(old),candidateStrictCrossingPairs=len(new),newStrictCrossingPairs=len(extra),newPairExamples=[list(map(int,p)) for p in sorted(extra)[:12]],removedStrictCrossingPairs=len(old-new),localTest='affected vs all, no shared-index pairs; two-sided strict segment/triangle crossings, excluding coplanar or boundary tangency',beatSamplesSec=[0,.10,.23,.38,.60],posedExteriorVolumesMm3=[vol(posed(Q,t)) for t in [0,.10,.23,.38,.60]],maxPeriodRecoveryErrorMm=float(np.linalg.norm(posed(Q,.23)-posed(Q,.23+60/cfg['restBpm']),axis=1).max()))
print(json.dumps(result,indent=2))
