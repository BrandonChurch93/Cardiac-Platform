"""Original nested stromal volume on one real indexed surface. Private outputs.
Phase-separating media, folded septa, depth quadrature and one hydrated
interface. No normal stamp, image-derived material, second mesh or new index.
"""
from volumecontact import *
from scipy.fft import rfft2,irfft2
from scipy.special import expit
from scipy.sparse import csr_matrix
from scipy.ndimage import map_coordinates
from scipy.signal import find_peaks
from scipy.sparse.csgraph import dijkstra
rng=np.random.default_rng(74529091);M=640;step=(axes[0][-1]-axes[0][0])/(M-1)
ax=[np.linspace(a[0],a[-1],M) for a in axes];x,y=np.meshgrid(*ax,indexing='ij')
xy=np.stack([x,y],-1);rv=np.hypot(x-cx,y-cy);g=lambda a:interp(a)(xy)
flt=lambda a,mm:nd.gaussian_filter(a,mm/step,mode='reflect')
def normim(q):return (q-q.mean())/max(1e-8,q.std())
def medium(eps,coarse,avg):
    p=avg+.22*normim(flt(rng.standard_normal((M,M)),coarse))
    k=(np.fft.fftfreq(M,step)*2*np.pi)**2;K=k[:,None]+(np.fft.rfftfreq(M,step)*2*np.pi)[None,:]**2
    dt=.44*eps**2;st=2.2
    den=1+dt*(eps**2*K**2+st*K)
    for _ in range(84):
        p=irfft2((rfft2(p)-dt*K*rfft2(p**3-(1+st)*p))/den,s=p.shape)
    return p
large=medium(.19,.62,-.09);small=medium(.065,.19,.075)
def cloud(width):return normim(flt(rng.standard_normal((M,M)),width))
long=cloud(1.38);short=cloud(.48)
def shift(im,dx,dy):
    return map_coordinates(im,[(x+dx-ax[0][0])/step,(y+dy-ax[1][0])/step],order=1,mode='reflect',prefilter=False)
side=g(sidecoord);thick=g(FA);dist=g(np.minimum(dp,dd));relax=g(H0)
# Wavy primary septa folded through depth with unequal fine subdivisions.
# They connect to one stroma; they are not surface ellipsoids or Voronoi labels.
bank=expit(1.36*(side+.6+.12*y)+1.15*(thick-.48)+.69*long+.29*short)
pa=large;fa=small
wall0=np.exp(-(pa/.34)**2);wall1=np.exp(-(fa/.33)**2)*(.54+.40*expit(1.30*short+.7*pa))
gate=sm((9.3-rv)/2.8)
macro=bank*(.31*pa+.15*fa-.34*wall0-.12*wall1)+.09*(1-bank)*large
macro=flt(macro,.23);meanrelief=macro-flt(macro,2.4)
subtle=bank*(.068*fa-.042*wall1+.034*short)+(1-bank)*(.042*small-.022*wall0)
height=flt(meanrelief,.10)+flt(subtle,.09)
hi=RegularGridInterpolator(ax,height,bounds_error=False,fill_value=0)
# Preserve original actual topology. Impose sampled unilateral contact directly
# on the triangle interpolation (not just control points): each constraint is
# a row with exactly three original vertex barycentric weights.
uv=U[F];ct=cKDTree(uv[:,:,:2].mean(1));front=np.cross(uv[:,1]-uv[:,0],uv[:,2]-uv[:,0])[:,2]>0
def bary(points):
    ix=ct.query(points,k=72)[1];t=uv[ix];a=t[:,:,0];d=t[:,:,1]-a;e=t[:,:,2]-a
    de=d[:,:,0]*e[:,:,1]-d[:,:,1]*e[:,:,0];de=np.where(abs(de)<1e-11,np.nan,de);r=points[:,None,:]-a[:,:,:2]
    i=(r[:,:,0]*e[:,:,1]-r[:,:,1]*e[:,:,0])/de;k=(d[:,:,0]*r[:,:,1]-d[:,:,1]*r[:,:,0])/de
    h=np.where((i>=-1e-6)&(k>=-1e-6)&(i+k<=1.000001)&front[ix],a[:,:,2]+i*d[:,:,2]+k*e[:,:,2],-np.inf)
    n=np.arange(len(points));s=h.argmax(1);assert np.isfinite(h[n,s]).all()
    return F[ix[n,s]],np.stack([1-i[n,s]-k[n,s],i[n,s],k[n,s]],1)
