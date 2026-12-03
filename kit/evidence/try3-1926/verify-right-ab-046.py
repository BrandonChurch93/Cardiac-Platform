"""Reopen the original A/B archive, approved front, exhibit and crop recipe."""
import hashlib
import io
import json
import sys
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image


def h(b):
    return hashlib.sha256(b).hexdigest()


def check(ok, why):
    if not ok:
        raise ValueError(why)


archive, approved, exhibit, recipe = map(Path, sys.argv[1:])
j = json.loads(recipe.read_bytes())
check(h(archive.read_bytes()) == "a69c88cb56ce53ffa2ba10ad410055137e78154960c132f8cb45a7ab2bb4acd0",
      "Archive differs")
# The delivered lossless PNG and the editorial PNG use different encodings.
# Pin the complete decoded canvas as well as both known file identities.
check(h(exhibit.read_bytes()) in (j["sha256"], "39290af5d2440bc0421a7de98c59454d6f335452bbd4e585fe48d06b51e99228"),
      "Unknown exhibit encoding")
with Image.open(exhibit) as original:
    check(original.size == (600, 706) and h(original.convert("RGBA").tobytes()) ==
          "dd0768eb9213792c1189b9fd94f67d8c8321a6e5eab217134c878301af193e0f",
          "Exhibit pixels differ")
sources = {}


def decode(data):
    im = Image.open(io.BytesIO(data)).convert("RGBA")
    check(im.size == (1666, 2182), "Not the original native canvas")
    sources[h(data)] = im
    return im


decode(approved.read_bytes())
out = {}
with zipfile.ZipFile(archive) as z:
    mr = [z.read(s) for s in ("try3-490e-only-neutral-1134/manifest.json", "ad09-right-only-sealed/manifest.json")]
    cr = [z.read(s) for s in ("try3-490e-right-native-1135/receipt.json", "ad09-native-1154/receipt.json")]
    check([h(v) for v in mr] == j["manifests"] and [h(v) for v in cr] == j["capture_receipts"], "Capture identity")
    m, q = list(map(json.loads, mr)), list(map(json.loads, cr))
    for k in ("bundle", "host", "rig", "rigs", "angles", "frame", "samples", "center", "azimuth", "elevation",
              "lightCenter", "control", "pose", "sideDisabled", "tier"):
        check(m[0][k] == m[1][k], f"Different {k}")
    check(m[1]["bundle"] == j["matching_compiled_bundle"], "Code mismatch")
    led = json.loads(z.read("ad09-checked-1154/all160.json"))
    claims = json.loads(z.read("ad09-checked-1154/delta.json"))["views"]
    for name, angle, k in (("P1", 0, 0), ("P2", 32, 2)):
        control, ac, bc = q[1]["receipt"][k], q[0]["receipt"][k + 1], q[1]["receipt"][k + 1]
        check(q[0]["receipt"][k]["sha256"] == control["sha256"], "Bare host bytes changed")
        for r in (q[0]["receipt"][k], control, ac, bc):
            check(r["pose"] == control["pose"] and r["sampleTime"] == 19/30
                  and r["pass"] == ["beauty0", "beauty1", "shadow0", "shadow1"], "Unmatched draw")
        files = [("ad09-native-1154", control), ("try3-490e-right-native-1135", ac), ("ad09-native-1154", bc)]
        ims = []
        for folder, r in files:
            data = z.read(folder + "/" + r["fname"])
            check(h(data) == r["sha256"] and r["angle"] == angle, "Image identity/angle")
            ims.append(np.asarray(decode(data)))
        b, a, n = ims
        x, y, w, ht = claims[name]["cropXYWH"]
        counts = {}
        for rel, u, v in (("AvsBare", a, b), ("BvsBare", n, b), ("BvsA", n, a)):
            diff = (u != v).any(2)
            cnt = int(diff.sum())
            check(cnt == claims[name]["delta"][rel]["changedRGBA"] == diff[y:y+ht, x:x+w].sum(),
                  "Different count or changes outside crop")
            check(not (u[:, :, 3] != v[:, :, 3]).any(), "Alpha changed")
            # The entire changed set lies inside both hearts, above the neutral shader's hemisphere lower bound.
            check((u[:, :, 0][diff] >= 46).all() and (v[:, :, 0][diff] >= 46).all(), "Exterior changed")
            counts[rel] = cnt
        L = np.array([0.2126, 0.7152, 0.0722])
        values = []
        for row in (r for r in led if r["view"] == name):
            px, py = row["xy"]
            rgb = [v[py, px, :3].tolist() for v in ims]
            check(rgb == row["RGBbare_A_B"], "Actual native pixel differs")
            vals = np.asarray(rgb) @ L
            check(np.allclose(vals, row["lumaBare_A_B"], rtol=0, atol=1e-10), "Luma mismatch")
            values.append(vals)
        v = np.asarray(values)
        check(len(v) == (67 if name == "P1" else 93), "Incomplete old address list")
        out[name] = {"changedPixels": counts, "oldAddresses": len(v), "medianLumaBareAB": np.median(v, axis=0).tolist(),
                     "BBrighterEqualDarkerThanA": [int(f(v[:, 2], v[:, 1]).sum()) for f in (np.greater, np.equal, np.less)]}
sheet = Image.open(exhibit).convert("RGBA")
for slot in j["slots"]:
    raw = sources[slot["source_sha256"]].crop(slot["roi"])
    pasted = sheet.crop(slot["slot"])
    check(raw.size == pasted.size and raw.tobytes() == pasted.tobytes()
          and h(raw.tobytes()) == slot["rgba_sha256"], "Exhibit slot changed")
check(len(j["slots"]) == 5, "Incomplete exhibit")
print(json.dumps({"scope": "Two actual F19 acquisitions and five 1:1 original-pixel crops; no formal or visual pass.",
                  "archive": h(archive.read_bytes()), "code": j["matching_compiled_bundle"],
                  "allFiveNativeSlotsMatch": True, "views": out}, indent=2))
