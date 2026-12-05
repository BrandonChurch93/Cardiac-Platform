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
- `src/core/placed-cells.json` is the registration's cells as data. It stands in the product tree because the
  product reads it, and the product may not import from `tools/**`. It is the one file under `src/` that is
  this tool's: written there and read there by this tool, with no copy in this folder. It says, for every cell
  of the chart, whether it has a place on the drawn heart and which chamber it lies over. See "The placed cells" below.
- `sites.test.mjs` is the test. `npm test` picks it up.
- `scar-truth.mjs` is the truth instrument for the tissue layers (Scar, Channels), run by hand against the built product.
  `scar-truth-core.mjs` is its judgment, with no browser in it. `scar-truth.test.mjs` tests that judgment;
  `npm test` picks it up. See "The scar's truth instrument" below.
- `page-boxes.mjs` finds the page's boxes over the canvas for that instrument. `page-boxes.test.mjs` tests it;
  `npm test` picks it up. See "The page over the canvas" below.
- `wall-bodies.test.mjs` holds the wall in every body the product loads to the pin. `wall-bodies.mjs` is its reader.
  `npm test` picks it up. See "The wall in every body" below.
- `row-sites.mjs` is a survey, run by hand against the built product: the rows each screen shows, the site the config
  names for each, and the line the page draws from it at rest. `row-sites-core.mjs` is its pure part;
  `row-sites.test.mjs` tests that part, and `npm test` picks it up. It judges nothing.
  See "The rows and their sites: a survey" below.
- `row-input.mjs` is that survey's second pass, with input: the pointer over each row, a press, and focus where a row
  takes it. `row-input-core.mjs` is its pure part; `row-input.test.mjs` tests that part, and `npm test` picks it up.
  It judges nothing. See "The rows with input: the second pass" below.

## The rule for a site

For a speed label: among the chart cells of that tissue that the registration puts on the heart, the cell
farthest (in whole cells, any direction) from a cell of another tissue or a cell with no place on the heart.
Ties go to the cell nearest that tissue's centre, then the lowest v, then the lowest u.
`holdsWithinMm` is that distance: the label's number holds for every cell that near the site.

For the thinnest wall (`wall-thinnest`) the place is the lead's rule of 5 December 2026, not a measurement. Among the
cells that are dead, have a place, lie over the main chamber, and are in sight of the product's camera at its first
stand at every one of the 25 frames of a beat with a facing cosine of 0.3 or more: the cell farthest from the nearest
of a cell that is not dead, a cell with no place, a cell over the right chamber, and the chart's edge. Distance is a
straight line on the chart, 1 mm a cell; the edge lies one cell beyond the last row or column. Ties go to the cell
nearest the middle of the dead cells that have a place. Today that is cell [27,41], 4 mm from the nearest bound.
Its number is recorded, not measured: the engine has one thickness (2.1 mm) for the whole chart. The drawn heart's
own wall at the site is in `measured.sites.wall-thinnest.drawnWallAtTheSiteMm`.

## The placed cells

`src/core/placed-cells.json` holds one letter for each cell of the chart, `rows[v][u]`: `.` no place, `M` a place over the
main pumping chamber, `R` a place over the right chamber. "Has a place" is the registration's own answer
(`toSurface(...).ok`). A placed cell lies over the main chamber when its place, at rest, is nearer the main
chamber's shell (the GLB's cavity mesh `LV`) than the right chamber's (`RV`). Today 3,035 cells have a place:
2,494 over the main chamber, 541 over the right. The test works the file out again from the model, cell by cell,
and pins the counts. A reader that needs "over the main chamber" takes it from this file and writes no chamber
test of its own.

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
- `src/core/placed-cells.json` is not what the model gives, cell by cell, or its counts are not 2,494 and 541.
- `src/core/placed-cells.json` is not, byte for byte, what this tool writes from the model today; or it is not at
  that path; or a copy stands in this folder; or a file of this folder reads one here. The last two are one
  check (`oldPlacedCells` in `survey.mjs`), run on this folder's files and bitten in the test on made-up lists of
  names and texts, with no file made.
- The thinnest wall's site is not the rule's cell: not dead, not over the main chamber, not in sight, or a scar cell
  in sight lies farther from the bounds. Or it is not in sight at all 25 frames with a least facing cosine of 0.3 or
  more at one of the product camera's turns 0, 8, 16, 24, 32, 40, 48 degrees.

It reads the sites from `cases.wren.sites` in config once they are there, and from `sites.json` until then.

Not covered: a label listed in `layout.hairlines.labels` whose anchor has no site.

## Write the files again

    ANCHOR_SITES_WRITE=1 npx vitest run tools/anchor-sites/

This writes `tools/anchor-sites/sites.json` and `src/core/placed-cells.json` from the model.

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

## The wall in every body

A site is a place on one mesh, the outside wall the registration is pinned to
(`pin.mesh`, "Fused epicardium and outflow walls", on the muscle layer). The product loads that wall from packed bodies:
- the embedded body, `src/world/heart/geometry.field`, used by the app. It must unpack to the pinned file, byte for byte;
- the light body, which the site loads first. It must hold the wall and nothing else;
- the full body, which the site loads after. It holds the other 65 meshes and must hold no wall of its own:
  the wall a visitor sees there is still the light body's.

`wall-bodies.test.mjs` makes the light and the full body the way the build does (`bodyParts` in
`tools/first-heart-assets.mjs`), unpacks all three with the product's own `unpackGeometry`, and holds the wall's
points and triangles to `pin.positionsSha256` and `pin.indicesSha256`, and every other attribute and mesh to the
pinned file (`pin.glbSha256`). No browser. It also alters one byte of each body, four ways (how the points are
packed, the compressed stream, the unpacked points, the unpacked triangles), and holds that each is caught.
`WALL_BODIES_PRINT=1 npx vitest run tools/anchor-sites/wall-bodies.test.mjs` prints what each altered byte gives.
The test is stricter than a site needs: a changed normal, or a changed hidden mesh, fails it too.

