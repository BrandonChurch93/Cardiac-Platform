"""Reversible per-accessor byte transposition for the browser's local GLB.
The authoritative, ordinary GLB is retained for audit tools and re-raycasting."""
import struct,json,zlib
from pathlib import Path
import numpy as np
def pack(b):
    jl=struct.unpack_from('<I',b,12)[0];doc=json.loads(b[20:20+jl]);start=28+jl
    buf=bytearray(b);ops=bytearray()
    for a in doc['accessors']:
        view=doc['bufferViews'][a['bufferView']];off=start+view['byteOffset'];size=view['byteLength']
        width=size//a['count'];raw=bytes(buf[off:off+size]);v=np.frombuffer(raw,'u1').reshape(-1,width)
        delta=np.concatenate([v[:1],np.diff(v,axis=0)])
        forms=[raw,v.T.tobytes(),delta.T.tobytes()]
        mode=min(range(len(forms)),key=lambda i:len(zlib.compress(forms[i],2)));ops.append(mode)
        buf[off:off+size]=forms[mode]
    return b'BPG1'+struct.pack('<I',len(ops))+ops+zlib.compress(buf,9)
if __name__=='__main__':
    home=Path(__file__).resolve().parents[1]
    (home/'geometry.field').write_bytes(pack((home/'cardiac-atlas.glb').read_bytes()))
