# Deformed atlas pointer-hit study

This is a local development fixture for the existing invented beating atlas, not a medical model or a product interaction. It does not import itself into any product screen, add dependencies, or change any engine/configuration values. The specimen and materials come from the existing project; see the repository's ASSETS.md for their provenance.

## Run locally

From the repository root with its locked dependencies installed, run:

```sh
npm run dev -- --port 4215 --strictPort
```

Open `/src/scenes/picking-study/index.html` on that local server. Click the specimen or the background; the reticle marks the actual selected raster sample. The controls step the beat by a single configured film frame or orbit the camera. For the automated witness, keep the server running and use a local Chromium executable in a second shell:

```sh
CARDIAC_CHROME=/path/to/chrome node src/scenes/picking-study/verify.mjs /tmp/atlas-picking-evidence
```

The runner writes JSON and lossless stills to that private directory, not into source control. It blocks external requests and runs one browser with two sequential contexts: 960 × 850 CSS pixels at DPR 1 and 390 × 844 at DPR 2, both displaying the same fixed 720 × 536 non-MSAA raster. The small viewport exercises CSS-to-framebuffer coordinate conversion, not native touch or a physical phone.

## What a hit means

1. Draw the existing atlas with its own beat at a deterministic frame and the fixture's perspective camera. In a separate depth-tested pass use that same camera, per-mesh transforms, visibility, material sidedness, source index order, beat shader and beat signals. One color attachment stores the front-most mesh/face ID; a float attachment stores the perspective-correct deformed local point. Missing float-target support is a failure, not a fallback.
2. Derive a camera ray from the actual browser pointer event's framebuffer sample centre. Independently deform the original indexed vertices and intersect every visible triangle, including any visible branches. Require CPU/GPU agreement on mesh and face and check float-position error against the configured beat-mirror tolerance. A miss or disagreement never snaps to another surface.
3. Only for the registered exterior send the measured face, deformed triangle, hit and incoming local ray to the engine's unchanged `fromDeformedFace`. The engine decides whether the rest/chart correspondence is valid. An accepted hit stores the face, original indices and barycentrics; `attached` follows those same vertices through another phase. Rejected, occluded or unregistered hits do not get chart coordinates.

## Controls and limits

The automated checks include known site 11 at frame 0, site 19 at frame 6 and 20° orbit, and site 15 at frame 8 and 32° orbit (wide only); a tracked anchor; a solid chart rejection; a background miss; and a deterministic replay. In a reverse view, the runner intersects the hidden target triangle on the same ray for the depth comparison. In a separate control it shows and hides the atlas's own optional vessel group, then clicks the same pixel in both states: the previously accepted exterior is physically covered by an unregistered vessel. Neither test places artificial geometry in the scene.

This is an exhaustive, intentionally slow reference implementation for fixed test poses, not a production picker, all-pixel guarantee or frame-rate claim. It supports the existing opaque indexed primitives; it does not establish transparent-surface policy. No other hardware, browser engine, touch/stylus input, or continuous live motion was qualified. Only five of the engine's 26 existing sites are mapped; the other 21 remain rejected. No chart length, patch, registration policy, tissue shader or specimen asset was changed.
