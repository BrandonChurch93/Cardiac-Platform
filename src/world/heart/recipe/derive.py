"""Rebuild the registered, closed demo specimen. Offline only; see RECIPE.md."""
from pathlib import Path
import base64, json, hashlib, struct, re
import numpy as np
from scipy.spatial import ConvexHull, cKDTree
from scipy.ndimage import gaussian_filter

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
def fatfield(p):
    d=grooves.query(p)[0];da=arteries.query(p)[0]
    x,y,z=p.T
    n=np.sin(x*.31+1.4*np.sin(y*.19))*.77+np.sin(.49*y+.24*z+np.sin(x*.12))*.52+np.sin(.65*z-.28*x)*.28
    bed=sm((10.4+1.5*n-d)/7.4)*.85+sm((4.8+.8*n-da)/4.3)*.33
    return np.clip(bed*(.81+.17*n),0,1),n
dirs,faces=ringgrid(168,112)
p0=center+rad(dirs)[:,None]*dirs
fat,noise=fatfield(p0)
distance=grooves.query(p0)[0]
offset=(.35+.95*fat+.54*noise*fat-1.6*np.exp(-distance**2/13))
outer=p0+offset[:,None]*dirs
meshes=[]
def add(name,kind,p,f,fat=None):
    # Canonical outward winding; single-shell volume metrics also catch reversed exports.
    vol=np.sum(np.einsum("ij,ij->i",p[f[:,0]],np.cross(p[f[:,1]],p[f[:,2]])))/6
    if vol<0:f=f[:,::-1]
    meshes.append((name,kind,p,f,np.zeros(len(p)) if fat is None else fat))
add("Epicardial mantle","muscle",outer,faces,fat)
for n,tag in [(2422,"LV"),(2423,"RV"),(2424,"RA"),(2425,"LA")]:
    v,f=raw[n];add(tag,"cavity",transfer(v),f)
for n in (2438,2439):
    v,f=raw[n];p=transfer(v);d=grooves.query(p)[0]
    add(used[n]["name"],"atrium",p,f,sm((4-d)/4)*.5)

# Re-register the index's real tapered trees against the new outer surface.
# Preserve local thickness by subtracting a neighbourhood estimate of the
# centerline's radial offset, rather than flattening every vertex to a surface.
for n,(p,f) in vessels.items():
    dist=np.linalg.norm(p-center,axis=1);delta=rad(norm(p-center))-dist
    tree=cKDTree(p);near=tree.query(p,k=min(40,len(p)),distance_upper_bound=4.5)[1]
    nn=np.where(near<len(p),near,len(p));avg=np.nanmedian(np.append(delta,np.nan)[nn],axis=1)
    fade=1-sm((p[:,1]-10)/13)
    v=p+norm(p-center)*(fade*(avg+0.60))[:,None]
    kind="vein" if "vein" in used[n]["name"].lower() else "artery"
    add(f"FJ{n} "+used[n]["name"],kind,v,f)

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
    theta=np.arange(sides)*2*np.pi/sides
    for j in range(steps*2):
        inner=j>=steps;i=j if not inner else 2*steps-j-1
        z,c,r=rings[i];u=i/(steps-1)
        rr=r-(1.4+.22*np.cos(theta*3))*(1 if inner else 0)
        # A nonplanar, slightly rolled lip with subtle axial creases.
        rr=rr+.24*np.sin(3*theta+u*2)+.55*np.exp(-((1-u)/.055)**2)
        zz=z+u**3*(1.1*np.sin(theta-.4)+.48*np.cos(theta*3))
        pieces.extend(np.stack([c[0]+rr*np.cos(theta),c[1]+rr*np.sin(theta),zz],axis=1))
    for j in range(steps*2):
        for i in range(sides):
            a=j*sides+i;b=j*sides+(i+1)%sides;c=((j+1)%(steps*2))*sides+i;d=((j+1)%(steps*2))*sides+(i+1)%sides
            quads.extend(((a,b,c),(b,d,c)))
    add(tag,"outflow",transfer(np.array(pieces)),np.array(quads))
stump(3413,"Ascending aortic stump",1246.5,1280.35)
stump(2966,"Pulmonary stump",1260.5,1280)

# Sealed lumen meshes are retained but are not rendered as opaque outer tissue.
visible=np.concatenate([p for _,k,p,_,_ in meshes if k!="cavity"])
bmin=visible.min(0);bmax=visible.max(0);mid=(bmin+bmax)/2;scale=120/(bmax[1]-bmin[1])
doc={"asset":{"version":"2.0","generator":"Cardiac Platform / atlas derivative, recipe/derive.py",
              "copyright":"BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International"},
     "scene":0,"scenes":[{"nodes":[]}],"nodes":[],"meshes":[],"buffers":[],"bufferViews":[],"accessors":[]}
blob=bytearray()
def acc(a,typ,shape,target):
    while len(blob)%4:blob.append(0)
    view=len(doc["bufferViews"]);doc["bufferViews"].append({"buffer":0,"byteOffset":len(blob),"byteLength":a.nbytes,"target":target})
    blob.extend(a.tobytes());index=len(doc["accessors"]);info={"bufferView":view,"componentType":typ,"count":len(a),"type":shape}
    if shape=="VEC3":info.update(min=a.min(0).tolist(),max=a.max(0).tolist())
    doc["accessors"].append(info);return index
for name,k,p,f,mask in meshes:
    a=acc(np.asarray((p-mid)*scale,dtype="<f4"),5126,"VEC3",34962)
    b=acc(np.asarray(mask,dtype="<f4"),5126,"SCALAR",34962)
    i=acc(np.asarray(f.reshape(-1),dtype="<u2"),5123,"SCALAR",34963)
    j=len(doc["meshes"]);doc["meshes"].append({"name":name,"extras":{"layer":k},"primitives":[{"attributes":{"POSITION":a,"_FAT":b},"indices":i}]})
    doc["nodes"].append({"name":name,"mesh":j});doc["scenes"][0]["nodes"].append(j)
doc["buffers"]=[{"byteLength":len(blob)}]
while len(blob)%4:blob.append(0)
jj=json.dumps(doc,separators=(",",":"),ensure_ascii=False).encode()
jj+=b" "*((-len(jj))%4);glb=struct.pack("<4sII",b"glTF",2,28+len(jj)+len(blob))+struct.pack("<I4s",len(jj),b"JSON")+jj+struct.pack("<I4s",len(blob),b"BIN\0")+blob
manifest={"archive":"https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/partof_BP3D_4.0_obj_99.zip",
          "etag":'"3dc8c1d-6613cd08e6d51"',"crosswalkSHA256":hashlib.sha256((cache/"crosswalk.tsv").read_bytes()).hexdigest(),
          "members":list(used.values()),"derivedGlbSHA256":hashlib.sha256(glb).hexdigest(),"sceneUnits":"millimetres",
          "vertexCount":sum(len(p) for _,_,p,_,_ in meshes),"triangles":sum(len(f) for _,_,_,f,_ in meshes)}
(here/"atlas-members.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n")
(here/"cardiac-atlas.glb").write_bytes(glb)
print("Derived GLB:",len(glb),"bytes",manifest["derivedGlbSHA256"],"meshes",len(meshes),"triangles",manifest["triangles"])