## The scar's truth instrument

`scar-truth.mjs` judges the built product, not the source: `npm run build`, then
`node tools/anchor-sites/scar-truth.mjs`. Options: `--path` (the screen; the key screen FI-4 when left out),
`--size 1920x1080` (or `wide`, `medium`, `tablet`, `phone`: the config's four sizes), `--frame 0`, `--layer Scar`
(or `Channels`), `--wait 30` (seconds), `--dist dist`. The browser is `CARDIAC_CHROME`, or `/opt/pplx-chromium/chrome`.
It writes no file of its own and removes none. The browser keeps a profile; the instrument gives it one folder that
stays (`--profile`, or `anchor-sites-scar-truth-profile` in the system's temporary folder) and prints its size in
bytes. The last line it prints is the verdict; exit code 0 is PASS, 1 is FAIL, 2 is "cannot judge", 3 is UNPROVEN
(no check failed, but too much of the layer was not judged for the rise; see "The rise on like base"), 4 is a
diagnosis asked for with `--diagnosis`, `--split` or `--rings`, which is no verdict.

What it does. It opens the screen held at `?studyFrame=0`. It waits for the page's own word that the scar is in the
picture: the heart element's `data-tissue-layers` (`scar`, `scar channels`, or empty), written when the picture that
carries it is drawn. The place of the tissue comes from a worker, so the first picture does not hold it. The wait has
a time limit (`--wait`). Then it takes the picture twice with the layer on. It asks the
layer off the way the page's own controls do (`priorbeat:controls`, `{layer:'Scar',enabled:false}`) and takes the
picture again. Every pixel of the canvas that changed is carried back: pixel, to the triangle of the heart's outside
drawn there, to its place on the chart (the registration's `fromFace`), to its cell, to what that cell is.

Every layer paints its own cells only (PROVISIONAL, for the look sample). What a cell is comes from the engine's
tissue byte and from `src/core/placed-cells.json`, never from the scene's code:
- Scar: its own cells are dead, have a place and lie over the main chamber (1,533 today);
- Channels: its own cells are of channel 1, 2 or 3 and have a place (517 today: channel 1 306, channel 2 126,
  channel 3 85). Which channel a cell is of comes from the engine's own channel field. The entrance is channel 1's
  own (the lead's ruling, 5 December 2026): the engine gives its 45 cells the number 1, the case's key for it is
  `cases.wren.speeds.channel1Entrance`, and the case's channel 1 (34 by 9 mm, 306 cells) holds them. The print
  names them apart, as "channel 1, its entrance".

Every other placed cell must not change: healthy, a channel or its entrance (for Scar), weak, an alive path through
the scar, a dead cell over the right chamber, a scar cell (for Channels). The print names what the failing pixels
are on.

The rise. Inside its own cells the layer's strength rises inward from the layer's own edge over
`look.layers.<layer>.edgeMm`. The instrument works the strength out itself for every pixel of the heart that is on
one of the layer's cells: the edge is the border of the layer's own cells (each cell the 1 mm square about its
whole-number point), the strength is the straight distance from the pixel's own place on the chart to that border
over `edgeMm`, 1 at most; then, when `look.layers.patchFadeMm` is in the config, times the fade where the placed
cells end (the distance to the nearest cell with no place, or to the chart's edge, over `patchFadeMm`, 1 at most,
put through the fade's curve).
The fade's curve is named by the config of the build that is judged: `look.layers.patchFadeCurve`, beside
`patchFadeMm`. `"linear"` is the straight line; `"smoothstep"` is the smooth step, t*t*(3-2t). The instrument prints
the name it read. With no such key, or with any other name, it stops with "cannot judge" (exit code 2) before the
first picture and says which: it does not measure by a curve nobody named. The two curves differ by 0.096 at most
at one distance, so pixels move between bands with the name; the cuts and the bands themselves do not move.
The curve of a layer's rise from its own edge is named the same way: `look.layers.<layer>.edgeCurve`, beside that
layer's `edgeMm`. `"linear"` or `"smoothstep"`, printed as read. Only the key beside the layer's own `edgeMm` is
read: one layer's key does not stand for another's, and the fade's does not stand for the edge's. With no such
key, or with any other name, the instrument stops with "cannot judge" before the first picture. One stop names
every curve the config does not name. No cut, band or threshold moves by it.
The look's amount is one number for the whole layer and is left out. The pixels are put in five bands of strength
(0 to 0.25, 0.25 to 0.5, 0.5 to 0.75, 0.75 to 1, full) and the mean step between the two pictures is printed for
each. The rise fails when a stronger band steps less than a weaker one by more than 15% of the largest mean, or when
the strongest band does not step more than the weakest. Each judged band is held to every weaker judged band, that
is, to the largest of them: a fall spread over two steps, each under the line, fails when the two together are over
it. (Ruled by the lead, 5 December 2026, 3:18 AM MT. The pushes up to 7fa6f4b held a band only to the one next
below it and were weaker than this rule; a test with such a picture holds the mend.) A band with fewer than 20 pixels is not judged; with fewer
than two judged bands, or with no changed pixel on the layer's cells, the rise is not judged, and the print says so. Until the config holds `look.layers.scar.edgeMm`
the instrument takes the lead's stated 1.5 mm and prints that it is stated. With no edge for a layer
the rise is not judged.

### The rise on like base

Ruled by the lead, 5 December 2026, 2:41 and 3:06 AM MT; PROVISIONAL until the look sample. Written here before
the first verdict run of this measure.

Why. One mean a band over every pixel mixes bases. The heart's program lays things over the muscle after the
place where a layer's paint goes into it, so the same paint steps less where more is laid over. A band that holds
more such pixels has a lower mean though the paint has not fallen. Read on the scene's cf6155f (BUILT, the product's
camera): the scar's full band stood 13 to 15% under the band before it at all four sizes, against a line of 15%;
1920x1080 passed by 0.016 of 255 and 390x844 failed by 0.24. A knife edge made by the mix, not by the paint.

The rule's meaning does not change: the paint must rise inward from the layer's own edge. The measure compares
like with like.

The number. Every pixel of the heart gets one number: how much of the muscle shows there, by weight, from 1 (all
of it) to 0 (none). It is the product of these terms of the heart's own program, `src/world/heart/tissue.ts`, fed
with the heart file's own weights at the pixel (`_FAT`, `_REGION`, `_CROWN` of `cardiac-atlas.glb`, read through
the triangle the pixel shows), with the program's own numbers:

| line | term of the program | what the number takes |
| --- | --- | --- |
| 59, 66 | `fat=smoothstep(.12,.95,hFat+...)`, `flesh=mix(muscle,lipid,fat)` | 1 less smoothstep(.12, .95, fat weight) |
| 70 | `mix(flesh, ..., smoothstep(.075,.78,hC.r)*.88)` | 1 less .88 times smoothstep(.075, .78, crown r) |
| 71 | `mix(flesh, ..., smoothstep(.07,.77,hC.g)*.86)` | 1 less .86 times smoothstep(.07, .77, crown g) |
| 72 | `flesh*=1.-.24*hC.b` | 1 less .24 times crown b |
| 80 | `mix(flesh, ..., hR.w*.73)` | 1 less .73 times region w |
| 81 | `flesh*(1.-.61*hR.z)*(1.-.24*hR.w)` | 1 less .61 times region z, and 1 less .24 times region w |

The numbers are copied into `SHOW` in `scar-truth-core.mjs`. `scar-truth.test.mjs` reads `tissue.ts`, holds every
one of them to its line, and pins the whole stretch from the line `float sept=` to the line `diffuseColor.rgb=`
(lines 58 to 81). It fails when that stretch changes in any way. The instrument checks the same pin before it
judges, and cannot judge a tree whose program differs.

Left out, a known limit. The number is by WEIGHT, not the cover as drawn. It does not hold:
- the grain the program adds to the fat weight before it lays the fat (line 59);
- the vessel picture (lines 67 to 69);
- the connective film (lines 75 to 78);
- the septa (line 79).
These come from made pictures and are not in the heart file. The muscle's own colour, which also varies (lines 60
to 64), is not cover and is not in the number either. What the number does not explain, MEASURED on the scene's
cf6155f (BUILT, Scar, the product's camera): in the scar's full band the five parts explain 74.7% of the spread
of the step at 390x844 and 75.1% at 1920x1080. About a quarter of that spread is not explained.

The parts. The number is cut in five equal parts: 0 to 0.2, 0.2 to 0.4, 0.4 to 0.6, 0.6 to 0.8, 0.8 to 1. A pixel's
part is its class of base. The count of five came from one diagnosis, of the spread of the step inside the full
band, on the scene's cf6155f: three parts explained 35%, four 54%, five 75% (the fat weight alone, in the program's
three classes, 9%; the layers-off picture's green over red, 54%). It came from no verdict: no verdict of this
measure had been seen when five was written here. The count does not change after a verdict is seen without the
lead's word, and no part is joined to another and no cut is moved to mend a verdict.

The judgment, for the Scar.
- Inside each part the pixels are put in the same five bands of strength, and the same rule is held with the same
  numbers: a band is judged with 20 pixels or more (PROVISIONAL); the rise fails when a stronger band steps less
  than a weaker one (the largest of the weaker judged bands) by more than 15% (PROVISIONAL) of the part's largest
  band mean, or when the part's strongest judged band does not step more than its weakest.
- The rule is by share and has no floor in levels of 255: a fall of one level in a part that steps five fails as
  a fall of 40 in a part that steps 200 does. Whether there is to be a floor is the lead's to rule at the look
  sample. So that a reader sees which falls are under what an eye can see, the print gives beside every part its
  largest step and its largest fall under a weaker band, in levels of 255, and its share of the own pixels.
- A part is judged when a pixel of it changed and two of its bands or more are judged.
- A fall inside any judged part FAILS, whatever else holds. The part is named. Nothing is averaged across parts.
- No pixel is excused by its part. A pixel is judged when it lies in a judged band of a judged part. The print
  gives the share of the layer's own pixels that are not judged. Over one quarter (PROVISIONAL), with no check
  failed, the verdict is UNPROVEN, exit code 3: not a PASS.
- The old pooled figure, every base together, is printed in every run, marked "not the verdict", with what it
  would have said.

For the Channels the pooled measure is the verdict still. The parts are printed beside it, marked "a figure,
not the verdict", and a fall inside a part is printed as a FINDING.

A diagnosis. `--diagnosis` gives no verdict. Every line is headed "diagnosis, not a verdict". It prints, for each
part and each band of strength, the count of own pixels, the mean of the number and the mean step. Exit code 4.
No cut is moved by it and no verdict is taken from it.

The split diagnosis. `--split` (Scar only) gives no verdict either: every line headed the same way, exit code 4.
It sets the scene's own factors beside the step measured, for each part and each band of strength (the verdict's
own cuts; none is moved). Each figure is the mean over the band's pixels:
- the scene's own-cell factor, its depth factor and its patch-fade, worked by the scene's own code
  (`src/core/tissue-term.ts`, `tissue-place.ts`, `tissue-wall.ts`, `tissue-chart.ts`), bundled in memory by the
  repo's own vite. Their product is held to the scene's own term at every pixel;
- the term they make with the look's amount (`look.layers.scar.amount`; the layer's level is 1 on a held page);
- this tool's own two ramps, the edge ramp and the fade ramp (each by the curve the config names), and their
  product, the strength;
- what the later coverings leave of the muscle: by weight (fat, crown, region: the number of the like base) and
  by the vessel picture (`src/world/heart/vascular.field`, by the program's lines 56, 57 and 67 to 69, which
  `scar-split.test.mjs` holds to `src/world/heart/tissue.ts`);
- the levels from the pale (`look.layers.scar.color`) to the picture with the layer off, the largest of red, green
  and blue, as the step is;
- the step foretold: the term times what both coverings leave times those levels, at each pixel, then averaged;
- the step measured;
- the scene's way in from its rim in mm, and three counts of pixels: on a face that touches the scene's rim, where
  the scene's patch-fade is under 1, and of those where this tool's fade ramp is 1.

Before the bands it counts the scene's rim against this tool's placed cells (`rimOf`): the rim points with a place
and without, how many lie on the placed cells, how far inside this tool's patch, the least and the deepest, and
the registration's own word for why a rim point on a placed cell has no place.

Its limits, printed in every run. NOT READ: the connective film (lines 75 to 78), the grain the program adds to
the fat weight (line 59) and the septa (line 79); they are made from a noise volume and a second picture laid
three ways. The step foretold takes the light, the tone curve and the screen's curve as straight, which they are
not. The vessel picture is read at its full size. The scene's files are on the scene's branch: in a tree without
them the run says so, starts no browser and stops with exit code 2. Nothing of it goes into the product.

The rings diagnosis. `--rings` gives no verdict either: every line headed the same way, exit code 4. For every
part of base, and for all together, it prints each band of strength (the verdict's own bands, the same pixels and
the same mean step) and then the full band cut again in three rings, by how far inside the layer's own edge the
pixel's place lies on the chart: the straight distance in mm to the border of the layer's own cells, by the same
squares as the edge ramp, not stopped at the edge's width (`edgeDepthOf`). The rings are under 2.5 mm, 2.5 to
4 mm, and 4 mm and deeper. They are PROVISIONAL and this tool's own choice, taken from the count of the scar's
cells by depth alone (247, 157 and 69 of its cells at full strength; its deepest cell lies 7.5 mm in), before any
mean was read. Each row holds its own pixels, its mean step, and the mean lightness with the layer off and on:
CIE L* (0 black to 100 white), from the picture's own red, green and blue read as sRGB. The step is the largest
change of red, green or blue; the lightness weighs the three as the eye does, so the two need not move alike.
It moves no cut and no band, and no verdict is taken from it. Asked for by the lead, 5 December 2026.

The share of light, in the same rows. With the layer off the ground under the full band is not the ground under the
band before it (MEASURED on the build of 3512f71: 2.5 to 5 L* darker), so a mean lightness cannot tell the layer's
own strength from the ground it lies on. For each pixel the instrument takes the light of the picture with the layer
on over its light with the layer off, the light being linear luminance from sRGB (0 black to 1 white, `lightOf`),
and prints for each row the middle value of those shares (`middleOf`: one wild pixel does not move it) and the count
of pixels it is of. A pixel whose light off is under the light of the grey 10 of 255 (0.003035) is too dark to divide
by: it is left out of the share and counted in the row. That floor is PROVISIONAL and this tool's own choice
(`SHARE`). No cut moves by it and no verdict is taken from it. Asked for by the lead, 5 December 2026.

A layer the screen does not hold. The config of the judged build gives every screen a state (`screens[].heartState`)
and names the states in which a layer is drawn (`heart.layers.<layer>.states`). The instrument prints what it says for
the screen in every run. Where the page marks no such layer AND the config says the screen's state does not hold it
(the channels on FI-2, whose state is "scar"), the last line is "NOT ON THIS SCREEN", with the state and the
config's lines, and the exit code is 2: nothing was judged, and it is no FAIL of the product. Where the state does
hold the layer and the page marks none, it FAILS as before. Where the config does not say (no such screen, no
`heartState`, no list of states), the instrument says so and judges as before. It keeps no table of its own.
Ruled by the lead, 5 December 2026.
The config's own sentence on those lists (`heart.layers.about`; line 1373 of `config/showcase.json` at 5294fe8,
the subject's commit): "What the tissue shows in each state. scar.states and channels.states name the states in
which the scar, and the channels through it, are drawn; a state in neither list shows the plain tissue. The lists
only grow as a case builds up: what is found stays found. Every name is one of heart.states. PROVISIONAL until the
look sample." So the lists, and a "NOT ON THIS SCREEN" read from them, are PROVISIONAL until the look sample.

It FAILS when
- the page's mark never holds the word `scar` inside the time limit: the scar is not drawn. It still takes the
  pictures and prints the counts;
- no pixel changed: the scar is not drawn. No change is never a pass;
- a changed pixel is on a placed cell that is not the layer's own, on tissue with no place on the chart, or off
  the heart and not in the heart's mirror on the floor;
- the change does not rise inward from the layer's own edge: for the Scar inside any judged part of base (the
  part is named), for the Channels by the pooled measure;
