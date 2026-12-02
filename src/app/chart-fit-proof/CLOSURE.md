# Chart workspace navigation and keyboard receipt

Product tested: `ecb81c4f5d29b990511d409eb3e17b521eb1ab75`, dist `b6b8b38e86b29271f3ccdd7c7088b6c6939e9726db3e419eb0d2c2d4bac23015`. Comparison: `61943f6fbc7a0291dbccb0312235d06e276afee9`, dist `65e4e2c1c1fa11aeb64ff2823199fc833961350d7eeae163cdd2455587256d5c`. Both phone viewports were native Chromium touch, DPR1, safe top/bottom 20/34, local builds. This is diagnostic evidence, not clearance of the separate first-Make validation bubble. No static bundle or PNG master is committed here.

## What Close actually restores

All six trusted visits returned keyboard focus to the same visible, hit-testable Open wall chart button. The button x/width/height is 33 / 140.71875 / 44 throughout. Its complete rectangle was below the sticky header and above the safe bottom. The columns below are viewport y, document scrollY, and maximum scrollY, before → after.

| Phone | Outer summary | Open y | Scroll | Maximum |
|---|---|---|---|---|
| 375×667 | Same recorded | 323.1875 → 323.1875 | 722 → 722 | 722 → 722 |
| 375×667 | Recorded → editable copy | 323.1875 → 356.0625 | 722 → 514 | 722 → 514 |
| 375×667 | Same existing editable copy | 356.0625 → 356.0625 | 514 → 514 | 514 → 514 |
| 390×844 | Same recorded | 497.453125 → 497.453125 | 615 → 615 | 615 → 615 |
| 390×844 | Recorded → editable copy | 570.453125 → 530.328125 | 542 → 407 | 615 → 407 |
| 390×844 | Same existing editable copy | 530.328125 → 530.328125 | 407 → 407 | 407 → 407 |

Creating the editable copy replaces the recorded outer plan facts; scrollHeight falls from 1389 to 1181, or 1459 to 1251. On those two returns the old scroll position is physically unavailable. Chromium clamps at the new bottom; the focused trigger remains completely visible, but its original screen y is not preserved. With the same summary, both numerical scroll and viewport rectangle were exact.

The original legend (“A flat, invented wall in millimetres. Light bands mark its channels. These coordinates are not positions on the 3D heart.”) is still reached by touch and keyboard through Chart key. On an active 64/40 copy with full controls at 375×667, revealing all five text rows requires an ordinary swipe within the controls pane (scroll 0 → 93). No swipe was necessary on 390×844. The scope, chart and study-action rows do not belong to that scroll pane.

## Demo disclosure

Twenty-four observed combinations: both builds × two sizes × ordinary/active chart × chip-tap/close, keyboard Enter/Escape, or deliberate backdrop tap. The authentic Demo data dialog with its full disclaimer opened by touch or keyboard. After dismissal the active element is BODY, not the chip: this occurs on the earlier product too. On ordinary PL-2, the next Tab on both builds reaches Priorbeat home. In the previous inline active chart it also reaches Priorbeat home; in the focused workspace on ecb81c4 it reaches Demo data directly. Reverse traversal recovers the trigger as well. Keyboard focus outlines were visible.

A separate tap on the backdrop over the chip is delivered to DIALOG, not its underlying button; it dismisses without a background click or route change. A new, deliberate tap on the chip reopens the dialog. No focus-return repair is claimed for the shared native dialog.

## Input and ink

Separate raw CDP captures with ordinary typed 11 in all four fields (no caret suppression): at 375 all carets cover y359–380, at 390 y394–415. All four targets are 44px tall. See carets.json for x coordinates and exact boxes. The two-size 12-frame owner audit SHA256 is `0df97f23da27483982c4b3dfdaa4b2721f6afea2ce6a4890080bf7f34bc75bd3`; its privately mailed originals, native rect/hit checks and checksummed frames are separate from this report. All 85 non-space scope and 15 non-space action character ranges contain foreground pixels, with spaces retained in the recorded original strings. glyph-ink.json reports the actual threshold and per-pose counts via the adjacent replay script; these are raster observations on this browser, not a physical iOS claim.

## Replay and integrity

Build the indicated revisions separately. From the tested checkout, run these scripts one at a time: `node src/app/chart-fit-proof/fit-navigation.mjs`, `node src/app/chart-fit-proof/fit-chip.mjs /absolute/path/to/61943f6/dist`, and `node src/app/chart-fit-proof/fit-carets.mjs`. For pixels, pass the private output directory of `node src/app/verify-wall-fit.mjs` to `fit-pixels.mjs`. No screenshot recentering was used on the product under test.

| Included raw receipt | SHA256 |
|---|---|
| closure.json | c50464e04140affb0124831da2bbe613c97c93c6ffa4ad86edf69a2840e0d98f |
| chip.json | ac08b7642caa3ade061806ce60ac80dbfc07afa244710636188b63fb8583e62e |
| carets.json | b5b8c20c9454c453955e94885aaebd53d32b318ab151aa59a3be7a8b2aa25a87 |
| glyph-ink.json | 60d92d7477512b90cb0253c7eac17bc9d267cfa9df6a5b46938104161e756ee8 |
