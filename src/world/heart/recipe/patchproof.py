"""Isolated geometry feasibility sample. No source image, texture or image statistics.

Run from the repository root. Output is anonymous native geometry in a private
temp directory, not part of the production graph. The original shell is not cut.
"""
import hashlib,json,struct,sys
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from scipy.interpolate import RegularGridInterpolator, PchipInterpolator
from scipy.spatial import cKDTree
from union import tetra_surface,simplify

root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]).resolve();assert str(out).startswith('/tmp/') and not out.exists()
out.mkdir(mode=0o700)
b=(root/'cardiac-atlas.glb').read_bytes();modelhash=hashlib.sha256(b).hexdigest();j=struct.unpack_from('<I',b,12)[0]
doc=json.loads(b[20:20+j]);buf=b[28+j:]
p=next(m for m in doc['meshes'] if m['extras']['layer']=='muscle')['primitives'][0]
def attr(i):
    a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC4':4,'VEC3':3}[a['type']]
    return np.frombuffer(buf,dtype={5126:'<f4',5121:'u1',5123:'<u2',5125:'<u4'}[a['componentType']],offset=v.get('byteOffset',0),count=a['count']*n).reshape(-1,n)
V=attr(p['attributes']['POSITION']);F=attr(p['indices']).reshape(-1,3)
C=attr(p['attributes']['_CROWN'])/255;fat=attr(p['attributes']['_FAT']).ravel()
anchor=int(np.linalg.norm(V-[16.924889,-14.553713,49.325905],axis=1).argmin());A=V[anchor].astype(float)
assert C[anchor,0]>.97
step=.07;axis=[np.arange(lo,hi+step,step) for lo,hi in [(-9,3),(-5.4,6),(-1.6,2.5)]]
U,VV,Z=np.meshgrid(*axis,indexing='ij',sparse=True)
u,v=np.broadcast_arrays(U[:,:,0],VV[:,:,0])
# Exact topmost positive-z ray/triangle intersection at each grid position.
def surface(xx,yy):
    h=np.full(xx.shape,-np.inf);xs,ys=xx+A[0],yy+A[1]
    tri=V[F];cand=(tri[:,:,0].min(1)<=xs.max())&(tri[:,:,0].max(1)>=xs.min())&(tri[:,:,1].min(1)<=ys.max())&(tri[:,:,1].max(1)>=ys.min())&(tri[:,:,2].max(1)>30)
    for a,b,c in tri[cand]:
        r=b-a;t=c-a;det=r[0]*t[1]-r[1]*t[0]
        if det<1e-8:continue
        x=xs-a[0];y=ys-a[1];i=(x*t[1]-y*t[0])/det;k=(r[0]*y-r[1]*x)/det
        nz=a[2]+i*r[2]+k*t[2]
        np.maximum(h,np.where((i>=-1e-6)&(k>=-1e-6)&(i+k<=1.000001),nz,-np.inf),out=h)
    assert np.isfinite(h).all();return h
base=surface(u,v);surf=RegularGridInterpolator(axis[:2],base)
def xyz(uvz):
    return np.c_[uvz[:,0]+A[0],uvz[:,1]+A[1],uvz[:,2]+surf(uvz[:,:2])]
def smin(a,b,k):
    t=np.maximum(k-abs(a-b),0)/k;return np.minimum(a,b)-.25*k*t*t
# Five deliberately unequal, non-concentric lobes with asymmetric margins.
# They overlap below the surface; the narrow blend retains actual clefts.
lobes=[(-2.01,1.74,2.25,1.09,.77,.30,.15),
       (-4.65,.91,1.88,1.34,.83,-.64,1.7),
       (-5.85,-1.28,1.64,.94,.62,.40,2.8),
       (-2.35,-1.24,2.07,.84,.60,-.45,3.8),
       (-3.82,3.14,1.41,.84,.64,.41,5.1)]
