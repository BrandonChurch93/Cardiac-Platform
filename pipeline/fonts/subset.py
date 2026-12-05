"""Build the product's interface font from the pinned Inter Variable 4.1 file.

Usage, from the repo root:

    python3 pipeline/fonts/subset.py            # write public/fonts/ and manifest.json
    python3 pipeline/fonts/subset.py --check    # rebuild in memory, compare with what is committed

Needs Python 3 with fontTools and brotli (see README.md for the versions used).
Nothing here runs in the browser. The output is a MODIFIED font, so it carries a
new name and never the upstream file name.
"""
import hashlib
import io
import json
import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
SOURCE = HERE / "source" / "InterVariable.woff2"
LICENCE = HERE / "source" / "LICENSE.txt"
OUT_DIR = ROOT / "public" / "fonts"

# The pin. ASSETS.md, "Cleared source and font record".
COMMIT = "e3a3d4c57d5ecc01453a575621882a384c1995a3"
SOURCE_URL = f"https://raw.githubusercontent.com/rsms/inter/{COMMIT}/docs/font-files/InterVariable.woff2"
LICENCE_URL = f"https://raw.githubusercontent.com/rsms/inter/{COMMIT}/LICENSE.txt"
SOURCE_SHA256 = "693b77d4f32ee9b8bfc995589b5fad5e99adf2832738661f5402f9978429a8e3"
LICENCE_SHA256 = "262481e844521b326f5ecd053e59b98c8b2da78c8ee1bdbb6e8174305e54935a"

# The new name. "Inter" is a trademark of rsms (name ID 7 of the source), so a
# modified copy does not carry it as its family name.
FAMILY = "Cardiac Platform UI"
PS_NAME = "CardiacPlatformUI"
FONT_FILE = PS_NAME + "-Variable.woff2"
LICENCE_FILE = "OFL.txt"
NOTICE_FILE = "NOTICE.txt"

# Weights. The interface declares 420 to 650 (src/ui, src/app); the axis keeps
# 400 to 700 so the regular default and a plain bold both stay real outlines.
WGHT = (400, 700)

# Features kept. Those a browser turns on by itself, plus tabular figures (the
# "text" limit), plus the few a medical interface is likely to reach for.
FEATURES = ["calt", "ccmp", "locl", "kern", "mark", "mkmk",   # on by default
            "tnum",                                             # figures of equal width
            "case", "cpsp", "zero", "frac", "numr", "dnom", "sups", "subs"]

# Latin text the product uses. Fixed ranges, so the output does not change when a
# comment changes; the scan below only ever adds to them.
BASE = [
    (0x0020, 0x007E),  # Basic Latin
    (0x00A0, 0x00FF),  # Latin-1: no-break space, degree, plus-minus, micro, superscripts, multiply, accents
    (0x2009, 0x200A),  # thin and hair space
    (0x2010, 0x2015),  # hyphens and dashes
    (0x2018, 0x201E),  # quotation marks
    (0x2020, 0x2022),  # daggers, bullet
    (0x2026, 0x2026),  # ellipsis
    (0x202F, 0x2030),  # narrow no-break space, per mille
    (0x2032, 0x2033),  # prime, double prime
    (0x2039, 0x203A),  # single guillemets
    (0x2044, 0x2044),  # fraction slash
    (0x20AC, 0x20AC),  # euro
    (0x2122, 0x2122),  # trade mark
    (0x2190, 0x2193),  # arrows
    (0x2212, 0x2212),  # minus
    (0x221E, 0x221E),  # infinity
    (0x2248, 0x2248),  # almost equal
    (0x2260, 0x2260),  # not equal
    (0x2264, 0x2265),  # less or equal, greater or equal
    (0x03A9, 0x03A9),  # ohm as Greek capital omega
    (0x03BC, 0x03BC),  # Greek mu
    (0x0394, 0x0394),  # Greek capital delta
    (0x25B6, 0x25B7),  # right-pointing triangles
    (0x2713, 0x2713),  # check mark
]

# Every character in these must be in the font. JSON escapes are decoded.
SCAN = [ROOT / "config" / "showcase.json", *sorted((ROOT / "src" / "copy").rglob("*"))]


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def scanned() -> set[int]:
    found: set[int] = set()
    for path in SCAN:
        if not path.is_file():
            continue
        text = path.read_text("utf8")
        found |= {ord(c) for c in text}
        # \uXXXX escapes in JSON and in TypeScript strings.
        found |= {int(h, 16) for h in re.findall(r"\\u([0-9a-fA-F]{4})", text)}
        found |= {int(h, 16) for h in re.findall(r"\\u\{([0-9a-fA-F]{1,6})\}", text)}
    return {cp for cp in found if cp >= 0x20 and cp != 0x7F}


