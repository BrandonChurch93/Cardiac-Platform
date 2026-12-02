# 03 · How each part is made

Project: Cardiac Platform.

This file sets what must be true of any technique, how parts are tracked and fall back, and the planned method for each part. If you find a better technique that meets the same bar, use it and log it in `kit/PROGRESS.md`.

Starting baseline: the route that built Warehouse Robot Manager, which Brandon has called done. Brandon, Dec 1, 2026: "similar to the warehouse robot managing application that we built". There is no starter code to port; the repo holds planning files only. The baseline is a way of working, listed in `kit/05-ARCHITECTURE.md`, The baseline: one scene class with no interface framework inside it, shared by the application, the site, the film and the loop; a small set of commands every page answers; a clock the recorder owns; frames drawn one at a time. Everything about that route is STATED from that build's own record until Phase 0 measures it here.

What is new here, and so proved early instead of assumed: a heart that reads as real tissue while beating live in a browser. It is UNKNOWN whether the live heart reaches the bar. Phase 1 finds out, and the fallback is named in The heart: two routes below.

## What has to be true of any technique

- Match the approved images first in design, colour, light, scale, and mood. Where words and an approved image disagree, the image wins except on settled differences (`kit/06-ASSETS.md`).
- Real 3D and real motion: near things pass far things, surfaces react to light, and every judged frame has visible motion even with the camera still. Never slide a flat image in place of a 3D object except at the last resort of the fallback chain.
- Pure function of frame or state: the same frame number or state gives the same pixels on any machine, in any order, on any day. Noise and randomness depend on frame/sample index and a fixed seed, never a wall clock.
- Portable rendering: use WebGL2 core and only extensions verified portable in Phase 0, so software rendering in the cloud matches Brandon's MacBook Pro.
- Stable at delivery resolution: check fine detail at delivery size before any full render (`kit/shared/HOUSE-RULES.md`, Resolution and rendering). No shimmer, crawl, or flicker across frames.
- Two-team folder ownership: see `kit/shared/quality-bar.md`, Two teams (rules 46 to 49), and the one list in `kit/05-ARCHITECTURE.md`, Folders. The lead owns `config/`. The quality team writes look-key changes in `kit/REQUESTS.md`. The lead applies them.
- One heart: the application, the site, the film and the loop draw the same heart from the same files. A second heart asset for any of them is not allowed.
- One source for each fact: a number shown on screen is read from `cases`, or measured in the scene and checked against `cases`. It is never typed into a screen.

## The parts register and fallback chain

`parts/PARTS.json` lists every part, its unit, its state (`stand-in`, `built`, `fallback`), its files, and the hash of its stand-in files. Phase 2 creates it with every part as `stand-in`. The ids and units come from `parts` in the config.

- A stand-in is a plain unlit placeholder that flags itself in code/data so the `standins` diagnostic view and automated checks find it. A placeholder anywhere in a scene holds its score at 4 or less [quality-bar.md, rule 35].
- The quality clock starts when the first scene has no placeholder left in it [quality-bar.md, rule 8]. Build work itself has no hour cap [HOUSE-RULES.md, 3].
- List every part and its unit here:

| Part or group | Unit | Method section |
| --- | --- | --- |
| `heart-mesh` | `heart` | The heart: two routes; The heart: shape |
| `heart-inner` | `heart` | The heart: shape; The heart: surface maps |
| `heart-maps` | `heart` | The heart: two routes; The heart: surface maps |
| `heart-detail` | `heart` | The heart: close-up detail |
| `wet-layer` | `heart` | The wet layer |
| `beat` | `heart` | The beat |
| `scar`, `wave` | `heart` | Data in the tissue |
| `room`, `glass`, `light`, `post` | `heart` | The room, the glass and the light |
| `text`, `panels`, `shell`, `hairlines`, `pointer` | `heart` | The interface |
| `capture` | `heart` | The recorder |
| `cases-arc`, `case-flight`, `scan-stack`, `assemble`, `outline`, `screens-in`, `screens-tw` | `twin` | The cases arc; The case flight; The scan stack and the twin; Screens |
| `layers`, `slice`, `measure`, `notes`, `flow`, `tube`, `wall`, `recorded`, `upper`, `view-switch`, `throw`, `screens-fi` | `findings` | Layers, slice and peel; Drawing on the tissue; Flow; The wall, the recording and the upper chamber; The view switch; The throw; Screens |
| `engine`, `pacing`, `lines`, `run`, `split`, `safety`, `stent`, `rings`, `tool-row`, `screens-pl` | `plan` | The case engine; Drawing on the tissue; Flow; The divider; The treatment rings; The tool row; Screens |
| `sheet`, `dock`, `export`, `beads`, `screens-ho`, `screens-po`, `screens-sy`, `guided-case`, `sound` | `handoff` | The plan sheet; The room dock; Export; The beads; The guided case; Sound and music; Screens |
| `site-sections`, `site-scroll`, `site-to-app`, `load-line`, `fallback-page`, `probe-page` | `site` | The site; The load line; The fallback page; The probe page |
| `film-shots`, `film-cut`, `prompt-opening`, `film-mix`, `review-page` | `film` | The film; The prompt opening; Sound and music; The review page |
| `loop`, `screenshot` | `loop` | The loop; The screenshot |


