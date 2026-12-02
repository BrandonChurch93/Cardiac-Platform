# F-05 independent CPU contact witness

The moving exterior first touches **the fitted, private support at centre frame 839** at both witnessed viewport sizes. Nothing touched a measured visitor floor. The stage ring is a CSS decoration; at arrival the projected contact point is above even its top border-box edge.

Frozen subject: `c4c03e0da3af4651c4da8b402a1edb129257027e`. Its direct parent is `747fabb6d2fa41b14511fb76e277e01b7c287a7b`. Both approved master hashes passed before building; neither master is an input to the geometry witness. The two clean production builds matched by recursive byte comparison and the project's static fingerprint: 70 files, 7,876,027 bytes, SHA-256 `4b6387e141fbdd422a793ee9d799e6cd41f83535638068751f4e7460ebb4fa90`. No browser was opened and no frame was drawn.

## What the geometry shows

| Independent centre-frame result | 1920 × 1080 | 1280 × 720 |
|---|---:|---:|
| At release, frame 720: vertical plane clearance (mm) | 81.637272 | 61.578668 |
| Frame 814: old screen-only path / physical carrier (mm) | 0 / 3.445747 | 0 / 3.099558 |
| Frame 838: minimum positive pre-contact gap (mm) | 0.001941459 | 0.001748407 |
| Frame 839: first finite-face contact | vertex 25,652, face 0 of support | same |
| Projected point y / CSS ring-box top y (CSS px) | 801.929935 / 817.641250 | 593.355367 / 603.621875 |
| Point above ring-box top (CSS px) | 15.711315 | 10.266508 |

`depth.test.ts` seeks from the last frame backward to the first, ignoring the study's returned clearance, lowest point, phase and membership flag. It authenticates the live exterior position/index bytes, reads the actual tissue material uniforms and independently transcribes its vertex deformation into scalar arithmetic. The live world matrix supplies the transform. All 74,734 referenced original vertices on all 149,500 indexed triangles were checked at every one of the 165 integer frame centres. These computations use CPU doubles, not raster pixels or GPU-readback precision.

Both support triangles are horizontal, occupy the four corners of the measured terminal x/z extent, share its diagonal, and stay fixed across the seeks. Strictly positive signed vertex heights imply every flat triangle is strictly above the plane at each of the 164 earlier centres. Positive plane clearance is a lower bound, not the general Euclidean distance to a finite face. At arrival the independently found world point is (16.286693573, −60.085750580, 22.926418304) mm. Its x/z barycentrics on support triangle 0 are (0.271959186, 0.044507374, 0.683533440), all strictly interior; reconstruction error is below 1e−10 mm. The next-lowest indexed vertex remains 0.060615540 mm above support.

Three controls distinguish finite contact from a low point near a plane:

- Raise the face by exactly the independently measured frame-838 gap. The first sampled touch changes from 839 to **838**, and every earlier frame has positive clearance.
- Raise it by 0.25 mm: the first sampled lowest vertex on or below the raised support and over its footprint occurs at 831 for both sizes. All earlier minima are above that height. Lower it by 0.25 mm: no sampled contact or penetration.
- Shift the rectangle sideways by twice its width, without changing its height. At terminal pose the signed plane distance remains zero, but the complete mesh and shifted rectangle are disjoint in x by 91.086552 mm. An infinite-plane-only witness would give the wrong answer.

## Scope of the existing projection and delivery checks

The supplied depth suite was also replayed unmodified. At both sizes its 165 bounding rectangles agreed with the old screen-only projection (maximum corner error 4.69e−13 / 4.10e−13 CSS px), while intermediate vertices did not all agree: at frame 780 the maximum per-axis displacement was 11.821697 / 5.384956 CSS px. Its held-source/release and terminal projected vertices matched within 5.33e−13 / 3.56e−13 CSS px; permuted seeks repeated. These are geometric comparisons on the same fixtures, not a visual match to captured imagery.

