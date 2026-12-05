# Wave fields

Two fields over the conduction model's wall, for the scene to draw. Both are made from the engine's own walk
(`src/engine/grid.mjs`, `arrival`). No existing engine file is changed and nothing goes through the worker.

A field is an `Int32Array` over the wall: `ticks[u + 80*(v + 64*layer)]`, in ticks of `tickMs` (0.001 ms).
`-1` means no time: the cell is dead, cut by a visitor's line, or not reached. Layer 0 is the inside face,
layer 2 the outside face.

## The every-beat wave

`every-beat-wave.mjs`, outside the engine. `every-beat-wave.test.mjs` is its test; `npm test` picks it up.

The wave of an ordinary beat comes up from the patch's low edge. Its starts are every cell that
- is alive with no line drawn,
- has a place on the drawn heart (`placed-cells.json`),
- is on the border of the placed cells (one of its four neighbours has no place, or is off the chart),
- lies in the chart's columns up to 18 (`lowEdge.lastColumn`).

On today's model that is 39 cells, all healthy muscle, in columns 14 to 18 and rows 12 to 47. They all fire
at time 0, on layer 0 as the pacing sites do. The column bound is the surveyed end of the low edge; the test
holds the count and the bounds, so a changed model or a changed place fails the test instead of moving the wave.

The field is the least, cell by cell, of the engine's single-start fields: `leastOf(fields)`. That is the same
field as one walk begun at all the starts at once. The test holds it to such a walk, written out again in the
test with no heap, so the helper is not held to itself.

```js
import {everyBeatWave, leastOf, starts, lowEdge} from './every-beat-wave.mjs';
const wave = everyBeatWave(caseId, paths);   // paths: the visitor's lines, as the engine takes them
wave.ticks        // Int32Array, 80*64*3
wave.tickMs       // 0.001
wave.starts       // the 39 cells: {u, v, layer: 0}
wave.startsAlive  // how many fired; a start under a line does not fire
```

The helper reads no file at run time and uses nothing of node or of the browser. It imports the engine's
`grid.mjs`, `geometry.mjs`, `index.mjs`, `wall.json`, the config and `placed-cells.json`.

Measured on today's model (5 December 2026), no lines drawn:
- it takes 54 to 85 ms to compute here (39 walks of the wall);
- it reaches every alive cell; the last placed cell is [62,12], at 272.4 ms on layer 0 and 275.6 ms on layer 2;
- it reaches the three loop entries at 41.5, 38.5 and 66.1 ms.

What it is not. It is not a pacing site's field and no pacing site is one of its starts. The low edge is a rule
about the chart and the placed cells; it is not a reading of where a real beat enters a real wall.