def tabular_digits(font: TTFont) -> list[str]:
    """The glyphs the tnum feature puts in place of 0 to 9."""
    gsub = font["GSUB"].table
    mapping: dict[str, str] = {}
    for record in gsub.FeatureList.FeatureRecord:
        if record.FeatureTag != "tnum":
            continue
        for index in record.Feature.LookupListIndex:
            for sub in gsub.LookupList.Lookup[index].SubTable:
                sub = getattr(sub, "ExtSubTable", sub)
                mapping.update(getattr(sub, "mapping", {}))
    cmap = font.getBestCmap()
    return [mapping[cmap[cp]] for cp in range(0x30, 0x3A)]


def build() -> tuple[bytes, dict]:
    source = SOURCE.read_bytes()
    licence = LICENCE.read_bytes()
    assert sha(source) == SOURCE_SHA256, "source font is not the pinned file: stop"
    assert sha(licence) == LICENCE_SHA256, "licence text is not the pinned file: stop"

    font = TTFont(io.BytesIO(source), recalcTimestamp=False)
    upstream_cmap = set(font.getBestCmap())
    upstream_glyphs = font["maxp"].numGlyphs

    wanted = {cp for lo, hi in BASE for cp in range(lo, hi + 1)}
    need = scanned()
    missing = sorted(need - upstream_cmap)
    assert not missing, "upstream Inter has no glyph for: " + " ".join(f"U+{cp:04X}" for cp in missing)
    wanted |= need
    absent_base = sorted(wanted - upstream_cmap)
    wanted &= upstream_cmap

    options = subset.Options()
    options.layout_features = FEATURES
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.notdef_outline = True
    options.glyph_names = False
    options.recalc_timestamp = False
    sub = subset.Subsetter(options=options)
    sub.populate(unicodes=sorted(wanted))
    sub.subset(font)

    # Glyphs and features first, then the weight range. The optical size axis is kept whole.
    font = instantiateVariableFont(font, {"wght": WGHT}, inplace=True)

    # Rename, and say inside the file what it is.
    version = "Version 4.001;git-9221beed3;subset for Cardiac Platform"
    description = ("Modified copy of Inter Variable 4.1 (rsms/inter commit " + COMMIT[:12] +
                   "): glyphs, features and weight range reduced by pipeline/fonts/subset.py. "
                   "Not the upstream font.")
    rename = {1: FAMILY, 3: "4.001;CardiacPlatform;" + PS_NAME + "-Regular", 4: FAMILY,
              5: version, 6: PS_NAME, 16: FAMILY, 25: PS_NAME}
    name = font["name"]
    for record in list(name.names):
        if record.nameID in rename:
            record.string = rename[record.nameID]
    name.setName(description, 10, 3, 1, 0x409)

    # Checks on what was made, before a byte is written.
    cmap = font.getBestCmap()
    assert set(cmap) == wanted
    axes = {a.axisTag: (a.minValue, a.defaultValue, a.maxValue) for a in font["fvar"].axes}
    assert axes["wght"] == (WGHT[0], 400, WGHT[1]), axes
    assert axes["opsz"] == (14, 14, 32), axes
    assert font["OS/2"].sCapHeight == 1490 and font["head"].unitsPerEm == 2048
    tab = tabular_digits(font)
    assert len(set(tab)) == 10
    widths = {}
    for opsz in (14, 32):
        for wght in sorted({WGHT[0], 420, 500, 650, WGHT[1]}):
            buffer = io.BytesIO()
            font.save(buffer)
            buffer.seek(0)
            fixed = instantiateVariableFont(TTFont(buffer), {"opsz": opsz, "wght": wght})
            advance = {fixed["hmtx"][fixed.getGlyphName(font.getGlyphID(g))][0] for g in tab}
            assert len(advance) == 1, f"tabular figures differ in width at opsz {opsz} wght {wght}"
            widths[f"opsz{opsz}-wght{wght}"] = advance.pop()

    font.flavor = "woff2"
    out = io.BytesIO()
    font.save(out)
    data = out.getvalue()

    manifest = {
        "about": "Written by pipeline/fonts/subset.py. The test in this folder reads it. Do not edit by hand.",
        "source": {"url": SOURCE_URL, "sha256": SOURCE_SHA256, "bytes": len(source),
                   "glyphs": upstream_glyphs, "characters": len(upstream_cmap),
                   "version": "Inter Variable 4.1 (name table: Version 4.001;git-9221beed3), tag v4.1, commit " + COMMIT},
        "licence": {"url": LICENCE_URL, "sha256": LICENCE_SHA256, "bytes": len(licence),
                    "file": "public/fonts/" + LICENCE_FILE},
        "shipped": {"file": "public/fonts/" + FONT_FILE, "family": FAMILY, "sha256": sha(data), "bytes": len(data),
                    "modified": True, "glyphs": font["maxp"].numGlyphs, "characters": len(cmap),
                    "axes": {tag: {"min": v[0], "default": v[1], "max": v[2]} for tag, v in axes.items()},
                    "features": sorted({r.FeatureTag for t in ("GSUB", "GPOS")
                                        for r in font[t].table.FeatureList.FeatureRecord}),
                    "unitsPerEm": font["head"].unitsPerEm, "capHeight": font["OS/2"].sCapHeight,
                    "capRatio": round(font["OS/2"].sCapHeight / font["head"].unitsPerEm, 6),
                    "tabularFigureAdvance": widths},
        "notice": "public/fonts/" + NOTICE_FILE,
        "scanned": [str(p.relative_to(ROOT)) for p in SCAN if p.is_file()],
        "requestedButAbsentUpstream": [f"U+{cp:04X}" for cp in absent_base],
        "ranges": [f"U+{lo:04X}-{hi:04X}" if lo != hi else f"U+{lo:04X}" for lo, hi in ranges(sorted(cmap))],
    }
    return data, manifest


