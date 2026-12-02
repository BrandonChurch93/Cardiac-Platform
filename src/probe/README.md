# Visitor device check

The probe measures the shared live heart at each visitor level, not the calibration fixture. Install no additional packages: the runner, UI and code format are project-authored TypeScript/JavaScript with browser APIs and system fonts. The production renderer and atlas keep their notices in the main licence ledger and heart recipe.

## Integration

Call `mountProbe(container, createDriver, {fallbackStill})` on the local probe route. No renderer is created until the visitor starts the check. The return value is the unmount/abort function. The optional still is a local or embedded render of this heart, not an approved reference. Supply it with the static page for a pictured fallback on machines without WebGL 2. A missing still never substitutes simulated measurements: the page explains that the test could not run.

`createDriver(canvas, tier)` may return a driver or a promise. It must create the production scene on that canvas, set the actual visitor workload, and size its backing targets to the supplied `canvas.width` and `canvas.height`. The driver supplies synchronous `draw(integerFrame)`, `info()` and `dispose()`. Required info fields: `width`, `height`, `visitorTier`; optional `samples` and `fixture.triangles` are shown only on the page. A different tier or backing-buffer size invalidates the run. The visitor workload belongs to the scene, not this measurement UI: do not introduce a probe-only performance policy.

The preview box's CSS dimensions and display density are fixed for the duration of a run. Backing width/height are floored after applying the smaller of display density and the configured tier's pixel-ratio cap. Equal physical dimensions, triangle counts or sample counts are valid and visible; a tier name alone is not evidence that more work was done.

## Measurement and privacy

1. Make a fresh renderer per tier. Time creation, scene setup, the first draw and blocking readback separately. This is setup/first-frame time, not an empty browser or cold OS cache guarantee.
2. On the next animation callback, time exactly `perf.probeFrames` completed production frames, one per animation callback. A synchronous WebGL 2 one-pixel read from the presented framebuffer waits for prior GPU commands. The pixel value is never retained or reported.
3. Use a final callback boundary to include the last draw and display wait. FPS is frame count divided by whole elapsed wall time, not the mean of instantaneous rates. The nearest-rank 95th percentile uses the actual callback intervals. Counts include refresh waits and synchronization overhead, not just GPU execution time.
4. Dispose renderer and release its WebGL context before the next level. Interruption, visibility loss, a changed view size, context loss and incomplete runs never yield a code. The optional in-memory image is the final completed level, never a live render passed off as a still or vice versa.

The protocol contains a version, four rounded frame rates, and a typo check. It includes no device or browser strings, dimensions, timestamp, seeds, clipboard contents, persistent ID or session data. No cookies, storage, network endpoints, analytics or vendor lookups are used. The four measured numbers describe this run only and do not identify a graphics card. Cloud software-rendering codes only verify the format.

## Read a code

The form works offline. A local Node tool can also `import {decodeProbeCode} from './src/probe/code.js'` and call it with the pasted string. Format: `P1-<low>.<balanced>.<high>.<ultra>-<cc>`. Each canonical decimal integer is FPS in tenths; `cc` is a two-digit modulo-97 check over the ASCII body, using `r = (37 * r + charCode) % 97` from zero. The check detects transcription errors; it is not a signature or proof of authenticity. Do not compare codes across workload revisions without separately recording the build and measurement conditions.
