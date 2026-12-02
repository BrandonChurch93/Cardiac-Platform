# Invented case wall engine

This numbers-only module is a closed toy model of C-0417 in Priorbeat. Its labels, speeds, dimensions that are specified in the kit, stored comparison times, plan expectations, notices and pacing count come from `config/showcase.json`. The Wren key is stable; the display name comes from the current case JSON. Never give it scans or patient records. It predicts nothing about a person, treatment, device or medical outcome.

## Reproduce offline

No package installation, network, GPU, clock-driven simulation or third-party library. From the repository root with Node 20.20.2:

~~~sh
node --test src/engine/*.node-test.mjs
node src/engine/cli.mjs check
node src/engine/cli.mjs describe
node src/engine/cli.mjs run --fixture=v1
node src/engine/cli.mjs run '--paths=[[[42,42],[42,44]],[[42,46],[42,47]]]' --site=0 --map-site=0
~~~

`check` asserts geometry-derived case results, verifies all result bytes by canonical JSON SHA-256 across five independent full solves per state, prints run durations and returns nonzero on failure. Native tests additionally exercise independent path costs, gap and off-channel controls, changed coordinates with unchanged lengths, site disconnection, per-layer arrivals, a real background worker transport, cancellation and bad inputs. `describe` prints the actual coordinates of all sites and authored paths. `run` returns the complete computed result; a map is opt-in. The solver takes coordinate arrays, never a case table of desired outcomes or a named plan. The CLI's optional fixture switch only resolves a name to a mutable copy of the input strokes.

## Space, discretization and timing

- The unwrapped chart is named `wren-demo-wall-mm/v1`. Its local coordinates are millimetres, not screen pixels, normalized UVs or vertices in the visual atlas. `u` increases along each isthmus, `v` across it; the chart origin is the centre of its first cell. Dimensions are 80 × 64 × 3. Flatten `(u,v,layer)` as `u + 80*(v + 64*layer)`. The 26 sites in row-major stratified order are derived from the config seed; each starts at the inside face, layer 0. Layers 1 and 2 are the middle and outside face, spaced by half the demo's thinnest wall (1.05 mm).
- The three isthmuses are rectangular strips of tissue. Their first centreline cells are (33,30), (33,45) and (50,20). They are 34×9, 21×6 and 17×5 mm from the case, respectively. Their lower-left occupied cell centres are (33,26), (33,42) and (50,18). Cell width is 1 mm; continuous footprint extends half a cell beyond each occupied centre. Each opens into a narrow, authored exterior return. A band of healthy wall and three access paths connect the pacing sites to those circuits. Dead patch cells do not conduct.
- The cell fields use healthy muscle and the three channel speeds from the case in mm/ms (numerically equal to m/s). Channel 1's first five cells use its slower recorded entrance speed. The exterior returns go via rows 38, 54 and 12, detouring two cells beyond each gate before turning. The first 18.344, 26.929 and 40.700 mm of the respective returns after the entry gate are weak at an invented 0.10 mm/ms; the fractional last cell uses length-weighted slowness. Those three weak extents were **fitted** to the fictional case times. Other tissues and speed assignments are intentionally simple. No fitting or reading of reference durations happens at run time.
- Dijkstra uses six face-neighbours and half a step in each endpoint tissue, i.e. cost in ms = spacing × (1/speedA + 1/speedB) / 2. Costs are rounded to integer 0.001 ms ticks per edge. Shortest arrival fields are actual searches from the distinct selected pacing coordinates. A blocked source has no arrivals and `sourceAlive:false`; do not present that as a successful negative pace. For each of the three defined channel candidates, independent shortest paths traverse its full-width strip and its non-channel return, sharing only gates. Both must exist, close, be reachable from the selected site and exceed the deliberately invented 300 ms recovery time. The solver returns the actual cell sequence, along-path tick sequence and site-to-gate arrival.
- The configured channel identities limit which candidate circuits are investigated; this is not general cycle discovery or a model of cellular excitation. The four horizontal neighbours create a Manhattan metric for paths not aligned with the axes. Both return bridges and tissue connectivity are authored, not inferred anatomy. All depth layers share a footprint. The 1 mm grid does not resolve subcell conduction. Nothing here proves scar mass, identifies a safe plan, registers to the moving mesh, or measures medical efficacy.
- Every visitor stroke is an arbitrary polyline. Capsules of 0.51 mm radius about its segments mark cell centres at every depth nonconducting, including in the exterior return if it is crossed. Nothing infers coverage from line count, length or plan metadata. Off-channel strokes may still matter if they sever the only approach from a site. Diagonals and curves are discretized at the stated pitch. Treat separate polylines as separate strokes; a gap with an intact cell is a real route. Treatment points are a separate display measure spaced by arc length with both endpoints. Rounded millimetres choose the point count, adding an interval if an unrounded gap would otherwise exceed the configured physical cap.

## Integration

Use the companion declarations in `index.d.mts` and `client.d.mts`. A foreground caller should use `runInWorker` from `client.mjs`, not the synchronous `engine`. One dedicated worker per run makes AbortController termination immediate without waiting for a background event loop to pump. Progress counts the actual completed site fields. Swap committed UI results only after a completed, current request; invalidate on any edit, abort on route change, and do not export a stale or cancelled run.

~~~js
import {caseId, fixturePaths} from './index.mjs';
import {runInWorker} from './client.mjs';
const controller = new AbortController();
const paths = fixturePaths('v2'); // or real strokes picked in the local chart
const result = await runInWorker({
  caseId, paths, options: {mapSiteId: 0}, signal: controller.signal,
  onProgress: ({done,total}) => updateRunIndicator(done,total)
});
~~~

The worker accepts `{type:'run',requestId,caseId,paths,options}`; it emits `progress`, then one `result` or `error` with that ID. A cancelled client rejects with `AbortError`. Per-site maps are transferable Int32 arrays in ticks, with -1 for unreachable cells; request `siteId` to test one site, or omit it to test the full batch. A map requested during a one-site run must be for that site. The wall inspection API exposes the static cut plane mask, plus the 3D tissue code and channel ordinal. Tissue codes 0/1/2/3 are dead/healthy/weak/slow entrance, 4–6 are the respective channels, and 7–9 are the mixed weak-return cells. `speedsMmPerMs[code]` gives the actual local speed. Use a typed array's integer index directly; `-1` is never a time.

A display can sample the first arrival at tick `t` from the field, or scrub an induced circuit using a site's `entryTick`, then `(t - entryTick) % durationTicks` against the loop's cumulative `ticks` and `cells`. This is a deterministic seek, not an advancing simulation. No frame caches, film checkpoints or front-end pixels are generated by this module. Checkpoint cadence is not a measured film setting here.

## Model evidence, not a phase gate

On the isolated Linux x64 build sandbox (Node 20.20.2, Intel Xeon 2.90 GHz, four logical CPUs available) a single-threaded cold/warm series produced the values below. Each solve included every pacing site and one stored arrival field. Timing excludes worker startup, JSON serialization, browser rendering and UI updates. A physical phone or lowest-tier browser was not measured.

| Input | Result from grid | Geometry | Full run, ms (five repeats) |
|---|---|---|---|
| Empty | 410.000, 364.998, 452.002 ms | No lines | 69.845, 55.937, 41.958, 41.179, 41.206 |
| V1 | Loop 2 only, 364.998 ms | 18 + 19 + 24 = 61 mm; 6 + 6 + 7 = 19 points | 35.266, 35.332, 55.527, 36.024, 35.736 |
| V2 | No reachable loop from any of the 26 live sources | 28 + 18 = 46 mm; 8 + 6 = 14 points | 35.640, 34.484, 34.646, 34.786, 34.488 |

Canonical result SHA-256 (including site-0 map, numerical arrays serialized as ordinary arrays):

~~~text
baseline b9dc15a798b5a470ddc6c7131620afc5f6dfa006a598e7fd4cd57bb3d426a32c
v1       070da4ee2c0db4962470ee18f5b3e04ecf19a7184c82a8c184cc229e43f840a1
v2       b8a001d599ebcba91f0181c6846f91ae58256c41ce9df7f67882373d37c130a3
~~~

The reproducible recipe is the JSON fixture plus the commands above. Verification with browser picking on the actual beating mesh, registered scene distances, background worker startup in the deployed route, and end-to-end handoff remains separate work. R4-F and K1 are unchanged; this artifact makes no visual or clinical claim.

The separate `registration/` adapter now validates a **partial** chart-to-exterior map for one pinned mesh. Its README and machine receipt distinguish true surface lengths from these engine chart lengths, and identify the remaining unmapped centres. This does not change the engine output or demonstrate on-heart interaction.
