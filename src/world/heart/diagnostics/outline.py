"""Analysis only. Read two existing images; print counts; do not generate/update an asset."""
import hashlib,json,sys
from pathlib import Path
import numpy as np
from scipy import ndimage
from PIL import Image

def silhouette(file):
    a=np.asarray(Image.open(file).convert("RGB"),dtype=np.int16)
    m=(a.max(2)>24)&(a[:,:,0]-a[:,:,2]>5)
    labels,_=ndimage.label(m)
    counts=np.bincount(labels.flatten());counts[0]=0
    mass=ndimage.binary_fill_holes(labels==counts.argmax())
    ys,xs=np.where(mass)
    xmin,xmax=int(xs.min()),int(xs.max());ymin,ymax=int(ys.min()),int(ys.max())
    cut=mass[ymin:ymax+1,xmin:xmax+1]
    h=600;w=round(h*cut.shape[1]/cut.shape[0]);left=(700-w)//2
    assert 0<w<=700
    canvas=np.zeros((600,700),dtype=bool)
    canvas[:,left:left+w]=np.asarray(Image.fromarray(cut).resize((w,h),Image.Resampling.NEAREST))
    return canvas,{"sha256":hashlib.sha256(file.read_bytes()).hexdigest(),"bboxXYXYInclusive":[xmin,ymin,xmax,ymax],"widthOn600Canvas":w}
if __name__=="__main__":
    if len(sys.argv)!=3:raise SystemExit("outline.py <approved reference> <actual full-resolution quick frame>")
    (a,ref),(b,study)=(silhouette(Path(p)) for p in sys.argv[1:])
    i=int((a&b).sum());u=int((a|b).sum())
    print(json.dumps({"reference":ref,"study":study,"intersection":i,"union":u,"iou":i/u},indent=2))
