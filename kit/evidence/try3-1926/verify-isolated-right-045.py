"""Verify the right-only F19 diagnostic from actual PNG/receipt bytes, no draw.

python verify-isolated-right-045.py APPROVED_R4F FOUR_DRAW_ZIP OLD_044_ZIP PLATE RECIPE
The historic dark set is independently reconstructed using the original definition
(max RGB channel change > 6 and candidate Rec.709 luma < 80). This is not a
test of all dark pixels of the new image or of perceived realism.
"""
import hashlib
import io
import json
import sys
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image


def must(test, why):
    if not test:
        raise ValueError(why)


def sha(b):
    return hashlib.sha256(b).hexdigest()


def decoded(b):
    return Image.open(io.BytesIO(b)).convert("RGBA")


if len(sys.argv) != 6:
    raise SystemExit(__doc__)
photo, new_zip, old_zip, plate_file, recipe_file = map(Path, sys.argv[1:])
recipe = json.loads(recipe_file.read_bytes())
R = {sha(photo.read_bytes()): decoded(photo.read_bytes())}
Y = np.array([.2126, .7152, .0722])
answer = []
with zipfile.ZipFile(new_zip) as nz, zipfile.ZipFile(old_zip) as oz:
    def n(key):
        return nz.read("originals/" + key)

    def o(key):
        return oz.read("FULL-264a/" + key)

    for fn, key in [("receipt.json", "receipt_sha256"), ("manifest.json", "manifest_sha256"),
                    ("decision-receipt.json", "decision_receipt_sha256"),
                    ("all-160-native-reads.json", "actual_reads_sha256")]:
        must(sha(n(fn)) == recipe[key], "Input provenance: " + fn)
    for fn, key in [("manifest.json", "historical_264a_manifest_sha256"),
                    ("receipt.json", "historical_264a_receipt_sha256")]:
        must(sha(o(fn)) == recipe[key], "Historical control: " + fn)
    draws = json.loads(n("receipt.json"))["receipt"]
    must([(d["angle"], d["after"]) for d in draws] == [(0, False), (0, True), (32, False), (32, True)], "Draw order")
    for d in draws:
        must(d["sampleTime"] == 19 / 30 and set(d["linked"]) == {"shadow", "beauty"}
             and sha(n(d["fname"])) == d["sha256"], "Draw, frame or stage mismatch")
    all_samples = json.loads(n("all-160-native-reads.json"))
    must(len(all_samples) == 160, "Incomplete ray address ledger")
    for descriptor in recipe["views"]:
        view, angle = descriptor["view"], descriptor["angle"]
        bare, single = f"corrected-host-{angle}.png", f"single-surface-{angle}.png"
        must(n(bare) == o(bare), "Historical bare frame not byte-identical")
        input_bytes = [n(bare), o(single), n(single)]
        hashes = [sha(b) for b in input_bytes]
        must(hashes == descriptor["originals"], "Different input photos")
        for h, b in zip(hashes, input_bytes):
            R[h] = decoded(b)
        p = [np.asarray(R[h], dtype=np.uint8)[..., :3] for h in hashes]
        changed_old = np.max(abs(p[0].astype(np.int16) - p[1].astype(np.int16)), axis=2) > 6
        yy, xx = np.nonzero(changed_old)
        historic = {tuple(addr) for addr in np.c_[xx, yy][(p[1][yy, xx] @ Y) < 80].tolist()}
        samples = [v for v in all_samples if v["view"] == view]
        must(historic == {(v["x"], v["y"]) for v in samples} and len(historic) == len(samples),
             "The historical dark set or registered addresses differ")
        rows = []
        for sample in samples:
            rgb = [im[sample["y"], sample["x"]].tolist() for im in p]
            must(rgb == sample["bareOld264aRightOnlyRGB"], "RGB sample mismatch")
            rows.append(np.array(rgb) @ Y)
        rows = np.array(rows)
        ynew, xnew = np.nonzero((p[0] != p[2]).any(axis=2))
        reported = json.loads(n("decision-receipt.json"))["views"][view]
        bounds = [int(xnew.min()), int(ynew.min()), int(xnew.max()), int(ynew.max())]
        must(bounds == reported["changeBoundsInclusive"] and len(ynew) == reported["anyRGBChangedVsBare"],
             "New whole-image footprint differs")
        answer.append({"view": view, "freshBareMatchesEarlierPng": True, "oldAddresses": len(rows),
                       "newBrighter": int(sum(rows[:, 2] > rows[:, 1])),
                       "medianLumaBareOldNew": np.median(rows, axis=0).round(4).tolist(),
                       "newStillBelow80AtOldDarkSites": int(sum(rows[:, 2] < 80)),
                       "newStillAtLeast40BelowBareAtOldSites": int(sum(rows[:, 2] <= rows[:, 0] - 40)),
                       "allNewRGBChanges": len(ynew), "changedBoundsInclusive": bounds})
plate = Image.open(plate_file).convert("RGBA")
for slot in recipe["slots"]:
    b = R[slot["sha256"]].crop(slot["roi"]).tobytes()
    must(sha(b) == slot["rgba_sha256"] and plate.crop(slot["slot"]).tobytes() == b, "Crop mismatch")
must(len(recipe["slots"]) == 7, "Wrong number of native crops")
print(json.dumps({"scope": "Native RGB readback, not case or look approval. Earlier 264a candidate used a different "
                  "neutral shader hook; only fresh bare and right-only are a same-code controlled comparison.",
                  "frame": 19, "freshSerialDraws": len(draws), "views": answer,
                  "nativeUnalteredPlateSlots": 7, "fourPngArchive": sha(new_zip.read_bytes())}, indent=2))
