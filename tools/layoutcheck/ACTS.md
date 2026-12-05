# The reading "acts": what the judge does with a pointer, keys and openings

This file belongs to `acts.mjs` (the reading named `acts` in `readings.mjs`). `README.md` is the owner's and is not changed by this
reading; what the lead ordered into the README about this reading stands here, and every figure below is also printed in the
reason of the observation it decides, so it reaches `audit.json` with every pass.

Every number in this reading is PROVISIONAL until the look sample and prints as such in its reasons.

## The lead's rulings of December 5, 2026, provisional until the look sample

These are the lead's rulings on this reading as the builder holds them. Every reason the reading prints cites the ruling it
rests on by its number here ("ACTS.md, ruling N"), so that a reader of `audit.json` finds the words in the tree. No reason cites
the minute of a mail. Where the lead holds a ruling otherwise than it stands here, his word governs and this file is mended.
Numbers 1 to 12 are the lead's own (his R1 to R12). His 13 to 18 belong to the reading under load, which is not this one, and
are left free. 21 and after are his later rulings on this reading, numbered by the builder in the order they came.

1. Depth 1: the judge presses the controls of the resting view only. Every reason says "at depth 1".
2. A download is refused: a press that asks for one is recorded and nothing is written. A press that changes the address is
   recorded and the page is loaded again. The count of presses is printed for every view.
3. The fold is not applicable only where the chain of presses never reached the caps, and the reason says "at depth 1". The
   limit is printed: an overflow reached only through a control inside an opened panel is not looked for.
4. A dimmed panel keeps 0.8 of its ink at rest (1 - othersDim of the config), within 0.05 either side.
5. The dimming is not applicable only where the view never held two panels at once in anything the judge opened. Where the
   chain holds two, it is read once there.
6. Settled is two readings within 0.5 px of each other; the bound is 2,000 ms. Not settled reads unproven, with the frames seen.
7. A panel flat at rest: not applicable, "was flat at rest". The facing is satisfied only where one panel at least stood turned
   at rest and every turned one faced the visitor and went back.
8. Light is a rise of 8 levels, across 16 px at least; on glass it is read in a band of 4 px inside the edge.
9. Light is counted beyond 24 px from the pointer only. The reason always says that an eye must tell light from the ring.
10. The reading is made at the still address. A page that does not answer the pointer reads unproven and the reason says so,
    naming the page as one that answers no pointer. Unproven never counts as a pass at the gate, and such a page is never filed
    as not applicable.
11. The turn: a drag of one eighth of the width, in 8 steps; 1 px.
12. The fold is read at all four sizes; the facing at 1920 and 1280; the dimming and the light at finger sizes read unproven:
    "a mouse at a finger size; the kit names no hover for a finger". Not in this reading: text sharp while a panel turns
    (`kit/03-METHOD.md` line 249), which is owned by no clause.
21. Acts are not cut to save seconds. What is left of a turn after the reset key is read on the canvas's own pixels.
22. The reset key (the config's `motion.interactions[11].values.resetKey`): the remainder is read inside the box the tissue held
    at rest.
23. The caps are the config's lines: `layout.panels` at every width; one panel in all between the medium breakpoint and the
    wide one; below the medium breakpoint `layout.panels` alone, a sheet counted as the main panel. Wide is two keys, the width
    and `layout.breakpoints.wideMinHeight`. The band is the judge owner's; the reading makes none of its own.
24. The ink: the core of the strokes decides; the sum is printed with the words that it decides nothing. The 0.05 does not move.
    Pages of known opacity (0.5, 0.8 and 1), flat and turned, are read on every pass and the core must come back within the
    limit on each, or the pass stops at the self-test. The cause and the figures stand in this file.
25. The corner's 1 px is printed provisional, with its reason.
26. No panel open: unproven. On a view whose glass half is not read the light clause never reads satisfied, and a failure of the
    tissue half stays a failure. The observation's own reason says that the glass half was not read, and why. The list of such
    views is printed from the audit by a command of its own; the lead rules on "not applicable" only with that list before him.

## The ink of a dimmed panel: the core decides

Clause `light/other-panels-dim`: while one panel has the pointer, every other panel must keep `1 - othersDim` (0.8) of its ink,
within 0.05 either side (ruling 4). The 0.05 has not moved.

What decides is the ink at the core of the strokes (`inkCore`: of the pixels of the panel's box that show any ink, the ink of the
one at the 99th part of a hundred), dimmed against rest. The sum of the ink over the box is printed beside it with the words that
it decides nothing. This is ruling 24, provisional until the look sample.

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
PROVISIONAL, with this reason, in the reason of every observation of that clause (and so in `audit.json`), by ruling 25.

## The views where the glass half was not read

Where no panel is open there is no edge of glass to light, and the half of the clause that names the glass cannot be read
(ruling 26). On such a view the light clause is never satisfied:

- the tissue lit and followed the pointer: UNPROVEN;
- the tissue did not light, or its light did not follow, on a page that answers the pointer: FAILED, as anywhere;
- at a finger size: unproven, as every view of that size (ruling 12).

In each case the reason itself says "no panel is open, so there is no edge of glass to light, and the half of the clause that
names the glass was not read (ACTS.md, ruling 26)", and the observation carries `facts.glassHalfNotRead: true`. So the list can
be made from `audit.json` alone. A command makes it:

```sh
node tools/layoutcheck/acts-unread.mjs <the pass's audit.json>
```

It reads the audit and writes nothing. The pass's own printed lines are `cli.mjs`'s and are not this reading's to change, which
is why the list is a command of its own.

## Not read by this reading

- Text sharp while a panel turns (`kit/03-METHOD.md` line 249) is owned by no clause.
- An overflow reached only through a control inside an opened panel is not looked for (rulings 1 and 3).
