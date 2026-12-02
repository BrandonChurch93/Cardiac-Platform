# Silent live-product blocking / integration receipt

This is a seekable edit plan backed by the actual app registry and the atlas camera contract, not live product footage. It does not replace the Phase 1 drawing edit. A private local module accepts frame requests; every current picture request is held before drawing. There is no public render entry, music, prompt opening, clinical assertion, approved close-up measurement, 4K work or public media here.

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
2. The private entry now wires `makeFilmAtlas` and `prepareAtlasPose` to the existing SceneCore; see the dispatch contract below. The factory selector and raw seek in `src/main.ts` are unchanged. Do not select ordinary visitor, lab or standalone loop entry points as a substitute for private film dispatch.
3. Product owners still need frame-driven UI and registered tissue overlays: consume the route, cue range and fraction without wall-clock navigation or a remount, and implement the per-shot `delivery.missing` items. None is cleared by this clock. The visitor presently draws an atlas study; a route's named state is not proof of its material, geometry or animation.
4. Keep every output tagged as blockout until real review and track mapping. Do not silently use the ordinary atlas framing for F-01. The old drawings MP4, its grid plan and its receipt remain unchanged.

## Private frame dispatch (source only)

Build the local ESM library with `./node_modules/.bin/vite build --config src/film/private-build.config.ts`. Import `openPrivateFilm` from the generated `out/work/private-film-module/private-film.mjs`; pass it the caller's canvas to obtain a session. No HTML, public route, window global, default frame, timer, camera control, pixel reader or exporter is added. Do not serve or publish this local build. Its only output path is ignored and outside the product dist.

```ts
const session = openPrivateFilm(canvas); // no allocation or drawing
try {
  const state = session.dispatch({frame: 1740, purpose: 'private-blockout', output: 'metadata'});
  const result = session.dispatch({frame: 1740, purpose: 'private-blockout', output: 'atlas-frame'});
  // state.drawn === false; result.status === 'blocked', including engine-to-atlas-wave.
} finally { session.dispose(); }
```

An atlas-frame request must pass all checks before the first SceneCore allocation: not F-01, no macro hold, positive finite field strictly wider than the rejected 80 mm, a blockout pose, no missing deliveries, rest tissue with no overlay and no visible product composite. These are rejection gates, not a declaration that all wider fields or tissue looks have passed review. No caller-supplied clearance or alternate fixture is accepted. A cleared dispatch would create a preview-size, review-tier core using the film-only factory, apply the pose, and call `core.draw(frame)` exactly once. Every subsequent request repeats the gates. Today **all 2,700 actual picture requests are blocked**; no native, final, marketing, clinical or readiness output is offered.

On base `b57b01e`, all 70 files from a normal `npm run build` had the same names and bytes with and without the private entry (ordered names + SHA-256 contents via `tools/static-fingerprint.mjs`: `4b6387e141fbdd422a793ee9d799e6cd41f83535638068751f4e7460ebb4fa90`). The integer timeline and its original case-state source pin are unchanged from this base. Private `beat-clock.ts` derives rate runs from that getter's cue boundaries; the shutter suite compares every integer phase and every native tap. Visitor, lab and separate portfolio-loop code were not edited.

The private dispatch tests both outputs for every real frame, refusal before and after a simulated cleared draw, independent field/tissue/composite/delivery holds and malformed requests. Only a test-injected cleared state reaches the recording double; **no real shot is cleared by that test**. For a renderer-free replay, run `npm run typecheck:film -- src/film/film-beat.test.ts src/film/private-entry.test.ts src/film/private-build.config.ts` and `./node_modules/.bin/vitest run src/film tools/portfolio-path.test.ts src/core/sampling.test.ts src/world/heart/atlas.test.ts --maxWorkers=1`.

## Verification

Phase 2, base `7a5e9ad`: SceneCore.draw → native samples → film fixture.update(t) → unchanged atlas.update → beatSignals → actual tissue heartSignal. The film fixture converts the shared unwrapped timeline cycles C(t) to atlas-reference seconds, 60 × C(t) / reference BPM. Its private copy of the beat settings expresses the physical 160 ms atrial lead as C(t + 0.160) − C(t) in cycles. This preserves continuous phase in both chambers even when that interval crosses a rate change. No global setting, mesh, material or shader is edited.

The old frame-rate setter produced centered phases 0.133333 instead of 0.76 at frame 1740 (72 → 146 BPM) and 0 instead of 0.96 at frame 2100 (146 → 72). At 16 taps its worst absolute signal errors on those frames were 0.97455 and 0.11541. Both failures are retained as negative controls. The new CPU test runs the real SceneCore draw method, observes the real atlas material's signal binding before each would-be scene render, and uses no WebGL renderer. Across all 2,700 frames × (1 + 4 + 16) shutter samples the largest ventricular or atrial error versus independent wall-time endpoints was 4.42e−13; every result repeated exactly in reverse and seeded-shuffled order. Frame zero in that test is clock evidence only, not a macro image or approval.

Reproduce with `npm run typecheck:film -- src/film/film-beat.test.ts` and `npx --no-install vitest run src/film tools/portfolio-path.test.ts src/core/sampling.test.ts src/world/heart/atlas.test.ts --maxWorkers=1`. Both approved master files matched their manifest. The bar in `kit/04-LOOK.md` is unchanged; no pixels, visual match, registered overlay, audio, or publishable footage were demonstrated.

MEASURED on integrated source base `012791a`, December 2, 2026: both approved hashes matched before the new work. Seven non-rendering tests passed on one worker. All 2,700 chronological states matched both a seeded shuffle of all 2,700 and a reverse pass of all 2,700. The tests cover the 13 hard cuts, all registered route/state pairs, four exact landmarks, six minimum reading holds, physical non-macro camera geometry, phase continuity, errors on invalid input and a renderer-free atlas-interface test. Wrong fixture/aspect and the null macro gate cannot mutate the camera. The scoped TypeScript type check passed.

```sh
./node_modules/.bin/vitest run src/film/timeline.test.ts --maxWorkers=1
./node_modules/.bin/tsc --noEmit --target es2022 --module esnext --moduleResolution bundler \
  --resolveJsonModule --skipLibCheck --jsx react-jsx --allowJs --lib dom,dom.iterable,es2023 \
  --types vite/client src/film/timeline.test.ts
```
