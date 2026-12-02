"""Rebuild the registered, closed demo specimen. Offline only; see RECIPE.md."""
from pathlib import Path
import base64, json, hashlib, struct, re
import numpy as np
from scipy.spatial import ConvexHull, cKDTree
from scipy.ndimage import gaussian_filter, map_coordinates
from union import fuse
from vasculature import bake
from emboss import sculpt
from outlets import lumen, audit as auditoutlets
from packgeometry import pack as packgeometry

here=Path(__file__).resolve().parents[1]
cache=Path("out/cache/atlas-heart")
used={}
def get(n):
    p=cache/f"FJ{n}.obj"; b=p.read_bytes()
    s=b.decode().splitlines()
    used[n]={"member":f"partof_BP3D_4.0_obj_99/{p.name}","sha256":hashlib.sha256(b).hexdigest(),
             "name":next(x[17:] for x in s if x.startswith("# English name : ")), "bytes":len(b)}
    v=np.array([[float(a) for a in l.split()[1:]] for l in s if l.startswith("v ")])
    f=np.array([[int(a.split("/")[0])-1 for a in l.split()[1:]] for l in s if l.startswith("f ")])
    v,inv=np.unique(v,axis=0,return_inverse=True)
    return v,inv[f]
def norm(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-10)
up=norm(np.array([-.31,.10,.95])); eye=norm(np.array([.36,-.9,.26]))
right=norm(np.cross(up,eye)); eye=np.cross(right,up)
basis=np.stack((right,up,eye),axis=1)
origin=np.array([20,-127,1230])
def transfer(p):return (p-origin)@basis
ids=[int(p.stem[2:]) for p in sorted(cache.glob("FJ*.obj")) if 2630<int(p.stem[2:])<2800]
assert len(ids)>54
raw={n:get(n) for n in [2422,2423,2424,2425,2438,2439,3413,2966,*ids]}
muscle=[2422,2423]
vessels={n:(transfer(raw[n][0]),raw[n][1]) for n in ids}
vx=np.concatenate([v for v,f in vessels.values()]); arteries=cKDTree(vx)
large=np.concatenate([vessels[n][0] for n in [2631,2723,2737,2665] if n in vessels])
grooves=cKDTree(large)

def ringgrid(n,m):
    t=np.linspace(0,np.pi,m+1)[1:-1,None]; a=np.arange(n)*np.pi*2/n
    dirs=np.stack(np.broadcast_arrays(np.sin(t)*np.cos(a),np.cos(t),np.sin(t)*np.sin(a)),axis=2).reshape(-1,3)
    faces=[]
    for j in range(m-2):
        for i in range(n):
            a0=j*n+i;b=j*n+(i+1)%n;c=a0+n;d=b+n
            faces.extend(((a0,b,c),(b,d,c)))
    k=len(dirs)
    for i in range(n):faces.extend(((k,(i+1)%n,i),(k+1,(m-2)*n+i,(m-2)*n+(i+1)%n)))
    return np.vstack([dirs,[0,1,0],[0,-1,0]]),np.array(faces)

# The 99% polygon atlas has no complete independent epicardial solid. The
# cavities and the surface coronary paths bound our reconstructed outer mantle.
shell=[]
for n,thick in [(2422,8.0),(2423,3.8)]:
    p=transfer(raw[n][0]);shell.append(p+thick*norm(p-p.mean(0)))
shell.append(vx[vx[:,1]<13])
p=np.vstack(shell);center=np.mean([transfer(raw[n][0]).mean(0) for n in muscle],axis=0)
hull=ConvexHull(p-center);plane=hull.equations
def rad(d):
    out=[]
    for i in range(0,len(d),1000):
        dots=d[i:i+1000]@plane[:,:3].T
        out.extend(np.min(-plane[:,3]/np.maximum(.00001,dots),axis=1))
    return np.array(out)
