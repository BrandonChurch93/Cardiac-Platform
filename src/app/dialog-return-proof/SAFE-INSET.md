# Ordinary PL-2 sticky disclosure — safe-area and focus evidence

Base: frozen `23e1077640b962b3f460c86d54514971fe33b4f8` (`8393d63408d84561dfcdfacccf9e4587c34d8b0f58ef6d1373f2477793ffee5e`). Fixed static fingerprint: `a96e0b79a5748429816c21452b241b004950d6b376cde9ce15f034b89fd8f8a5`. The only shipped product edit is the phone PL-2 block in `src/ui/room.module.css`, immediately before the TW-4 rules. The sticky offset is for ordinary, unguided PL-2 only; the focused capsule rule is only for the PL-2 context's Demo button. No route, form, intake, chart, markup or dialog logic changed.

## What differed on screen

At both **375×667** and **390×844**, at real wheel scroll Y=260, the rectangular target remained 111.390625px wide × 44px tall. Its x was 247.609375 / 262.609375 respectively. Table values are native CSS pixels; ink and keyboard ranges are inclusive rows of original PNGs. Keyboard rows are solid accent pixels that were not present in the corresponding touch capture.

| Top inset | Target Y, old → new | Label range Y, old → new | Light glyph ink rows, old → new | Solid keyboard ring rows, old → new |
|---:|---|---|---|---|
| 20 | 0.5–44.5 → 20.5–64.5 | 12.34375–31.34375 → 32.34375–51.34375 | 16–26 → 36–46 | 0–49 (top clipped) → 24–61 |
| 0 | 0.5–44.5 → unchanged | 12.34375–31.34375 → unchanged | 16–26 → unchanged | 0–49 (top clipped) → 4–41 |
| 36 | 0.5–44.5 → 36.5–80.5 | 12.34375–31.34375 → 48.34375–67.34375 | 16–26 → 52–62 | 0–49 (top clipped) → 40–77 |

Same live page at each size: top inset **20 → 0 → 36 → 20**, bottom 34, no reload, no scroll adjustment and no fake padding. At 20, 42/236 measured light glyph pixels were above the inset before, 0/236 after (RGB >180,175,165 inside the text Range). At 36 it was 236/236 before, 0/236 after. At every pose, all five actual target probes including near-corners passed, and real touch Close followed by keyboard reopen/Escape returned to the same button without changing viewport, scroll or bounds. The fictional-data notice remained present.

The pill is not the target: its original 7px top/bottom insets make its painted capsule 30px high. Its new 2px focus outline has a 2px gap outside that capsule; it does not shrink the 44px click target. In active chart and point-editor poses the target was already y20.5–64.5 and stays there. The square old ring painted y16–69 across the chart panel border at y65. The rounded cue now paints solid accents on y24–61 (432 pixels per pose); the pane starts at y65. No other control's focus indication changed.

## Poses preserved and changed

* Full-frame ordinary-at-rest touch (target y96.5), scrolled-inset-zero touch, editable-chart touch and point-editor touch all have zero RGB differences between products on both widths. Keyboard poses change visually by design. At rest the focus ink moved from y92–145 to y100–137; active editor comparisons change exactly 1,320 pixels within y16–69 per keyboard frame.
* Ordinary scrolled nonzero touch/keyboard frames intentionally change in the sticky strip. The 375 captures also have small differences below that strip: at inset 20, 4 pixels touch / 82 keyboard, max one RGB level; at 36, 44 / 57, max one. The 375 zero-inset keyboard pair differs by 85 one-level pixels below y49. Do not claim full-frame equality for these pairs. At 390 no differences extended below the respective old/new header and focus bounds.
* The active chart pane starts at y65 at both widths. All four fields keep exactly their original bounds: y348.34375 (375) or y382.859375 (390), height 44. The Test this sketch button/link remains y583.5–627.5 or y760.5–804.5, above the bottom inset. Native touch Close/Escape and Hold/Keep in TW-4 still returned focus to Keep/hold: A held steady on dismissal; decisions advanced A→B→C, resulting scroll 879 / 772. The TW-4 dock selector and its geometry rules are unchanged.

## Raw image receipts and replay

PNG SHA-256 for uncropped, undecorated ordinary Y260, inset 20, after actual touch Close:

| Viewport | Before | After |
|---|---|---|
| 375×667 | `4cbcc46edff08aa9cdaf406bc825f16fb3702fc1300fee7ab0db6527577ffd59` | `91d444e25c98f27bde5b72236f172ae7401f6ac7a4701ba231228f1aa0a7f996` |
| 390×844 | `4e4f5df310f3946125d54803ee44c30e6b493088b3c359da9a4f5fe131d1cf38` | `e3d35cd607ae7f7f986935966fb7a1c5dc7c911493c657ad13abed2d541dc2c6` |

Build both products; run `node src/app/verify-demo-safe-inset.mjs baseline /absolute/23e/dist`, then `node src/app/verify-demo-safe-inset.mjs fixed dist`, and `node src/app/compare-demo-safe-inset.mjs <before-output-directory> <after-output-directory>`. Both runs recorded all 14 width/pose combinations, no external requests or page errors. Full PNGs and JSONs remain private. The predecessor focus witness now examines both the real button outline and its painted capsule outline.

Chromium 156 device emulation, CSS pixels at DPR 1; not a physical notch, iOS/Safari or forced-colors test. The actual target offset uses CSS safe-area env independent of scroll-state query support. A browser without scroll-state queries will not paint the optional opaque backdrop above the stuck row; it still positions the whole button below the inset.