def lipid(X,Y,W):
    d=100.
    for x,y,a,b,h,rot,ph in lobes:
        xx=X-x;yy=Y-y
        ex=(xx*np.cos(rot)+yy*np.sin(rot))/a;ey=(-xx*np.sin(rot)+yy*np.cos(rot))/b
        ex=ex+.10*np.sin(ey*2.7+ph)+.08*ey*ey
        ey=ey+.15*np.sin(ex*2.9+ph)+.13*ex*ex
        ang=np.arctan2(ey,ex);r=np.hypot(ex,ey)
        shape=r*(1+.080*np.cos(3*ang+ph)+.047*np.sin(5*ang-ph))
        floor=.18+.11*ex-.10*np.cos(ey*2+ph)
        # A low peripheral skirt blends to the underlying fatty bed; crown
        # is skewed and not a row of spherical caps.
        l=(np.sqrt(shape**2+((W+floor)/h)**2)-1.)*h
        d=smin(d,l,.20)
    return d
dl=lipid(U,VV,Z)
def top(d):
    # Sub-grid zero crossing, positive-only envelope of a closed solid.
    k=(d<0).cumsum(axis=2);last=(d<0).shape[2]-1-(d<0)[:,:,::-1].argmax(2);lo=np.take_along_axis(d,last[:,:,None],2)[:,:,0];hi=np.take_along_axis(d,np.minimum(last+1,d.shape[2]-1)[:,:,None],2)[:,:,0]
    return np.where(k[:,:,-1]>0,np.maximum(0,axis[2][last]+step*np.clip(-lo/np.maximum(hi-lo,1e-7),0,1)),0)
lheight=top(dl);liptop=RegularGridInterpolator(axis[:2],lheight)
# One continuous solid Y, rooted below the existing crest, not three capped tubes.
# End radii and signed depths shrink into the host. The cleft hides lengths of
# the branch naturally. Coordinates and diameters are original design values.
paths=[
[[0,0,.39,-.48],[-.50,-.13,.37,-.14],[-1.17,-.41,.32,.045],[-1.89,-.30,.275,.08],[-2.65,-.18,.25,.07]],
[[-2.65,-.18,.25,.07],[-3.13,-.31,.21,.08],[-3.62,-.69,.16,.08],[-4.08,-1.02,.105,.04],[-4.64,-1.27,.065,-.20]],
[[-2.65,-.18,.25,.07],[-3.07,.05,.19,.09],[-3.56,.38,.145,.07],[-4.24,.52,.11,.00],[-4.95,.36,.065,-.21]]]
def path(row):
    q=np.asarray(row);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q[:,:2],axis=0),axis=1))]
    result=PchipInterpolator(t,q)(np.linspace(0,t[-1],1+int(t[-1]/.027)))
    result[:,3]+=liptop(result[:,:2])*.63;return result
cs=[path(p) for p in paths];db=np.full(dl.shape,10.,'f4')
for q in cs:
    for x,y,r,z in q:
        idx=[np.flatnonzero(abs(axis[k]-c)<r+.27) for k,c in enumerate([x,y,z])]
        s=tuple(slice(k.min(),k.max()+1) for k in idx)
        d=np.sqrt((U[s[0]]-x)**2+(VV[:,s[1]]-y)**2+(Z[:,:,s[2]]-z)**2)-r
        db[s]=np.minimum(db[s],d)
bh=top(db)
shells=[];records=[]
def emit(name,p,f,col):
    p=np.asarray(p,dtype='<f4');f=np.asarray(f,dtype='<u4')
    e,n=np.unique(np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),axis=1),axis=0,return_counts=True)
    assert np.all(n==2),(name,np.unique(n,return_counts=True))
    signed=float(np.einsum('ij,ij->i',p[f[:,0]]-p[0],np.cross(p[f[:,1]]-p[0],p[f[:,2]]-p[0])).sum()/6)
    if signed<0:f=f[:,::-1]
    col=np.broadcast_to(col,p.shape).astype('<f4')
    raw=struct.pack('<2I',len(p),len(f))+p.tobytes()+f.tobytes()+col.tobytes()
    (out/(name+'.bin')).write_bytes(raw)
    records.append(dict(name=name,vertices=len(p),triangles=len(f),boundsMm=[p.min(0).tolist(),p.max(0).tolist()],signedVolumeAbsMm3=abs(signed),edgeIncidenceTwo=True,sha256=hashlib.sha256(raw).hexdigest()))