def sm(x):return np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
rng=np.random.default_rng(20261201)
fieldNoise=rng.normal(size=(72,72,72))
def n3(p,sz,phase=0):
    return map_coordinates(fieldNoise,((p+phase)/sz).T,order=3,mode="grid-wrap",prefilter=True)
def fatfield(p):
    d=grooves.query(p)[0];da=arteries.query(p)[0]
    wide=n3(p,10.5,23);n=n3(p,3.8,11)
    # Interdigitated fat lobules: scale and spacing vary along fat-bearing grooves.
    # A muted connective sheet remains between individual yellow islands.
    bed=.89*np.exp(-(d/(8.2+1.8*np.tanh(wide)))**2)+.32*np.exp(-(da/5.1)**2)
    lobes=np.clip(.26+.70*bed+.30*wide+.21*n,0,1.3)
    return np.clip(bed*lobes,0,1),n
dirs,faces=ringgrid(168,112)
p0=center+rad(dirs)[:,None]*dirs
fat,noise=fatfield(p0)
distance=grooves.query(p0)[0]
offset=.24+.50*fat+.21*noise*fat-.85*np.exp(-distance**2/11)+.14*n3(p0,7.2)
outer=p0+offset[:,None]*dirs
meshes=[]
def add(name,kind,p,f,fat=None):
    # Canonical outward winding; single-shell volume metrics also catch reversed exports.
    vol=np.sum(np.einsum("ij,ij->i",p[f[:,0]],np.cross(p[f[:,1]],p[f[:,2]])))/6
    if vol<0:f=f[:,::-1]
    meshes.append((name,kind,p,f,np.zeros(len(p)) if fat is None else fat))
add("Epicardial mantle","muscle",outer,faces,fat)
def atrialShape(p,right):
    v=p.copy();u=sm((v[:,1]+1)/34);h=np.maximum(v[:,1]-10,0)
    v[:,1]-=.60*h
    v[:,0]+=(-.23 if right else .14)*h
    # Keep posterolateral inlet anatomy quiet; bring the actual anterior atrial
    # appendages over the AV junction, instead of hiding them behind the mantle.
    gate=sm((p[:,2]-(1 if right else 5))/18)*sm((p[:,1]+12)/18)
    v[:,2]+=gate*(16.5 if right else 12.5)
    v[:,1]+=gate*(6.1 if right else 6.8)
    v[:,0]+=gate*(-4.2 if right else 5.8)
    bump=n3(v,4.7,66)*.48+n3(v,2.4,8)*.16
    v+=norm(v-np.array([-31 if right else 16,13,-16]))*(u*bump)[:,None]
    return v
for n,tag in [(2422,"LV"),(2423,"RV"),(2424,"RA"),(2425,"LA")]:
    v,f=raw[n];v=transfer(v)
    add(tag,"cavity",atrialShape(v,n==2424) if n in [2424,2425] else v,f)
for n in (2438,2439):
    v,f=raw[n];p=atrialShape(transfer(v),n==2439);d=grooves.query(p)[0]
    add(used[n]["name"],"atrium",p,f,sm((4-d)/4)*.5)

# Re-register the index's real tapered trees against the new outer surface.
# Preserve local thickness by subtracting a neighbourhood estimate of the
# centerline's radial offset, rather than flattening every vertex to a surface.
for n,(p,f) in vessels.items():
    dist=np.linalg.norm(p-center,axis=1);delta=rad(norm(p-center))-dist
    tree=cKDTree(p);near=tree.query(p,k=min(40,len(p)),distance_upper_bound=4.5)[1]
    nn=np.where(near<len(p),near,len(p));avg=np.nanmedian(np.append(delta,np.nan)[nn],axis=1)
    fade=1-sm((p[:,1]-10)/13)
    mean=np.nanmean(np.vstack([p,[np.nan]*3])[nn],axis=1)
    p=p+.24*(mean-p)
    v=p+norm(p-center)*(fade*(avg+.22))[:,None]
    kind="vein" if "vein" in used[n]["name"].lower() else "artery"
    add(f"FJ{n} "+used[n]["name"],kind,v,f)