A method name matches the heading that starts with it. A heading may carry a suffix in brackets. `film-cut`, `film-mix`, `prompt-opening` and `review-page` stay outside the parts check until Phase 6. That is what `units[film].finalPhase` means.

### The fallback chain

A fallback is taken only when the planned technique fails `tries.limit` tries, or when a scene has 2 rounds in a row with no gain and changing how it is made requires stepping down [quality-bar.md, rule 16]. Try in order, `tries.limit` tries each:

1. The part's named fallback, written in its section below.
2. General fallback (visual parts): plain geometry in the right silhouette with generated colour, roughness, and height/normal maps, lit by the scene.
3. Last resort (visual parts): the simplest honest shape or approved-image projection that holds under the camera, with at least one real moving layer. For motion, light, or code parts, step 1 is the last step and must always be buildable.

A part finished via fallback is marked `fallback` with what was tried, logged as an open item, and judged like any other part.

## Part-by-part methods


### The cases arc

- Planned: the eight upcoming cases are glass cards in an arc, each with its own small heart, day, time, patient, procedure, status and stage ring, from `cases.list`. Drag, wheel and keys turn the arc.
- Verification test: every card opens the screen in `cases.list[].opensOn`; a card-only case shows only what `kit/02A-SCREENS.md` allows; the arc can be turned by drag, wheel and keys.
- Named fallback: the same cards in a flat row, still glass, still opening the same screens.

### The case flight

- Planned: picking a case sends its small heart to the stage. The camera pulls back and the heart settles into the screen that case opens on. Nothing reloads.
- Verification test: the heart that lands is the same heart, and the screen is the one `opensOn` names.
- Named fallback: the stage heart crossfades to the chosen case, with no flight.

### The wall, the recording and the upper chamber

- Planned: `wall` draws the thin wall paler, as if light came through, with the glass wedge as the scale and no rainbow colors. `recorded` shows the twelve-trace recording and the device log from `cases.wren.deviceLog`, matched to Loop 1. `upper` shows the veins, wall thickness and the food pipe's distance for the second rhythm case, from `cases.calloway`.
- Verification test: the wedge reads the case's wall figures; the traces and the log match `cases.wren`; the upper-chamber distances match `cases.calloway`.
- Named fallback: the same numbers on a square panel, with the heart in the screen's state and no extra drawing.

### The view switch

- Planned: the three views (rhythm, flow, structure) crossfade on the heart. The accent, the panels and the lit word change with the view. Row 23 of `motion.interactions` times it.
- Verification test: any view leads to any other; leftover panels from the old view are gone; the accent matches `look.accents`.
- Named fallback: a cut, not a crossfade, inside the same token's limit.

### The throw

- Planned: a layer or the artery tree, once lifted, can be tossed aside. It keeps the speed of the hand and docks at the side, and comes back the same way.
- Verification test: a tossed object leaves the heart's outline, stays in the scene, and returns to its place.
- Named fallback: it fades to the side dock instead of flying.

### The divider

- Planned: `PL-4` splits the heart into the loop on the left and the normal beat on the right. The divider drags. The result numbers come from the run.
- Verification test: the two sides show the two states named in the screen; the numbers match `cases.wren.result` for the record's plan, and a visitor's own plan shows that plan's result.
- Named fallback: two stills side by side, with the same numbers, if a live split cannot hold the frame.

### The treatment rings

- Planned: rings around the veins on `PL-7`, strength by wall thickness, research-only extras marked as such. Shown, not computed.
- Verification test: the rings sit on the veins; the strength labels match `cases.calloway`; nothing on the screen is offered as a result the engine computed.
- Named fallback: the same rings drawn as lines on a square panel.

### The tool row

