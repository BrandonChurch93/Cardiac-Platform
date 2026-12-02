"""Private feasibility: an obstacle-constrained skin over a native coronary bed.
Run at repo root with a new /tmp directory. Writes no production asset.
"""
import json,sys,struct,hashlib
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from scipy.fft import dctn,idctn
from scipy.spatial import cKDTree
from scipy.interpolate import RegularGridInterpolator
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from vasculature import centreline

root=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]).resolve();assert str(out).startswith('/tmp/') and not out.exists()
out.mkdir(mode=0o700);sha=lambda b:hashlib.sha256(b).hexdigest()
b=(root/'cardiac-atlas.glb').read_bytes();modelhash=sha(b);assert modelhash=='923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc'
j=struct.unpack_from('<I',b,12)[0];doc=json.loads(b[20:20+j]);buf=b[28+j:]
def attr(i):
    a=doc['accessors'][i];w=doc['bufferViews'][a['bufferView']];n={'VEC3':3,'VEC4':4,'SCALAR':1}[a['type']]
    return np.frombuffer(buf,{5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']],count=a['count']*n,offset=w['byteOffset']).reshape(-1,n)
def primitive(prefix):return next(m for m in doc['meshes'] if m['name'].startswith(prefix))['primitives'][0]
def geom(q):return attr(q['attributes']['POSITION']).astype(float),attr(q['indices']).reshape(-1,3).astype(int)
sh=primitive('Fused');P,F=geom(sh);N=attr(sh['attributes']['NORMAL']);fat=attr(sh['attributes']['_FAT']).ravel()
cap=attr(sh['attributes']['_CROWN'])/255;norm=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-12)
parent,pr=centreline(*geom(primitive('FJ2631')));daughter,dr=centreline(*geom(primitive('FJ2645')))
kt=cKDTree(parent);d0,idx=kt.query(daughter[0]);assert d0<.3
origin=parent[idx].copy();ix=cKDTree(P).query(origin,k=50)[1];nw=norm(N[ix].mean(0))
dx=daughter[min(28,len(daughter)-1)]-daughter[0];ex=norm(dx-nw*np.dot(dx,nw));ey=norm(np.cross(nw,ex));basis=np.stack([ex,ey,nw],axis=1)
U=(P-origin)@basis;pc=(parent-origin)@basis;dc=(daughter-origin)@basis
def sm(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def geo(p):return np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
ss=geo(dc);dc+=(pc[idx]-dc[0])*(1-sm(ss/.91))[:,None]
# Monge chart grounded in EXACT front-intersection triangles of the real shell.
# Coordinate origin is the native junction; centering down the daughter shows
# both its submergence and re-emergence in one 48 px/mm sample.
cx,cy=7.85,-.65;grid=.09;n=247;axes=[(np.arange(n)-(n-1)/2)*grid+a for a in [cx,cy]]
X,Y=np.meshgrid(*axes,indexing='ij');XY=np.stack([X,Y],axis=-1);rxy=np.hypot(X-cx,Y-cy)
H=np.full(X.shape,-np.inf);A=np.zeros_like(H)
T=U[F];bound=(np.max(T[:,:,0],1)>axes[0][0])&(np.min(T[:,:,0],1)<axes[0][-1])&(np.max(T[:,:,1],1)>axes[1][0])&(np.min(T[:,:,1],1)<axes[1][-1])&(np.max(T[:,:,2],1)>-9)
for face in F[bound]:
    t=U[face];p=t[0];e=t[1]-p;v=t[2]-p;det=e[0]*v[1]-v[0]*e[1]
    if det<1e-10:continue
    lim=np.stack([np.floor((t.min(0)[:2]-[a[0] for a in axes])/grid),np.ceil((t.max(0)[:2]-[a[0] for a in axes])/grid)+1]).astype(int).clip(0,n)
    if (lim[0]>=lim[1]).any():continue
    sl=tuple(slice(a,b) for a,b in zip(*lim));x=X[sl]-p[0];y=Y[sl]-p[1];i=(x*v[1]-y*v[0])/det;k=(e[0]*y-e[1]*x)/det
    z=p[2]+i*e[2]+k*v[2];ok=(i>=-1e-8)&(k>=-1e-8)&(i+k<=1.00000001)&(z>H[sl])
    H[sl][ok]=z[ok];l=fat[face];A[sl][ok]=(l[0]+i*(l[1]-l[0])+k*(l[2]-l[0]))[ok]
assert np.isfinite(H).all()
def smooth(im,mm):return nd.gaussian_filter(im,mm/grid,mode='nearest')
def interp(im):return RegularGridInterpolator(axes,im,bounds_error=False,fill_value=None)
# Decompress the old embossed crest to its broad native substrate before
# fitting the elastic sheet. Original coordinates are kept outside the join.
H0=smooth(H,2.4);FA=smooth(A,1.35)
def samplepath(points,r):
    s=geo(points);q=np.linspace(0,s[-1],1+int(s[-1]/.034))
    return np.stack([np.interp(q,s,points[:,i]) for i in range(3)],axis=1),np.interp(q,s,r),q
pc,pr,ps=samplepath(pc,pr);dc,dr,ds=samplepath(dc,dr);ip=np.linalg.norm(pc[:,:2]-dc[0,:2],axis=1).argmin()
dc[0,:2]=pc[ip,:2];inside=lambda c:(c[:,0]>axes[0][0]-.9)&(c[:,0]<axes[0][-1]+.9)&(c[:,1]>axes[1][0]-.9)&(c[:,1]<axes[1][-1]+.9)
ii=inside(pc);pc,pr=pc[ii],pr[ii];ip=np.argmin(np.linalg.norm(pc[:,:2]-dc[0,:2],axis=1));dc[0,:2]=pc[ip,:2]
ii=inside(dc);dc,dr,ds=dc[ii],dr[ii],ds[ii]
def nearest(c):
    d,i=cKDTree(c[:,:2]).query(XY.reshape(-1,2));return d.reshape(X.shape),i.reshape(X.shape)
dp,pii=nearest(pc);dd,dii=nearest(dc)
# A single fatty bank, with a nonzero continuous concentration into the lean
# host. Native fat covariance and a signed side of the real parent control it.
tangent=norm(np.gradient(pc[:,:2],axis=0));side=np.stack([-tangent[:,1],tangent[:,0]],1)
sidecoord=((XY-pc[pii,:2])*side[pii]).sum(2)
bank=.5+.5*np.tanh((sidecoord+.44+.19*Y)/2.05)
lipid=np.clip(.09+.33*FA+.52*bank+.25*(smooth(A,.38)-FA),0,1)
# Carry low-amplitude, pre-existing native bed folds out into the continuous
# fat transition, but do not retain the old embossed crest under the new one.
nativeFold=(smooth(H,.43)-smooth(H,1.58))*(1-np.exp(-(np.minimum(dp,dd)/1.65)**2))
bed=H0+(lipid-.53)*.94-.22*np.exp(-(dp/2.0)**2)+.48*nativeFold
bedat=interp(bed)
# Original registered calibres taper with native path length, not new painted
# line segments. A short passage dips the daughter within the continuous bed.
rp=np.clip(pr,.38,.91);rd=np.clip(dr,.20,.53)*(.98-.26*sm((ds-.6)/7))
parentc=bedat(pc[:,:2])-.15+.055*np.sin(pc[:,1]*.47)
coverdip=.95*np.exp(-((ds-8.55)/1.03)**2)
childc=bedat(dc[:,:2])-.075-coverdip-.23*sm((ds-12)/2.8)
w=1-sm(ds/.85);childc=childc*(1-w)+parentc[ip]*w
pc[:,2]=parentc;dc[:,2]=childc;assert np.linalg.norm(dc[0]-pc[ip])<1e-7
def roof(rad,d,ii,c):
    return np.where(d<rad[ii],c[ii,2]+np.sqrt(np.maximum(0,rad[ii]**2-d*d)),-1e3)
upper=np.maximum(roof(rp,dp,pii,pc),roof(rd,dd,dii,dc))
minimum=np.maximum(0,upper+.13-bed)
# Unilateral obstacle solve. The energy has bed adherence, membrane tension
# (first derivatives) and bending (second derivatives); it bridges the cleft
# without a separate film, bead, tube or per-point radial emboss.
freq=2*(1-np.cos(np.pi*np.arange(n)/n))/grid**2;L=freq[:,None]+freq[None,:]
op=1+.48*L+.018*L**2;rho=22.;z=minimum.copy();lag=np.zeros_like(z)
for it in range(180):
    h=idctn(rho*dctn(z-lag,norm='ortho')/(op+rho),norm='ortho');old=z;z=np.maximum(minimum,h+lag);lag+=h-z
res=float(np.max(abs(h-z)));assert res<.008
skin=bed+z
# Actual optical paths: vessel column through this shared surface decreases
# exponentially under a deeper cover. Lipid thickness contributes continuously
# with a diffuse, not thresholded, transition into muscle.
optic=np.zeros_like(H)
for c,rad,d,i in [(pc,rp,dp,pii),(dc,rd,dd,dii)]:
    ch=2*np.sqrt(np.maximum(0,rad[i]**2-d*d));dep=np.maximum(0,skin-(c[i,2]+ch/2))
    opt=(1-np.exp(-2.2*ch))*np.exp(-2.65*dep);optic=np.maximum(optic,opt)
optic=smooth(optic,.13)
rhoSkin=np.clip(.24+.14*(1-lipid)+.045*np.tanh((skin-smooth(skin,1.1))/.4),.20,.46)
# Adaptive conforming subdivision: every split is keyed by the two original
# edge IDs. The outer specimen remains *one* closed, indexed mesh.
nativeN=len(P);nativeF=len(F);orig=U.copy();sourceN=N.astype(float).copy();routeTree=cKDTree(np.vstack([dc[:,:2],pc[:,:2]]))
for rnd in range(4):
    e,inv=np.unique(np.sort(F[:,[[0,1],[1,2],[2,0]]],axis=2).reshape(-1,2),axis=0,return_inverse=True)
    a,b=e.T;m=(U[a]+U[b])*.5;rad=np.hypot(m[:,0]-cx,m[:,1]-cy)
    ddm=routeTree.query(m[:,:2])[0]
    limit=np.where((rad<6.9)&(ddm<1.55),.27,np.where(rad>8.,.47,.56))
    sel=(rad<10.65)&(abs(m[:,2])<5.4)&(np.linalg.norm(U[a]-U[b],axis=1)>limit)
    if not sel.any():break
    ids=np.full(len(e),-1);ids[sel]=len(U)+np.arange(sel.sum());mid=ids[inv].reshape(-1,3)
    sourceN=np.vstack([sourceN,norm(sourceN[a[sel]]+sourceN[b[sel]])]);U=np.vstack([U,m[sel]]);f0=[];bits=(mid>=0)@np.array([1,2,4]);f0.append(F[bits==0])
    for i in range(3):
        j=(i+1)%3;k=(i+2)%3;sel=bits==(1<<i);a,b,c=F[sel][:,[i,j,k]].T;v=mid[sel,i]
        f0.extend([np.c_[a,v,c],np.c_[v,b,c]])
        sel=bits==((1<<i)+(1<<j));a,b,c=F[sel][:,[i,j,k]].T;v,w=mid[sel][:,[i,j]].T
        f0.extend([np.c_[a,v,c],np.c_[v,w,c],np.c_[v,b,w]])
    sel=bits==7;a,b,c=F[sel].T;u,v,w=mid[sel].T;f0.extend([np.c_[a,u,w],np.c_[u,b,v],np.c_[w,v,c],np.c_[u,v,w]]);F=np.vstack(f0)
rad=np.hypot(U[:,0]-cx,U[:,1]-cy);on=(rad<9.5)&(abs(U[:,2])<5.4);W=np.zeros(len(U));W[on]=sm((9.45-rad[on])/2.85)
active=np.flatnonzero(W>0);xy=U[active,:2];before=U.copy();U[active,2]+=W[active]*(interp(skin)(xy)-U[active,2])
Q=origin+U@basis.T;Q[:nativeN][W[:nativeN]==0]=P[W[:nativeN]==0];Q=Q.astype('<f4')
outside=np.setdiff1d(np.arange(nativeN),active);assert np.array_equal(Q[outside],P[outside])
tri=Q[F];area=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);nn=np.zeros_like(Q,dtype=float)
for i in range(3):np.add.at(nn,F[:,i],area)
geomNormals=norm(nn)
# Analytic differential of the identical scalar shape blend. Keep native
# smooth shading outside; interior normals follow the solved sheet itself.
dxh,dyh=np.gradient(skin,grid);w=W[active];a=sourceN[active]@basis
oldgrad=-a[:,:2]/np.maximum(.20,a[:,2:])
rawgrad=np.stack([interp(dxh)(xy),interp(dyh)(xy)],1)
s=np.clip((9.45-rad[active])/2.85,0,1);drxy=xy-[cx,cy]
gradw=-(6*s*(1-s)/2.85)[:,None]*drxy/np.maximum(np.linalg.norm(drxy,axis=1,keepdims=True),1e-8)
ng=(1-w[:,None])*oldgrad+w[:,None]*rawgrad+(interp(skin)(xy)-before[active,2])[:,None]*gradw
nn=sourceN.copy();nn[active]=norm(np.c_[-ng,np.ones(len(ng))]@basis.T)
edges,counts=np.unique(np.sort(F[:,[[0,1],[1,2],[2,0]]],axis=2).reshape(-1,2),axis=0,return_counts=True);assert np.all(counts==2)
de=F[:,[[0,1],[1,2],[2,0]]].reshape(-1,2);_,ei=np.unique(np.sort(de,axis=1),axis=0,return_inverse=True)
assert np.all(np.bincount(ei.ravel(),weights=2*(de[:,0]<de[:,1])-1)==0)
adj=coo_matrix((np.ones(len(edges)),(edges[:,0],edges[:,1])),shape=(len(U),len(U)))
assert connected_components(adj,directed=False,return_labels=False)==1
touched=(W[F]>0).any(1);tc=F[touched];assert np.linalg.norm(area[touched],axis=1).min()>1e-7
normalTurns=np.rad2deg(np.arccos(np.clip((nn[edges[:,0]]*nn[edges[:,1]]).sum(1),-1,1)))
seam=(W[edges[:,0]]*W[edges[:,1]]==0)&(W[edges].sum(1)>0)
baseTurns=np.rad2deg(np.arccos(np.clip((sourceN[edges[:,0]]*sourceN[edges[:,1]]).sum(1),-1,1)))
insideEdge=(np.min(W[edges],axis=1)>.999);assert len(np.flatnonzero(seam))>0
# Exact interpolation from the delivered triangles, not the solver grid.
uv=U[F];ct=cKDTree(uv[:,:,:2].mean(1));front=(area@nw)>0
def probe(points):
    pts=np.asarray(points);idx=ct.query(pts,k=70)[1];t=uv[idx];a=t[:,:,0];d=t[:,:,1]-a;e=t[:,:,2]-a
    det=d[:,:,0]*e[:,:,1]-d[:,:,1]*e[:,:,0];det=np.where(abs(det)<1e-10,np.nan,det);r=pts[:,None,:]-a[:,:,:2]
    i=(r[:,:,0]*e[:,:,1]-r[:,:,1]*e[:,:,0])/det;k=(d[:,:,0]*r[:,:,1]-d[:,:,1]*r[:,:,0])/det
    h=np.where((i>=-1e-6)&(k>=-1e-6)&(i+k<=1.000001)&front[idx],a[:,:,2]+i*d[:,:,2]+k*e[:,:,2],-np.inf).max(1);assert np.isfinite(h).all();return h
look=(ds>=4.8)&(ds<12.5);axiscover=probe(dc[look,:2])-dc[look,2]-rd[look]
probes=[];allgap=[]
for s in [5.0,6.65,8.55,10.45,12.05]:
    i=np.argmin(abs(ds-s));direction=norm(dc[min(i+3,len(dc)-1),:2]-dc[max(0,i-3),:2]);side=np.array([-direction[1],direction[0]])
    scan=np.linspace(-1.45,1.45,31);q=dc[i,:2]+scan[:,None]*side;surf=probe(q);bedline=interp(bed)(q);liver=abs(scan)<rd[i]
    gap=surf[liver]-dc[i,2]-np.sqrt(np.maximum(0,rd[i]**2-scan[liver]**2));allgap.extend(gap)
    probes.append(dict(sMm=float(ds[i]),nativeRadiusMm=float(rd[i]),axisSkinAboveCrownMm=float(probe(dc[i:i+1,:2])[0]-dc[i,2]-rd[i]),skinOverBedRangeMm=[float((surf-bedline).min()),float((surf-bedline).max())],skinOverCrossSectionMinMm=float(gap.min()),fieldBloodSignal=float(interp(optic)(dc[i:i+1,:2])[0])))
assert np.min(allgap)>.035 and axiscover.min()>.025
assert probes[2]['axisSkinAboveCrownMm']>probes[0]['axisSkinAboveCrownMm']+.35 and probes[2]['axisSkinAboveCrownMm']>probes[3]['axisSkinAboveCrownMm']+.32
assert probes[2]['fieldBloodSignal']<.35*probes[3]['fieldBloodSignal']
clear=[]
for course,radii in [(pc,rp),(dc,rd)]:
    jj=np.flatnonzero(np.linalg.norm(course[:,:2]-[cx,cy],axis=1)<6.20)[::3]
    for i in jj:
        tang=norm(course[min(len(course)-1,i+1),:2]-course[max(0,i-1),:2]);sides=np.array([-tang[1],tang[0]])
        off=np.linspace(-.96,.96,15)*radii[i];xyc=course[i,:2]+off[:,None]*sides
        roofc=course[i,2]+np.sqrt(np.maximum(0,radii[i]**2-off**2));clear.extend(probe(xyc)-roofc)
assert min(clear)>.04
# Private mesh includes only the locally visible portion, indexed exactly as
# in the verified closed construction. No overlaid part can float or detach.
keep=(rad[F].min(1)<13.7)&(abs(U[F,2]).max(1)<10);ii,local=np.unique(F[keep],return_inverse=True);local=local.reshape(-1,3)
xy=np.clip(U[ii,:2],[a[0] for a in axes],[a[-1] for a in axes]);lip=np.clip(interp(lipid)(xy),0,1);blood=np.clip(interp(optic)(xy),0,1);rough=np.clip(interp(rhoSkin)(xy),.2,.5)
# Thin collagen/water response derives from actual host variations and
# contact stress, without bump or photos. No all-over frequency texture.
stromal=np.clip(.44+.63*(smooth(H,.32)-smooth(H,1.05))+.27*(A-FA),0,1)
strain=np.clip(np.hypot(dxh,dyh)-np.hypot(*np.gradient(bed,grid)),0,1)
cover=np.clip(interp(stromal)(xy),0,1);tens=np.clip(interp(strain)(xy),0,1)
restQ=Q[ii];rgb=np.c_[lip,blood,rough].astype('<f4')
raw=struct.pack('<2I',len(ii),len(local))+restQ.tobytes()+nn[ii].astype('<f4').tobytes()+rgb.tobytes()+np.c_[cover,tens].astype('<f4').tobytes()+local.astype('<u4').tobytes();(out/'skin.bin').write_bytes(raw)
report=dict(inputGLB=modelhash,canonicalModelChanged=False,experimentalRegistration='Different vertex positions and indices; old registration must reject. No canonical asset or chart pin changed.',nativeJoinGapMm=float(d0),buriedJoinGapMm=float(np.linalg.norm(pc[ip]-dc[0])),
    substrate='FJ2631 parent / FJ2645 first right anterior branch, hidden supporting volumes; one indexed exterior',gridStepMm=grid,admmIterations=it+1,primalMaxResidualMm=res,displacementMm=[float((U[active,2]-before[active,2]).min()),float((U[active,2]-before[active,2]).max())],nativeTriangles=nativeF,experimentalTriangles=len(F),nativeVertices=nativeN,experimentalVertices=len(U),localDrawTriangles=len(local),
    unchangedNativeVertices=len(outside),seamEdges=len(edges[seam]),seamNormalSlotsPerVertex=int(nn.shape[0]==len(U)),unpairedEdges=int((counts!=2).sum()),normalTurnSeamDegreesP50P95Max=np.percentile(normalTurns[seam],[50,95,100]).tolist(),originalNormalTurnSameEdgesDegreesP50P95Max=np.percentile(baseTurns[seam],[50,95,100]).tolist(),normalTurnInteriorDegreesP50P95Max=np.percentile(normalTurns[insideEdge],[50,95,100]).tolist(),unmodifiedVertexNormalMaxAbsoluteDifference=float(abs(nn[outside]-sourceN[outside]).max()),
    centerRestMm=(origin+np.array([cx,cy,probe([[cx,cy]])[0]])@basis.T).tolist(),chartOriginMm=origin.tolist(),chartBasis=basis.tolist(),transects=probes,minAxisClearanceMm=float(axiscover.min()),maxAxisClearanceMm=float(axiscover.max()),bothCourseCrossSectionSamples=len(clear),minBothCourseCrossSectionSkinCoverMm=float(min(clear)),signedManifoldEdgeIncidence=True,connectedExteriorComponents=1,fullExperimentalPositionSHA256=sha(Q.tobytes()),fullExperimentalIndexSHA256=sha(F.astype('<u4').tobytes()),meshPayloadSHA256=sha(raw))
(out/'measurements.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
