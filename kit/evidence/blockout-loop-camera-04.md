# Portfolio loop camera: geometry and exposure

The card camera is now usable from source. It holds the atlas in the same camera for the 2:1, 4:3 and square crops, and returns to the front through ten resting beats. No card, portfolio screenshot or tissue footage was rendered. The 45 dB image-seam test still has no result.

## What the camera actually did

The lead independently checked the [frozen source](https://github.com/BrandonChurch93/Cardiac-Platform/blob/dc8738fe6f1a2e708c3a3ae03354b071961caa2c/src/film/portfolio-loop.ts) against the current scene and atlas. The test substitutes a recording object for the WebGL device. `SceneCore` still constructs the original atlas from its packed geometry and maps, sizes it, sets the view, updates the actual beat uniform and steps its shutter as it would for a draw. The only visible mesh was the fused exterior, with identical position and index bytes to the separately pinned GLB. No graphics context was opened and no shaders or framebuffers were used to produce pixels.

MEASURED: between frames 0 and 249 inclusive, the projected, beat-deformed CPU mirror of every referenced exterior vertex stayed in front of the camera and inside all three centered crops. The active perspective matrix included the actual subpixel offset of each exposure. The closest edge was the bottom at frame 64 in every crop and at every tier ([numerical receipt](portfolio-loop-camera-path.json)).

| Sampling | Exposures across 250 frames | Closest edge, master pixels |
|---|---:|---:|
| 1 per frame | 250 | 98.9414 |
| 4 per frame | 1,000 | 98.5525 |
| 16 per frame | 4,000 | 98.4784 |

With 74,734 referenced vertices and 5,250 exposures, the test checked 392,353,500 projected vertex positions. The 16-sample union in top-left master coordinates was x 553.7684–1022.6865 and y 124.2418–701.5216, inside the 1,600 × 800 master. That union is a box over all frames, not a rendered silhouette or an estimate of highlight bloom.

## Why the first version was not accepted

The [first camera version](https://github.com/BrandonChurch93/Cardiac-Platform/blob/7104a0313c7e19a718abcb03cbbb53dbe0877c77/src/film/portfolio-loop.ts) closed at integer sample times. Its proposed native frame 0, however, clamps the first half of a multi-sample exposure to zero; its virtual endpoint did not. The lead reproduced mismatches in two of four review taps (up to 6.25 ms) and eight of sixteen high-quality taps (up to 7.8125 ms). That is not proof of a visibly bad join, but the states were not the same.

The card alone now samples one whole loop later. Logical 0–249 use native 250–499; only the comparison probe uses logical 250/native 500. Those extra indices are numerical samples, not extra delivery frames. The original film sampler, camera, material and application were not modified. At the join and the frames on both sides, the recorded camera matrix and both actual beat signals matched one complete loop later to at worst \(2.09\times10^{-14}\). The original zero-time failure remains a negative control.

`npm run loop:geometry` repeats the full measurement and writes the private numerical receipt. Compare `out/work/phase-2-evidence/portfolio-loop-dc8738f/camera-crop.json` with `kit/evidence/portfolio-loop-camera-path.json`. `npm test` includes a shorter version as well as the original exhaustive center-sample and boundary tests. The product test suite passed 58/58; the 70-file static bundle remained `9e3221a9aee88fc5558854161ca3383f567f92bebc189ec64e09b644251e9455`.

UNKNOWN: actual decoded frame-to-frame PSNR, tissue and highlight appearance in motion, black or text-free output pixels, encoded file size, an absent audio stream and initial-still pixel identity. No finished loop, score or Phase 1 gate change follows from this work.