rad=np.linalg.norm(U[:,:2]-[cx,cy],axis=1);w=sm((9.3-rad)/2.8)*(abs(U[:,2])<6)
use=np.where(w>0)[0];Z=U[:,2].copy();rawZ=Z.copy();Z[use]+=w[use]*(interp(skin)(U[use,:2])+hi(U[use,:2])-Z[use])
cpoints=[];heights=[]
for c,radc in [(pc,rp),(dc,rd)]:
    tan=norm(np.gradient(c[:,:2],axis=0));sidev=np.c_[-tan[:,1],tan[:,0]]
    for i in np.flatnonzero(np.linalg.norm(c[:,:2]-[cx,cy],axis=1)<6.7)[::3]:
        off=np.linspace(-.98,.98,17)*radc[i];cpoints.extend(c[i,:2]+off[:,None]*sidev[i]);heights.extend(c[i,2]+np.sqrt(radc[i]**2-off**2))
cpoints=np.array(cpoints);heights=np.array(heights);ids,bc=bary(cpoints)
for _ in range(36):
    residual=np.maximum(0,(heights+.115)-(Z[ids]*bc).sum(1));delta=np.zeros_like(Z)
    for j in range(3):np.maximum.at(delta,ids[:,j],residual*bc[:,j]/np.maximum(.3,(bc*bc).sum(1)))
    Z+=delta*.78
clear=(Z[ids]*bc).sum(1)-heights;assert clear.min()>.10
Q=P.copy();Q[use]+=(Z[use]-rawZ[use])[:,None]*nw;assert np.array_equal(Q[w==0],P[w==0])
Q=Q.astype('<f4');zgeo=np.full(x.shape,-np.inf)
# Exact height of the actual coarsely meshed single host, used by depth
# quadrature, the shallow relief residual, and the cast-light attenuation.
rr=np.zeros_like(x);skinTarget=g(skin)+height;tri=U[F]
for face in F[bound]:
    t=U[face];p=t[0];a=t[1]-p;e=t[2]-p;det=a[0]*e[1]-a[1]*e[0]
    if det<1e-10:continue
    lim=np.stack([np.floor((t.min(0)[:2]-[b[0] for b in ax])/step),np.ceil((t.max(0)[:2]-[b[0] for b in ax])/step)+1]).astype(int).clip(0,M)
    if (lim[0]>=lim[1]).any():continue
    sl=tuple(slice(l,h) for l,h in zip(*lim));px=x[sl]-p[0];py=y[sl]-p[1];i=(px*e[1]-py*e[0])/det;k=(a[0]*py-a[1]*px)/det
    z=Z[face[0]]+i*(Z[face[1]]-Z[face[0]])+k*(Z[face[2]]-Z[face[0]])
    np.maximum(zgeo[sl],np.where((i>=-1e-7)&(k>=-1e-7)&(i+k<=1.0000001),z,-np.inf),out=zgeo[sl])
assert np.isfinite(zgeo).all()
# Finite short stromal fiber bundles follow the changing tangent of folded
# septa; they exist as anisotropic concentrations within the optical medium,
# not as visible rods or stamped normals. No tiling in the sampled domain.
gx,gy=np.gradient(flt(pa,.18),step);ang=np.arctan2(gy,gx)+np.pi/2
source=normim(flt(rng.standard_normal(x.shape),.054));stream=source.copy();wt=1.
for sign in [-1,1]:
    sx=np.zeros_like(x);sy=np.zeros_like(y)
    for k in range(14):
        t=shift(ang,sx,sy);sx+=sign*.065*np.cos(t);sy+=sign*.065*np.sin(t)
        weight=(1-k/15)**.8;stream+=weight*shift(source,sx,sy);wt+=weight
strand=expit(2.4*(normim(stream/wt)-.43))*(.25+.75*expit(.85*short+.5*pa))
fold=flt(.048*(.46+.54*wall0)*strand+.028*small-.025*wall1,.047)
budge=gate*(np.clip(skinTarget-zgeo,-.19,.24)+fold)
# Rendering normals recover sub-triangle relief relative to the coarse chart;
# these do not add silhouette triangles and are not represented as a second mesh.
surface=flt(zgeo,.18)+budge;nx,ny=np.gradient(flt(surface,.055),step)
rough=np.clip(.185+.11*strand+.065*wall0+.073*(1-bank)+.032*short,.13,.43)
# Integrate 20 distinct layers, depth-weighted separately for lipid, collagen
# and blood. Blood is the real buried-course chord plus stromal perfusion;
# no lit RGB or external image pixels are generated, sampled or distributed.
lip=np.zeros_like(x);strom=np.zeros_like(x);blood=np.zeros_like(x);tot=0
# Sparse absorbing channels inside the stroma, not painted surface strokes.
# Multi-source least-cost transport routes from the two actual coronary
# courses into permeable septal material. No corresponding visible meshes.
stp=4;smallXY=xy[::stp,::stp];sz=smallXY.shape[:2];gid=np.arange(np.prod(sz)).reshape(sz)
perm=(1+.91*(1-wall0)+.72*(1-wall1)+.72*(1-strand)+.55*(1-bank))[::stp,::stp]
edges=[];cost=[]
for i,j in [(0,1),(1,0),(1,1),(1,-1)]:
    g1=gid[:sz[0]-i, max(0,-j):min(sz[1],sz[1]-j)];g2=gid[i:,max(0,j):min(sz[1],sz[1]+j)]
    edges.extend([np.c_[g1.ravel(),g2.ravel()],np.c_[g2.ravel(),g1.ravel()]])
    v=(.5*(perm.ravel()[g1]+perm.ravel()[g2])*np.hypot(i,j)).ravel();cost.extend([v,v])