outletWalls={}
def stump(n,tag,z0,z1):
    v,f=raw[n];pieces=[];quads=[];steps=33;sides=80
    rings=[]
    # Use actual z-plane / atlas triangle intersections, not point-count means.
    tri=v[f]
    for z in np.linspace(z0,z1,steps):
        hits=[]
        for a,b in [(0,1),(1,2),(2,0)]:
            p=tri[:,a];q=tri[:,b];k=(p[:,2]-z)*(q[:,2]-z)<0
            hits.extend(p[k]+(q[k]-p[k])*((z-p[k,2])/(q[k,2]-p[k,2]))[:,None])
        hits=np.array(hits);h=ConvexHull(hits[:,:2]);ring=hits[h.vertices,:2]
        c=(ring.max(0)+ring.min(0))/2;rel=ring-c;aa=np.arctan2(rel[:,1],rel[:,0]);order=np.argsort(aa)
        theta=np.arange(sides)*np.pi*2/sides
        r=np.interp(theta,aa[order],np.linalg.norm(rel,axis=1)[order],period=2*np.pi)
        rings.append((z,c,r))
    out,faces,exterior,interior=lumen(rings,transfer,n==3413)
    outletWalls[tag]=(exterior,interior)
    add(tag,'outflow',out,faces)
stump(3413,"Ascending aortic stump",1246.5,1280.35)
stump(2966,"Pulmonary stump",1259.2,1280)

# Fuse the registered outer components without chopping the two true lumen
# openings. The cavity objects remain as independently selectable closed shells.
regions={}
fp,ff,atriumMix,trunkMix,occlusion,fnorm=fuse(meshes)
fat,fn=fatfield(fp)
fat*=1-.88*trunkMix
# Contiguous fatty cuffs at the cardiac base, with varied lobules and no beading.
rootCentre=np.array([-5.,25.,14.]);r2=np.sum(((fp-rootCentre)/[17,10,19])**2,axis=1)
cuff=np.exp(-r2)*(.73+.22*np.tanh(n3(fp,4.2,4))+.13*np.tanh(n3(fp,2.0,12)))
seam=fp[(atriumMix>.18)&(atriumMix<.77)&(trunkMix<.26)]
avDist=cKDTree(seam).query(fp)[0] if len(seam) else np.ones(len(fp))*50
av=.86*np.exp(-(avDist/(6.2+1.6*np.tanh(n3(fp,9.1,81))))**2)*(1-.65*atriumMix)
# The transverse fat apron follows the root/AV course, not a circumferential belt.
avPath=np.array([[-48.,-9,15],[-40,-5,24],[-32,-1,31],[-24,4,36],[-15,7,37],[-8,10,37],[0,13,35],[8,14,32],[17,14,29],[26,12,25],[34,10,17]])
apronDist=cKDTree(np.concatenate([np.linspace(a,b,13) for a,b in zip(avPath,avPath[1:])])).query(fp)[0]
av=np.maximum(av,.92*np.exp(-(apronDist/(8.2+1.4*np.tanh(n3(fp,7.,55))))**2))
fat=np.clip(np.maximum.reduce([fat,cuff,av])*(1-.63*trunkMix)*(1-.34*atriumMix),0,1)
# Continuous anisotropic fat lobules, buried together in the same outer shell.
# Centroids come from the fat-bearing pieces of surface; neither spheres nor tubes.
samples=np.where((fat>.38)&(trunkMix<.67))[0];lpos=[];lsize=[]
for i in rng.permutation(samples):
    p=fp[i];r=rng.uniform(2.4,6.1)*(.68+.55*fat[i])
    if lpos and np.min(np.linalg.norm(np.array(lpos)-p,axis=1)-.31*np.array(lsize))<r*.87:continue
    lpos.append(p);lsize.append(r)