- every changed pixel is in the mirror and none is on the heart;
- the page does not say the layer is off after it was asked (`data-layers-off`), or a page that marked the scar
  as drawn still marks it after it was asked off;
- two pictures of the same state differ.

It CANNOT JUDGE (and says why) when there is no built product, no readout, when the readout says a version this
instrument does not know (it knows versions 1 and 2; a version is added only after its keys have been read, and the
version read is printed in every run), or when it does not see the heart where
the page draws it: it works out the box of the moved vertices itself and holds it against the page's `heart.outline`,
to half a pixel, before it trusts a single pixel. The same for the floor: it works out the floor's depth under the
heart's lowest point and holds it against the page's `floor.planeDepthAtHeart`.

The heart's mirror on the floor. The floor draws the heart's lowest band again (`src/world/room/heart-floor.ts`), so
tissue that changes there changes in the mirror too. Changed pixels inside the heart's mirrored outline are counted
apart and printed, and do not fail. The outline is worked out here, not asked of the page: the moved vertices are
turned over about the floor and drawn the way the heart is; only tissue that rises less than 11 mm above the floor
is kept, as the floor keeps it; and the outline is widened by the reach of the floor's blur (2.4 texels of its own
target, and half a texel more) in page px, plus one. The print says how many of the counted pixels have their mirrored
point on one of the layer's own cells, on a placed cell that is not, on tissue with no place, or lie in the blur's
reach only.
When the page draws no floor, nothing off the heart is let through. The numbers copied from the scene file (gap,
rise, widest tap) are held to it by the test, which reads the file.

