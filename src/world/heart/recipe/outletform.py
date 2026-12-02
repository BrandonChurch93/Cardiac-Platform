"""Local H-005 form fit on the pinned main specimen (no draft or other pixels).

Recover the original atlas ring stations using the verified derive.py functions;
all unmodified vertices and attributes pass through without requantisation.
"""
import ast,hashlib,json,sys,struct,subprocess
from pathlib import Path
import numpy as np
from scipy.spatial import ConvexHull,cKDTree
from scipy.optimize import least_squares
from scipy.interpolate import RBFInterpolator
from packgeometry import pack
here=Path(__file__).resolve().parents[1]
src='2a0b02cc95d106cac57e968debfe8de1de819f14'
def pinned(name):
    return subprocess.check_output(['git','show',src+':src/world/heart/'+name])
base=pinned('cardiac-atlas.glb');manifest=json.loads(pinned('atlas-members.json'));sha=lambda s:hashlib.sha256(s).hexdigest()
assert sha(base)==manifest['derivedGlbSHA256']=='923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc'
j=struct.unpack_from('<I',base,12)[0];doc=json.loads(base[20:20+j]);buf=bytearray(base[28+j:])
def arr(i):
    a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC4':4,'VEC3':3}[a['type']]
    return np.frombuffer(buf,dtype={5126:'<f4',5121:'u1',5123:'<u2',5125:'<u4'}[a['componentType']],offset=v['byteOffset'],count=a['count']*n).reshape(-1,n)
code=ast.parse(pinned('recipe/derive.py'));wanted={'get','norm','transfer','sm','stump','positions','shadingNormals'}
kernel=compile(ast.Module(body=[node for node in code.body if isinstance(node,ast.FunctionDef) and node.name in wanted],type_ignores=[]),'derive.py','exec')
cache=Path('out/cache/atlas-heart');used={};exec(kernel)
up=norm(np.array([-.31,.10,.95]));eye=norm(np.array([.36,-.9,.26]));right=norm(np.cross(up,eye));eye=np.cross(right,up);basis=np.stack((right,up,eye),axis=1);origin=np.array([20,-127,1230])
raw={n:get(n) for n in [2422,3413,2966]}
for k,a in used.items():assert a['sha256']==next(t['sha256'] for t in manifest['members'] if t['member']==a['member'])
def prim(name):return next(m for m in doc['meshes'] if m['name']==name)['primitives'][0]
lv=arr(prim('LV')['attributes']['POSITION']);native=transfer(raw[2422][0])
def misfit(x):
    global mid,scale
    mid=x[:3];scale=x[3];return (positions(native[::3])-lv[::3]).ravel()
fit=least_squares(misfit,[0,0,0,1.],xtol=1e-13,ftol=1e-13,gtol=1e-13);misfit(fit.x)
assert abs(positions(native)-lv).max()<.00002
roots={}
def add(tag,kind,points,faces):roots[tag]=positions(points).reshape(66,80,3)
stump(3413,'aorta',1246.5,1280.35);stump(2966,'pulmonary',1259.2,1280)
pr=prim('Fused epicardium and outflow walls');pa=pr['attributes']['POSITION'];na=pr['attributes']['NORMAL']
P=arr(pa).astype(float);N=arr(na).astype(float);F=arr(pr['indices']).reshape(-1,3)
region=arr(pr['attributes']['_REGION'])/255;cap=arr(pr['attributes']['_CROWN'])/255
if '--inspect' in sys.argv:
    for k,q in roots.items():
        print(k)
        for i in [0,8,16,24,32,33,40,48]:
            print(i, np.round(q[i].mean(0),2), np.round(q[i].min(0),2),np.round(q[i].max(0),2))
    print('fit',fit.x);sys.exit()

def lobe(t,phase,w):
    return np.exp(-2*(np.sin((t-phase)/2)/w)**2)