def ranges(cps: list[int]):
    start = prev = cps[0]
    for cp in cps[1:]:
        if cp != prev + 1:
            yield start, prev
            start = cp
        prev = cp
    yield start, prev


def notice(manifest: dict) -> str:
    s, shipped = manifest["source"], manifest["shipped"]
    return "\n".join([
        FAMILY + " (" + FONT_FILE + ")",
        "",
        "This is a MODIFIED copy of Inter Variable 4.1. It is not the upstream font",
        "and it is not offered as Inter.",
        "",
        "Original: Inter Variable 4.1, upright, WOFF2",
        "  " + s["url"],
        "  SHA-256 " + s["sha256"],
        "  Copyright (c) 2016 The Inter Project Authors (https://github.com/rsms/inter)",
        "  Inter UI and Inter is a trademark of rsms.",
        "",
        "Licence: SIL Open Font License, Version 1.1. The full, unchanged text is in",
        LICENCE_FILE + " beside this file. This modified copy is under the same licence.",
        "",
        "What was changed, by pipeline/fonts/subset.py in the Cardiac Platform repo:",
        "  - glyphs cut from " + str(s["glyphs"]) + " to " + str(shipped["glyphs"]) +
        " (characters from " + str(s["characters"]) + " to " + str(shipped["characters"]) + ")",
        "  - weight axis cut from 100-900 to " + str(shipped["axes"]["wght"]["min"]) + "-" +
        str(shipped["axes"]["wght"]["max"]) + "; optical size axis kept, 14-32",
        "  - layout features kept: " + ", ".join(shipped["features"]),
        "  - family and PostScript names changed; no outline was redrawn",
        "",
        "Result: " + str(shipped["bytes"]) + " bytes, SHA-256 " + shipped["sha256"],
        "",
    ])


def main() -> None:
    data, manifest = build()
    text = json.dumps(manifest, indent=1, ensure_ascii=True) + "\n"
    files = {
        OUT_DIR / FONT_FILE: data,
        OUT_DIR / LICENCE_FILE: LICENCE.read_bytes(),
        OUT_DIR / NOTICE_FILE: notice(manifest).encode("utf8"),
        HERE / "manifest.json": text.encode("utf8"),
    }
    if "--check" in sys.argv:
        bad = [str(p.relative_to(ROOT)) for p, want in files.items() if not p.is_file() or p.read_bytes() != want]
        if bad:
            sys.exit("differs from a fresh build: " + ", ".join(bad))
        print("same as a fresh build:", manifest["shipped"]["bytes"], "bytes,", manifest["shipped"]["sha256"])
        return
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for path, want in files.items():
        path.write_bytes(want)
    print(manifest["shipped"]["file"], manifest["shipped"]["bytes"], "bytes", manifest["shipped"]["sha256"])
    print("glyphs", manifest["shipped"]["glyphs"], "characters", manifest["shipped"]["characters"])


if __name__ == "__main__":
    main()