How a pixel finds its triangle. The page is not asked. `scar-truth-core.mjs` moves the outside mesh by the product's own
beat to the frame's time and draws it into a depth buffer with the camera the readout reports. A pixel is judged by its
centre. A pixel that fails by its centre is given to the best of its eight neighbours, because the page's picture is an
average of sub-samples about a pixel wide (one pixel of grace); the count of such pixels is printed. A soft edge wider
than that fails, and the print says how many cells from the layer's own cells the failing pixels lie.

Also printed, not part of the verdict: of the layer's own cells in sight, how many have a changed pixel.

### The page over the canvas

The picture is the page's, so a label, a line or a panel that the page lays over the canvas is in it. Under such a
box the picture shows the page and not the scene. `page-boxes.mjs` finds those places:
- `readPage` runs inside the page and only reads. It looks at every element that is not the heart's canvas nor one of
  the canvas's own parents, can be seen, and lies in or near the canvas box.
- `paintedShapes` says what paints: words (each line of them), a ground that is not fully see-through, a background
  image, a border (its four strips), an outline, a shadow (with its reach), a blur of what is behind, a picture or a
  form field, a part made with `::before` or `::after`, a line's stroke (along the stroke, not its frame), a filled
  shape. A box with none of these is no shape: the bare button of a spot, an empty layer, a box fully see-through.
