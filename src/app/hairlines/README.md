# The heart's hairline labels

One flat layer over the heart's stage: at most `layout.hairlines.max` labels, each a dot on the tissue, a hairline
`layout.hairlines.widthPx` wide and its words. `solver.ts` places them; `index.tsx` draws them from the scene's own
drawn event. Every number is read from `config/showcase.json` by name.

## Spots

A label that shows only when asked for has a spot: a round target `layout.minTouchPx` wide on its dot. A click, a tap,
Enter or Space selects it. A press opens nothing; the label opens at the release, after a press the scene says ended
"lifted".

### Crowded spots

Where two spots stand nearer than a fingertip is wide, a press or a pointer goes to the spot whose centre is nearest
(`target.ts`). Each target is cut to the share nearer its own centre than any other spot's. No spot is left to the
keyboard alone, and the order in config decides nothing, with one exception:

- On the line exactly midway between two centres the point is in both targets, and the later spot in the page (the
  later in config) takes the press. `target.test.ts` holds this.

### The keyboard's outline

The outline of a focused spot is the room's own rule for every button (`src/ui/room.module.css`); this folder's
stylesheet gives a spot none. A cut target cuts its outline with it, so a cut spot focused by key draws its outline
whole on a piece of its own, which copies the spot's computed outline and takes no pointer.

### Walls

No label, line or spot stands under a wall, and a pointer over a wall rests on no spot. Which marked elements
(`data-layout-role`) are walls is in `surfaces.ts`, in two lists: the walls (the glass roles, read from
`src/core/pointer-light.ts`, and chrome, chip, card and notice) and the not-walls (the stage, where the labels stand).
No role is a wall or a hole by default: `surfaces.test.ts` fails when a role the layout marks is in neither list or in
both. `smoke-surface.mjs` runs the layer in a page with the marked stage present.

### Words and lines around a spot

Rulings of the lead, 5 December 2026. The solver (`solver.ts`) holds them; `audit` in the same file names each one
that an answer breaks, and the tests judge the search by the audit.

- (i) A spot's own words stand no nearer to it than half the least touch size: the reach of a finger whose middle is
  on the spot. The spot's whole travel through the beat counts (the nearest of its places). The size is config's
  `layout.minTouchPx`; `frame.ts` gives the solver half of it by name and the solver holds no number of its own.
- (ii) Every label's words and line keep the same distance from every OTHER spot, asked for or not. A line starts on
  its own dot, so where two spots stand nearer to each other than that distance the line keeps as far from the other
  spot as its own dot is: it leaves its dot away from the other spot. PROVISIONAL; `smoke-sites.mjs` prints every such
  pair by screen and size with its distance.
- (iii) At a touch size no words stand below the heart while a slot on another rail is free: below is the rail of last
  resort. A touch size is a coarse first pointer, or a window narrower than `layout.breakpoints.medium`; either one
  (`touchSize` in `frame.ts`). The layer asks the browser both: the pointer, and the window by the layout's own
  question for that breakpoint (`mediumQuery`), never by its own width, which a scrollbar makes narrower than the window.
- A label shown from the load has no spot, so (i) asks nothing of it; (ii) and (iii) hold for it as for any label.
- A panel row's line to its source is not a label's line and these rules do not move it.
  Whether row lines are drawn at all (none below the medium breakpoint) is asked by the same `mediumQuery`, not by the
  layer's width (`sourceLines`, `Scene.mediumOrWider`).

## Sites that are seen

A label, a row's line and a spot go to a site only while the site is seen (`seen` in `frame.ts`), asked of each frame
alone. The scene's word for it is `visibleThroughBeat` on each anchor of the drawn event: true when the site faces the
eye and is unhidden at every frame time of the beat for the present view, false when not, null while that answer is not
worked out. The layer reads the word when it is true or false; where it is null or absent, `facing` stands in.

A label on a site that is not seen leaves with one of two reasons (`HiddenReason` in `solver.ts`): `turned-away` when
the site does not face the eye, `behind-tissue` when it faces the eye and nearer tissue stands before it. Either way a
selected label keeps its selection and comes back when its site is seen again.

A named limit: the solver keeps a line clear of other labels' dots, of surfaces and of rows' lines, not of bare sites.
A site with no label and no row's line paints nothing of this layer's, so a line may pass over its place.

## Smokes

`node src/app/hairlines/<smoke>.mjs <new folder outside the repo>`. Each says at its head what it reads and what in it
is FIXTURE or SURVEY COPY. None is the judge (`tools/layoutcheck`), and none is product evidence where it says so.

A smoke that builds for itself builds through the one helper every smoke under `src` uses, `buildInto` of
`src/app/smoke-build.mjs`: the build's real steps, read by name from the `build` line of `package.json`, into its run
folder. A step the helper does not know, or a step that fails, stops the smoke before a page is opened; past the build
the smoke prints the build line with exit 0. `src/app/smoke-build.test.ts` holds every smoke under `src` to that.
`smoke.mjs`, `smoke-real.mjs` and `smoke-box.mjs` read the `dist` that `npm run build` wrote.

`smoke-mark.mjs` reads, on a held page and on a moving one, how long after the judge's mark (the heart ready) the first label is placed.
The layer places nothing before a drawn event carries an envelope, so a page read at the mark may hold no label. Its
places are stand-ins; only its times are a reading.
No smoke removes anything.
