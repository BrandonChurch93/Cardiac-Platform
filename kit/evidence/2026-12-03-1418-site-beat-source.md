# Cardiac Platform · The opening beat no longer controls the tissue canvas in source

Historical checkpoint: the [manager's 2:41 PM decision](2026-12-03-1446-opening-order-and-result-alignment.md) supersedes this note's reading of a line-only first picture. It is allowed and is not the named fallback; the line must beat and reveal the heart. The tests and observations below remain as recorded.

December 3, 2026 · 2:18 PM MT. This is a private source check after [the pictured Status 087 failure](2026-12-03-1406-first-light-and-two-desktops.md), not a new numbered status or a picture of the repair. The earlier real browser showed a line before a heart and then darkened the heart. Those are two separate problems.

## What changed and what was checked

The candidate is `0640f6df907101d629240876c9b7229c16d87b82`, directly on the pictured `ab06c8cae503f025f5b50068f9a42d2bf63328a2`. The lead checked the incremental Git bundle (`3170730db94d419082eee739904ae23b447d039a322005e38621a2a42ab78049`), parent, paths and source. No changes to `src/world/` or the showcase config; the heart meshes, map data, shaders, camera parameters and beat remain those of the parent. The patch changes the site document, bootstrap, three runtime/loading files and four tests. It was not merged into the product.

MEASURED in source and CPU tests: the 55% canvas-opacity rule is gone. The one-beat decoration animates and removes only its SVG. It can finish without waiting for the light heart or its later detail; early genuine input can dismiss it without selecting a different loader. In reduced motion the ECG waveform does not animate. On the first sized draw, the light heart requests its full detail without waiting for the decoration. Arrival queues the update: applying it and drawing it on the visitor's usual cadence precede setting the full-detail flag. There is no timer to manufacture a sample.

In separate disposable source directories the lead reproduced the three regression failures on the exact parent and all **26/26 candidate checks** in nine files, plus both type checks. Two independent fault injections did what they should: setting the full-detail flag during application rather than after drawing failed two tests; drawing moving tissue off its normal cadence failed one. There was no renderer, new photo, built site or download measurement in these checks. The [four actual stages](https://www.perplexity.ai/computer/a/c0ca5001-3116-4df7-8058-e9ae39e27507) and [native dimming comparison](https://www.perplexity.ai/computer/a/ce67ab46-2049-477b-84f7-2885dfa0bf93) remain evidence of the parent only.

## What remains open

The ordinary new document still starts with the native page and ECG line; genuine tissue still depends on hydration, a mounted host, asynchronous model data and the first sized WebGL draw. The correction does not establish a first presentation with **both line and heart**. No line-only fallback has been adopted, nor should a poster, hidden text, artificial delay or extra draw be used to pass this check.

The next private source step is to see whether the same real light atlas can start in its ordinary root placement independently of hydration, then hand the very same canvas and running beat to the app without blocking text or input. If that still cannot ensure simultaneous natural presentation, record the limit. A later visual check must distinguish the first actual new-document presentation from the first convenient sample. Line without tissue is a failure; a missing first presentation is indeterminate. No public address, new graphics reservation, installation, film render or audio spend.
