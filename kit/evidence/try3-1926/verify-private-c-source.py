"""Replay the one approved private C packet on the original packed bank in RAM.

Arguments: original exterior NPZ, packed/native row map, predeclared B/C scope
NPZ, candidate NPZ, and candidate receipt. Prints measurements; writes no mesh.
"""
import hashlib
import json
import sys
from pathlib import Path

import numpy as np


def digest(value):
    return hashlib.sha256(value).hexdigest()


def same(a, b):
    return a.dtype == b.dtype and a.shape == b.shape and a.tobytes() == b.tobytes()


def require(test, message):
    if not test:
        raise ValueError(message)


rest, rowmap, scope, candidate, receipt = map(Path, sys.argv[1:])
j = json.loads(receipt.read_bytes())
packet_sha = digest(candidate.read_bytes())
require(packet_sha == j["packetSHA"] == "550cdc50a4c788dad5e5b18c67fb2add77458ed6e8dbf329c1e2b684f0562622",
        "Not the commissioned one-candidate packet")
with (np.load(rest, allow_pickle=False) as base, np.load(rowmap, allow_pickle=False) as rows,
      np.load(scope, allow_pickle=False) as s, np.load(candidate, allow_pickle=False) as c):
    p, n, faces = base["upperP"], base["upperN"], base["upperI"]
    require([digest(a.tobytes()) for a in (p, n)] == j["originalUpperPackedPN"]
            and digest(faces.tobytes()) == j["untouchedPackedUpperIndexSHA"], "Original bank mismatch")
    edit, rim = c["upperPackedRow"], c["upperPackedRimRow"]
    native, native_face = rows["upperNative"], rows["upperFaces"]
    require(len(set(edit)) == 20 and len(set(rim)) == 37 and not (set(edit) & set(rim)), "Scope counts")
    require(np.array_equal(native[edit], c["nativeInteriorRow"])
            and np.array_equal(native[rim], c["oldNativeRimRow"])
            and set(native[edit]) == set(s["C_interiorNativeRow"])
            and set(native[rim]) == set(s["C_perimeterNativeRow"]), "Predeclared native scope differs")
    require(not (set(native[np.r_[edit, rim]]) & set(s["B_originalOrderedNativeTriplet"].ravel())),
            "C touches B")
    require(same(p[edit], c["oldPositionMm"]) and same(n[edit], c["oldNormal"])
            and same(p[rim], c["lockedRimPositionMm"]) and same(n[rim], c["lockedRimNormal"]),
            "Packet does not bind to immutable source bytes")
    loc = c["upperLocalC79"]
    original = dict(zip(s["C_nativeFace"].tolist(), s["C_originalOrderedNativeTriplet"]))
    require(len(original) == len(set(loc)) == 79
            and set(native_face[loc]) == set(original)
            and all(np.array_equal(native[faces[k]], original[native_face[k]]) for k in loc),
            "Original face or winding certificate differs")
    p2, n2 = p.copy(), n.copy()
    p2[edit], n2[edit] = c["newPositionMm"], c["newNormal"]
    require(np.isfinite(p2[edit]).all() and np.isfinite(n2[edit]).all(), "Nonfinite change")
    pn_sha = [digest(a.tobytes()) for a in (p2, n2)]
    require(pn_sha == j["newUpperPackedPN"] and same(p2[rim], p[rim]) and same(n2[rim], n[rim]),
            "Altered bank or locked rim differs")
    changed = np.flatnonzero(np.any(np.isin(faces, edit), axis=1))
    require(len(changed) == 72 and set(changed) <= set(loc)
            and set(native_face[changed]) == set(c["changedGeometryNativeFace"]), "Unexpected affected face")
    f = faces[changed]
    cross = lambda x: np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0])
    a, b = cross(p[f].astype("f8")), cross(p2[f].astype("f8"))
    la, lb = np.linalg.norm(a, axis=1), np.linalg.norm(b, axis=1)
    require((la > 0).all() and (lb > 0).all(), "Collapsed face")
    dots = np.sum(a * b, axis=1) / (la * lb)
    delta = p2[edit].astype("f8") - p[edit].astype("f8")
    rise = np.linalg.norm(delta, axis=1)
    require(np.all(np.sum(delta*n[edit], axis=1) > 0), "Non-outward displacement")
    require(np.allclose(rise[[rise.argmin(), rise.argmax()]], j["actualLiftMmRange"], atol=1e-8, rtol=0)
            and abs(dots.min() - j["minOldNewFaceNormalDot"]) < 1e-8, "Unexpected source measurement")
    print(json.dumps({
        "scope": "Independent static reconstruction on original packed rows, not a pose, ray, visual or film test.",
        "packetSHA256": packet_sha, "packedUpperSHA256After": pn_sha, "candidateFaces": len(loc),
        "changedPositionRows": int(np.count_nonzero(np.any(p.view("u4") != p2.view("u4"), axis=1))),
        "changedAuthoredNormalRows": int(np.count_nonzero(np.any(n.view("u4") != n2.view("u4"), axis=1))),
        "lockedRimRowsBitExact": len(rim), "interiorOrRimRowsSharedWithB": 0,
        "observedAffectedTriangles": len(changed), "positiveOutwardDisplacementsMmMinMax": [rise.min(), rise.max()],
        "peakNativeRow": int(native[edit[rise.argmax()]]), "minimumAreaRatio": (lb / la).min(),
        "largestBeforeAfterFaceNormalTurnDeg": float(np.degrees(np.arccos(np.clip(dots.min(), -1, 1)))),
    }, indent=2))