def aim(q,name):
    ao=name=='aorta';des=q.copy();cs=q[:33].mean(1)
    for j in range(66):
        inn=j>32;i=j if not inn else 65-j;u=i/32
        # Native atlas stations, with the original ventricular attachment fixed.
        center=cs[i];v=q[j]-center;rv=q[i]-center
        theta=np.arctan2(rv[:,2],rv[:,0]);e=np.c_[np.cos(theta),np.zeros(80),np.sin(theta)]
        gate=sm((u-(.27 if ao else .05))/(.73 if ao else .95))
        end=sm((u-.35)/.65);rim=np.exp(-((1-u)/.12)**2)
        if ao:
            target=np.c_[1.055*v[:,0]+.10*v[:,2],.16*v[:,0]-.27*v[:,2],.97*v[:,2]]
            target[:,1]+=.78*np.sin(2*theta+.47)-1.04*lobe(theta,1.96,.41)+.65*lobe(theta,-.81,.36)
            centerShift=np.array([-1.85,-.63,.65])*gate
            skirt=.53*lobe(theta,-2.05,.91)*np.sin(np.pi*u)**2
            heel=(.64*lobe(theta,2.38,.49)+.39*lobe(theta,-.47,.66)-.22*lobe(theta,-2.,.51))*rim
            # Two unequal recessed interior pockets a short distance inside
            # the rim, plus an anterior-left soft return into the lumen.
            lining=(1.03*lobe(theta,-1.62,.65)+.58*lobe(theta,-.43,.44))*np.exp(-((u-.80)/.16)**2)
            lining-=.90*lobe(theta,2.27,.62)*(.72*rim+.64*np.exp(-((u-.84)/.13)**2))
            axial=-1.05*lobe(theta,2.27,.64)*rim+.48*lobe(theta,-1.12,.51)*rim
        else:
            target=np.c_[.885*v[:,0]+.10*v[:,2],.10*v[:,0]-.20*v[:,2],.76*v[:,2]]
            target[:,1]-=1.65*lobe(theta,1.98,.49);target[:,1]+=.82*lobe(theta,-.31,.45)+.39*np.sin(3*theta-.55)
            centerShift=np.array([.18,4.55,3.7])*gate
            skirt=.73*lobe(theta,.61,.87)*np.sin(np.pi*u)**2
            heel=(.76*lobe(theta,.42,.49)-.60*lobe(theta,2.10,.51)+.39*lobe(theta,-1.05,.49))*rim
            lining=.90*lobe(theta,-2.32,.68)*np.exp(-((u-.75)/.21)**2)
            lining-=1.12*lobe(theta,.62,.48)*(.65*rim+.60*np.exp(-((u-.85)/.15)**2))
            axial=-1.25*lobe(theta,1.75,.65)*rim+.42*lobe(theta,-1.25,.44)*rim
        # Distribute cut-plane changes over the upper course, rather than a
        # knife-edge shearing of the far wall. Lining moves independently.
        dx=(target-v)*end;dx+=e*(heel+skirt+lining*inn)[:,None]*gate
        dx[:,1]+=axial*inn*gate
        des[j]=q[j]+centerShift+dx
    return des
desired={k:aim(q,k) for k,q in roots.items()}
# Compact moving cages. Interpolate small successive finite steps so a steeply
# slanted pulmonary lip can be raised without chopping the confluent root seam.
srcp=[];dstp=[]
for k,q in roots.items():
    for i in [0,5,10,15,20,24,27,30,32]:
        for j in [i,65-i]:
            srcp.extend(q[j,::5]);dstp.extend(desired[k][j,::5])
