"""Rebuild six synthetic coronal plates from the project's attributed atlas, not patient scans."""
import gzip, json, struct
from pathlib import Path
import cv2
import numpy as np

root=Path(__file__).resolve().parents[1]
b=(root/'src/world/heart/cardiac-atlas.glb').read_bytes()
n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);start=28+n
def accessor(i):
    a=g['accessors'][i];v=g['bufferViews'][a['bufferView']]
    t={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
    d=3 if a['type']=='VEC3' else 1
    return np.frombuffer(b,dtype=t,count=a['count']*d,offset=start+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,d)
parts=[]
for m in g['meshes']:
    if m['extras']['layer'] not in ['muscle','cavity']:continue
    p=m['primitives'][0];pts=accessor(p['attributes']['POSITION'])
    parts.append((m['extras']['layer'],pts[accessor(p['indices']).reshape(-1,3)].copy()))
tiles=[];rng=np.random.default_rng(16)
for z in [-22,-15,-8,-1,6,13]:
    N=160;plate=np.full((N,N),16,np.uint8)
    for role,tri in sorted(parts,key=lambda p:p[0]!='muscle'):
        selected=tri[(tri[:,:,2].min(axis=1)<z)&(tri[:,:,2].max(axis=1)>z)]
        contours=np.zeros((N,N),np.uint8)
        for face in selected:
            pts=[]
            for i,j in [(0,1),(1,2),(2,0)]:
                a,bp=face[i],face[j]
                if (a[2]<z)!=(bp[2]<z):
                    q=a+(bp-a)*((z-a[2])/(bp[2]-a[2]));pts.append((round(80+q[0]*1.23),round(81-q[1]*1.23)))
            if len(pts)==2: cv2.line(contours,*pts,255,1)
        if not contours.any():continue
        outline,_=cv2.findContours(contours,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
        cv2.drawContours(plate,outline,-1,126 if role=='muscle' else 48,cv2.FILLED)
        cv2.drawContours(plate,outline,-1,203 if role=='muscle' else 168,1,cv2.LINE_AA)
    tissue=plate>30
    noise=rng.normal(0,7,(N,N))+cv2.resize(rng.normal(0,12,(14,14)),(N,N),interpolation=cv2.INTER_CUBIC)
    flesh=(plate==126);inside=cv2.distanceTransform(flesh.astype('uint8'),cv2.DIST_L2,5)
    # This is an illustrative atlas section, not measured CT intensity.
    # A finite wall reads differently from the chamber lumen or cut edge.
    signal=plate.astype('float32')+np.where(flesh,30*np.exp(-inside/3)-9*np.minimum(inside,8)/8,0)
    tiles.append(np.clip(signal+np.where(tissue,noise,noise*.12),0,255).astype('uint8'))
cv2.imwrite(str(root/'src/site/opening-study-plates.jpg'),np.hstack(tiles),[cv2.IMWRITE_JPEG_QUALITY,85])

# The anterior interventricular trunk and its seventeen registered branches.
# Same triangles as the credited atlas, not a procedural tree. Quantization
# to 1/256 mm keeps the small local specimen independent of full-detail load.
coords=[];indices=[];offset=0
for m in g['meshes']:
    if not (m['name'].startswith('FJ') and 2631<=int(m['name'][2:6])<=2648):continue
    p=m['primitives'][0];xyz=accessor(p['attributes']['POSITION'])
    coords.append((xyz*256).round().astype('<i2'));indices.append((accessor(p['indices']).astype('uint32')+offset).astype('<u2'))
    offset+=len(xyz)
ind=np.concatenate(indices)
data=struct.pack('<II',offset,len(ind))+np.concatenate(coords).tobytes()+ind.tobytes()
(root/'src/site/opening-study-artery.bin').write_bytes(gzip.compress(data,compresslevel=9,mtime=0))
