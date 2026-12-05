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