The support is deliberately fitted to the terminal mesh; there is no independently observed plane height. Carrier y explicitly compensates each frame's deformed minimum to realize an authored gap curve, and an affine lens adjustment preserves the earlier projected bounding box. This is a geometric construction, not a free-flight physics/contact simulation. The atlas has no visitor support mesh, and SceneCore's postprocess quad belongs to a separate scene. The original DOM witness measured a CSS glyph, figure, slot and canvas—not a miniature heart, tissue silhouette or floor in depth. Its separately measured slot and canvas agree at these two sizes, whereas the caption-bearing figure does not. The ring comparison uses that slot and the actual CSS percentages; it is not a measurement of ring ink, glow or a composited picture.

The real private entry refused **165/165 F-05 picture requests** with both `card-to-atlas-flight` and `stage-contact` still missing. A fail-on-construction core was never reached. The unchanged generic guard also refused all 2,700 actual timeline pictures in its existing metadata/refusal test. The guard source SHA-256 is `bebbac5b5a5495cca7aaa82b307f1a34f27e8e02c9165b947b2c72ba5d4ffd49` on both parent and candidate. Neither a shot nor either delivery hold is cleared. No continuous-time or shutter-sample collision, physical source emblem, visitor-floor/ring touch, shadow, sinking occupant, route composite, visible pixel, real-track timing, other viewport, or final is established.

## Inputs and replay

Integration scope: these projection numbers use the original 2D receipt and its frozen full stylesheet (`81d718b863858bf42d1baa762728fceebc174461394daa483e41a84f5e488efa`), not a newly measured visitor. The independent test also compares the live stage-ring declaration with the old one and checks that moving the historical ring from bottom 4% to 5% changes the numerical answer. An unrelated phone-disclosure rule is not a new ring measurement. Neither passing that check nor changing the directory to a real miniature automatically registers a new source or clears a film frame.

The witness reads the original native DOM receipt from Git object `f4d62c9c73b7eb049f3ed1e63e4109e5f292898f:src/scenes/route-audit/flight-endpoints-native.json`, SHA-256 `f8fe05cba2ece82f611c907e70c5fffdb5c211ef638f3f1b2160e8c7e3bea870`. It authenticates the archived box tuples rather than recapturing or silently substituting today's DOM. The compact input SHA-256 is `9dc19122c1224f79285df2561b1a33d8d919095a6c657fcfce2c72554873895b`, original atlas GLB `923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc`, study `stage-depth.ts` `37c303c035cf348ddcfb89701bcab04d03de7e31b64ebe652fe73bb6c0ff3d53`. Witness receipts (nine decimal places) are `1920.json` SHA-256 `ef73f952eb1238b0fa07b7a15880aa5494a2b11668c3ecb0ee6c391d12da452a` and `1280.json` SHA-256 `085c4feaf14fc03824678739c7ad5982cb8efdcb3f1f5b047538d565ab16f07d`.

With the project's locked dependencies and the native audit Git object available, run at the witness root:

```sh
npm run build
npm run typecheck:film -- src/film/stage-depth.test.ts src/scenes/film-depth-witness/depth.test.ts
CI=1 ./node_modules/.bin/vitest run src/film/stage-depth.test.ts src/scenes/film-depth-witness/depth.test.ts --maxWorkers=1
CI=1 ./node_modules/.bin/vitest run src/film/private-entry.test.ts -t 'seeks all 2700|rejects missing|checks field' --maxWorkers=1
CI=1 ./node_modules/.bin/vitest run src/film/stage-transfer.test.ts -t 'uses the real selected destination' --maxWorkers=1
```

In a shallow clone, fetch `agent/flight-endpoints` first for the original receipt. The two filtered commands intentionally omit an artificial positive dispatch and the old neutral-camera helper that calls the draw method on an inert adapter. Neither was needed for this no-draw assignment.