- `coverOf` says which pixels are under a shape: by the pixel's own centre, with one pixel of grace.

The instrument reads the boxes before the first picture and after the last, and counts both readings: a box may come
or go with the switch. Then:
- a changed pixel under a box is counted apart and does not fail, on the heart or off it;
- a pixel under a box that differs between the two pictures of the layer on is counted apart too;
- the rise, and the count of cells in sight, leave pixels under boxes out;
- a change that is all under boxes or in the mirror FAILS: "not seen on the heart".

The limit is printed on every run that reaches a judgment or a diagnosis: how many of the heart's pixels are under
boxes, which boxes (the twelve largest), and how many of the layer's own cells in sight are wholly or partly under
them. Those cells are not judged. A PASS says nothing about them. A run that stops before it judges (exit code 2)
prints no such line.

The share left out is printed in the same line, beside the two counts: "X of their Y pixels, S% of the layer's own
pixels in sight". Y is every pixel of the heart in the picture whose place is one of the layer's own cells, those
under the page's boxes among them. X is those of them under a box. S is X over Y, as a percent, to two places.
With no own pixel in sight the line says "no share".

No limit hangs on the share today, and there is no number: the instrument judges what is left, however little.
Ruled by the lead, 5 December 2026: a limit, if one comes, may take a PASS away and say "cannot judge"; it never
takes a FAIL away. A FAIL read from the pixels left stays a FAIL, with the share beside it.

A named effect, not a limit on the boxes: the rise leaves the pixels under boxes out before it counts the layer's
own pixels. A band of strength with under 20 pixels left (PROVISIONAL) is not judged, and a part of base with fewer
than two judged bands is not judged. For the Scar, when more than a quarter (PROVISIONAL) of the own pixels left
fall in no judged band the verdict is UNPROVEN, not PASS. So boxes that leave little can bring UNPROVEN by that
road. The quarter is a share of what is left, not of Y. For the Channels the parts are figures and bring no UNPROVEN.

What `page-boxes.mjs` does not work out, so it errs towards "under a box":
- whether a box is in front of the canvas or behind it: every box that paints is counted as over it;
- what a parent cuts off: a box is counted whole;
- where a `::before` or `::after` part lies: the element's own box is taken for it.

What it does not see at all: the reach of a `filter` (a drop shadow made that way), a mask, a clip path, a box that
mixes with what is behind it without painting any of the things above. A change from one of these is judged as the
scene's and fails.

`page-boxes.test.mjs` tests the rules on made-up records, and the reading in a real browser on a page made in the
test: every pixel the boxes change is found, a box that paints nothing is not, a slanted line is found along its
stroke. Its browser profile stays in `anchor-sites-page-boxes-test-profile` in the system's temporary folder;
nothing is removed.

### The real-browser run, and which run is the merge's

The browser part runs only when this tool's own word is set: `ANCHOR_SITES_BROWSER=1`.

- Without the word (plain `npm test`, `npx vitest run`) the browser part is skipped, and the test says so in
  its output. That run is not the merge's.
- With the word, the browser part runs. If no browser is found (`CARDIAC_CHROME`, or
  `/opt/pplx-chromium/chrome`) it fails; it is never passed over in silence.

The merge's run is this one, made before every push that touches `tools/anchor-sites`, and its exit code is
given with the push:

    ANCHOR_SITES_BROWSER=1 npx vitest run tools/anchor-sites/page-boxes.test.mjs tools/anchor-sites/site-turns.test.mjs

Limits. One browser (software GL). Pixel ratio 1 only. `scar-truth.test.mjs` proves, with pictures made in the test, that the judgment passes and fails each way listed above.

