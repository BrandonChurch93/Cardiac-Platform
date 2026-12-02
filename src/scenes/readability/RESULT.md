# Phase 1 reading result

MEASURED on one local Cloud Chromium 156.0.8078.48 / ANGLE Vulkan SwiftShader / DPR 1: the same Findings panel rendered by native browser text and live Troika SDF conforms to the configured size and geometry limits in all 20 fixed tests. A perfect reading result is **not** established. Both painters can proceed to a contextual key-screen trial; neither is proven universally readable. Keep the 0.92 far/near ratio for resting wing text and the square sheet below the medium breakpoint. The steeper poses remain laboratory stress cases, not a recommended reading pose.

## What held

Each painter drew the same 22 labeled strings in the same CSS-measured boxes, using the same 500-weight Inter-derived font. Troika produced 155 drawable glyphs for this panel. At 0, 800 and 1600 ms the wide/medium turns measured −8.627°, −12.687° and −16.971° (inward on the right wing); the corresponding far/near ratios were 0.920, 0.885 and 0.850. An upright phone sheet was tested first, followed by two deliberately forced tilts. Four real CSS corner probes versus the independent three.js camera differed by at most 0.177 CSS px. No panel escaped its stage.

| Configured viewport | Minimum measured ink, DOM / SDF | Required cap | Largest measured text-baseline slant |
|---|---:|---:|---:|
| Wide, 1920 × 1080 | 14 / 14 px | 10.80 px | 4.776° |
| Medium, 1280 × 800 | 13 / 13 px | 8.00 px | 4.119° |
| Tablet, 834 × 1194 (flat) | 14 / 14 px | 11.94 px | 0° |
| Phone, 390 × 844 (flat and forced tilt) | 11 / 10 px | 8.44 px | 4.788° |

These are visible cap-ink samples, not CSS font sizes. The smallest measured Demo data capitals are the same minima in this table. The highest text-baseline slant is below the 6° limit. Projected outside panel edges sloped as much as 5.514°; panel yaw, projected-edge slope and text-baseline slope are not interchangeable.

At every size, in each painter, keyboard input could switch painter, play/pause, reset, enter the native Demo data button, close its dialog with Escape and return focus. Visibility assertions disallow an invisible-text false positive and a stale second painter. This tests the fixture, not accessibility for the whole product.

## What the actual reading test found

In the 20 fixed screenshots, native-resolution whole-panel OCR recognized 353 of 440 visible strings exactly after case/whitespace normalization (15–21 of 22 per pose). Reading the same native cells in isolation recognized 414 of 440 (20–21 of 22 per pose). The targeted diagnostic confused the multiplication sign with x in all 20 frames. Other targeted misses were an isolated 3 (both wide painters and medium SDF at rest), 21 g (medium DOM and forced phone DOM at the steepest turn), and Scar (medium SDF at the middle turn). The raw results preserve the actual transcriptions and misses; symbols and units were never normalized away.

The least turn, 0.92, was explicitly tested as the prescribed reduction from 0.85; it did not eliminate exact OCR misses. The flat phone sheet produced 20/22 whole-panel reads for DOM and 21/22 for SDF; both had 21/22 in isolated cells, missing only ×. A strong turn on that phone reduced whole-panel reads to 16/22 for both. The gate cannot equate glyph height or isolated OCR success to human readability. Leave the strong turn out of the default phone design, visually check 3, 21 g, × and decimals on native devices, and retain the CSS fallback.

Four separate live-clock runs sampled a frame after 800 ms of real animation (wide and forced phone, both painters). A production witness also sampled every 40 ms of the same 3.2 s turn at medium size: 80 frames per painter, 41 distinct rasters on each symmetric return sweep. The sampled D in Demo data never disappeared; its biggest adjacent change in normalized bright-ink coverage was 1.274% for DOM, 1.410% for SDF. These numbers characterize that one glyph and setup; there is no corresponding human shimmer threshold or FPS claim.

## Provenance and open limits

The patched font removes overlapping outline seams and the fixture explicitly hides the inactive renderer. Earlier exploratory screenshots before these fixes are not this receipt. `reading-result.json` retains the 20 fixed results and four live runs; `motion-result.json` contains the production witness. Exact pixel hashes refer to private evidence, not images stored in this repository. Font recipe, licenses, test commands, projection and OCR methods are in `README.md`.

The built motion witness made four same-origin network requests (HTML, JS, CSS and one 25,072-byte font), used five bundled blob workers, and attempted zero off-origin requests. No signup, paid call, screenshot stand-in, remote glyph data or external font request was needed. Hardware GPUs, Safari, physical phones, human reading time, cross-device shimmer and a full moving-heart K1 composition remain UNKNOWN.

A second, fresh browser run against the compiled production entry on localhost (source `91498fc`) exactly reproduced all 20 full fixed-frame PNG hashes, all 20 native crop hashes and all 20 geometry/OCR result objects of the Vite development run (source `f99678b`). Keyboard results also matched; production network failures, fallback requests, off-origin requests and page errors were zero. Full development JSON SHA-256: `c47389a82850189f97d7bd80e9f122cb77d26ccf9dfbffbc70a6a5f51b08fb64`; private full production JSON SHA-256: `5e25268c31ee051d10d8387e9ac658f8b3546f4bbeef685949f9a7b93b1462d2`. Live-clock sample times need not be identical between runs.
