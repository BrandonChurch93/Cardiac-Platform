# Negative phone chrome witness — original guided product

Product `49e8afa321c84beb40be894160ff8492b7d0a77c`, static bundle `7def3680f21c2abb9ee93722b8d7f1f2d6d5cff18f4ffd63b428acde1ee69f83`, independent checker `11c0485059f45695d5a1fa3439ca066611cf51cd` (phone-chrome-witness.mjs SHA-256 `fe2b57e082a0d9efc79076b223fa4bcd153ad92f32395ab3acc3ab5575c987f9`). This targeted test adds two visual requirements the earlier route/guide gates did not establish: in-guide chart controls must not be clipped or obscured, and underlying text must not be legible through the sticky header. Earlier green results are preserved, not reinterpreted as passes of these requirements.

## What was measured

Chromium used native 390×844 and 375×667 touch viewports at DPR 1 with CDP safe-inset overrides of 20px top and 34px bottom. Each ran alone. Normal navigation furnished PL-2 and HO-3, and one real-time guide segment on each phone reached the fourth real chart pointer input. No clock shortcuts, replayed app state, screenshots of a fabricated page, injected text, image compositing, substitute controls or full route sweep. Guides exited without downloading or sending.

For the guide, the untouched native screenshot and geometry are taken immediately after the two original vertical strokes exist, before taking control or scrolling. Each line is tested at 21 screen positions. Label Range rectangles and full editable inputs are measured against the actual scrollport, viewport/safe area, sticky bar and guide dock. Nine hit tests per member distinguish spatially coincident boxes from painted, interactive surfaces. Later reachability does not excuse a default guide framing failure.

For the header, A places an existing heading's glyph Range at fixed header bottom minus 25px. B places the same real heading 37px lower, outside the header; the header and Demo chip rectangles and positive chip hit must remain identical. A′ repeats the original scroll and must have no changed header pixels. The unobscured B heading supplies a genuine glyph mask. For mask pixels above red-channel 115 and background below 65, compare red-channel A−B at the corresponding position inside the fixed bar, excluding preexisting bright header foreground. The test records changed header pixels, maximum RGB difference, chip interior changes, mask counts, glyph/background mean lifts and their difference. Failure requires at least 16 original glyph samples lifting by ≥2 levels, more than 25% of glyph samples affected and a mean excess lift ≥1. All native A/B/A′ screens remain private; the comparison does not hide any text or controls.

## Natural chart pose

On 390×844 the image is byte-identical to the manager's original native view, SHA-256 `52d1beab7eec4a36e38c4eb28d0cf787c8296bc3c3504731fb19b9054e83cbaf`. ScrollTop 671; scrollport bottom 736, dock 740–804, chart 400.859–660.453. All 42/42 stroke positions were visible. Start u/v glyphs 720.141–739.141 were clipped by 3.141px, and the inputs 746.438–790.438 lay wholly outside the scrolling surface with 9/9 points per input hitting the dock. End labels 806.438–825.438 and inputs 832.734–876.734 did not fit. The scrolling surface and dock have zero intersection: this is clipping plus spatial coincidence, not the dock painting on top of already-painted controls. All four inputs were reachable after taking control and scrolling.

On 375×667 the native fourth-point guide SHA-256 is `c0de3d477a6e5f729866394a06460cc69b535613d290c060ed650605725b3659`. ScrollTop 769, scrollport bottom 559, dock 563–627, chart 235.594–483.188. All 42/42 stroke positions were visible. Start u/v glyphs 542.875–561.875 were clipped by 2.875px. Both Start inputs 569.172–613.172 returned the dock for 9/9 hit points; End inputs 655.469–699.469 did not fit. After takeover and positioning Start u, both Start inputs but not both End inputs were simultaneously clear; this does not establish that the End fields can never be reached.

## Fixed-header native raster evidence

| Viewport and real route | A / B scrollTop | A→B changed header pixels | Real glyphs brightened ≥2 / sampled | Glyph lift minus background lift | Max RGB change | A→A′ changes |
|---|---:|---:|---:|---:|---:|---:|
| 390×844 PL-2 plan | 613 / 576 | 3,052 | 805 / 830 | 11.00 | 16 | 0 |
| 390×844 HO-3 handoff | 564 / 527 | 3,102 | 790 / 805 | 11.48 | 16 | 0 |
| 390×844 guided PL-2 | 881 / 844 | 3,077 | 589 / 589 | 11.93 | 15 | 0 |
| 375×667 PL-2 plan | 546 / 509 | 3,391 | 803 / 828 | 11.15 | 16 | 0 |
| 375×667 HO-3 handoff | 497 / 460 | 3,067 | 777 / 804 | 11.16 | 16 | 0 |
| 375×667 guided PL-2 | 813 / 776 | 3,016 | 589 / 589 | 11.88 | 15 | 0 |

Both genuine Demo data buttons opened the dialog via touch. The fixed baseline header was 45px tall at y=0 and the button 44px tall at y=0.5. The guide pose changed 34/48 chip-interior pixels by >2 on nominal/short, respectively, versus zero on the four ordinary plan/handoff pairs; button geometry and hit targets did not move.

**Baseline result: measured, red, eight failing size/condition rows** (two default chart poses plus six header comparisons). Both guides exited after the targeted PL-2 segment, with no full walkthrough or route sweep. No runtime, HTTP or measurement errors. Baseline machine report SHA-256: `697cf4e77ab66672da005b510695c431555458f600982f0f48a711bbddfd4611`; 22 untreated native PNGs plus two A-repeat views already included in that count (11 PNGs per size). The raw report and native files are held outside Git; neither product source nor a previous raw report was edited.