## The sites in turned views

`site-turns.mjs` reads, on the BUILT product, where each anchor site is hidden when a visitor turns the heart.
It gives no verdict: every line is headed "a reading, not a verdict". Exit code 0: the reading was made; 2: it could not be.

    npm run build
    node tools/anchor-sites/site-turns.mjs --size 1920x1080 --frames 0,8,16 --step 10 --fine -46:2:2 --says "<which build this is>"

- It turns the heart by the driver's own pointer, as a visitor's drag: pressed on the canvas itself, moved a
  few pixels at a time, held still, let go. No event is made in the page. No key, no control.
- It reads at rest: two reads of the readout that agree and both say `frame.atRest`.
- It asks the product for its readout as it is today, the anchors with `{visible:true}`, and nothing else. It edits nothing.
- The scene's word for a site: seen, or hidden by `turned away` (the scene's `facing`), `behind tissue` (the
  scene's `visible`, for a site that faces), `off the canvas` (the scene's `screen` against its canvas box and the window).
- Beside that word, and no part of it: which boxes of the page paint over the site (`page-boxes.mjs`).
  A label's own line or dot on its site is such a box, and is named as the page names it.
- For each such mark it prints the mark's tag, the name it carries of its own, and the nearest ancestor that
  carries a name, with how many steps above the mark it stands. A name is an id, a class, or a `data-`,
  `aria-label`, `aria-labelledby`, `role`, `title` or `name` attribute, printed as the page has it. Where there
  is none, that is said. It works out no owner.
- It prints the hand's travel and each seen site's travel side by side, for one drag across (20 px) and one
  drag up (40 px): pixels across, pixels down, and pixels along the hand's way for one pixel of the hand.
  One to one is 1.00; a figure below 0 goes against the hand.
- It reads a page held at each frame asked. If a held page takes no drag, it says so and reads a live page, the frames as they come.
- Way A stands beside the scene's word: this tool's own model (`sightOf` in `site-turns-core.mjs`, the scene's
  rule written again, on the heart file's drawn mesh moved by the product's beat, at the azimuth the page read).
  Way A is not BUILT. Where the two differ, both are printed. Neither is tuned: the slack and the normal's step
  are read from the scene's file and used as they are.
- It prints: which way a drag to the right takes `camera.azimuth`; how far the turn reached and whether that
  is all round; what a drag up or down changes in the readout; the frames read; and every turn where a site's
  word is not the same at each frame, frame by frame.
- It cannot judge a readout version it does not know, or a build whose readout names no anchors: the sites
  must stand in the config the dist was built from.
- It does not know which commit the dist was built from. The caller says it with `--says`; the word is printed as the caller's.

Limits. The pointer is a mouse at every size; a finger is not tried. Elevation and zoom are left as the page
loads them. The walk goes one way round; the other way is tried once. A turn asked lands within half a pixel
of drag (0.23 degrees). The pointer stays on the canvas where it let go, so the readout's `light.active` is true
there. On a held page the tissue is not lit by it (`light.onTissue` false, no `data-pointer-lit`); on a playing page it
is, and the mark is gone once the pointer has left the tissue (both MEASURED on the build of 3512f71, 5 December 2026).
An earlier wording here said "the pointer's light is on"; that was looser than what was read.
One browser (software GL), pixel ratio 1. It writes no file; the browser's profile stays in one folder, its size printed.

Not test first, said plainly. Two changes to this tool were made with test and code together, after trial runs,
and not test first: the pointer's stride (8 px a move, where it was 1) and where the pointer may press (room
asked for each side, where it was the same room on both). Every other change had its test written and seen red first.

## The rows and their sites: a survey

`row-sites.mjs` (its pure part `row-sites-core.mjs`, its tests `row-sites.test.mjs`) is a survey of the BUILT
product. It judges nothing: every line is headed "survey, nothing judged", it makes no verdict, the exit code is 4
when the survey was made (2 when it could not be made), and no check hangs on it. Asked by the lead, 5 December 2026.

    npm run build
    node tools/anchor-sites/row-sites.mjs [--size 1920x1080] [--frame 0] [--wait 30] [--dist dist] [--only FI-4,FI-3] [--profile <folder>]

For each screen of the config (`screens[]`) it opens the screen held at `?studyFrame=<frame>` and reads the page as
it stands at rest. It presses nothing and moves no pointer.

- A row is an entry of a description list the page shows (its words and its value as written), or any other
  element the page marks with `data-hairline-source`. A numbered list is not a row; it is counted and said.
