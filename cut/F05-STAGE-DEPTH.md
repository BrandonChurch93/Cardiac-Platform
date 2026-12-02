# F-05 — private depth and contact receipt

The existing FI-1 visitor has **no physical support surface**. The production atlas fixture contains only the GLB meshes; only its fused exterior is visible. The ring is the `.stageSlot::after` CSS decoration in `src/ui/room.module.css`; the plane in SceneCore is a compositing quad in a separate scene. The card emblem and stage bounds in `F05-WITNESS.json` are 2D measurements, not observations of room depth.

`src/film/stage-depth.ts::createStageDepthStudy(source, destination)` adds a physical carrier to the isolated atlas study, not the visitor. `seek(frame)` updates the real organ's translation and uniform scale. `getSupport()` returns copies of two world-fixed collision triangles. The support footprint is the terminal deformed exterior's x/z bounding rectangle; its height is the terminal minimum y. It is intentionally **fitted to** the neutral arrival, not an independently discovered floor. The release z (half the measured atlas thickness toward the eye) and lift term (one quarter of its height at peak) are authored blockout choices. The support is not drawn.

The original release (720) and arrival (839) are unchanged. During flight the camera stops tracking the moving carrier; a calibration in the private projection restores the previous bounding rectangle, not the positions of individual interior points. At frame 780 the maximum interior/vertex displacement relative to the old screen-only path was 11.82 px / 5.38 px. All 165 bounding rectangles matched the earlier registration within 5e−13 CSS px. Every projected exterior vertex matched at the held source, release and terminal pose within 6e−13 CSS px.

| Independent CPU result | 1920 × 1080 | 1280 × 720 |
|---|---:|---:|
| Release vertical clearance over the private plane | 81.63727 mm | 61.57867 mm |
| Frame 814: old screen-only study / new carrier | 0 / 3.44575 mm | 0 / 3.09956 mm |
| Frame 838: smallest positive pre-contact gap | 0.00194146 mm | 0.00174841 mm |
| Frame 839: distance of indexed tissue vertex to finite support triangle | <1e−13 mm | <1e−13 mm |
| Frame 839: projected contact point above top of CSS ring border box | 15.7113 CSS px | 10.2665 CSS px |

Both layouts reached vertex 25,652 at (16.28669, −60.08575, 22.92642) model mm. These numbers are outputs, not inputs to the solver. Tests independently deform all 74,734 referenced original GLB vertices using the actual tissue material's signal, apply the organ's world matrix, compare signed distances, and verify that the terminal point lies on a finite face. A positive signed distance to the plane bounds clearance from either triangle below; it need not equal the Euclidean nearest-face distance when outside the footprint. Shifting the support by ±0.25 mm turns terminal contact into measurable penetration or separation. Every centre-frame seek was repeated in permuted order.

The last row uses the current CSS rule and witnessed slot boxes. It is not a pixel measurement: **contact with the private face is not contact with the visitor ring**. No shutter-time collision, physical source card, shadow, sinking prior occupant, visual clearance or shot clearance was proved. The public bundle, private output guard and both F-05 holds are unchanged; nothing was drawn or captured.

```sh
npm run typecheck:film -- src/film/stage-depth.test.ts
./node_modules/.bin/vitest run src/film/stage-depth.test.ts --maxWorkers=1
```
