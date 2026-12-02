# Atlas close-view diagnostic

This lab measures a frame from the real, running atlas fixture. It neither edits the heart nor exports a film. The only output suitable for the public repository is data: no approved pixels, generated stills, contact sheets or browser dumps are committed.

## Reproduce one private still

From the repository root with its locked dependencies installed, run:

```sh
node src/scenes/detail-study/capture.mjs 080b83cc8736bd0a6a7549776cc434584c0200cb 32 /tmp/atlas-32-private
```

The output directory must be new and outside the checkout. The root must have the pinned capture, atlas, config and lockfile. The runner builds the app from this tree, starts one loopback-only browser session, suppresses the initial render and requests the final tier with final pixel dimensions. No live UI, screenshot, image-generation call, new package, paid service or publication is used. It extracts pixels directly from the capture's canvas. The three private outputs are the native still, a 1:1 crop sheet with source coordinates, and a machine receipt. The approved originals are hashed and used only as visual references outside the runner.

Frame 18 is chosen for the whole-shutter rest interval of this atlas's beat. The geometry reader applies the scene's aspect-dependent scale and finds the first visible front-facing indexed triangle at x=15, y=−16 mm as viewed from +Z. This point is near a raised vessel, a branch and the surrounding surface; the framing is not a distance to the center of the whole specimen. The camera field is measured across the perpendicular plane through this surface point. Other parts of the curved surface are at different distances; a 9×9 perspective ray lattice measures that range but does not claim global depth extrema or an along-the-surface arc length.

Examine the untouched 3840×2160 output for placement, then the native-pixel areas for resolve, obvious repetition, stair-steps and tissue-material structure relative to R4-F. The crop sheet uses no resampling: upper left is muscle left of the central vessel, upper right straddles the aim point, and the lower row samples upper-right and lower-right areas of the capture. If the narrow view fails, repeat once at 64 mm on the same revision, same focus point, frame and tier, with a different private directory. Only a passing tested width can replace `film.closeUp.minFieldMm: null`; otherwise keep the field open. A changed atlas, shader or light rig needs its own inspection; this lab does not certify the anatomy or a future film frame.

## Fused-surface revision

The separately authorized one-frame study uses integrated revision `3e3ba702298010525553dad407c85830ef10765c`. Its heart tree is identical to `8c5f572` and its capture core to `080b83c`. Geometry was rechecked: float VEC3 positions, scalar indices, four hidden cavity shells, unchanged resting-beat deformation and the same scene scale. The added byte VEC4 region attribute drives material properties and does not change vertex positions. The old pick ray now hits the fused wall, not the former vessel. For this revision aim at x=4, y=−5 mm; a fresh front ray supplies z. Projected native crops include nearby FJ2643 and FJ2673 branch geometry. Use field width 80 mm, 25% wider than the prior failed 64 mm: this tests the smallest considered next step without retreating to a whole-organ portrait. One attempt only at this revision.

To reproduce either study after main has changed, make a clean worktree of its pinned revision, copy only this lab folder into it from the study branch, and run `npm ci` there. Run the command above with the appropriate revision, width and new private output path. Never make a clinical or cross-revision claim from this metrology.