- A row at rest is a row the page draws. The browser is asked (`checkVisibility`). A row that has a box and a
  style and is not drawn, as a row inside a closed disclosure (a `details` that is not open) is, is listed apart
  with the name of what hides it (the words on the closed disclosure's head), and is not counted as a row at
  rest. It is not listed NOT READ AT REST and no line is looked for from it. The count prints both numbers:
  the rows drawn at rest, the rows not drawn, and their sum. Until 5 December 2026, 8:04 AM MT, this survey
  counted such rows as rows at rest (14 of 132 on the build then read); the second pass (below) tries them after
  opening their disclosure.
- The config's word on a row: the entries under the page's case (`cases.<case>`, found by the case number) whose
  `name` or `label` is the row's words as written. Letters' case and runs of blanks apart, no near match is made.
  The config names a site for the row when such an entry has an `anchor`, or when a site of
  `cases.<case>.sites.list[]` has the entry (or one of the entry's `values`) as its `value`.
  A row with no entry by its words is said so; what carries its value is printed apart and names nothing.
- The page's line from a row: the row's `data-hairline-source` and the hairline layer's line with the id
  `source:<that word>`. Its end at the heart is the end nearest the site's point in the scene's last
  `priorbeat:drawn` (listened for, never sent); with no such point, the line's first point, and the line says which.
- Where that end lies: the tool makes the heart's own picture from the page's readout as the truth instrument does,
  holds its outline to the page's within 0.5 px, and says whether the pixel is the heart's, which chart cell lies
  under it, and whether that cell is the Scar layer's own or the Channels layer's own. Where it cannot, it says why.
- Two lists: rows that draw a line with no site named in the config; sites named in the config (every site of a
  case's list and every `anchor`) that no row draws to, each with the screens whose drawn event carries it and the
  screens where a label's line goes to it.
- NOT READ AT REST: a row the config names a site for, from which the page at rest draws no line. Whether a press
  or a pointer would show a line there is not read. A row with no site named and no line may also have a line
  after a press; this survey cannot say, and does not list it.
- Where each row drawn at rest lies. "Drawn" is the browser's word and does not mean "in view". Each row is given
  one of three words, at the end of its line: "in the window"; "in a scrolling box but outside what that box shows
  at rest" (with the box's name: its tag, id and first class); "outside the window". One line near the end counts them.
  - The row's own box is its words and its value together (the `dt` and its `dd`; for a marked element, itself).
    The word is that of the box's middle. Where an edge shows a part of the row and hides a part, the line says
    "cut at an edge" and the count line counts it; the word is still that of the middle. Beside it, edge by edge,
    the line names the box that cuts (or the window), which edge, and the px of the row hidden there out of the
    row's own height or width. Where more than one box hides the row at the same edge, the one that hides the
    most is named; of equals, the nearest to the row. Ordered by the lead, 5 December 2026, 9:19 AM MT.
    Of the box that cuts the line also says whether it scrolls: "scrolls" (one of its overflows is `auto` or
    `scroll`), "does not scroll", or "scrolls: not read". The window's own scrolling is not read, so the window
    always says "not read". "Scrolls" is the box's style; whether it has more to show is not asked. Ordered 9:25 AM MT.
  - A box round the row counts when it holds the row's place (a row placed out of the flow is cut only by what
    holds its place) and one of its two overflows is not `visible`. It scrolls when one is `auto` or `scroll`.
    What it shows is its inner box as it stands at rest. The nearest box that does not show the row's middle
    gives the word. The page's two outer elements are left out; the window stands for them.
  - A box that cuts the row off and does not scroll gives "none of the three", said and counted. A row whose box
    could not be read is "not read". Neither is put under one of the three words.
  - Nothing is moved to find it out: no scroll, no press, no pointer. What lies on top of a row is not asked.
  - It moves no other count: "rows drawn at rest" is what it was. Ordered by the lead, 5 December 2026, 9:00 AM MT,
    after the rows of the bottom sheet's foot were found below what the sheet shows (BUILT efa3a01, 834x1194).
- The ruling on which rows owe a line at rest. `row-lines-owed.json` holds the lead's ruling of 5 December 2026,
  9:25 AM MT, row by row, each with its source: K1 (the approved picture) or a drawing's file and hash prefix.
  The tool holds the ruling's words and rules nothing of its own. The drawings are drawings, not targets.
  - The rule: "A panel's row owes a line at rest only when it is the lit row, names a site, lies in the window at
    rest, and the size is wide or medium."
  - Beside each row the table names, the row's line ends with the ruling's word and its source: "owes a row
    line"; "its label owes the line" (then whether a label's line to the row's site is drawn at rest); or "owes
    none at this size", with every reason (no site named; not in the window at rest; the size).
  - A row whose line belongs to a label reads "its label owes the line" at wide and medium. At tablet and phone
    the label is not ruled yet, and the tool says no more than the ruling does: "owes none as a row; whether its
    label owes a line at this size is not ruled (the lead, owed)". That is its own word with its own tally, not
    "not said". Ruled by the lead, 9:41 AM MT.
  - One line near the end counts: the rows that owe a row line and how many draw none; the rows that owe none as
    rows (by label, by size, by a label not ruled at this size) and how many draw one; of the rows whose label
    owes the line, how many have no label's line drawn, and which; those not said; rows with a site named and
    no ruling; the table's rows that are not rows at rest on the screens read.
  - Its limits. Which row is the lit one is taken from the table; it is not read on the page. The size is named by
    the config's own sizes (width and height exactly); at any other size a row's word is "not said": no word is
    guessed from a width. Each source is held to this tree's file by the first 16 digits of its SHA-256, one
    line each; where the file is missing or is another file, its rows are "not said".
  - It moves no exit code, no verdict and no other count. Without the table (`surveyOf` with two arguments) no
    word of it is printed. Ordered by the lead, 9:25 AM MT.
- The scene's picture when each screen was read: the steps its frame-rate fallback had taken (their count, each
  step as the scene logs it), the tier and the pixel ratio, from the scene's own readout (`quality.fallbackStep`,
  `quality.log`, `quality.tier`, `canvas.pixelRatio`). Printed under each screen and in one line near the end.
  Where the page gives no readout, or one that does not say, or one whose count and log do not agree, it prints
  "not read"; that is never taken for "not stepped down". The labels are known to blink at a step.
  It moves no count and no other line. Ordered by the lead, 5 December 2026, 8:44 and 9:00 AM MT.

Limits, printed with it: one size, one frame, the PIN camera (`?studyFrame`), software drawing.
It writes no file and removes none; the browser's profile stays in one folder
(`anchor-sites-row-sites-profile` in the temporary folder, or `--profile`), its size printed.

## The rows with input: the second pass

`row-input.mjs` (its pure part `row-input-core.mjs`, its tests `row-input.test.mjs`) gives each row input and reads
what the page does. It judges nothing: every line is headed "survey with input, nothing judged, BUILT <id>", it
makes no verdict, the exit code is 4 when the pass was made (2 when it could not be made), and no check hangs on it.
The first pass (`row-sites.mjs`) is not changed by it and still presses nothing. Ordered by the lead, 5 December 2026.

    npm run build
    node tools/anchor-sites/row-input.mjs --built <the commit the dist was built from> [--size 1920x1080] [--frame 0] [--wait 30] [--dist dist] [--only FI-4,FI-3] [--profile <folder>]

