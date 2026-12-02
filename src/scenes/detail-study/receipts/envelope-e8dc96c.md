# Wider-field opening: no measured tissue-only candidate

On the production specimen `e8dc96c`, no tested field wider than 80 mm kept all sampled camera rays on visible tissue. Leave `film.closeUp.minFieldMm` null. **Do not spend a native capture on these poses.** This is a finite camera/geometry finding, not a proof about all possible positions or lenses, a material judgment, a medical statement or film approval. No image, raster mask, frame, video, audio or GPU render was created.

## What was measured

The source pin was `836e8c14d6558e4de0c4bb6f8f83db386a1273e6`. The app's packed runtime geometry was unpacked by the production unpacker; its bytes match both the canonical GLB and the prior native receipt (SHA-256 `923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc`). The sole visible indexed shell has 74,734 vertices, 149,500 triangles. The four cavity shells and 61 isolatable vessel meshes were excluded, as in the actual whole-heart fixture. The upstream rest test ray at (4, −5) reproduced z = 46.0238721194 mm and triangle 58230. Both approved image hashes were verified. No experimental geometry, shader, photo or target pixels were used.

Test widths were 80.25, 82, 84, 88 and 96 mm. Each width is across the plane through a real first-hit surface point, not through the model origin. The 16:9 camera used zero roll, a 15° vertical FOV (the F-01 lens) or 30° (native capture camera default), with eye distance = width / (2 × 16/9 × tan(vertical-FOV/2)). At 80.25 mm and 15° the eye-to-target distance is 171.439 mm. Every occupancy probe is a positive, front-face perspective ray against the beat-deformed triangles. There are no projected convex hulls or filled holes. All 110 directions, center offsets and refinement parameters are in the code and [numeric receipt](./envelope-e8dc96c.json).

The 53,840 coarse camera evaluations used 110 directions, 7×7 candidate surface-target offsets per direction wherever a front ray landed, two lenses and five widths. The global angular lattice includes front/back/flanks, elevations out to ±82°, and both F-01 endpoint directions. Another 3,564 evaluations refined 22 selected starting points (±4 mm in screen-axis target offsets, ±8° azimuth, ±6° elevation, 80.25 mm only). Counts describe evaluations rather than unique continuous poses. **None filled even the 7×5 edge-inclusive ray set at rest**, so none qualifies across a beat with either fixed target or barycentric surface tracking from that rest pose. All 85 more closely checked near-misses also failed their 33×19 test. A 2%-expanded frame was a further margin check, never the basis for declaring a miss inside the actual view.

## How much background remained

These are estimated area shares using a uniform 129×73 cell-center lattice, separate from the boundary probes. They are the shares for particular sampled near-misses, not global maxima.

| 80.25 mm field, 15° vertical lens | Tissue at rest | Tissue at peak | Background at peak |
|---|---:|---:|---:|
| At F-01 starting direction (−8°, +4°), sampled offset (−8, −8) mm | 85.03% | 81.81% | 18.19% |
| At F-01 ending direction (−3°, +5°), sampled offset (−8, −8) mm | 86.12% | 82.75% | 17.25% |
| Near-overhead (23°, +88°), surface point (−7.071, 21.476, 3.816) mm, triangle 1872 | 96.35% | 93.20% | 6.80% |

The overhead view was the best-ranked dense-grid near-miss. Two of four true frame corners missed at rest and three missed at peak. Looking down on the base is outside the opening's authored camera direction; the wider search deliberately lets the geometry try it anyway.

The deformation used the production CPU mirror, with resting rate 72 bpm, rest phase 0.72 and ventricular peak phase 0.265. To test actual photography timing, the native sampler's 16 shutter instants and subpixel offsets at each of frames 6, 7 and 18 (30 fps, 180° shutter) were also used, **without rendering a frame**. In the overhead near-miss and both real F-01 look directions using their original target lines re-anchored on the visible surface, every one of the 48 sampled exposure instants per pose had genuine background among the 17×11 native-edge probes. Moving target and eye together to follow the exact deformed triangle barycentrics did not remove it. A full-cycle dense sweep was unnecessary: any one of these misses disqualifies an all-tissue beat.

## What would warrant a native test

Do not widen these poses farther and call them a tissue-only close-up. This study did not sweep every real-valued width just above 80, all lens/roll settings, free camera animation or a changed specimen. A new pose or specimen would first need an actual-surface ray envelope with margin throughout a sampled beat and shutter; only then would one 3840×2160, 16-sample native still be useful to check R4-F's directional fibres, membrane, irregular wetness and fat relief, without blur, visible repeat or pixel steps. Geometry alone cannot set the number.

Reproduce on the pinned product tree with this lab folder present and its existing locked dependencies installed: `node src/scenes/detail-study/envelope.mjs /tmp/envelope-e8dc96c.json`. The command does not launch a browser, a renderer or a network service.
