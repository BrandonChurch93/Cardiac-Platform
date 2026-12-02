# Silent live-product blocking / integration receipt

This is a seekable edit plan backed by the actual app registry and the atlas camera contract, not live product footage. It does not replace the Phase 1 drawing edit. There is no render entry, music, prompt opening, clinical assertion, approved close-up measurement, 4K work or public media here.

## What a seek returns

Import `filmState` from `src/film/timeline.ts`. Call it with a zero-based integer in the half-open interval [0, 2700). Each result is fresh. It includes the shot, [first, out) bounds, the shot/cue fraction, hard-cut flag, case moment, exact route and named heart state, editorial case history, beat rate/phase, atlas-space camera and frame-specific landmarks. Four landmarks: first frame 0, stage contact 839, treatment stop 2100 and heart alone 2699. The 839 contact is on the last F-05 frame, one frame before the following downbeat. These are default-grid landmarks, not measurements from a track.

|Seek|Route / state|Meaning|
|---|---|---|
|0|S-1, hidden underlay / rest|F-01 macro diagnostic only. Numeric lens intent, but field width and physical camera origin remain null. No fallback distance is used.|
|839|FI-1 / rest|Wren selected and on stage. The card-to-atlas flight and contact are pending.|
|2100|PL-3 / run|The stop event changes the editorial case history. Registered treatment lines, tissue wave and trace still need a deterministic painter.|
|2699|S-1, hidden underlay / rest|Pulled back to the heart alone; all case-history flags reset. No CTA, title, end card or prompt.|

Interface URLs are made with the production `screenPath` and `sectionPath`, round-tripped through `resolveRoute`. Patient screens use the configured demo case, not a copied slug. The guide's actual six case moments use its configured screen sequence; F-08 separately names the temporary peel state on FI-9. A site anchor in a clean shot is an invisible underlay identifier, not a request to show or navigate the site.

Widths outside F-01 are blockout framing in units of configured heart length, not measured macro limits. Camera targets/positions are in millimetres in atlas rest space. Angle is vertical FOV in degrees; azimuth/elevation are radians and roll is zero. Camera interpolation is an absolute-time closed-form response using the existing S-hero token and has no frame history. The resting/fast rates come from the invented case; the seek result's phase integrates them continuously, including across the stop.

## What the lead can wire

1. Replace the placeholder `filmState` getter in the lead-owned capture API with the pure function. Exposing the getter need not render or navigate. Keep errors for frames outside the body. The clock field identifies this as a silent default grid.
2. For a future authorized blockout, `prepareAtlasPose(core, frame)` verifies the actual `phase-1-atlas-heart` fixture and landscape aspect, then applies the lens, atlas-space target/orbit and nominal rate to the existing SceneCore. It does not call draw, start the visitor clock, apply the requested patient state, or mount UI. F-01 returns `applied: false` before any mutation while the macro field is null.
3. Product owners need a frame-driven UI/atlas adapter: consume the route, cue range and fraction without wall-clock navigation or a remount. Implement the per-shot `delivery.missing` items, register the case engine output on the tissue, and feed the integrated beat phase into atlas sampling. Merely changing the rate in the current core does not apply the integrated phase. The visitor presently draws an atlas study; a route's named state is not proof of its material, geometry or animation.
4. Keep every output tagged as blockout until real review and track mapping. Do not silently use the ordinary atlas framing for F-01. The old drawings MP4, its grid plan and its receipt remain unchanged.

## Verification

MEASURED on integrated source base `012791a`, December 2, 2026: both approved hashes matched before the new work. Seven non-rendering tests passed on one worker. All 2,700 chronological states matched both a seeded shuffle of all 2,700 and a reverse pass of all 2,700. The tests cover the 13 hard cuts, all registered route/state pairs, four exact landmarks, six minimum reading holds, physical non-macro camera geometry, phase continuity, errors on invalid input and a renderer-free atlas-interface test. Wrong fixture/aspect and the null macro gate cannot mutate the camera. The scoped TypeScript type check passed.

```sh
./node_modules/.bin/vitest run src/film/timeline.test.ts --maxWorkers=1
./node_modules/.bin/tsc --noEmit --target es2022 --module esnext --moduleResolution bundler \
  --resolveJsonModule --skipLibCheck --jsx react-jsx --allowJs --lib dom,dom.iterable,es2023 \
  --types vite/client src/film/timeline.test.ts
```
