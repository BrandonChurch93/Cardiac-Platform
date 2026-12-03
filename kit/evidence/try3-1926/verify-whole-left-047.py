"""Verify the downloadable 047 native ZIP, approved front, exhibit and crop ledger."""
import hashlib
import io
import json
import sys
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image


def sha(b):
    return hashlib.sha256(b).hexdigest()


def check(condition, message):
    if not condition:
        raise ValueError(message)


archive, approved, exhibit, recipe = map(Path, sys.argv[1:])
j = json.loads(recipe.read_bytes())
raw = archive.read_bytes()
check(sha(raw) == "d0a5a672fce79913cd5af880091f7f3fd4c180f69a95cd217afb6986878a3f9d", "Archive")
src = {sha(approved.read_bytes()): Image.open(approved).convert("RGBA")}
check("076f5980a0ac13289148c25ab87590e65328e1ce4540010a31c8139ed94c1063" in src, "Reference")
out = {}
with zipfile.ZipFile(io.BytesIO(raw)) as z:
    report_bytes = z.read("43665-native-decision-1209/native-decision.json")
    d = json.loads(report_bytes)
    m = z.read("43665-original-left-1207/manifest.json")
    r = z.read("43665-native-1208/receipt.json")
    f = z.read("43665-native-decision-1209/projected-1715-native-face-corners.npz")
    for data, key, key2 in [(m, "manifest", "manifest_sha256"), (r, "receipt", "capture_sha256"),
                            (f, "footprints", "projection_sha256")]:
        check(sha(data) == d[key] == j[key2], key)
    check(sha(report_bytes) == j["decision_sha256"], "Decision")
    manifest, receipts = json.loads(m), json.loads(r)["receipt"]
    check(manifest["bundle"] == d["compiled"] and manifest["geometry"] == d["source"] == j["source"], "Source")
    check(len(receipts) == 4 and len(set(d["timesUTC"])) == 4 and d["timesUTC"] == sorted(d["timesUTC"]), "Serial")
    check(manifest["frame"] == 19 and manifest["angles"] == [0, 32] and manifest["tier"] == "full", "Tier/pose")
    with np.load(io.BytesIO(f), allow_pickle=False) as corners:
        check(len(np.unique(corners["nativeParent"])) == 1715, "Physical rows")
        for i, label in enumerate(["P1", "plus32"]):
            c, n = receipts[2*i:2*i+2]
            check((c["after"], n["after"]) == (False, True) and c["pose"] == n["pose"], "Paired matrices")
            check(all(t["angle"] == 32*i and t["sampleTime"] == 19/30 and t["linked"] == ["shadow", "beauty"]
                      and t["pass"] == ["beauty0", "beauty1", "shadow0", "shadow1"] for t in (c, n)), "Pass order")
            view, images = d["views"][label], []
            for entry, attr in [(c, "bareSHA"), (n, "studySHA")]:
                b = z.read("43665-native-1208/" + entry["fname"])
                check(sha(b) == entry["sha256"] == view[attr], "Native SHA")
                im = Image.open(io.BytesIO(b)).convert("RGBA")
                check(im.size == (1666, 2182), "Native dimensions")
                src[sha(b)] = im
                images.append(np.asarray(im))
            u, v = images
            dif = (u != v).any(2)
            pts = np.concatenate([corners[label+k+"XYedges"].reshape(-1, 2) for k in ("Bare", "Study")])
            lo, hi = np.floor(pts.min(0)).astype(int), np.ceil(pts.max(0)).astype(int)
            rr = [*lo.tolist(), *(hi-lo).tolist()]
            x, y = lo
            x1, y1 = hi
            check(rr == view["physicalUnionWindowXYWH"] and int(dif.sum()) == view["changedRGBA"]
                  == int(dif[y:y1, x:x1].sum()), "Projected window")
            check(np.array_equal(u[:, :, 0] >= 46, v[:, :, 0] >= 46), "Silhouette")
            luma = np.abs((v[dif, :3].astype(float) - u[dif, :3]) @ np.array([.2126, .7152, .0722]))
            median = float(np.median(luma))
            check(abs(median-view["changedPixelAbsoluteLumaDeltaP50P90P99"][0]) < 1e-10, "Luma")
            out[label] = {"pixels": int(dif.sum()), "physicalWindow": rr, "medianAbsLumaChange": round(median, 6)}
sheet = Image.open(exhibit).convert("RGBA")
check(sheet.size == (962, 1251) and sha(sheet.tobytes()) ==
      "0f10af4c5d96ae859fc76913ebe136b66638e6057a328b90360c74be96657a69", "Delivered raster")
for slot in j["slots"]:
    b = src[slot["source_sha256"]].crop(slot["roi"]).tobytes()
    check(b == sheet.crop(slot["slot"]).tobytes() and sha(b) == slot["rgba_sha256"], "Native crop")
check(len(j["slots"]) == 5 and len(j["registered_six"]) == 6, "Exhibit coverage")
print(json.dumps({"scope": "Full-only F19 native diagnostic, not formal selection.",
                  "archive": sha(raw), "views": out, "fiveExactCrops": True}, indent=2))
