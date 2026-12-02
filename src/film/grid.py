"""Phase 1 only: translate the planning shares to beats, never to soundtrack claims."""
import hashlib
import json
from fractions import Fraction as Q
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CONFIG = json.loads((ROOT / "config/showcase.json").read_text())
LABEL = "Silent default-grid rough cut"

# Round and board code, never a contact sheet or a vendor sample. Refs stay in place.
PLATES = {
    "S2": (6, "S-2"), "S3": (6, "S-3"), "ENTER": (7, "M8-1"),
    "CROSS": (7, "M8-3"), "CASES": (7, "M8-5"), "LIFT": (6, "M2-2"),
    "LAND": (6, "M2-4"), "FAN": (7, "M5-2"), "SLICE": (7, "M5-4"),
    "TWIN": (7, "M5-5"), "SCAR": (5, "FI-2"), "CHANNEL": (5, "FI-3"),
    "PLANE": (7, "M4-1"), "SECTION": (7, "M4-3"), "PEEL": (7, "M11-4"),
    "LOOP": (5, "PL-1"), "DRAW": (6, "M3-1"), "TEST": (6, "M3-3"),
    "STOP": (6, "M3-4"), "SPLIT": (6, "PL-4b"), "SAFETY": (5, "PL-5"),
    "SHEET": (7, "M6-2"), "FLY": (7, "M6-4"), "ROOM": (7, "M6-5"),
}

def sources():
    result = {}
    manifest = dict(line.split("  ", 1)[::-1] for line in
                    (ROOT / "references/approved/MANIFEST.sha256").read_text().splitlines())
    for key in CONFIG["keys"]:
        f = ROOT / key["file"]
        if not (f.is_file() and manifest.get(f.name) == key["sha256"]
                == hashlib.sha256(f.read_bytes()).hexdigest()):
            raise SystemExit("BLOCKED: the reference images are not approved.")
        result[key["id"]] = f
    for token, (rnd, code) in PLATES.items():
        files = list((ROOT / "references/drafts").glob(f"* - Round {rnd} {code} - *.png"))
        if len(files) != 1:
            raise SystemExit(f"Need exactly one local board: Round {rnd} {code}")
        result[token] = files[0]
    return result

def nearest(x):
    return (x + Q(1, 2)).__floor__()

def timeline():
    film = CONFIG["film"]
    fps = film["fps"]
    beat = Q(60 * fps, film["defaultGrid"]["bpm"])
    beats_bar = film["defaultGrid"]["beatsPerBar"]
    length = fps * film["length"]["planningSeconds"]
    if length / beat % beats_bar:
        raise ValueError("Planning body must end at a bar boundary.")
    start = 0
    total = Q(0)
    rows = []
    for code, shot in film["shots"].items():
        total += Q(str(shot["share"]))
        end = nearest(nearest(total * length / beat) * beat)
        if end - start < (film["minReadFrames"] if "moment" in shot else film["minShotFrames"]):
            raise ValueError(f"{code}: insufficient hold")
        rows.append(dict(id=code, name=shot["name"], first=start, out=end, moment=shot.get("moment")))
        start = end
    assert total == 1 and start == length and len(rows) <= film["maxShots"]
    assert [r["moment"] for r in rows if r["moment"]] == [m["n"] for m in CONFIG["cases"]["moments"]]
    by_id = {r["id"]:r for r in rows}
    fix = by_id["F-10"]
    stop = nearest(nearest((fix["first"] + (fix["out"] - fix["first"]) * Q(3,5))
                           / (beat * beats_bar)) * beat * beats_bar)
    marks = {"first-frame": 0, "landing": by_id["F-05"]["out"]-1, "wave-stops": stop,
             "last-frame": length-1}
    for lm in film["landmarks"]:
        r = by_id[lm["shot"]]
        assert r["first"] <= marks[lm["id"]] < r["out"]
    return dict(label=LABEL, source="default grid, not a supplied track", fps=fps,
                frames=length, beatsPerBar=beats_bar, bpm=film["defaultGrid"]["bpm"],
                landmarks=marks, shots=rows)

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--draft-patterns", action="store_true", help="Non-cone sparse-checkout include patterns.")
    if parser.parse_args().draft_patterns:
        for rnd, code in PLATES.values(): print(f"/references/drafts/* - Round {rnd} {code} - *.png")
    else:
        print(json.dumps(timeline(), indent=2))