ee=np.vstack(edges);gg=coo_matrix((np.concatenate(cost),(ee[:,0],ee[:,1])),shape=(gid.size,gid.size)).tocsr()
seeds=np.unique(cKDTree(smallXY.reshape(-1,2)).query(np.vstack([dc[:,:2],pc[:,:2]])[::7])[1])
D,previous,_=dijkstra(gg,indices=seeds,min_only=True,return_predecessors=True)
endPts=np.array([[-3.9,-2.1],[-3.1,2.7],[-.65,3.8],[.9,-3.6],[2.5,2.9],[4.4,-1.7],[5.3,1.45],[-5.1,.35]])+[cx,cy]
routes=[]
for num,idx in enumerate(cKDTree(smallXY.reshape(-1,2)).query(endPts)[1]):
    line=[idx]
    while previous[line[-1]]>=0:line.append(previous[line[-1]])
    if len(line)<4:continue
    c=nd.gaussian_filter1d(smallXY.reshape(-1,2)[line],1.25,axis=0,mode='nearest')
    s=geo(c);tt=np.linspace(0,s[-1],1+int(s[-1]/.027));q=np.stack([np.interp(tt,s,c[:,a]) for a in range(2)],1)
    if len(q)<3:continue
    t=tt/s[-1];radius=(.035+.053*t)*(.81+.22*np.sin(num*2.7));depth=.105+.17*t+.075*np.sin(3*t+num)
    routes.append(np.c_[q,radius,depth])
paths=np.vstack(routes);microDist,midx=cKDTree(paths[:,:2]).query(xy.reshape(-1,2));microDist=microDist.reshape(x.shape)
microRad=paths[midx,2].reshape(x.shape);microDepth=paths[midx,3].reshape(x.shape)
microColumn=2*np.sqrt(np.maximum(0,microRad**2-microDist**2))*np.exp(-2.2*microDepth)
nativeColumns=[(g(c[ix,2]),g(radc[ix]),g(d)) for c,radc,d,ix in [(pc,rp,dp,pii),(dc,rd,dd,dii)]]
for depth in np.linspace(.035,1.58,20):
    a=shift(large,depth*(.47+.31*long),depth*(.20+.22*short))
    f=shift(small,-depth*(.38+.25*short),depth*(.51-.16*long))
    primary=np.exp(-(a/.40)**2);secondary=np.exp(-(f/.32)**2)*(.51+.37*expit(short+.3*a))
    sept=np.maximum(primary,.76*secondary);fatV=bank*(.52+.39*expit(1.9*a+.61*f))*(1-.79*sept)
    weight=np.exp(-depth/.63);tot+=weight
    lip+=weight*fatV;strom+=weight*np.clip(.65*sept+.30*strand*np.exp(-depth/.55)+.12*(1-bank),0,1)
    for centerZ,r,dist in nativeColumns:
        inside=np.sqrt(dist**2+((zgeo-depth)-centerZ)**2)
        blood+=weight*expit(np.clip((r-inside)/.046,-40,40))
lip/=tot;strom/=tot;blood=np.clip(blood/tot,0,1)
# Effective scattering path lengths remain scalar; light transport is evaluated
# per light/view at display time. Septal liquid pools change the one wet film.
perf=np.clip((.06+.10*wall0)*(.20+.80*strand)*(.25+.75*bank)+1.85*flt(microColumn,.035),0,.40)
chroma=np.clip(.5+.32*large+.15*small+.10*long,0,1)
local=F[(np.linalg.norm(U[F,:2]-[cx,cy],axis=2).min(1)<13.4)&(abs(U[F,2]).max(1)<10)]
ii,idxs=np.unique(local,return_inverse=True);idxs=idxs.reshape(-1,3)
# Analytic normal blend before packing; exact native values at zero support.
targetN=norm(np.c_[-np.clip(nx,-3.,3.).ravel(),-np.clip(ny,-3.,3.).ravel(),np.ones(M*M)]@basis.T).reshape(M,M,3)
vn=N.astype(float).copy()
for k in range(3):
    v=RegularGridInterpolator(ax,targetN[:,:,k],bounds_error=False,fill_value=0)(U[use,:2]);vn[use,k]=(1-w[use])*vn[use,k]+w[use]*v