- Planned: the row of tools on a Plan screen opens and closes with the panel. Each tool does the one thing its screen names. A tool with no data for this case is absent.
- Verification test: every tool on every Plan screen the case offers does something; the dead-control list is empty.
- Named fallback: the same tools as a flat list under the panel.

### The room dock

- Planned: the folded plan card flies to the room dock on the stage. The dock holds that card and no other.
- Verification test: after export, the dock shows the card, and the card's numbers equal the plan's.
- Named fallback: the card fades into the dock.

### Export

- Planned: `HO-3` checks the patient's name and case number against `cases`, writes a small file in the browser from the plan, raises the notification "Received by Room 2", and sends the card to the dock.
- Verification test: a wrong name is refused; a right name writes a file whose numbers equal the plan; the notification appears.
- Named fallback: the file still downloads, and the notification appears, with no flight to the dock.

### The beads

- Planned: device checks at 3, 6 and 12 months as beads on a line, from the case's follow-up figures. Shown.
- Verification test: the bead count and labels match the case; nothing is invented for a card-only case.
- Named fallback: the same checks as a short list.

### The load line

- Planned: first paint is the loading line and a light copy of the heart. The line beats once, then becomes the heart. It stays inside `perf.firstPaintMb`.
- Verification test: first paint is inside `perf.firstPaintMb`; there is no blank frame.
- Named fallback: the line alone, with the heart fading in when it is ready.

### The fallback page

- Planned: if there is no WebGL2, this page shows instead: the card still, the brand, the one sentence in `kit/02-SUBJECT.md`, and the link to the review page once that exists. No blank page.
- Verification test: with WebGL2 refused, this page is what opens, and it has no blank frame.
- Named fallback: none beyond itself. It is the fallback.

### The probe page

- Planned: the page at `routes.probe` runs the heart at each level in `perf.tiers`, shows frames per second, and gives a short code Brandon can paste back.
- Verification test: the page opens signed out; the code's format matches what Phase 1 logged.
- Named fallback: the same page with a still of the heart and a line that says the live test could not run.

### The review page

- Planned: the public review page, made new at the end from `review/`, as `kit/05-ARCHITECTURE.md`, Hosting and the live address, describes. It is not part of the application.
- Verification test: it opens signed out, the finished film is at the top, and check 34 of the gauntlet covers it.
- Named fallback: a plain page with the film, the two approved pictures, the credits and `brand.footLine`.

### The screenshot

- Planned: one still of the heart alone, framed for the portfolio card, from the loop's first frame, at the size in `export.files.portfolioScreenshot`.
- Verification test: the file name, size and crop match `card` and `export.files`.
- Named fallback: frame 0 of the loop, cropped, if a separate still cannot be drawn.

### The heart: two routes

