"""Verify DBCLS heart-only OBJ entries in memory, without downloading the entire ZIP.

python3 work/p0-anatomy-range.py                 # metadata, one sample
python3 work/p0-anatomy-range.py --verify-all    # in-memory proof for bounded core set
python3 work/p0-anatomy-range.py --verify-heart  # heart, ascending aorta, arch, trunk only
"""
import concurrent.futures
import hashlib
import io
import os
import re
import struct
import sys
import urllib.request
import zipfile
import zlib

BASE = "https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/"
URL = BASE + "partof_BP3D_4.0_obj_99.zip"
MAP = BASE + "partof_element_parts.txt"
HEART = (7088, 7096, 7097, 7098, 7101, 9457, 9531, 9535, 9558, 7216, 9473,
         3736, 3768, 8612, 11359, 9465, 9291, 9466)
CORE = {9457, 9531, 9535, 9558, 3736, 3768, 8612, 11359, 9465, 9291, 9466}
with urllib.request.urlopen(urllib.request.Request(URL, method="HEAD"),timeout=15) as res:
    size=int(res.headers["Content-Length"])
    etag=res.headers["ETag"]
    print("remote", URL, size, etag, res.headers.get("Last-Modified"))

def rng(start,end):
    if not (0 <= start <= end < size and end-start+1 <= 2_000_000):
        raise ValueError(f"unbounded request: {start}, {end}")
    req=urllib.request.Request(URL, headers={"Range":f"bytes={start}-{end}",
        "If-Match":etag,"Accept-Encoding":"identity"})
    with urllib.request.urlopen(req,timeout=30) as res:
        if res.status != 206 or res.headers.get("Content-Range") != f"bytes {start}-{end}/{size}" or res.headers["ETag"]!=etag:
            raise RuntimeError("archive changed or server did not honor exact Range; refusing full response")
        buf=res.read(end-start+2)
    if len(buf)!=end-start+1: raise RuntimeError("incorrect read length")
    return buf

# Fetch ZIP footer and central directory only. This archive is not ZIP64.
end=rng(size-22,size-1)
if end[:4]!=b"PK\x05\x06" or end[-2:]!=b"\x00\x00": raise RuntimeError("unrecognized zip footer")
cdlen,offset=struct.unpack_from("<II",end,12)
table=rng(offset,offset+cdlen-1)
# Overlay the central directory in a metadata-only ZIP. zipfile interprets offsets
# as relative to this buffer; restore the real header offset on each ZipInfo.
with zipfile.ZipFile(io.BytesIO(table+end)) as index:
    infos={os.path.basename(i.filename)[:-4]:i for i in index.infolist() if i.filename.endswith(".obj")}
for i in infos.values(): i.header_offset += offset
with urllib.request.urlopen(MAP,timeout=15) as res: mapping=res.read(850001)
if len(mapping)>850000: raise RuntimeError("map unexpectedly large")
print("metadata","index",len(table)+len(end),"map",len(mapping),"map-sha256",hashlib.sha256(mapping).hexdigest())
entries={}
for row in mapping.decode().splitlines():
    fields=row.split("\t")
    if len(fields)!=3 or not re.fullmatch(r"FMA[0-9]+",fields[0]): continue
    key=int(fields[0][3:])
    if key in HEART:
        label,ids=entries.setdefault(key,(fields[1],set()))
        ids.add(fields[2])
def totals(ids):
    return len(ids),sum(infos[i].compress_size for i in ids),sum(infos[i].file_size for i in ids)
for key in HEART:
    label,ids=entries[key]
    print("FMA"+str(key),label,*totals(ids),",".join(sorted(ids)) if len(ids)<15 else "list: see element map")
core_ids=set().union(*(entries[k][1] for k in CORE))
all_ids=set().union(*(entries[k][1] for k in HEART))
print("unique-core", *totals(core_ids), "unique-entire-heart-and-outflow",*totals(all_ids))

def fetch_obj(code):
    i=infos[code]
    if i.file_size > 5_000_000 or not re.fullmatch(r"FJ\d+M?",code) or i.compress_type!=8:
        raise RuntimeError("not a supported bounded mesh")
    pos=i.header_offset
    # Header + at most 4 KiB filename/extra metadata + compressed payload.
    # Do NOT read past the selected member: issue separate exact ranges.
    hdr=rng(pos,pos+29)
    if hdr[:4]!=b"PK\x03\x04": raise RuntimeError("bad local signature")
    n,m=struct.unpack_from("<HH",hdr,26)
    if n+m>4096: raise RuntimeError("unexpected ZIP header")
    name=rng(pos+30,pos+29+n+m)
    if name[:n].decode()!=i.filename: raise RuntimeError("member mismatch")
    start=pos+30+n+m
    compressed=rng(start,start+i.compress_size-1)
    obj=zlib.decompress(compressed,-15)
    if len(obj)!=i.file_size or zlib.crc32(obj)!=i.CRC: raise RuntimeError("CRC or length mismatch")
    lines=obj.splitlines()
    tags={l.split(maxsplit=1)[0].decode("ascii") for l in lines if l.strip()}
    return (code,i.filename,sorted(tags),len(obj),f"{i.CRC:08x}",hashlib.sha256(obj).hexdigest(),
            sum(x.startswith(b"v ") for x in lines),sum(x.startswith(b"f ") for x in lines),
            [x.decode("utf8","replace") for x in lines if x.startswith(b"#")][:7])
    # To work with cleared input later, put these exact checked bytes in your
    # private build workspace; this research script deliberately writes none.
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    to_read = (sorted(all_ids) if "--verify-heart" in sys.argv else
               sorted(core_ids) if "--verify-all" in sys.argv else ["FJ2438"])
    for row in pool.map(fetch_obj, to_read):
        print("sample",*row)
