# Portfolio loop camera and beat — source blockout

The card is one front-facing shot of the existing atlas, alone on black. The camera travels a shallow arc (seven degrees to either side), with no zoom, elevation change or roll. The planned method calls for a returning path; the still camera is its fallback. This is a separate, full-heart camera, not an F-01 field measurement.

`portfolioLoopState(frame)` accepts integer frames 0–249; frame 250 is a virtual seam sample, never an encoded duplicate. The current card config gives 250 frames at 30 fps (8⅓ seconds), precisely ten resting beats at 72 BPM. Changing config to a fractional number of beats fails closed. The screenshot uses the same master camera and state at frame 0, not a second composition.

`preparePortfolioLoopPose(host, frame)` prepares the master-aspect atlas camera with the existing SceneCore view and rate controls and sets the isolated scene background to black. The state declares no text, UI or audio; it rejects a non-atlas fixture, additional scene roots, and attempts to refit a narrower aspect. It does not construct an application, check DOM pixels, advance the clock, draw, or export anything. Nothing in the application imports this module.

## What the CPU check established

The original GLB SHA-256 is `923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc`. The current default drawing layer is the fused, indexed exterior, including its outflow walls and coronary crests; cavity and independent artery/vein meshes are hidden. The calculation projects every one of its 74,734 referenced vertices (149,500 triangles), deformed with the production beat field, for all 250 integer frames. That is 18,683,500 vertex poses against one perspective per frame. The three crops are fixed, centered cuts of the same 1,600 × 800 master, not three camera fits.

|Crop|Minimum horizontal inset, master px|Minimum inset to any edge, master px|
|---|---:|---:|
|2:1|554.16|98.94|
|4:3|287.49|98.94|
|1:1|154.16|98.94|

The limiting edge is vertical on frame 64. The heart occupies 68.76%–71.87% of master height. The lowest projected exterior point stays at least 92.24 master pixels to the right of the projected bounding-box center. These are geometry measurements, not measurements of antialiased or shaded pixels.

The seam test compares the camera, production atrial/ventricular signals, and two deformed original landmarks at five samples spanning the join: −1, −0.5, 0, +0.5, +1 versus the same samples one whole loop later. Maximum component differences must be below 1e−10. Neighboring differences match across both sides, the camera crosses front without stopping, and the beat and landmarks actually change. Each of the ten cycles is checked; all 250 master states also repeat in reverse seek order.

## Reproduce and limits

```sh
npm run typecheck:film -- src/film/portfolio-loop.test.ts
./node_modules/.bin/vitest run src/film/{case-state,timeline,portfolio-loop}.test.ts --maxWorkers=1
```

The expanded scoped typecheck and all 21 tests passed on base `d30a2eb` plus this change. No browser or renderer ran, and no media was generated. The required 45 dB pixel seam, appearance of tissue and highlights in motion, black/no-text output pixels, encoded size, audio-track absence, and screenshot-to-first-frame pixel identity remain unverified. This does not change the parts register, the macro refusal, or any quality gate.
