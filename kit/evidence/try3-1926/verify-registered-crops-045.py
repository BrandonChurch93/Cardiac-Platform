"""Verify Status 045's eight unmarked native picture slots; no rendering.

Usage: python verify-registered-crops-045.py R4F ORIGINAL_P1 P1_RECEIPT
       STATUS_044_ORIGINALS_ZIP THREE_SITES_PLATE GROOVE_PLATE GROOVE_RECIPE
       THREE_SITES_WITNESSES
Output is JSON. File digests identify the controls, decoded RGBA identifies crop
equality after lossless repackaging. R4-F x/y is not a product-camera address.
"""
import hashlib
import io
import json
import sys
import zipfile
from pathlib import Path

from PIL import Image


def digest(b):
    return hashlib.sha256(b).hexdigest()


def source(b, sha):
    if digest(b) != sha:
        raise ValueError(f"Wrong source; expected {sha}")
    return Image.open(io.BytesIO(b)).convert("RGBA")


def compare(original, product, a, b):
    left = original.crop(a)
    right = product.crop(b)
    if left.size != right.size or left.tobytes() != right.tobytes():
        raise ValueError(f"Native pixels differ: {a} versus {b}")
    return {"sourceXYXY": a, "plateXYXY": b, "rgba": digest(left.tobytes())}


def require(ok, msg):
    if not ok:
        raise ValueError(msg)


if len(sys.argv) != 9:
    raise SystemExit(__doc__)
photo, p1, graphics, pack, stationary, groove, recipe, evidence = map(Path, sys.argv[1:])
photo_sha = "076f5980a0ac13289148c25ab87590e65328e1ce4540010a31c8139ed94c1063"
color_sha = "ce97b9868433a6f5906e9ee561cada4cb21011e783c44c1429cd99a589c45b98"
ib = [source(photo.read_bytes(), photo_sha), source(p1.read_bytes(), color_sha)]
g = json.loads(graphics.read_bytes())
require(g["pngSHA"] == color_sha and g["geometrySHA"].startswith("af81f842"), "Wrong P1")
require(digest(graphics.read_bytes()).startswith("c0805e6e"), "Wrong original-camera capture")
st = Image.open(stationary).convert("RGBA")
require(st.size == (732, 737), "Wrong stationary plate size")
sites = json.loads(evidence.read_bytes())["witnesses"]
found = []
for q in sites:
    require(q["N1toP1SameParentVisible"] is True, "No matched physical site")
    require(q["d819TotalAtSourceMm"] == 0 and not q["d819OriginalParentReplacedHere"], "Changed original")
    require(list(ib[0].getpixel(tuple(q["R4F"]))[:3]) == q["rgb"], "Wrong source pixel")
    found.append([q["R4F"], q["N1toP1ContinuousXYCorner"], q["N1cameraNativeFace"], q["oldM0Film"]])
clean = [compare(ib[0], st, (425, 825, 765, 1025), (18, 118, 358, 318)),
         compare(ib[1], st, (385, 792, 725, 992), (374, 118, 714, 318))]
rec = json.loads(recipe.read_bytes())
order = rec["source_order"]
require(len(order) == 3 and order[0]["png_sha256"] == photo_sha, "Wrong groove controls")
with zipfile.ZipFile(pack) as z:
    refs = [ib[0]]
    for i, folder in enumerate(("FULL-264a", "BALANCED-08a50e32"), 1):
        require(digest(z.read(folder + "/receipt.json")) == order[i]["capture_receipt_sha256"], "Wrong capture")
        require(digest(z.read(folder + "/manifest.json")) == order[i]["manifest_sha256"], "Wrong manifest")
        refs.append(source(z.read(folder + "/single-surface-0.png"), order[i]["png_sha256"]))
gr = Image.open(groove).convert("RGBA")
slots = []
for entry in rec["slots"]:
    q = compare(refs[entry["source"]], gr, entry["source_xyxy"], entry["plate_xyxy"])
    require(q["rgba"] == entry["decoded_rgba_sha256"], "Slot differs from recipe")
    slots.append(q)
require(len(slots) == 6 and len(found) == 3, "Incomplete exhibit")
print(json.dumps({"scope": "Eight native, unannotated slots; two annotated overview pictures are not counted. "
                  "No inferred equality of photo and product x/y. No new geometry rendered.",
                  "approved": photo_sha, "originalP1": color_sha, "registeredSites": found,
                  "stationaryCropSlots": clean, "grooveSlots": slots}, indent=2))