lpos=np.array(lpos);lsize=np.array(lsize)
d,near=cKDTree(lpos).query(fp,k=12);dv=fp[:,None,:]-lpos[near]
# Independent soft 3D lipid deposits have unequal axes, spacing, orientations
# and depths. Their individual densities add and saturate, never compete for
# a nearest-cell boundary. Smaller deposits sit inside selected larger beds.
long=norm(rng.normal(size=lpos.shape)+np.array([.1,1.3,0.]));sca=rng.uniform(.55,1.45,len(lpos))
axial=np.sum(dv*long[near],axis=2);trans=np.maximum(0,(dv*dv).sum(2)-axial**2)
dist=(trans+(.55*axial)**2)/(lsize[near]**2)
fertile=rng.random(len(lpos))>.45
mass=np.sum(sca[near]*(.22+1.12*fertile[near])*np.exp(-2.2*dist),axis=1)
second=lpos+rng.normal(0,.84,lpos.shape)
ds,nb=cKDTree(second).query(fp,k=8)
more=np.sum((.22+.38*sca[nb])*np.exp(-(ds/np.maximum(1.,.48*lsize[nb]))**2),axis=1)
lob=1-np.exp(-(.82*mass+.63*more))
tree=cKDTree(fp);d,ix=tree.query(fp,k=18);w=np.exp(-.18*d*d);w/=w.sum(1,keepdims=True)
bed=.53*fat+.47*np.sum(w*fat[ix],axis=1)
# Adipose is laid as shallow lenticular pads in a shared membrane. Fatty
# septa bridge lobules; rounded tops never poke out as a chain of capsules.
# Separate coalescing lobules from the sheet: irregular broad fat pillows,
# bounded by shallow pinched septa, rather than a chain of independent spheres.
clusters=sm((bed-.17)/.54)
crest=np.clip(.13+.89*lob+.15*np.tanh(n3(fp,6.2,47)),.03,1.10)
fp+=fnorm*(clusters*(.38+2.70*crest)+.15*cuff*n3(fp,4.7,4))[:,None]
fat=np.clip((.61*clusters+.39*bed)*(.39+.61*crest+.19*np.tanh(n3(fp,5.3,24))),0,1)
luminal=np.zeros(len(fp))
for name,k,p,f,_ in meshes:
    if k!='outflow':continue
    outer,inside=outletWalls[name]
    dout=cKDTree(outer.reshape(-1,3)).query(fp)[0];din,inn=cKDTree(inside.reshape(-1,3)).query(fp)
    depth=(inn//80)/32.;proximity=1-sm((din-1.6)/4.3)
    luminal=np.maximum(luminal,sm((dout-din+.24)/1.50)*sm((depth+.035)/.37)*proximity)
regions["Fused epicardium and outflow walls"]=np.column_stack([atriumMix,trunkMix,occlusion,luminal])
meshes=[item for item in meshes if item[1] not in ('muscle','atrium','outflow')]
# Set a constituent vessel's centroid just beneath the fused membrane, not
# under the original smooth hull (which would clip its course in fatty regions).
skin=cKDTree(fp)
for j,(name,kind,p,f,mask) in enumerate(meshes):
    if kind not in ('vein','artery'):continue
    tree=cKDTree(p);d,ii=tree.query(p,k=min(55,len(p)),distance_upper_bound=3.0)
    pad=np.vstack([p,np.zeros(3)]);w=np.exp(-.53*d*d);w/=w.sum(1,keepdims=True)
    cen=(pad[ii]*w[:,:,None]).sum(1)
    d,ii=skin.query(cen,k=10);w=1/(.5+d)**2;w/=w.sum(1,keepdims=True)
    surface=np.sum(fp[ii]*w[:,:,None],axis=1);normal=norm(np.sum(fnorm[ii]*w[:,:,None],axis=1))
    signed=np.sum((cen-surface)*normal,axis=1)
    gate=1-sm((abs(signed)-9.)/9.)
    push=(.02-signed)*gate
    meshes[j]=(name,kind,p+normal*push[:,None],f,mask)
add("Fused epicardium and outflow walls","muscle",fp,ff,fat)
visible=np.concatenate([p for _,k,p,_,_ in meshes if k!="cavity"])
bmin=visible.min(0);bmax=visible.max(0);mid=(bmin+bmax)/2;scale=120/(bmax[1]-bmin[1])
def positions(p):
    q=(p-mid)*scale;tip=sm((-q[:,1]-16)/45)
    # Give the compressed lateral atrial shoulders their own superior volume
    # without lengthening either open outlet. Carry every registered internal
    # structure through the same smooth rest-space change.
    lateral=sm((abs(q[:,0])-13.)/17.)
    shoulder=sm((q[:,1]+5.)/20.)*np.exp(-((q[:,1]-18.)/19.)**2)
    q[:,1]+=(3.0+2.3*sm((-q[:,0]-4.)/19.))*lateral*shoulder
    q[:,0]-=4.5*sm((q[:,0]-13.)/17.)*shoulder
    lower=np.exp(-((q[:,1]+35.)/16.)**2)
    q[:,0]-=5.1*sm((-q[:,0]-.2)/19.)*lower
    # The seated great vessels share a gentle inclination with the cardiac
    # base; offset tapers smoothly and does not change the viewing direction.
    q[:,0]-=6.8*sm((q[:,1]-1.)/41.)
    q[:,0]=q[:,0]*(1-.17*tip)+6.0*tip;q[:,2]*=1-.10*tip
    return q
converted=[(name,k,positions(p),f,m) for name,k,p,f,m in meshes]
q=converted[-1][2]
subdermal=bake(q,fnorm,converted,np.array([0.,-13.,0.]),None,(1536,768))
q+=fnorm*(.21*subdermal)[:,None]
outerName=converted[-1][0]
q,ff,fat,regions[outerName],cap=sculpt(q,converted[-1][3],fnorm,converted[-1][4],regions[outerName],converted[:-1])
converted[-1]=(outerName,'muscle',q,ff,fat)
def shadingNormals(p,f):
    # A two-ring anatomical normal field rather than a triangle-by-triangle
    # wet highlight; preserve geometric structure and physical cut lips.
    tri=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])
    n=np.zeros_like(p)
    for k in range(3):np.add.at(n,f[:,k],tri)
    n=norm(n)
    for _ in range(3):
        s=n.copy();count=np.ones(len(p))
        for i,j in [(0,1),(1,2),(2,0),(1,0),(2,1),(0,2)]:
            a,b=f[:,i],f[:,j];w=np.maximum(0,(n[a]*n[b]).sum(1))**5
            np.add.at(s,a,n[b]*w[:,None]);np.add.at(count,a,w)
        n=norm(.42*n+.58*s/count[:,None])
    return n
