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
- has a place on the drawn heart (`src/core/placed-cells.json`),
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
`grid.mjs`, `geometry.mjs`, `index.mjs`, `wall.json`, the config and `src/core/placed-cells.json`.

The product does not read this helper. It stands under `tools/`, and the product imports nothing from
`tools/**`. Today its only reader is its own test. If the product is ever to read a wave field, the data
moves to `src/core` by a tracked move, when someone asks.

Measured on today's model (5 December 2026), no lines drawn:
- it takes 54 to 85 ms to compute here (39 walks of the wall);
- it reaches every alive cell; the last placed cell is [62,12], at 272.4 ms on layer 0 and 275.6 ms on layer 2;
- it reaches the three loop entries at 41.5, 38.5 and 66.1 ms.

What it is not. It is not a pacing site's field and no pacing site is one of its starts. The low edge is a rule
about the chart and the placed cells; it is not a reading of where a real beat enters a real wall.

## The loop's field

`src/engine/loop-field.mjs`, one new file in the engine. `loop-field.test.mjs` here is its test; `npm test` picks
it up. The test sits here so that `src/engine` gains one file only.

The engine's loop is a closed path of cells. This file gives every cell a time on one turn of it. The rule is
a try-out: one way, as the engine's own search goes. The engine finds a loop with two walks; here each is run
to its end instead of stopping at its goal:
- the walk through the loop's own channel, from the entry gate, over the cells of that channel and the two gates;
- the walk back, from the exit gate, over the tissue outside the channels, begun when the first walk comes out.

A cell of the loop's channel is timed by the first walk. Every other cell is timed by the second. Each cell is
shown at its time less whole periods.

```js
import {loopFields} from '../../src/engine/loop-field.mjs';
const {loops, tickMs} = loopFields(caseId, paths);   // paths: the visitor's lines, as the engine takes them
for (const l of loops) {
  l.id, l.name, l.channel, l.entry, l.durationTicks, l.ms   // as in the engine's result
  l.exit, l.throughTicks   // the exit gate, and when the first walk comes out of the channel
  l.ticks     // Int32Array: the cell's time less whole periods, 0 <= t < durationTicks; -1 where dark
  l.periods   // Uint16Array: the whole periods taken off; the walk's own time is ticks + periods*durationTicks
  l.reached, l.wholePeriodsMost
}
```

The loops are the engine's loops, by the same rule: both walks arrive, the turn is longer than the recovery
time, and some pacing site reaches the entry. The test holds them to `engine(...)` for no lines, for both
stored plans, and for a line that cuts the pacing sites off from one loop. A cell on the engine's own loop path
is shown at the engine's own time. The entry gate ends the turn: its walk's time is one whole period, shown at 0.

No existing engine file changes, no pinned hash moves, and the worker does not use this file. The test holds
that `worker.mjs`, `client.mjs`, `index.mjs`, `grid.mjs` and `geometry.mjs` do not name it.

Measured on today's model (5 December 2026), no lines drawn:
- it takes 11 to 46 ms to compute here (three loops, three walks each);
- the periods are 410.000, 364.998 and 452.002 ms; the engine reports 410, 365 and 452;
- the first walk comes out of the channel at 164.030, 63.300 and 43.002 ms;
- of 15,360 cells, 6,087, 5,547 and 5,424 are lit; of the 1,001 alive cells with a place on one layer, 790, 610 and 569;
- cells with no period taken off: 1,113, 540 and 399. With one: 4,959, 4,971 and 5,025. With two: 15, 36 and 0.

So most of the wall is lit after the turn has come round. The way back runs along the loop's own return path
first, and the healthy wall is reached about when the entry is. On the picture the healthy wall lights from
beside the entry in the first tenth of a second of each turn.

### The truth list

Say these wherever the loop's field is shown.
- The other two channels stay dark. Neither walk enters them.
- It goes one way. The wave does not meet itself, and nothing here is block or collision.
- Each cell is shown at its time less whole periods. Most of the wall has one period taken off; a few cells two.
- There is no jump in it. Two lit neighbours are never further apart, counted round the period, than one step
  of the walk; the test holds this. Where the shown time goes from the period's end to 0 is the turn's end,
  on 8 to 13 pairs of cells. A looping picture runs through it. A still chart of times shows it as a line.
- The loop's own path, and its own channel, are shown within the first turn, at the engine's own times.
- A loop that no pacing site reaches is not given, as in the engine's result.
- It is a field of the invented conduction model. It is not a model of cellular excitation and proves nothing medical.
- The rule that drops a turn shorter than the recovery time is the engine's, copied here. A line can only take
  cells away, so it cannot make a turn shorter, and no test here reaches that rule. Taking the rule out of
  the file left every test passing.