fixed=np.array([[x,y,z] for x in [-28,0,29] for y in [13,26,43,60] for z in [-10,2,43] if x!=0 or z!=2])
S=np.vstack([srcp,fixed]);D=np.vstack([dstp,fixed]);delta=D-S
near=np.minimum.reduce([cKDTree(q.reshape(-1,3)).query(P)[0] for q in roots.values()])
protected=cKDTree(P[cap[:,:3].max(1)>.003])
# A smooth rest-space cage, not weights switching at a material boundary. A
# protected buffer around every nonzero coronary mark retains its actual path.
weight=sm((P[:,1]-15)/8)*(1-sm((near-3.5)/7.0))*sm((protected.query(P)[0]-.35)/3.8)
ix=np.where(weight>0)[0];Q=P.copy();target=Q[ix].copy()
for t in range(8):
    model=RBFInterpolator(S+delta*(t/8),delta/8,kernel='thin_plate_spline',smoothing=1.05)
    # Keep temporary evaluation bounded; the deformation is original 3D data only.
    for o in range(0,len(ix),1200):
        inds=ix[o:o+1200];target[o:o+len(inds)]+=model(target[o:o+len(inds)])*weight[inds,None]
Q[ix]=target
# The original fused posterior pulmonary root contains three strict crossings
# clustered within 1.2 mm. Smooth that tiny basal return only; its topology,
# wall colors and station identifiers do not change. Numbers below are face
# witnesses on the pinned main GLB, not anatomical or reference-image points.
witness=[39008,60187,13576,48162,60206]
seed=np.unique(F[witness]);adj=[set() for _ in P]
for a,b,c in F:
    adj[a].update([b,c]);adj[b].update([a,c]);adj[c].update([a,b])
for _ in range(2):seed=np.unique(np.r_[seed,[j for i in seed for j in adj[i]]])
originPatch=Q.copy()
for _ in range(7):
    dest=np.array([Q[list(adj[i])].mean(0) for i in seed])
    Q[seed]=.40*Q[seed]+.60*dest
Q=Q.astype('<f4').astype(float)
def oriented(p):
    return np.cross(p[F[:,1]]-p[F[:,0]],p[F[:,2]]-p[F[:,0]])
np0=oriented(P);nq=oriented(Q);move=np.linalg.norm(Q-P,axis=1);changed=move>0;tri=changed[F].any(1)
scaledArea=np.linalg.norm(nq,axis=1)/np.maximum(np.linalg.norm(np0,axis=1),1e-14)
cos=(norm(np0)*norm(nq)).sum(1)
# Normals outside the localized one-ring remain byte-identical, including
# the protected coronary course and lower silhouette.
changednorm=np.unique(F[tri]);newN=N.copy();newN[changednorm]=shadingNormals(Q,F)[changednorm]
def mapped(p):
    # Closest actual outer-surface point and barycentrics. A candidate point
    # uses the very same triangle/weights; never substitute an intended control.
    from scipy.spatial import cKDTree
    ts=P[F];near=cKDTree(ts.mean(1)).query(p,k=36)[1];t=ts[near];A=t[:,:,0];V=t[:,:,1]-A;W=t[:,:,2]-A
    mul=lambda a,b:np.sum(a*b,axis=-1)
    u=mul(V,V);v=mul(V,W);w=mul(W,W);x=mul(p[:,None]-A,V);y=mul(p[:,None]-A,W);det=np.maximum(u*w-v*v,1e-15)
    B=(w*x-v*y)/det;C=(u*y-v*x)/det;bc=np.stack([1-B-C,B,C],axis=-1);dist=np.linalg.norm((bc[:,:,:,None]*t).sum(2)-p[:,None],axis=-1)
    dist[bc.min(2)<0]=1e8
    for a,b in [(0,1),(1,2),(2,0)]:
        e=t[:,:,b]-t[:,:,a];k=np.clip(mul(p[:,None]-t[:,:,a],e)/np.maximum(mul(e,e),1e-15),0,1)
        h=np.linalg.norm(t[:,:,a]+k[:,:,None]*e-p[:,None],axis=-1);idx=h<dist
        tmp=np.zeros_like(bc);tmp[:,:,a]=1-k;tmp[:,:,b]=k;bc[idx]=tmp[idx];dist[idx]=h[idx]
    ii=np.arange(len(p));jj=dist.argmin(1);face=F[near[ii,jj]];coeff=bc[ii,jj,:,None]
    return (P[face]*coeff).sum(1),(Q[face]*coeff).sum(1),dist[ii,jj]