vn[use]=norm(vn[use])
raw=struct.pack('<2I',len(ii),len(local))+Q[ii].tobytes()+vn[ii].astype('<f4').tobytes()+((U[ii,:2]-[a[0] for a in ax])/(step*(M-1))).astype('<f4').tobytes()+idxs.astype('<u4').tobytes()
(out/'mesh.bin').write_bytes(raw)
def pack(name,channels):
    # Float16 data texture; chart-y is texture row. No photograph, light or RGB.
    b=np.stack(channels,-1).transpose(1,0,2).astype('<f2').tobytes();(out/(name+'.bin')).write_bytes(b);return sha(b)
hash1=pack('volume',[lip,strom,blood,perf]);hash2=pack('interface',[nx,ny,rough,chroma])
use2=rxy<5.;mask=rv<5.
crest=[];lineXY=[]
for s in [5,6.65,8.55,10.45,12.05]:
    i=abs(ds-s).argmin();idc,baryc=bary(dc[i:i+1,:2]);cover=float((Z[idc]*baryc).sum()-dc[i,2]-rd[i]);crest.append(cover)
assert crest[2]>crest[1]+.30 and crest[2]>crest[3]+.28
def corr(a,v):
    m=mask&np.roll(mask,v,axis=0);return float(np.corrcoef(a[m],np.roll(a,v,axis=0)[m])[0,1])
ma=meanrelief;near=np.max([corr(ma,int(mm/step)) for mm in [2,3,4,5,6]])
assert near<.85 and np.ptp(np.percentile(ma[mask],[5,95]))>.16
e,cnt=np.unique(np.sort(F[:,[[0,1],[1,2],[2,0]]],axis=2).reshape(-1,2),axis=0,return_counts=True);assert np.all(cnt==2)
seam=(w[e].min(1)==0)&(w[e].max(1)>0)
turn=lambda no:np.degrees(np.arccos(np.clip((no[e[seam,0]]*no[e[seam,1]]).sum(1),-1,1)))
center=[cx,cy,float(RegularGridInterpolator(ax,zgeo)([[cx,cy]])[0])]
rep=dict(baseRevision='a78abd0739924f7eee169be5de97d37d2349b745',canonicalGLB=modelhash,productChanged=False,experimentalRegistration='Rejected: experimental POSITION differs from canonical pin. Same indices, no transfer.',trianglesExisting=len(F),trianglesExperimental=len(F),addedTriangles=0,localTriangles=len(local),unchangedNodes=int((w==0).sum()),positionSHA256=sha(Q.tobytes()),indexSHA256=sha(F.astype('<u4').tobytes()),unpairedEdges=int((cnt!=2).sum()),nativeJoinMm=float(d0),buriedJoinMm=float(np.linalg.norm(pc[ip]-dc[0])),coverSamples=len(clear),minMeasuredGeometricCoverMm=float(clear.min()),daughterCoversMm=crest,relativeMacroHeightP5P50P95Mm=np.percentile(ma[mask],[5,50,95]).tolist(),maxFixedShiftCorrelation2to6mm=near,roughnessP5P50P95=np.percentile(rough[mask],[5,50,95]).tolist(),stromalP5P50P95=np.percentile(strom[mask],[5,50,95]).tolist(),lipidP5P50P95=np.percentile(lip[mask],[5,50,95]).tolist(),edgeTurnP95DegreesBeforeAfter=[float(np.percentile(turn(N),95)),float(np.percentile(turn(vn),95))],sharedSeamEdges=int(seam.sum()),normalOutsideMaxDifference=float(abs(vn[w==0]-N[w==0]).max()),numericFieldSize=M,meshSHA256=sha(raw),volumeSHA256=hash1,interfaceSHA256=hash2,centerRestMm=(origin+np.array(center)@basis.T).tolist(),chartBasis=basis.tolist(),positiveZNormal=nw.tolist())
coarse=flt(zgeo-g(skin),.23);rep.update(actualTriangleMesoOffsetP5P50P95Mm=np.percentile(coarse[mask],[5,50,95]).tolist(),actualTriangleMaxFixedShiftCorrelation=max(corr(coarse,int(mm/step)) for mm in [2,3,4,5,6]),microchannelDepthRangeMm=[float(paths[:,3].min()),float(paths[:,3].max())],artworkChannelCount=len(routes),streamFieldResolutionMm=step)
(out/'measurements.json').write_text(json.dumps(rep,indent=2)+'\n');print(json.dumps(rep))