`--built` is the runner's word for the build. It is printed on every line and is not checked against the dist.

For each screen of the config, held at `?studyFrame=<frame>`, and for each row (as the first pass finds them), in order:
- the pointer over the row's middle, read after the page has drawn; then the pointer away, read again. The middle is
  that of the row's own box where the page gives the row one, and of its words where it does not. Away is the
  page's corner, [1, 1];
- the press: the pointer on the row's middle, down and up, read. When the press changed a reading and not the
  address, the pointer goes away and the page is read once more;
- the focus, only where the row or a control inside it takes focus: it is given focus, and the page is read.
  No key is pressed.

What is read each time: the hairline layer's lines and dots by id and state, the sites the scene's last drawn event
carries and their state (facing or turned away), and the address. Nothing else is compared. For a press, apart:
where the focus is and how many things stand open (a dialog, an open `details`, an `aria-expanded="true"`), to say
whether the press changed the page.

So that no row colours another's reading, the screen is loaded fresh after any row that answered in any way,
after every focus and after every scroll.

A row whose middle is outside the picture or lies under something else is not reached at first. For such a row,
before anything is scrolled, the pass prints how it stands:
- what lies on top at the row's middle: its tag, its class, its first words;
- the row's box;
- its panel's box. The panel is the nearest box above the row that clips or scrolls up and down; its overflow
  word and how far it is scrolled, of how far it can go, are printed with it;
- whether the row is drawn at all. A row inside a closed disclosure (a `details` that is not open) has a box and
  a style and is not drawn: the page draws other things where its box lies. The browser is asked
  (`checkVisibility`), and the closed disclosure is named by the words on its head.

Then the row is brought into view inside its own panel, and that is said on its line: the panel alone is set
(`scrollTop`), by as much as brings the row's middle to the middle of the part of the panel that is in the picture,
as far as the panel can go. No wheel is turned, so a page that listens for the wheel hears none; the page itself
and every other box stay where they were. Only a panel a person can scroll is scrolled (overflow auto or scroll).
What the scroll alone did to the reading is printed, and is not counted as the row answering: the row's steps are
laid beside the reading taken after the scroll. A row that no scroll can show (not drawn, no panel that scrolls,
nothing left to scroll) is listed with the reason, and is not tried.

A row inside a closed disclosure is reached as a visitor reaches it: the pointer goes down and up on the
disclosure's head (its `summary`). Ruled by the lead, 5 December 2026, 7:50 AM MT. Nothing else outside a row is
pressed, and no key.
- The opening is an observation of its own, with its own lines, one for each disclosure of a screen: what the page
  showed before the press and after it (marks and sites counted), what the opening alone did to the lines, dots,
  sites and address, where the focus went, how many things stand open, and whether the head can take keyboard
  focus. That last is a reading (the browser's `tabIndex` for the head); the head is not given focus by the
  instrument and no key is pressed.
- The opening is never counted as a row's answer. The row is tried after it and laid beside the page as it stood
  with the disclosure open and the pointer away; its line says it was tried after the disclosure, by its name, was
  opened by a press. If the row is still not reached then, the print (on top, the row's box, its panel's box) is
  made again, headed "after the opening, before any scroll", and the row is brought into view inside its panel.
- One press and one fresh load for each row inside: the screen is loaded fresh after each such row, and the line
  says so. Nothing read after an opening is carried to a row at rest. A focus, where such a row takes one, is
  given on the same load, after the press, since a fresh load would close the disclosure over it.
- The press on the head leaves the focus on the head. The press on a row inside then takes that focus, and it goes
  to the body. The row's line says: "the press took the focus the opening had left on the head, as a press on any
  thing that takes no focus does; not the row's answer". It is neither the row's answer nor the opening's (ruled
  by the lead, 5 December 2026, 8:26 AM MT), and it is not counted as a press that changed the page. A press that
  sends the focus anywhere else is the row's.
- The instrument's own proof names the openings too: on how many the page heard the pointer-down on the head and
  the disclosure stood open after it.

The last line counts the rows in both ways: all the rows the page holds, and of them those drawn at rest and those
not drawn (a row inside a closed disclosure is not drawn).

The lines it prints: every row that answered input in any way, with what it did; the rows the first pass listed
NOT READ AT REST, by name, with what input showed; the rows not reached at first, each with the print made before
any scroll and what was done; the disclosures opened, each with its own observation; the rows not tried, with
the reason; and the counts, the presses on a row that changed the page, the rows tried only after an opening and
the rows tried only after a scroll among them.

The instrument's own proof is printed before the lists: on how many of the rows tried the pointer arrived (the row
answered `:hover`) and the press landed (the page's own pointer-down was heard on the row; listened for, never
sent). A row where it did not is named there.

The reader's own control sits inside the run as well. Each screen's line says what the pass read at rest on that
screen: the marks counted (lines, dots, the others) and the sites of the drawn event counted, with how many face.
One line of the pass sums it over the screens. It is the instrument's proof that its reader can read, so that
"nothing answered" is not the word of a reader that sees nothing. It is not a reading of the rows.

Limits, printed with it: one size, one frame, the PIN camera (`?studyFrame`), software drawing. A change that
comes and goes inside the wait (two frames and 700 ms) is not seen. A change in anything that is not read
(a row's own highlight, a label's words, the picture of the heart) is not seen.
It writes no file and removes none; the browser's profile stays in one folder
(`anchor-sites-row-input-profile` in the temporary folder, or `--profile`), its size printed.
