# UI-001: the former layout check missed a clipped priority readout

The original 184-capture audit at `9469c5d541de7ce4381c76aed4270a8991e29a8f` did **not** prove first-viewport readability for Channel 1 or its value. Its overlap check intersected visible text with the viewport before testing intersections. A partially visible line with no overlapping neighbor could therefore pass.

On December 2, 2026 the independent sandbox ran a focused two-viewport test of the actual pre-fix static build. Device, CSS layout and visual viewport dimensions matched at DPR 1 and scale 1, with touch enabled and a real CDP 34-CSS-pixel bottom safe inset. The browser was at scroll position zero for the two native screenshots and their original glyph/element measurements.

| Actual viewport | First Channel 1 / 34 × 9 mm glyph range, CSS px | Last safe y | First-viewport result |
|---|---|---:|---|
| 390 × 844 | Both y = 836.016–856.016 | 810 | Both cut by the bottom of the native image; neither fits the safe area |
| 375 × 667 | Both y = 768.75–788.75 | 633 | Both entirely below the native viewport |

Expected red result: 0/2. All ten findings and the Model limits link were still reachable by native touch gestures at both sizes. Touch access after scrolling does not satisfy the first-fold requirement.

The original delivered phone PNG had SHA-256 `a512e95ce99769776fd815830813da728378e4bb440dc9a497d17dabc3c861e4`. Its complete visible Findings-panel crop at (16,594), size 358 × 250, was compared with the same native region in the focused redraw: **0 differing bytes in 268,500 RGB bytes**, SHA-256 `5cd7a9c7b51bf985458e8e11d7f3af42217e117e2731a838718df233d609da14`. This ties the measured failure directly to the image that the manager inspected. Private failure JSON SHA-256: `af3103939c31be921cb6c9feaed2a448b91c7a5aba07350b2650680c9852eaf8`.

The nominal check is now part of the standard 184 captures; the short phone is a separate native-size regression, not a crop or resize of the nominal phone. For focused reproduction use `node src/scenes/route-audit/screens.mjs --phone-fold=both --out=out/work/phone-fold`. A focused pass is not the 184-screen gate.
