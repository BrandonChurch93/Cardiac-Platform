# F-05: Wren card release and stage registration

The private scene moves the actual existing atlas study from the selected directory emblem to the neutral FI-1 camera projection. This is a geometric piece of the shot, not a rendered composite or evidence of contact with a floor. The public card contains no miniature heart: the selected anchor is for **Tobias Vellquern**, invented case C-0417 (data key `wren`), and its 35 px CSS ring contains a rotated square and line.

## What executes

- On real, separately mounted routes, `src/film/stage-layout.ts::readWrenCard(document)` selects the exact IN-2 gallery link via the product route builder and checks the displayed name. It reads the link, visible emblem and inner client box. `readWrenStage(document)` verifies the FI-1 case route and measures its actual atlas canvas, including its backing size. The snapshots are read-only and use the same unzoomed viewport coordinate system. Do not substitute IN-2's separate stage, window centre, entire card or a slot guessed from a CSS percentage.
- Pass the two snapshots to `src/film/stage-scene.ts::createStageTransferStudy(source, destination)`. Call `seek(frame)` and `dispose()` on that private scene. Each integer seek updates the existing atlas via the integrated film beat and applies the pure `stage-transfer.ts::transferAt` similarity directly to the real scene camera projection. No render, route navigation, drawing API, mutation of the visitor, or new mesh/material is involved.
- At frames 675–720 the model's projected bounding diagonal fits the 33 px inner diameter of the CSS ring. It releases at the second F-05 cue, frame 720. The row-22 lift/flight/settle times (150/650/300 ms) are proportionally retimed to the 119-frame release-to-contact interval, not played at visitor wall-clock speed. The centre travels on a straight screen-space path and the scale interpolates logarithmically using E-std and a smoothly introduced S-hero settle. At frame 839 the similarity is exactly the identity in the FI-1 stage canvas. The camera fit uses the **backing** aspect while embedding its projection at the **CSS** bounds.

## Evidence and limits

The independent ordinary-product witness is `agent/flight-endpoints@f4d62c9c73b7eb049f3ed1e63e4109e5f292898f`. It followed the real link at two sizes; the smaller numeric fixture in `F05-WITNESS.json` is checked against the SHA-pinned original. These are native layout measurements only. The geometric comparison separately uses all 74,734 referenced exterior vertices from the original atlas GLB, the actual atlas material's beat uniform, and the neutral camera configured by the existing SceneCore draw method with inert render calls.

| Viewport | Source centre, CSS px | FI-1 canvas, CSS px (x, y, w, h) | Modeled exterior at 839, CSS px (x, y, w, h) |
|---|---|---|---|
| 1920 × 1080 | 114.5625, 512.625 | 432.265625, 319.78125, 986.96875, 565.75 | 777.64, 417.86, 293.63, 384.93 |
| 1280 × 720 | 83.203125, 447.546875 | 48.625, 278.296875, 777.40625, 369.6875 | 340.46, 342.38, 192.06, 251.53 |

The start/pre-release/release probes put every exterior point within 14.577 px of the source centre (16.5 px inner radius). At contact the maximum coordinate difference against separately projecting each original deformed vertex into the neutral FI-1 camera was below 5e−13 CSS px. Mid-flight centre and scale were checked at frames 721, 780 and 838. All 165 camera matrices and material signals were identical in chronological, reverse and seeded-shuffled order at both sizes.

The DOM witness did not measure a tissue outline or a 3D floor. Its live beat frame was not pinned to film frame 839; the figures above are the projected film-time model, not visitor pixels. No real card mini-atlas, room-depth flight, contact surface, route composite, incumbent-heart sink, UI occlusion, or matched-pixel transition has been demonstrated. The study is a private centre-frame geometry API, not a shutter compositor. The existing private capture guard still refuses all 165 F-05 picture requests with both delivery items intact. F-01, portfolio loop and ordinary product are unchanged.

## CPU replay

```sh
git fetch origin agent/flight-endpoints
git show f4d62c9:src/scenes/route-audit/flight-endpoints-native.json | node cut/check-f05-layout.mjs
npm run typecheck:film -- src/film/stage-transfer.test.ts
./node_modules/.bin/vitest run src/film/stage-transfer.test.ts --maxWorkers=1
```
