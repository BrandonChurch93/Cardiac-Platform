"""Reproduce the F6 front framing screen, without fitting, warping or writing any image."""
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage


def original(path, expected):
    p = Path(path)
    if hashlib.sha256(p.read_bytes()).hexdigest() != expected:
        raise ValueError(f"{p.name}: wrong source bytes")
    with Image.open(p) as im:
        a = np.asarray(im.convert("RGB"), dtype=np.uint8)
    return a


def largest(a, t):
    mask = a.max(axis=2) > t
    labels, _ = ndimage.label(mask, structure=np.ones((3, 3), dtype=bool))
    counts = np.bincount(labels.ravel())
    counts[0] = 0
    return labels == int(counts.argmax())


def bounds(m):
    y, x = np.where(m)
    return [int(x.min()), int(y.min()), int(x.max())+1, int(y.max())+1]


guide_hash = "7a77e276340717cc2b2cdb044c4165644b2420a8bc2809c577ddde260bde3a67"
raw_hash = "7f583de27a80f2644df9e7d46f3e12d8c8e4ab51977ee6a2fbecedbee5b29b79"
guide = original(sys.argv[1], guide_hash)
raw = original(sys.argv[2], raw_hash)
h, w = guide.shape[:2]
rh, rw = raw.shape[:2]
scale = min(w/rw, h/rh)
tx, ty = (w-scale*rw)/2, (h-scale*rh)/2
sx = np.floor((np.arange(w)+.5-tx)/scale).astype(int)
sy = np.floor((np.arange(h)+.5-ty)/scale).astype(int)
valid = ((sy >= 0) & (sy < rh))[:, None] & ((sx >= 0) & (sx < rw))[None, :]
rows = []
for t in (8, 16, 24, 32):
    g = largest(guide, t)
    r = largest(raw, t)[np.clip(sy, 0, rh-1)[:, None], np.clip(sx, 0, rw-1)[None, :]] & valid
    inter, union = int((g & r).sum()), int((g | r).sum())
    rows.append({"maxRgbGreaterThan": t, "guideAreaPx": int(g.sum()),
                 "rawOnGuideAreaPx": int(r.sum()), "intersectionPx": inter,
                 "unionPx": union, "iou": round(inter/union, 9),
                 "guideBoundsXyxyExclusive": bounds(g),
                 "rawOnGuideBoundsXyxyExclusive": bounds(r)})
print(json.dumps({
    "scope": "Global framing screen only, not a local tissue registration, shape, measured 3D boundary distance or authorization to bind.",
    "guideSha256": guide_hash, "rawSha256": raw_hash,
    "guideWidthHeight": [w, h], "rawWidthHeight": [rw, rh],
    "transform": {"uniformScale": scale, "translateXyPx": [tx, ty],
                  "method": "Uniform full-canvas contain, centered; no parameters fit to the heart or the photograph. Nearest pixel-center samples; outside guide area remains invalid."},
    "mask": "Largest 8-connected component on max(R,G,B)>threshold for each source at its native resolution, no fill or smoothing.",
    "readings": rows}, indent=2))
