"""Verify offline F19 before/after controls, and build a reference-context plate.

Inputs are actual rendered PNG bytes or the approved photograph. This script
does not start a renderer, relight the images, or normalize either tier.
Usage: python verify-lower-fat-pictures.py <repo> <tier-exhibits> <full-four-view-dir> <output-dir>.
The exhibits folder contains the eight-original ZIP, native view plates and
crop receipt named below. The full view directory has side/ from Study 39.
"""
import hashlib
import io
import json
import sys
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

repo, inputs, earlier, out = map(Path, sys.argv[1:])
digest = lambda b: hashlib.sha256(b).hexdigest()
pil = lambda b: Image.open(io.BytesIO(b)).convert("RGBA")
rgb = lambda p: np.asarray(p, dtype="int16")[:, :, :3]
lum = lambda a: a[:, :, 0]*.2126 + a[:, :, 1]*.7152 + a[:, :, 2]*.0722
z = zipfile.ZipFile(inputs/"actual-tier-originals-and-capture-receipts.zip")
r = json.loads((inputs/"F19-264a-vs-08a5-native-receipt.json").read_text())
sheet_bytes = (inputs/Path(r["output"]).name).read_bytes()
sheet = pil(sheet_bytes)
# An attachment service may re-encode PNG or add metadata. The ZIP members
# must remain byte-identical; every displayed source slot must decode exactly.
crop_sheet_same_encoding = digest(sheet_bytes) == r["output_sha256"]
folders = {"full":"FULL-264a","balanced":"BALANCED-08a50e32"}
planes = {}
for entry in r["originals"]:
    tier, a, after = entry["tier"], entry["angle"], entry["after"]
    folder = folders[tier]+"/"
    b = z.read(folder+entry["name"])
    assert digest(b) == entry["sha256"]
    assert digest(z.read(folder+"manifest.json")) == entry["manifest_sha256"]
    assert digest(z.read(folder+"receipt.json")) == entry["receipt_sha256"]
    planes[tier,a,after] = pil(b)
    assert planes[tier,a,after].size == (1666,2182)
for s in r["slots"]:
    tier = "full" if s["tier"] == "264a5f30" else "balanced"
    b = planes[tier,s["view"],True].crop(s["roi"]).tobytes()
    assert digest(b) == s["slot_rgba_sha256"] and b == sheet.crop(s["slot"]).tobytes()
whole_slots = 0
for s in r["whole_heart"]:
    plate = Image.open(inputs/s["png"]).convert("RGBA")
    for source_tier, box in s["slots"]:
        tier = "full" if source_tier == "264a5f30" else "balanced"
        assert plate.crop(box).tobytes() == planes[tier,s["angle"],True].tobytes()
        whole_slots += 1
for a in (64,48):
    p = earlier/"side"
    for after, name in [(False,"corrected-host"),(True,"single-surface")]:
        planes["full",a,after] = Image.open(p/f"{name}-{a}.png").convert("RGBA")

report = {}
for tier,a in [("full",0),("full",32),("full",64),("full",48),("balanced",0),("balanced",32)]:
    old, new = [rgb(planes[tier,a,v]) for v in (False,True)]
    d = abs(new-old).max(axis=2)
    y = lum(new); yo = lum(old)
    hard = d>6
    dark = hard & (y<80)
    yx = np.column_stack(np.where(dark))
    darkxy = None if not dark.any() else list(map(int,(yx[:,1].min(),yx[:,0].min(),yx[:,1].max(),yx[:,0].max())))
    minp = None if not dark.any() else np.unravel_index(np.argmin(np.where(dark,y,1000)),y.shape)
    report[tier+" "+str(a)] = dict(diff=int((d>0).sum()),gt6=int(hard.sum()),afterBelow80=int(dark.sum()),darkBox=darkxy,
        darkestActual=None if minp is None else [int(minp[1]),int(minp[0]),round(float(y[minp]),4)],
        minOriginalOnDark=None if not dark.any() else round(float(yo[dark].min()),4))

photo = Image.open(next((repo/"references/approved").glob("*R4-F*.png"))).convert("RGB")
w,h=1178,622
page = Image.new("RGB",(w,h),"#f4f2ee")
draw = ImageDraw.Draw(page)
def font(size,bold=False):
    return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans"+("-Bold" if bold else "")+".ttf",size)
def label(x,y,t,size,color="#263238",bold=False):
    f=font(size,bold)
    box=draw.textbbox((x,y),t,font=f)
    assert box[0]>=0 and box[2]<w and box[1]>=0 and box[3]<h, (t,box)
    draw.text((x,y),t,font=f,fill=color)
label(24,16,"Where the lower fat is still missing",31,bold=True)
label(25,63,"Front at rest  /  Native crops. The photograph shows the tissue target, not a neutral-light exposure.",17)
cols=[24,415,806]; cropw,croph=348,180
labels=["Approved photograph: R4-F","Full-detail heart","Lighter heart"]
for x,t in zip(cols,labels): label(x,115,t,19,bold=True)
label(24,157,"LEFT MASS  /  Adjacent lobules in the photograph; isolated ridges in the studies.",15,"#514842",True)
label(24,384,"RIGHT EDGE  /  Where yellow tissue meets film; the neutral studies show a broken cluster.",15,"#514842",True)
plate_sources=[photo,planes["full",0,True],planes["balanced",0,True]]
slots = []
for (sx,sy), dy in [((390,859),187),((915,949),414)]:
    for col,(x,src) in enumerate(zip(cols,plate_sources)):
        box=(sx,sy,sx+cropw,sy+croph)
        patch=src.crop(box).convert("RGB")
        page.paste(patch,(x,dy))
        dest=(x,dy,x+cropw,dy+croph)
        slots.append(dict(source=labels[col],sourceBox=box,pageBox=dest,rawRGB=digest(patch.tobytes())))
label(24,600,"The two models use the same camera. Matching image windows do not make a photograph and a perspective render the same 3D surface.",14)
out.mkdir(parents=True,exist_ok=True)
target=out/"Cardiac Platform - Heart shape study 40 - Reference and both lower-fat models.png"
page.save(target)
reopened=Image.open(target).convert("RGB")
for s in slots: assert digest(reopened.crop(s["pageBox"]).tobytes())==s["rawRGB"]
print(json.dumps(dict(metrics=report,eightOriginalHashesAndTwoPairReceipts=True,editorCropPlateSameEncoding=crop_sheet_same_encoding,independentComparisonSlots=len(r["slots"]),wholeOriginalSlots=whole_slots,contextSlots=slots,contextFile=target.name,contextFileSHA256=digest(target.read_bytes())),indent=2))