shading=shadingNormals(q,converted[-1][3])
# Within soft adipose, estimate smoothly varying normals across geometric
# support. Protect luminal walls and the actual contact ridges from bleeding.
dn,ii=cKDTree(q).query(q,k=18);cs=np.maximum(0,np.sum(shading[ii]*shading[:,None,:],axis=2))
wn=np.exp(-(dn/1.05)**2)*cs**7;wn/=np.maximum(1e-8,wn.sum(1,keepdims=True))
mix=(.62*fat*(1.-np.max(cap[:,:3],axis=1))*(1-regions[outerName][:,1]))[:,None]
shading=norm((1-mix)*shading+mix*np.sum(wn[:,:,None]*shading[ii],axis=1))
doc={"asset":{"version":"2.0","generator":"Cardiac Platform / atlas derivative, recipe/derive.py",
              "copyright":"BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International"},
     "scene":0,"scenes":[{"nodes":[]}],"nodes":[],"meshes":[],"buffers":[],"bufferViews":[],"accessors":[]}
blob=bytearray()
def acc(a,typ,shape,target):
    while len(blob)%4:blob.append(0)
    view=len(doc["bufferViews"]);doc["bufferViews"].append({"buffer":0,"byteOffset":len(blob),"byteLength":a.nbytes,"target":target})
    blob.extend(a.tobytes());index=len(doc["accessors"]);info={"bufferView":view,"componentType":typ,"count":len(a),"type":shape}
    if shape=="VEC3" and typ==5126:info.update(min=a.min(0).tolist(),max=a.max(0).tolist())
    doc["accessors"].append(info);return index