- Planned, the live route: the heart is a mesh with surface maps, drawn every frame in the visitor's browser by one shader, on the site and in the application. The film and the loop record that same scene frame by frame at the heaviest setting in `capture.tiers`.
- Verification test: the heart test, Phase 1 in `kit/08-BUILD-ORDER.md`. Three fresh reviewers get live frames beside `R4-F` at the same size. Each lists faults by `kit/shared/quality-bar.md`, rules 38 to 45, and names the first thing that reads as not real. If the comparison sets exist they also score it by rules 31 to 34. A probe page reports frames per second for each level in `perf.tiers`. No blind photograph test is a gate (`kit/shared/quality-bar.md`, Brandon's answers).
- Named fallback, the drawn-ahead route: the site's first section and its scroll show the same heart from the same scene, drawn ahead of time at the heaviest setting and played as frames that follow the scroll. The application keeps the live heart, because its tools need live geometry. No frame comes from a video model. This breaks the planner's aim of one quality on every surface, so taking it is Brandon's call, asked in a status with both versions side by side; the build does not stop for the answer and keeps the live route working meanwhile.

The heart test picks the route. It never holds the build.

### The heart: shape

- Planned: start from an open anatomical heart model. BodyParts3D, from the Database Center for Life Science, is the first choice. Its licence page states Creative Commons Attribution 4.0 International, last updated 2025-02-27, and a notice of 2026-11-26 says the current licence is CC BY 4.0 even where an old file header still says CC BY-SA 2.1 Japan (https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html and https://dbarchive.biosciencedbc.jp/update_histories/180). Use it only with that credit line, and only if the download in hand is the current CC BY 4.0 set. If the file in hand is share-alike, non-commercial, or anything else `kit/06-ASSETS.md` rules out, do not use it. Do not use Z-Anatomy or any other share-alike derivative. Log the licence and the credit in `ASSETS.md` at Phase 0. Build from it: one closed outer surface; closed inner surfaces for the four chambers, so the wall has true thickness; the artery tree as tubes that sit in the grooves; the stumps of the large vessels. Reshape the outer surface until its outline matches `R4-F` from the front. Add the fat and the larger vessels as real relief in the mesh, not only in a map, so close-ups have a true edge. Make the levels of detail in `perf.tiers`, plus one film-only level. The wall is given coordinates that every other part uses: how far from base to tip, how far around, how deep through the wall.
- Verification test: outline overlap with `R4-F` from the front at least `checks.outlineOverlap`; the heart facts in `kit/06-ASSETS.md` hold (four chambers, vessels on top, arteries in the grooves, tip down and to the viewer's right); the wall is closed, so a cut anywhere shows a closed face; wall thickness at the scar and in healthy muscle agrees with `cases.wren.wall` within `checks.measureToleranceMm`.
- Named fallback: a heart lofted from cross-sections fitted to the outline of `R4-F` and the side views in `references/drafts/`, with the vessels as swept tubes and the chambers as offset inner shells.

### The heart: surface maps

- Planned: the mesh comes first and the pictures are made to fit it. Render the mesh plain and evenly lit from the fixed views in `heart.bake.views`. For each view, have the image model make a flat-lit picture of real tissue that keeps the render's outline and the position of every vessel, with `R4-F` passed as the reference for color and tissue. Whether the image model keeps that outline is UNKNOWN. Phase 1 tests it on one view. If it does not, take this part's named fallback. The soft-light side views and close squares made in planning are source material for the same purpose: Round 7 in `references/drafts/`, codes `A-1` to `A-5` and `B-1` to `B-12`. They guide material and are not targets, and some are faulty: `A-2` shows one great vessel, `A-5` is nearly a ball, `B-6` (the scar) is a thin pale net, and `B-7`, `B-8`, `B-9` and `B-12` each break a heart fact (STATED by the reference chat). Check a picture against the heart facts in `kit/06-ASSETS.md` before using any part of it. Project the pictures onto the mesh, weighting each by how squarely it faces the surface; fill what no view sees in the unwrapped map. From the result and from raking-light close-ups make: color, relief, wetness and roughness, a fat mask, a vessel mask. Compute, do not generate: wall thickness, occlusion, and the position map used for picking. Bare muscle under the fat and the lining of the chambers get their own maps for peeling and cutting.
- Verification test: side by side with `R4-F` at the same size and light, the fat, vessel and color pattern read as the same heart; no seam, stretch or doubled vessel is visible from any view in `heart.bake.views` or between them; the same maps are used at every level, only smaller.
- Named fallback: maps built from tiling close-up squares of fat, muscle and vessel bed, placed by masks painted from the mesh's own grooves and curvature.

### The heart: close-up detail

- Planned: tiling layers of fine detail, fibers, pores and the smallest vessels, fade in by distance and are mixed by the fat and vessel masks, so a close-up holds at delivery size. The tightest framing the film may use is `film.closeUp.minFieldMm` across the frame, set in Phase 1 from a real 4K frame.
- Verification test: a 4K frame at the tightest framing, viewed at full size, shows no blur, no visible repeat and no pixel steps (house rule 10).
- Named fallback: widen the tightest framing until the test passes.

### The wet layer

- Planned: a thin clear coat over the tissue with its own highlight. The highlight's roughness is broken by fine noise so wet tissue glistens in small uneven patches instead of one even gloss (the published method for wet organ surfaces: https://link.springer.com/content/pdf/10.1007/11566465_107.pdf). Under it, light bleeds through thin tissue and fat by the thickness map. The studio lights are a light map built in code, so the highlights show soft boxes, as in `R4-F`. Self-shadow from the key light.
- Verification test: beside `R4-F`, highlights match in size, breakup and place; turned through a full circle, no part reads as plastic or as evenly glossy; across one beat the highlights slide with the surface.
- Named fallback: one roughness map with painted variation and a single highlight, no clear coat.

### The beat

- Planned: a closed formula of beat phase, applied in the shader and mirrored in code for labels and picking. The numbers are `heart.beat`: the tip turns one way and the base the other, the ring of the valves is pulled toward the tip, the wall squeezes inward, the upper chambers fire ahead of the lower ones (the published figures: https://www.revespcardiol.org/es-normal-left-ventricular-mechanics-by-articulo-S1885585714000711 and https://pmc.ncbi.nlm.nih.gov/articles/PMC10531139/). The squeeze is scaled to the case's pumping strength, and the scarred wall moves less. Surface normals follow the motion so light slides correctly. The rate comes from the case: resting, or the fault's.
- Verification test: the shader and the code mirror agree within `checks.beatMirrorMm` at sample points across a beat; a label's dot stays on its spot through a beat; the motion plays the same forwards from any frame; three fresh reviewers watching the clip do not name the motion as mechanical.
- Named fallback: three stored shapes of the heart, full, mid and squeezed, blended by beat phase.

### Data in the tissue

- Planned: the scar is one field through the wall, defined in wall coordinates, sampled by the surface, the cut face and the case engine alike. On the surface it makes tissue paler, rougher and less see-through. The three channels are paths through it with the lengths and widths in `cases.wren.channels`. The wave is light added inside the muscle where the engine says the beat is at this instant, dimmed and warmed by the thickness map so it reads as under the surface. Flow tints the arteries only.
- Verification test: the scar's mass, computed from the field, agrees with `cases.wren.scar` within `checks.scarMassTolerance`; each channel's measured length and width agree with the case; the wave's speed measured on screen between two points agrees with the speeds in `cases.wren.speeds`; with the wave layer off the tissue is unchanged.
- Named fallback: scar, channels and wave as maps on the surface only, with the cut face showing the scar as a pale band.

### The case engine

- Planned: a fast model of how a beat spreads. The wall is a grid of small cells in wall coordinates; each cell has a speed from its tissue: healthy, weak, channel, entrance, or dead. A beat's arrival time at every cell is solved from where it starts. A loop is a closed path through a channel whose round-trip time is longer than the tissue needs to recover; the engine finds them by pacing from each point in `cases.wren.twinTest`. A treatment line makes the cells under it dead through the wall. Fixed steps, the seed in the config, no clock: the same input gives the same answer everywhere. It runs off the main thread. The model's free numbers, such as the weak tissue's speed and the entrance's length, are tuned once in Phase 2 until the engine returns the case table. This follows published work that finds such channels by where a paced wave splits and rejoins and reports the round-trip time (https://arxiv.org/html/2108.13194 and https://pmc.ncbi.nlm.nih.gov/articles/PMC10114098/).
- Verification test: with no lines the engine finds the loops in `cases.wren.twinTest` within `checks.loopToleranceMs`; with the first plan one loop remains; with the second plan none remain from any pacing point; a line drawn clear of the channel changes nothing; a full run finishes inside `engine.maxRunMs` on the lowest level; the same input twice gives identical output.
- Named fallback: stored arrival maps for the fixed states of the case, and a geometric test for a visitor's lines: a loop stops when the lines cut its channel across its full width.

### Drawing on the tissue

- Planned: the pointer's place on the heart is read from a hidden picture of surface coordinates drawn at the pointer, so it is exact while the heart beats. A line is stored in surface coordinates and drawn in the tissue as a row of treatment points; its length is the true length over the surface. The points sit evenly along the line with one at each end, as few as keep every gap at or under `plan.maxPointGapMm`, counted from the length rounded to the millimeter. So the two lines of the second plan carry the point counts in `cases.wren.plans`. Distances to the artery and the nerve are measured in the scene. The same method serves measuring, notes, pacing points, the stent's landing points and the pointer's ring.
- Verification test: a line drawn at a known place has the expected length within `checks.measureToleranceMm` and the expected count of points; a point placed while the heart beats stays on its spot; the distance read-outs on the safety screen agree with `cases.wren.safety`.
- Named fallback: picking on the resting shape with the beat eased down while a tool is active.

### Layers, slice and peel

- Planned: each layer that can lift is its own surface: fat, vessels, muscle, lining. A layer leaves from where the pointer touches, with a soft uneven edge, lifting slightly as it goes. The cutting plane is a real pane of glass; behind it the heart is clipped and the cut is closed with a face drawn by a stencil (https://threejs.org/examples/webgl_clipping_stencil.html; the stencil buffer must be asked for when the renderer is created). The face is shaded from position: muscle, the fat rim, the pale scar, the chamber lining seen through the opening. The cut is made after the beat is applied, so the face moves with the heart. The plane snaps to the standard cuts in `slice.snaps`.
- Verification test: a cut anywhere shows a closed face with no hole and no flicker; wall thickness measured on the face agrees with the model; across a beat the pattern on the face stays attached to the tissue; peeled fat shows muscle and vessels under it, never a gap.
- Named fallback: while the plane is inside the heart the beat eases to a quarter, and the face uses one muscle texture with the scar as a band.

### Flow

- Planned: the artery tree is one object that can lift off the heart. Each stretch of artery carries a flow score from the case; pins show it. On the stent case, the score after a stent follows a small pressure-loss formula of the narrowing left, tuned so the planned stent gives the score in `cases.osei`. The straightened artery is the same artery, unrolled along its center line into a glass tube with a true cross-section.
- Verification test: pins read the case's numbers; the planned stent returns the case's score after; a stent that misses the narrowing returns the score before; the tube's widths agree with the case.
- Named fallback: a stored score for each stent size and landing the screen offers.

### The scan stack and the twin

- Planned: the scan slices are true cross-sections of the heart model, turned into a scan's greys with noise, held as a small volume and drawn as panes of glass. The stack fans out in depth, one slice comes forward, outlines are traced on it from the model, and the heart assembles as the slices sweep through it. The glare and blur flags mark the slices named in `cases.wren.scans`.
- Verification test: an outline on any slice fits the heart at that depth; the count of slices is the case's; the assembled heart is the heart, not a copy.
- Named fallback: a stack of `scanStack.fallbackSlices` slices drawn from stored cross-sections, with the heart fading in behind the sweep.

### The room, the glass and the light

- Planned: a near-black room with depth from a faint floor and a soft fall of light. The floor reflects the heart only, softly, fading with distance. Glass panels are real panes in the scene: clear body, bright edges, a faint view of the room through them, lit on the nearest edge by the pointer. One key light with soft shadow, a low fill, a thin rim, and a small light that follows the pointer. Post is restrained: tone curve, a little bloom on lit data, shallow focus in clean close-ups only, anti-aliasing by several samples per frame when recording.
- Verification test: the key screen framed as `K1` beside `K1`: room depth, glass, edge light and reflection read the same; the floor is identical with panels shown and hidden; nothing shimmers across frames at delivery size.
- Named fallback: a flat dark backdrop with a soft pool of light under the heart and glass as plain panes with an edge line.

### The interface

- Stack: one layout, two painters. Every panel, list and line of text is real page structure, laid out by the browser and kept out of sight, so keyboard order, accessible names, focus and text entry are the browser's own. The scene reads each piece's box and paints it on the glass in 3D: sharp text from distance fields (troika-three-text, MIT), rows, chips and controls as geometry. The pointer is cast into the scene, mapped to the panel, and passed to the structure underneath.
- All interface animations used in film shots run on the app clock, not browser timers, with fonts loaded before capture.
- Never draw interface pixels in clean film frames.
- Hairline labels sit around the heart in the same order as their dots, so no two lines cross; they are solved every frame as the heart turns, and a label whose dot turns away fades.
- The pointer is drawn in the scene; the system pointer is hidden over the stage and kept everywhere a visitor would need it for text entry.
- Verification test: on the key screen, every word of `K1`'s panels is on screen and readable at the smallest size in `layout.text.minCapShare`; text stays sharp while a panel turns; every control is reached and worked by keyboard alone; an accessibility scan of every screen reports no serious fault; the framing checks in `kit/02-SUBJECT.md` pass.
- Named fallback: the Warehouse Robot Manager route. The same page structure is shown itself, as panels placed over the picture and turned in 3D with CSS to match the camera, with the glass body still drawn in the scene behind them. Same layout, same labels, same controls. If text on a turned panel fails the reading test in Phase 1 by either painter, the turn is reduced inside `layout.panel.farEdgeRatio` first.

### Screens

- Planned: each of the 38 screens is a small description, not a page: its address, its stage and view, its heart state, its camera pose, which panels are open with what in them, and which objects are in the room. Moving between screens moves the camera, the heart's state and the panels by the tokens in `motion.tokens`; nothing reloads. Each address is also a real folder with its own page file in the built site, so any static host opens it directly. Case state is one store with the plan, the versions and the signatures in it; a screen opened by its address sets the store to the state that screen needs.
- Verification test: every address in `screens`, and every address a case offers through `cases.list[].screens`, opens directly and shows the right screen and heart state; moving between any two screens in either direction leaves no leftover panel or object; every control on every screen does something; the list of dead controls is empty.
- Named fallback: the same screens as flat panels in the same layout, if turned glass fails the reading test. Moving between screens still uses the tokens in `motion.tokens`.

### The plan sheet

- Planned: the one-page plan is a sheet of glass in three leaves, made from the plan as it stands. It unfolds, folds to a card and flies to the room dock. The saved copy is a small file written in the browser from the same data.
- Verification test: the sheet's numbers equal the plan's; a changed plan changes the sheet; the saved file opens and holds the same numbers.
- Named fallback: a square panel that opens like any other, and a card that fades to the dock.

### The guided case

- Planned: a list of steps on the app clock. Each step is a real action done through the real controls with the drawn pointer: go to a screen, press this, draw that line. Any input from the visitor ends it where it stands. The film's case shots are this list run under the recorder.
- Verification test: it runs start to finish inside `guidedCase.seconds` within `guidedCase.toleranceSeconds`; interrupted at ten random moments, the application is usable at once in a valid state every time; run twice under the recorder, the frames are identical.
- Named fallback: playback of the fixed stored states of the case, in the same order and on the same clock. The pointer moves over the real controls but does not drive them. The visitor can still take over.

### The site

- Planned: the page's sections are page structure painted the same way as the application's. Scroll position, not time, drives the heart's state, which each row of `site.sections` names, and the camera, which moves between the poses the builder adds to those rows, smoothed so a fast flick cannot tear it. The sixth section holds the live application inside the page. The button changes the address without a load, pulls the camera back and settles the heart onto the first case card. First paint is the loading line and a light copy of the heart.
- Verification test: scrolled top to bottom and back at three speeds, the heart never jumps and every section's pose is reached; the change to the application leaves the same canvas and the same heart, with no request for a new page; first paint is inside `perf.firstPaintMb`; the back button returns to the same place on the page.
- Named fallback: sections that settle to fixed poses when scrolled into view, instead of following the scroll continuously.

### The recorder

- Planned: every page answers a small set of commands: say when it is ready, report what it is, hold until settled, set the level, show a diagnostic view, set a pose, go to a frame, and report the state at a frame. The recorder owns the clock and hands each frame its time; no browser timer is trusted. Frames are drawn one at a time at the level in `capture.tiers`, in short parts on fresh pages, then joined.
- Verification test: the same frame drawn twice, on two fresh pages, is identical to the bit; a part drawn alone equals the same frames drawn in a full run; frame count and length equal the cut list.
- Named fallback: smaller chunks on fresh pages, at the next lower sample tier in `capture.tiers`, joined the same way. Phase 0 still proves the recorder before anything depends on it.

### The film

- Planned: a silent shot plan first, on the guided case, cut to `film.defaultGrid`. When Brandon's track arrives: map it with the `beat-sync` skill, fit the fixed landmarks in `kit/01-BRIEF.md` to it, write the cue sheet in bars and beats, and deliver the low-resolution cut on his track at the one review stop. After his word, render 4K frame by frame with the `film-finish` skill.
- Verification test: the cue sheet passes the `beat-sync` check; every landmark is inside `film.cutToleranceFrames` of its accent; the defect gate of `film-finish` passes before any full render. The case shots are the guided case's steps, re-timed to each shot, not the 90 second run played whole. `F-08` is authored on its own.
- Named fallback: a hand-written cue sheet on `film.defaultGrid`, with the same landmarks and the same shot order, until the track arrives. It is never delivered as the film. If no track has arrived when everything else is done, see `AGENTS.md`, Waits.

### The loop

- Planned: the heart alone on black for `card.beats` whole beats, with a camera path that returns to its start, so the frame after the last equals frame 0.
- Verification test: the seam check in `kit/02-SUBJECT.md`, Framing checks; the crops in `card.crops` hold on every frame.
- Named fallback: a still camera.

### Determinism and simulation caching (films and 3D with simulation)

- The case engine is stepped in fixed steps from the fixed seed and its results for the film are stored under `out/work/` (never committed), so any frame renders standalone. The beat is a closed formula of time. Nothing else simulates. The fixed step and the checkpoint interval are whatever Phase 2 measures and writes into the config, logged. Until then they are UNKNOWN. This is a departure from the template, which asks for both numbers in the kit: they cannot be known before the engine exists.
- Fast thin elements, the wave front and the pointer's trail, are drawn with enough samples per frame that they do not break into separate marks.
- Seamless card loops: use closed periodic paths whose periods divide the loop length exactly so the frame after the last matches frame 0.

## Sound and music (films and projects with audio)

- See `kit/shared/HOUSE-RULES.md`, Music and sound (rule 16: Brandon's supplied music is royalty-free and cleared; rule 17: no ElevenLabs credits spent—not even tests—until Brandon sets a direct budget) and Voiceover (mandatory timed on-screen text when voiceover is used). The budget here is 0 and there is no voiceover.
- Audio map (`npm run audiomap`): check for the workspace beat-sync skill in Phase 0; `npm run audiomap` must still work standalone and write `cut/MAP.json`.
- Cut and mix (`npm run cut`, `npm run mix`): deterministic offline mix from `cut/CUTLIST.json` at `film.mix.sampleRate`, `film.mix.lufs`, true peak under `film.mix.truePeakDb`. The film's soundtrack is Brandon's track alone.
- Verification test: `npm run audiomap` writes `cut/MAP.json` with no track present, and `npm run mix` writes a silent bed at `film.mix.sampleRate` whose measured peak is under `film.mix.truePeakDb`.
- Named fallback: the film ships with Brandon's track alone and no mix step beyond lining that track up. Interface sound, if it cannot be made in code, is left off.
- Generated sound effects or music: none. The ElevenLabs budget is 0.
- Interface sound in the application: each row of `motion.interactions` has a sound note. The sounds are made in code in the browser, short and quiet, under `sound.app.peakDb`, off until the visitor turns them on. There are no audio files.
- Listening limit: a model cannot hear a mix (`PERPLEXITY-FACTS.md`). Verify length, clipping, loudness, and spectral balance by measurement, label audio feel `UNKNOWN`, and flag for Brandon to listen.

## The prompt opening (films with With Prompt cut only)

- In Phase 0, locate the workspace skill that renders the product prompt screen and build screen (`synthetic-query-typing` or current workspace equivalent) and log its name.
- Drive all typing and build steps from the film clock, never wall timers, so frame-by-frame rendering is exact.
- Verification test: with `film.opening.testText`, the opening's frames are identical run twice, and no `With Prompt` cut is rendered while `film.opening.promptText` is null.
- The text typed is `film.opening.promptText`. It is null until an addendum carries Brandon's exact words. While it is null, build and test the opening with the placeholder in `film.opening.testText`, which never ships, and render no `With Prompt` cut.
- The build screen is short: 3 to 7 seconds, from the film-finish skill (STATED). The planning record does not hold a dated note from Brandon in those words. Do not cite one.
- Named fallback if no skill is found after `tries.limit` checks: build a plain dark prompt and build-step page matching the product look and note it in `BUILD COMPLETE`.

## The live picture (games, interactive 3D, apps and sites)

- Draw the same scene and shaders as computed frames where applicable.
- Performance budgets: `perf.budgets`, per level: triangles, draw calls and texture memory. The first download is `perf.firstPaintMb` at every level. Cloud sandboxes have no GPU (`PERPLEXITY-FACTS.md`), so build to budgets and provide the probe page at `routes.probe` for Brandon's machines: it runs the heart at each level, shows frames per second and gives a short code he can paste back.
- Progressive loading: load first-paint assets first; never stall the frame while secondary assets load.
- Deployment: repo must build and deploy cleanly to Vercel (`npm run build` -> static `dist/`). See `kit/shared/HOUSE-RULES.md`, Repos (deploy check with Vercel ignore rules and commit status check). Vercel is not connected to this repo at the start; see `kit/05-ARCHITECTURE.md`, Hosting and the live address.

## Where image generation and other tools help

- Image generation: material sheets, relief/normal/light maps, backdrops, item references, and working keys (`references/working/`, never critic targets). Always pass approved images as references. Limit: `gen.maxTakesPerAsset` takes per asset. Here its main job is the heart's flat-lit views made to fit the mesh, the close-up squares, the cut muscle and the chamber lining.
- Study references: real photos or footage in `references/cache/` (never committed, never shipped), limit `gen.maxStudySources`. Footage of real beating hearts is for the eye only: how a living heart moves and shines. It is never a texture and never an input to a generator.
- Video models: motion study only, never for a shipped frame.
- Headless Blender or image-to-3D: UNKNOWN whether either runs in the workspace; Phase 0 finds out. If one does, it may be used to bake maps and to make a slower, heavier picture of the same heart as a target to tune the live shader against. Nothing it draws ships. Give up on it after `tries.limit` failed tries and carry on without.
- Tuning cap per part per round: `gen.maxTuningLooks`.
- Attach generated working pictures as files in delivered status messages, not inline working-view images (`kit/shared/HOUSE-RULES.md`, Seeing the work, rule 4).
