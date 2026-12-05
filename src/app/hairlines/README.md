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

## Smokes

`node src/app/hairlines/<smoke>.mjs <new folder outside the repo>`. Each says at its head what it reads and what in it
is FIXTURE or SURVEY COPY. None is the judge (`tools/layoutcheck`), and none is product evidence where it says so.

A smoke that builds for itself builds through the one helper every smoke under `src` uses, `buildInto` of
`src/app/smoke-build.mjs`: the build's real steps, read by name from the `build` line of `package.json`, into its run
folder. A step the helper does not know, or a step that fails, stops the smoke before a page is opened; past the build
the smoke prints the build line with exit 0. `src/app/smoke-build.test.ts` holds every smoke under `src` to that.
`smoke.mjs`, `smoke-real.mjs` and `smoke-box.mjs` read the `dist` that `npm run build` wrote.
No smoke removes anything.
