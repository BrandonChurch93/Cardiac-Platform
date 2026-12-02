"""Independent numeric witness for four frozen atlas-plane intersections. No pixels."""
import hashlib
import json
import math
import struct
from pathlib import Path

root = Path(__file__).resolve().parents[2]
raw = (root / "src/world/heart/cardiac-atlas.glb").read_bytes()
assert hashlib.sha256(raw).hexdigest() == "923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc"
json_length, = struct.unpack_from("<I", raw, 12)
d = json.loads(raw[20:20+json_length])
binary = memoryview(raw)[28+json_length:]

def accessor(index):
    a = d["accessors"][index]
    v = d["bufferViews"][a["bufferView"]]
    assert "byteStride" not in v
    tag = {5123:"H", 5125:"I", 5126:"f"}[a["componentType"]]
    cols = {"SCALAR":1, "VEC3":3}[a["type"]]
    fmt = "<" + str(cols) + tag
    start = v.get("byteOffset", 0) + a.get("byteOffset", 0)
    return list(struct.iter_unpack(fmt, binary[start:start+a["count"]*struct.calcsize(fmt)]))

meshes={}
for m in d["meshes"]:
    p=m["primitives"][0]
    if m["name"] in ("LV","RV","Fused epicardium and outflow walls"):
        meshes[m["name"]]=(accessor(p["attributes"]["POSITION"]),accessor(p["indices"]))
outer="Fused epicardium and outflow walls"
ys=[v[1] for v in meshes[outer][0]]
lo,hi=min(ys),max(ys)

def fnv(coords):
    h=2166136261
    for v in coords:
        h=((h ^ math.floor(v*1000+.5))*16777619)&0xffffffff
    return f"{h:08x}"

result=[]
for code,idx,name,dx,dz in [
    ("A",97,"LV",-2.5,0),("B",142,outer,0,2),
    ("C",177,"RV",2,-1),("D",212,outer,-1,-2)
]:
    # Mesh-index order and edge winding are significant to the canonical receipt.
    plane=lo+(idx-.5)*(hi-lo)/320; xyz,indices=meshes[name]; crossings=[]
    for t in range(0,len(indices),3):
        vs=[xyz[indices[t+k][0]] for k in range(3)]
        cuts=[]
        for a,b in zip(vs,vs[1:]+[vs[0]]):
            if (a[1]<=plane)==(b[1]<=plane):continue
            u=(plane-a[1])/(b[1]-a[1])
            cuts.extend((a[0]+u*(b[0]-a[0]),a[2]+u*(b[2]-a[2])))
        if len(cuts)==4:crossings.extend(cuts)
    result.append(dict(id=code,slice=idx,mesh=name,segments=len(crossings)//4,
                       hash=fnv(crossings),proposalHash=fnv(v+(dx,dz)[i%2] for i,v in enumerate(crossings))))
print(json.dumps(result,indent=2))