for name,k,q,f,mask in converted:
    a=acc(np.asarray(q,dtype="<f4"),5126,"VEC3",34962)
    b=acc(np.asarray(mask,dtype="<f4"),5126,"SCALAR",34962)
    wide=len(q)>65535
    i=acc(np.asarray(f.reshape(-1),dtype="<u4" if wide else "<u2"),5125 if wide else 5123,"SCALAR",34963)
    attrs={"POSITION":a,"_FAT":b}
    if name in regions:
        ix=acc(np.asarray(np.clip(cap,0,1)*255+.5,dtype="u1"),5121,"VEC4",34962);doc["accessors"][ix]["normalized"]=True;attrs["_CROWN"]=ix
        attrs["NORMAL"]=acc(np.asarray(shading,dtype="<f4"),5126,"VEC3",34962)
        packed=regions[name]
        ix=acc(np.asarray(packed*255+.5,dtype="u1"),5121,"VEC4",34962);doc["accessors"][ix]["normalized"]=True;attrs["_REGION"]=ix
    j=len(doc["meshes"]);doc["meshes"].append({"name":name,"extras":{"layer":k},"primitives":[{"attributes":attrs,"indices":i}]})
    doc["nodes"].append({"name":name,"mesh":j});doc["scenes"][0]["nodes"].append(j)
doc["buffers"]=[{"byteLength":len(blob)}]
while len(blob)%4:blob.append(0)
jj=json.dumps(doc,separators=(",",":"),ensure_ascii=False).encode()
jj+=b" "*((-len(jj))%4);glb=struct.pack("<4sII",b"glTF",2,28+len(jj)+len(blob))+struct.pack("<I4s",len(jj),b"JSON")+jj+struct.pack("<I4s",len(blob),b"BIN\0")+blob
manifest={"archive":"https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/partof_BP3D_4.0_obj_99.zip",
          "etag":'"3dc8c1d-6613cd08e6d51"',"crosswalkSHA256":hashlib.sha256((cache/"crosswalk.tsv").read_bytes()).hexdigest(),
          "members":list(used.values()),"derivedGlbSHA256":hashlib.sha256(glb).hexdigest(),"sceneUnits":"millimetres",
          "vertexCount":sum(len(p) for _,_,p,_,_ in converted),"triangles":sum(len(f) for _,_,_,f,_ in converted)}
(here/"atlas-members.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n")
(here/"cardiac-atlas.glb").write_bytes(glb)
(here/"geometry.field").write_bytes(packgeometry(glb))
(here/"outlet-audit.json").write_text(json.dumps({"glbSha256":manifest["derivedGlbSHA256"],
    "method":"On the final indexed shell: +Z ray triangle parity at each transformed source-derived lumen center and four half-radius quadrants. Counts sample local void, not anatomical throughput or continuous patency.",
    "outlets":auditoutlets(outletWalls,positions,converted[-1][2],converted[-1][3])},indent=2)+"\n")
print("Derived GLB:",len(glb),"bytes",manifest["derivedGlbSHA256"],"meshes",len(meshes),"triangles",manifest["triangles"])
