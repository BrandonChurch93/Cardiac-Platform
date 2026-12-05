# Anchor sites

Where each hairline label's dot sits on the heart, surveyed from the product's own model.
Nothing here is placed by eye.

## Files

- `model.mjs` reads the model: the conduction wall (`src/engine/index.mjs`, `grid.mjs`, `wall.json`),
  its pin to the drawn heart (`src/engine/registration/surface.mjs`, `pin.json`), and every mesh of
  `src/world/heart/cardiac-atlas.glb`.
- `survey.mjs` measures the sites, their normals, facing, travel over a beat, and the labels the model
  has no place for.
- `sites.json` is the survey's output. `config` holds the exact lines proposed for `config/showcase.json`.
  `measured` and `unplaced` hold the measurements.
- `sites.test.mjs` is the test. `npm test` picks it up.

## The rule for a site

For a speed label: among the chart cells of that tissue that the registration puts on the heart, the cell
farthest (in whole cells, any direction) from a cell of another tissue or a cell with no place on the heart.
Ties go to the cell nearest that tissue's centre, then the lowest v, then the lowest u.
`holdsWithinMm` is that distance: the label's number holds for every cell that near the site.

## The tolerance

Half a unit of the last digit the label prints: 0.005 m/s for a speed, 0.05 mm for 2.1 mm, 0.5 mm for
11 mm and 23 mm. Inside it the label is true as printed; outside it the printed digits are wrong.
For a length it is never more than `checks.measureToleranceMm` (0.5 mm), the kit's rule for every
distance on screen.
On the surface means within 0.001 mm of the outside mesh: the sites are written to 0.0001 mm, and
0.001 mm is under a hundredth of a pixel at 1920x1080.

## What the test fails on

- A label's number differs from the model's value at its site by more than the tolerance.
- A site is off the outside surface, its face and weights do not give its point, or its chart cell
  does not land on it.
- The tissue changes within `holdsWithinMm` of the site.
- `sites.json` is no longer what the survey measures (the model, the heart file, the beat, the camera
  rule or a label's number changed).
- A label is neither placed nor listed as unplaced with a reason that still holds.
- The survey's camera is not where the product scene stands its own.
- A site does not face the default camera at one of the 25 frames of a beat (30 frames a second, 72 beats a
  minute), has no clear line of sight to it at one of them, or is nearer the right chamber's shell than the
  main chamber's. The test prints each site's least facing cosine over the 25 frames.

It reads the sites from `cases.wren.sites` in config once they are there, and from `sites.json` until then.

Not covered: a label listed in `layout.hairlines.labels` whose anchor has no site.

## Write the file again

    ANCHOR_SITES_WRITE=1 npx vitest run tools/anchor-sites/

## The canvas boxes

`measuredCanvas` in `survey.mjs` was read from the BUILT page on this branch (`npm run build`, the served `dist`, Chromium with
SwiftShader, `?studyFrame=0`, scroll at the top), on the local merge of the subject tip ed1d764, at 1920x1080 and 390x844, on
`/app/case/c-0417/findings/rhythm/wave/` (FI-4), `/app/case/c-0417/plan/result/` (PL-4) and `/app/case/c-0417/plan/safety/` (PL-5),
off the scene's own readout (`document.getElementById('priorbeat-heart').priorbeatReadout().canvas.cssBox`). All three screens gave
the same box at each size. They set only where a site
lands in pixels. Facing does not depend on them.

## The pin

The sites stand on the pin in `src/engine/registration/pin.json`. On 5 December 2026 the lead chose the front pin
("try 13"): origin [37.88280104784036,-22.53202569330144,31.714773862594967] mm, normal [0.7366,-0.0436,0.6749],
roll 82 degrees, box [[0,46],[-54,6],[4,49]] mm. `measured.view.places` gives, for each measured canvas, where the
tissue that is not healthy and the ends of the recorded plan lines (v1, v2) fall at rest, and `measured.sites.<id>.onScreen`
where each site falls, in page px and as a share of the heart's box. These are computed from the model and the measured
canvas box. The scene draws no wave, scar, channel or plan line on the heart, and reads no site until config holds them.
