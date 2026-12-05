# The reading "acts": what the judge does with a pointer, keys and openings

This file belongs to `acts.mjs` (the reading named `acts` in `readings.mjs`). `README.md` is the owner's and is not changed by this
reading; what the lead ordered into the README about this reading stands here, and every figure below is also printed in the
reason of the observation it decides, so it reaches `audit.json` with every pass.

Every number in this reading is PROVISIONAL until the look sample and prints as such in its reasons.

## The ink of a dimmed panel: the core decides

Clause `light/other-panels-dim`: while one panel has the pointer, every other panel must keep `1 - othersDim` (0.8) of its ink,
within 0.05 either side. The 0.05 is the lead's ruling of December 5, 2026, 2:11 AM MT and has not moved.

What decides is the ink at the core of the strokes (`inkCore`: of the pixels of the panel's box that show any ink, the ink of the
one at the 99th part of a hundred), dimmed against rest. The sum of the ink over the box is printed beside it with the words that
it decides nothing. This is the lead's later ruling of December 5, 2026 (the ink and the corner), provisional until the look sample.

The cause, measured on this reading's own fixture pages on December 5, 2026: the sum moves when the browser changes how it smooths
letters, and the core of a stroke does not.

- A flat panel at rest is painted with coloured edges on its letters: 4,082 such pixels on the fixture's panel at rest. The same
  panel given an opacity has none: 0 while dimmed.
- So a flat panel dimmed to exactly 0.8 reads 0.756 by the sum of its ink, and 0.801 at the core of its strokes.
- A turned panel reads the same by both measures (0.803 by the sum and 0.804 at the core at 0.8).

The measure is held to known answers on every pass. Six fixture pages take a known opacity, flat and turned, and the reason of each
must print that opacity to one decimal place, or the pass stops at the judge's self-test. The figures are those of the builder's
run of December 5, 2026, 3:30 AM MT, on his machine:

| panel  | opacity | page                          | must read | at the core | by the sum |
|--------|---------|-------------------------------|-----------|-------------|------------|
| turned | 0.5     | `acts-dim-half-wide`          | failed    | 0.502       | 0.502      |
| turned | 0.8     | `acts-light-tissue-only-wide` | satisfied | 0.804       | 0.803      |
| turned | 1       | `acts-no-dim-wide`            | failed    | 1           | 1.003      |
| flat   | 0.5     | `acts-flat-dim-half-wide`     | failed    | 0.501       | 0.472      |
| flat   | 0.8     | `acts-flat-wide`              | satisfied | 0.801       | 0.756      |
| flat   | 1       | `acts-flat-no-dim-wide`       | failed    | 1           | 1          |

To one decimal place a figure holds its opacity exactly when it lies within 0.05 of it, which is the limit and no wider.

## The corner's 1 px (PROVISIONAL)

Clause `light/pointer-light-on-tissue-and-nearest-glass` names "the nearest edge of glass". Where the point of a panel nearest the
pointer is a corner, two edges meet there and neither is the nearer. The reading takes every edge within 1 px of the nearest
(`ACTS.light.cornerPx`) and reads the better lit of them. The 1 px is the builder's own figure: no kit line names it. It is printed
PROVISIONAL, with this reason, in the reason of every observation of that clause (and so in `audit.json`), by the lead's later
ruling of December 5, 2026 (the ink and the corner).

## The views where the glass half was not read

Where the tissue lit and followed the pointer and no panel was open, there is no edge of glass to light. The clause reads
UNPROVEN there ("the half of the clause that names the glass was not read") and the observation carries
`facts.glassHalfNotRead: true`. After a pass:

```sh
node tools/layoutcheck/acts-unread.mjs <the pass's audit.json>
```

prints the list of those views. It reads the audit and writes nothing. The lead rules on "not applicable" only with that list
before him. The pass's own printed lines are `cli.mjs`'s and are not this reading's to change, which is why the list is a command
of its own.

## Not read by this reading

- Text sharp while a panel turns (`kit/03-METHOD.md` line 249) is owned by no clause.
- An overflow reached only through a control inside an opened panel is not looked for (depth 1).
