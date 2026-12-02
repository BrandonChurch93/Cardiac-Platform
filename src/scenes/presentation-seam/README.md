# Opt-in presentation events: CPU receipt, not a live-device pass

Base: `5ff8df071cfbf51526401d64d855c905eba6d568`. This branch changes the actual `SceneCore.draw` path used by capture and the live visitor; the four-line heart getter reads the actual mutable shader signal and current beat settings. No product component subscribes. There is no projection-study import, layout solver, landmark, UI placement, event-driven redraw, shader, asset or material change.

## What a consumer can read

`observePresentation(canvas, callback)` and `currentPresentation(canvas, expected?)` are exported by `src/core/presentation.ts` and re-exported by `src/core/visitor.ts`. Use the actual canvas, not the host's data attributes. The callback receives immutable typed events; the returned function unsubscribes. No global, DOM mutation or public review route is installed. A read alone does not subscribe or trigger sampling.

```ts
const stop = observePresentation(canvas, event => {
  if (event.kind !== 'world-sample') return; // respect event.reason; invalidate any old sample
  // If work is deferred, check currentPresentation(canvas, event) again before using it.
  // event.projection / view / model are frozen column-major number arrays.
  // event.layout is 'unavailable': there is no safe client-CSS placement here.
});
// At teardown: stop()
```

The event identifies the canvas, renderer/context generation and presentation serial. Serial counts successfully returned draw sequences per canvas, including draws with the same logical frame. Reset/failure diagnostics do not themselves advance it. The `frame` is the frame actually submitted, not the last resize stamp or a DOM clock. A retired core cannot draw, resize or publish on a reused canvas. `currentPresentation(canvas, oldEvent)` explicitly returns `stale` after replacement, reparent/route reset, resize, context loss/restoration, disposal, or loss of the last observer.

For a supported single-sample world pass, matrices and the active exterior mesh's `matrixWorld` are copied just after the world-render call and before the accumulation quad, camera offset clear and final presentation. `beat.time/vent/atrial` read the values set by `fixture.update(s.t)`; BPM, strength and the five mechanics values describe the fixture's current recipe, not independently queried GPU uniforms. `raster` is drawing-buffer size, not CSS. The packet is delivered synchronously only after the final default-target render call successfully returns. Its boundary is **Three's CPU draw submission return**, not a GPU fence, swap/present timestamp, scanout, compositor result or proof of displayed pixels.

The reader inspects the actual Three r187 world render list (not scene-name search or a declared triangle tally). It requires exactly one opaque item, no other transparent/transmissive items, no group/cut/scissor/override, expected whole indexed draw range, expected material/mesh relationship, full-size render target viewport and matching drawing-buffer dimensions. The renderer-accounted world-pass delta must be one call and exactly the indexed triangle count. Warm-up draws with extra work may be unavailable. Geometry identity is the actual POSITION and index attribute digests from the existing registration pin; `referenceGlbSha256` identifies that pin, not a per-frame GLB download/hash. The event includes mesh, geometry and material UUIDs and the face count. It does not expose a scene object, mutable matrix, renderer, or geometry buffer.

Authentication is lazy and asynchronous. First interested draw reads the two ordered typed arrays once, returns `checking-surface`, and does not retrospectively publish when Web Crypto finishes. A later real draw is required. A fixed/reduced-motion visitor may therefore remain unavailable until the next visitor-initiated redraw. A changed geometry/attribute/array/version starts a new check; an old digest completion affects only its old cache entry. As with Three uploads, mutating arrays in place requires marking the attribute for update. Unavailable crypto or mismatched bytes are not silently accepted. With no observer the seam does not read the render list, call the beat getter, digest geometry, clone matrices or query the GL context; no geometry or scene walk is added.

Additional visible surfaces (even an authentic registered branch), multisample accumulation, unsupported fixtures, partial/failed/interrupted draws and replacement owners do not yield a ready sample. A subscriber callback may unsubscribe/reenter; an older event cannot follow a later event to the next subscriber. A renderer failure still propagates to the original caller; it cannot publish the partially captured pose. Route/reparent events and resizes invalidate the prior value. A successful subscriber is not a layout consumer: DOM presentation epoch/content box, CSS clip/scroll, selected case target/revision, chart-to-tissue correspondence, silhouette, nearest face, labels and panel sizes are all **not supplied**.

## Reproduce the CPU checks

```sh
npm run typecheck
./node_modules/.bin/tsc --noEmit --target es2022 --module esnext --moduleResolution bundler \
  --resolveJsonModule --skipLibCheck --strict --allowJs --lib dom,es2023 --types vite/client,node \
  src/scenes/presentation-seam/presentation.test.ts
./node_modules/.bin/vitest run src/scenes/presentation-seam src/core/sampling.test.ts \
  src/world/heart/atlas.test.ts --maxWorkers=1
```

On this pin: five seam tests plus five existing sampling/atlas tests passed. The fake renderer and adapter exercise the shipping SceneCore, visitor and Three camera/scene graph, the actual ordered exterior buffers and actual Web Crypto. They do not allocate WebGL, load images, run a browser or draw pixels. `measured.json` is the reproducible compact numerical receipt (SHA-256 `0b76b2e6a833a450b08eb55d136890ac325306ed816a5a60bdea852b614bb58a`); per-run object UUIDs are not part of that snapshot.

| CPU observation | Result |
|---|---|
| Unobserved frame, then opt-in | Zero seam list reads, beat reads or hashes before subscription. First interested draw started exactly two digests; completion emitted no event. |
| Same frame 6, two camera positions | Serial advanced by one; view changed while frozen predecessor retained its matrix and beat. Captured a deliberately offset sample projection before its clear; listener ran after the final pass. |
| Resize and real visitor event wiring | Key rotation at fixed frame 19 did not read the host rectangle. Route reset invalidated the packet; after a real fit the new raster was 282×439, not the old size. No event returned a CSS rectangle. |
| Rejection and publication order | Bad accessor digest, extra visible mesh, unsupported fixture and four-sample accumulation stayed unavailable. Missing accumulation output is unavailable; a thrown or silently skipped final pass produced no new successful serial. A callback triggered another draw of frame 6: the second listener received serial 4, never the older serial 3 after it. Reentrant reset, context loss/restoration, same-canvas remount and old-core disposal did not revive an old sample. |

On-machine follow-up is still needed to witness the real WebGL renderer's list/counters and uniform/matrix agreement across an authenticated warm draw, reduced-motion/fixed frame, orbit/resize, remount/context restoration and an actual presented frame. No physical display timing, GPU precision, pixel contents, runtime budget, FI-4/PL-2 paint synchronization or working label feed was tested here. A future host must bind case selection and a measuring/painting layout epoch to this presentation or continue to report unavailable.
