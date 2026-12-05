# The phone and tablet sheet

Below the medium breakpoint (`layout.breakpoints.medium`) the workspace is one screen: the heart above, and one sheet
below it that carries the pane and its tools. `PhoneRoom.tsx` lays the screen out, `PhoneSheet.tsx` is the sheet,
`sheetPosition.ts` holds its two positions and every rule for moving between them, `phoneMotion.ts` reads its times
and curves from `motion`, and `phoneKeys.ts` reads its sizes from `layout.phone`. Every number is read from
`config/showcase.json` by name.

## Two positions

The sheet's top rests at `layout.phone.sheetRestTopShare` of the window's height and rises to
`layout.phone.heartTopShare`, never above it. Only its height changes; its bottom is the window's bottom. The page is
never longer than the window.

## The guided case

The guide says where it is about to aim (`guideAim.ts`) before it scrolls there. The sheet rises before the aim for a
target that does not fit whole in the resting sheet's body, does not lower between targets of one screen, and lowers
when the guide leaves the screen or ends, unless the visitor moved it meanwhile. Under reduced motion the two tops are
taken at once.

A chart point the guide names is brought whole into the sheet's body before the pointer is placed (`aimIntoView.ts`):
the body scrolls by the least whole pixels that put the pointer's ring inside it. No clearance is added; the product
has no key for one.

## Named limits

### The rise passes the raised line for a few frames

At rest the raised sheet stands on the line. In the rise, the spring of motion row 1 (`S-panel`, "one slight bounce")
passes the line and settles back on it:

| window | the top passes the line by | the spring's own peak there | of the travel |
|---|---|---|---|
| 390x844 | 0.84 px | 0.856 px | 0.5 hundredths |
| 834x1194 | 1.18 px | 1.211 px | 0.5 hundredths |
| 375x667 | 0.66 px | 0.677 px | 0.5 hundredths |
| 360x640 | 0.64 px | 0.649 px | 0.5 hundredths |

Read by `verify-phone-guide.mjs` on the built pages: every frame's top during a rise by the handle and during a rise
for an aim. The spring's own peak is worked from its mass, stiffness and damping in config and
is 0.0051 of the travel between the two tops. The smoke fails a rise that passes the line it settles on by more than
that peak; the only allowance is the rounding of the two printed tops. No clamp and no other curve (the lead,
5:03 AM MT, 5 December 2026). It is on the look-sample list.

### The pointer's ring is brought into view up and down only

`aimIntoView.ts` moves the box that scrolls the chart up or down, never sideways. Below the medium breakpoint the
layout leaves no room for a ring to stand left or right of the body's visible part: the body is as wide as the window,
the chart stands 16 px inside each of its sides, and the ring reaches 5 px left and 6 px right of the point. At
1920x1080 and 1280x800 the chart is as wide as the box that scrolls it (1475.19 to 1816.05 both, and 864.13 to 1209.91
both), so a point within 5 px of the chart's left edge or 6 px of its right edge would have its ring partly outside
that box. The guide's four points stand at least 61 px inside it. `verify-phone-guide.mjs` reads all four edges of the
ring and fails a ring that is not whole.

### Only the nearest scrolling box is moved

`scrollBoxOf` takes the chart's nearest ancestor that scrolls up and down. A box that scrolls inside another box that
also hides the point is not handled: the outer box is not moved.

### The movement is made at once

The box is moved in one step, with no curve and no clearance beyond the ring's own edge; the product has no key for
either. It is on the look-sample list, together with the ring standing on the body's top edge under the handle.

### The smoke's "two frames later" reading is taken by frames, not by the clock

`verify-phone-guide.mjs` reads the rise two animation frames after the aim and expects the rise to be drawn then.
How long two frames take hangs on the machine: in runs made between 6:25 and 6:32 AM MT on 5 December 2026 they came
499 to 1,609 ms after the aim (32 readings), in the evidence run made alone straight after 23 to 105 ms after it
(48 readings). In all 16 of the slow readings taken with motion the rise of 450 ms was still drawn, and in 15 of
them the top had moved less than 12 px from rest: the rise had begun late as well. So slow frames alone do not explain the one
"no rise is drawn" line seen at about 6:19 AM that day, before the smoke printed the milliseconds; its cause is not
known. The smoke now prints the milliseconds beside the reading and in the failure line. The reading is not held to
the clock.

### Where the scene never draws, the beat line does not move

On a page where the heart's host stands, the beat line keeps no clock of its own: while it plays, its place is the
time of the picture the scene last drew (`createBeat` in `src/app/beat.ts`, through `followDrawn`; the lead's order of
5 December 2026, 8:48 AM MT). If the scene never draws, no time comes, and the playhead stands where it started. The
play control still changes its word and still tells the scene, and the scrubber still moves the playhead under a
hand or a key; Play itself moves nothing.

Read on the built page on 5 December 2026 at 390x844 and 1280x800, on PL-2, with the canvas refused a WebGL context
by the reading's own script: the heart's host held the words "The moving heart could not start on this browser. The
demo screens remain available." and no canvas; no drawn event came in the 10 seconds read; the line said it was
playing and stood at 212 ms throughout, through a Pause and a Play; End and one step left put it at 832 ms.

Two more things follow from the same rule. Where pictures come seldom (a slow machine), the playhead steps with them
instead of gliding. And where the scene stops drawing for a while (the heart off screen, a hidden tab), the line
stands for that while and is at the next picture's time when one comes.

Where no heart's host stands on the page, and where the line is held (a study frame, the film), the line runs on its
own clock as before.

### The scrubber: the playhead under the press, and where it is not

The scrubber is a native range input laid over the trace. Its thumb is `--beat-thumb` wide (typed once, on `.beat`
in `src/ui/phone.module.css`; the lead's ruling of 5 December 2026, 10:13 AM MT) and the input stands one thumb wider
than the scale, half at each end, so the thumb's middle runs the scale from end to end and a press brings the
playhead to stand under it. Read on the built page on 5 December 2026: within 0.5 px at 390x844 and 834x1194 (a
finger, `src/app/verify-phone-beat.mjs`, which fails above 1 px) and within 0.9 px at 1280x800 (a mouse; one
millisecond is 1.19 px wide there).

Three things stay as they are:

- The half thumb at each end fills the gap between the scale and its neighbours (the play control before it, the
  rate after it). A press in that gap puts the playhead at that end of the scale.
- With a mouse, a press on the thumb where it already stands takes hold of it and moves nothing until the mouse
  moves: the playhead may then stand up to half a thumb from the press (read at 1280x800: 4 px and 4.7 px). A
  finger's tap always brings it under the tap.
- Firefox and Safari are not read on this machine. The thumb has a rule for each engine.