def stats(q):
    # Horizontal x/z aperture diameter; y span is the genuine cut-height
    # excursion. "Return" measures the real mapped arc of the first eight
    # interior ring stations, not chamber communication or wall thickness.
    selectors=[32,33,35,37,39,41];a,b,err=mapped(q[selectors].reshape(-1,3));a=a.reshape(-1,80,3);b=b.reshape(-1,80,3)
    def metric(m):
        outer,inner=m[:2];xz=inner[:,[0,2]]
        area=abs(np.sum(xz[:,0]*np.roll(xz[:,1],-1)-xz[:,1]*np.roll(xz[:,0],-1)))/2
        t=np.linalg.norm(outer-inner,axis=1);ret=np.linalg.norm(np.diff(m[1:],axis=0),axis=-1).sum(0)
        axis=np.linalg.svd(inner-inner.mean(0),full_matrices=False)[2][-1]
        if axis[1]<0:axis=-axis
        depth=(inner-m[-1])@axis
        return dict(apertureProjectedEquivalentDiameterXZMm=float(2*np.sqrt(area/np.pi)),apertureProjectedWidthXMm=float(np.ptp(xz[:,0])),outerLipHeightSpanYMm=float(np.ptp(outer[:,1])),lipThicknessChordP10P50P90Mm=np.percentile(t,[10,50,90]).tolist(),interiorReturnPathP10P50P90Mm=np.percentile(ret,[10,50,90]).tolist(),interiorReturnAxialDepthP10P50P90Mm=np.percentile(depth,[10,50,90]).tolist(),depthAxisBestFitRimPlaneNormal=axis.tolist(),outerRimCentroidMm=outer.mean(0).tolist())
    return dict(baseline=metric(a),candidate=metric(b),medianSourceToFusedCorrespondenceMm=float(np.median(err)),p90SourceToFusedCorrespondenceMm=float(np.percentile(err,90)))
report=dict(baseRevision=src,baselineModelSHA256=sha(base),chartRegistration='INVALID on candidate. Do not alter chart pin; require separate re-registration and asset/budget receipts.',outlets={k:stats(q) for k,q in roots.items()},changedVertices=int(changed.sum()),changedFaces=int(tri.sum()),changedRestYMinMaxMm=[float(P[changed,1].min()),float(P[changed,1].max())],maxMoveMm=float(move.max()),minChangedAreaRatio=float(scaledArea[tri].min()),minChangedFaceNormalDot=float(cos[tri].min()),numChangedFaceNormalRotationsBeyond90=int((cos[tri]<0).sum()),coronaryPositiveMaskMoved=int((changed&(cap[:,:3].max(1)>.012)).sum()),localInheritedCrossingRepair=dict(witnesses=witness,vertices=len(seed),maxAdditionalMoveMm=float(np.linalg.norm(Q[seed]-originPatch[seed],axis=1).max())),inputLVFitMaxErrorMm=float(abs(positions(native)-lv).max()),visibleTriangles=len(F),unchangedVendorMeshes=len(doc['meshes'])-1)
assert np.isfinite(Q).all() and scaledArea[tri].min()>.035 and not (changed&(P[:,1]<=15)).any()
for aid,p in [(pa,Q),(na,newN)]:
    w=arr(aid);w[:]=p.astype('<f4');doc['accessors'][aid].update(min=w.min(0).tolist(),max=w.max(0).tolist())
jj=json.dumps(doc,separators=(',',':'),ensure_ascii=False).encode();jj+=b' '*(-len(jj)%4)
glb=struct.pack('<4sII',b'glTF',2,28+len(jj)+len(buf))+struct.pack('<I4s',len(jj),b'JSON')+jj+struct.pack('<I4s',len(buf),b'BIN\0')+buf
report['candidateModelSHA256']=sha(glb);manifest['derivedGlbSHA256']=sha(glb)
(here/'cardiac-atlas.glb').write_bytes(glb);(here/'geometry.field').write_bytes(pack(glb));(here/'atlas-members.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
(here/'diagnostics'/'outlet-form-metrics.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
