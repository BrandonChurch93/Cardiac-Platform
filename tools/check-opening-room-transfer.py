"""Replay the private 090/091 first-heart comparison. Never visits the product.

Usage: python tools/check-opening-room-transfer.py ORIGINALS090 ORIGINALS091 BUILT_SOURCE
Optional: --sheet OUTPUT.png (annotated native crops, not a render).
Requires NumPy, Pillow and SciPy. BUILT_SOURCE contains index.html, src/ and dist/.
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import binary_erosion


def original(path, expected):
    assert hashlib.sha256(path.read_bytes()).hexdigest() == expected, str(path)
    with Image.open(path) as image:
        assert image.size == (1280, 800)
        return np.asarray(image.convert("RGB"), dtype=np.int16)


def replay(old_dir, new_dir, product):
    common = "08d4e4da9baf8807ab585492a929a8acfbdad90985beaa9815c006d3010dc52d"
    room = original(old_dir / "0008.png", common)
    assert np.array_equal(room, original(new_dir / "0010.png", common))
    old = original(old_dir / "0009.png", "4aca6f4ffdb4d3f09fd99b4f6c378f3c98c5d5f5867b2b47aaed07c6a751a5be")
    new = original(new_dir / "0011.png", "d8b8bc56ed475ff6ad2f5965b5e17118ee70404309204ca57e359d6acdaa669d")

    css = (product / "src/ui/room.module.css").read_text()
    for token in ("inset:8% 1% 0", "ellipse at 50% 53%,rgba(238,216,169,.045),transparent 61%",
                  "padding:11vh 9% 9vh 0", ".stickyStage .stage{width:56%",
                  "500 16px/1.45", "padding:9px 6px;border-top:1px", "isolation:isolate"):
        assert token in css, token
    active = '[data-active-section="S-1"]>div:has(>figure):has(#priorbeat-heart[data-surface-detail]):has(canvas)'
    document = (product / "index.html").read_text()
    assert active + ">figure{isolation:auto}" in document
    assert "@media(width > 650px){" + active + "{background:inherit}" in document
    assert "mix-blend-mode:lighten" in (product / "src/core/visitor-runtime.ts").read_text()
    assert "alpha:false" in (product / "src/core/SceneCore.ts").read_text()
    dist = product / "dist"
    html = list(dist.rglob("*.html"))
    assert len(html) == 52 and len(list((dist / "app").rglob("*.html"))) == 49
    assert [f.relative_to(dist).as_posix() for f in html if "data-first-site-room" in f.read_text()] == ["index.html"]

    # 1280×800 S-1: dimensions are derived from the above CSS, not fit to the photos.
    h, w = old.shape[:2]
    slot_w = w * .91 * .56
    slot_h = h * .80 - (10 * 1.45 + 18 + 1)
    center_x = w * .91 - slot_w / 2
    center_y = h * .11 + slot_h * (.08 + .92 * .53)
    y, x = np.indices((h, w))
    radius = np.hypot((x + .5 - center_x) / (slot_w * .98 * .5 * 2**.5),
                      (y + .5 - center_y) / (slot_h * .92 * .53 * 2**.5))
    alpha = .045 * np.clip(1 - radius / .61, 0, 1)
    glow = np.array([238, 216, 169])
    # Use only the earlier photograph for tissue selection. Omit the line and edges.
    organ = (x > 660) & (x < 1020) & (y > 195) & (y < 620) & (old[:, :, 0] > 55)
    tissue = binary_erosion(organ, iterations=5) & ((y < 366) | (y > 410))
    assert int(tissue.sum()) == 62055

    def prediction(a):
        a = a[:, :, None]
        canvas = np.where(old < glow, (old - a * glow) / (1 - a), old)
        return np.rint(np.maximum(room, canvas)).astype(np.int16)

    def error(proposed, mask=tissue):
        e = np.abs(proposed[mask] - new[mask])
        return {"n": len(e), "mean_absolute_channel_error": round(float(e.mean()), 4),
                "within_one_all_channels": int((e.max(axis=1) <= 1).sum()), "max_error": int(e.max())}

    predicted = prediction(alpha)
    right = error(predicted)
    controls = {"old_versus_room_max_only": error(np.maximum(old, room)),
                "uniform_opacity": error(prediction(np.full_like(alpha, .045))),
                "glow_center_displaced_100px": error(prediction(np.roll(alpha, 100, axis=1)))}
    assert right["within_one_all_channels"] == 61862 and right["max_error"] == 2
    assert all(c["mean_absolute_channel_error"] > 1 for c in controls.values())
    # Also test the opposite direction where new tissue clears the opaque room in all channels.
    free = tissue & ((new - room).min(axis=2) > 3)
    forward = np.rint(new + alpha[:, :, None] * np.maximum(glow - new, 0))
    residual = np.abs(forward[free] - old[free])
    within = int((residual.max(axis=1) <= 1).sum())
    assert within / len(residual) > .99
    points = {}
    for name, pos in (("Upper wall", (830, 317)), ("Lower muscle", (874, 475)), ("Dark fold", (900, 460))):
        xx, yy = pos
        assert tissue[yy, xx]
        points[name] = dict(x=xx, y=yy, old=old[yy, xx].tolist(),
                            predicted=predicted[yy, xx].tolist(), observed=new[yy, xx].tolist())
    return (dict(inverse=right, controls=controls, forward_unclamped={
        "n": len(residual), "within_one_all_channels": within},
        only_html_with_room_override="index.html", excluded_app_shells=49, samples=points), old, new)


def make_sheet(path, old, new, points):
    # Every sample is pasted 1:1. Only the surrounding text and panel rules are drawn.
    sheet = Image.new("RGB", (1096, 646), "#191917")
    paint = ImageDraw.Draw(sheet)
    cream, muted, amber = "#f4f0e7", "#c5c1b6", "#e7bb72"
    def label(x, y, value, size, color=cream, weight="Regular"):
        face = ImageFont.truetype("/usr/share/fonts/truetype/lato/Lato-" + weight + ".ttf", size)
        paint.text((x, y), value, fill=color, font=face, anchor="lt")
    label(26, 19, "PRIORBEAT     /     SITE OPENING STUDY 11", 13, amber, "Bold")
    label(26, 50, "Where the warm tint went", 35, cream, "Semibold")
    label(26, 100, "Three points on the first heart. Both pictures are original screen pixels at their native size.", 19, muted)
    for xx, heading in [(26, "TISSUE SAMPLE"), (232, "090  /  EARLIER ROOM"), (444, "091  /  REVISED ROOM"), (670, "RED  /  GREEN  /  BLUE")]:
        label(xx, 151, heading, 13, amber, "Bold")
    copies = []
    for i, (name, p) in enumerate(points.items()):
        yy = 183 + i * 139
        paint.line((26, yy-10, 1069, yy-10), fill="#494743", width=1)
        label(26, yy + 11, name, 23, cream, "Semibold")
        label(26, yy + 46, f"Pixel {p['x']}, {p['y']}", 16, muted)
        for xx, src in ((232, old), (444, new)):
            crop = src[p["y"]-52:p["y"]+52, p["x"]-86:p["x"]+86].astype(np.uint8)
            sheet.paste(Image.fromarray(crop), (xx, yy))
            copies.append((xx, yy, crop))
        for j, (field, legend) in enumerate((("old", "090  observed"), ("predicted", "091  predicted"), ("observed", "091  observed"))):
            label(670, yy + 6 + 31*j, legend, 16, muted)
            label(856, yy + 4 + 31*j, " / ".join(map(str, p[field])), 19, cream, "Semibold")
    paint.line((26, 594, 1069, 594), fill="#494743", width=1)
    label(26, 612, "In the dark fold, the room lifts green and blue even as red falls. No heart material was edited.", 17, muted)
    sheet.save(path)
    with Image.open(path) as decoded:
        pixels = np.asarray(decoded.convert("RGB"))
        for xx, yy, crop in copies:
            assert np.array_equal(pixels[yy:yy+104, xx:xx+172], crop)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    for arg in ("old", "new", "product"):
        cli.add_argument(arg, type=Path)
    cli.add_argument("--sheet", type=Path)
    args = cli.parse_args()
    report, first, second = replay(args.old, args.new, args.product)
    if args.sheet:
        make_sheet(args.sheet, first, second, report["samples"])
    print(json.dumps(report, indent=2))