def fieldmesh(name,d,limit,colors):
    p,f=tetra_surface(d);p,f=simplify(p,f,limit,.045);uvz=np.array([a[0] for a in axis])+p*step
    rgb=colors(uvz);emit(name,xyz(uvz),f,rgb)
fieldmesh('lobules',dl,4200,lambda p: np.array([.50,.292,.107])[None,:]*(.82+.13*np.clip(p[:,2:3],0,1)+.08*np.sin(.91*p[:,0:1]+.71*p[:,1:2])))
fieldmesh('branch',db,1650,lambda p: np.array([.29,.048,.045])[None,:]*(.94+.08*np.sin(p[:,0:1])))
# A single closed, feather-thin lenticular membrane drapes diagonally across
# two lobes and the daughter. A smoothed upper envelope bridges the clefts.
upper=base+np.maximum(lheight,bh)
support=RegularGridInterpolator(axis[:2],nd.gaussian_filter(nd.maximum_filter(upper,size=5),1.6))
N=42;M=13;xy0=np.array([-2.63,.24]);angle=-.80
def membrane_xy(r,t):
    q=r*(1+.10*np.sin(3*t+.4)+.065*np.cos(5*t))
    x=2.83*q*np.cos(t);y=.91*q*np.sin(t)+.23*np.sin(1.50*x)*r
    return xy0+np.array([np.cos(angle)*x-np.sin(angle)*y,np.sin(angle)*x+np.cos(angle)*y])
def filmpt(r,t,topside):
    xy=membrane_xy(r,t);gap=.016+.045*(1-r*r)
    h=support(xy)[0]+gap+.028*np.sin(2.2*(xy[0]+xy[1]))*(1-r*r)
    return [xy[0]+A[0],xy[1]+A[1],h+(.023+.022*(1-r*r))*(1 if topside else -1)]
verts=[];faces=[]
for side in [True,False]:
    o=len(verts);verts.append(filmpt(0,0,side))
    for k in range(1,M+1):
        for i in range(N):verts.append(filmpt(k/M,i*2*np.pi/N,side))
    for i in range(N):faces.append([o,o+1+i,o+1+(i+1)%N][::1 if side else -1])
    for k in range(M-1):
        for i in range(N):
            a=o+1+k*N+i;b=o+1+k*N+(i+1)%N
            faces.extend([s[::1 if side else -1] for s in [[a,a+N,b],[b,a+N,b+N]]])
S=1+M*N
for i in range(N):
    a=1+(M-1)*N+i;b=1+(M-1)*N+(i+1)%N
    faces.extend([[a,a+S,b],[b,a+S,b+S]])
emit('membrane',verts,faces,[.79,.65,.53])
basecolor=(1-fat[:,None])*np.array([.176,.028,.043])+fat[:,None]*np.array([.47,.265,.116])
basecolor=basecolor*(1-C[:,0:1])+np.array([.31,.048,.045])*C[:,0:1]
basecolor=basecolor*(1-C[:,1:2])+np.array([.14,.043,.061])*C[:,1:2]
emit('host',V,F,basecolor)
report=dict(modelSHA256=modelhash,anchorVertex=anchor,anchorRestMm=A.tolist(),anchorPositiveZRayMm=float(surface(np.zeros((1,1)),np.zeros((1,1)))[0,0]),anchorRedCrown=float(C[anchor,0]),shellTriangles=len(F),design='isolated local feasibility, no product changes',lobes=len(lobes),branchPaths=paths,lipidMaxRiseZMm=float(lheight.max()),branchMaxRiseZMm=float(bh.max()),membraneThicknessZMm=[.046,.090],objects=records,addedTriangles=sum(a['triangles'] for a in records if a['name']!='host'),productionAddedTriangles=0)
(out/'measurements.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report))
