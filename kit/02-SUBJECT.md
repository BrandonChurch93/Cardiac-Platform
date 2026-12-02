# 02 · The subject

Project: Cardiac Platform.

This file describes what is built. `kit/03-METHOD.md` says how to build it. Where words here and an approved image disagree, the approved image wins, except on a settled difference (`kit/06-ASSETS.md`).

Two annexes are part of this file: `kit/02A-SCREENS.md` (the demo case, the people, all 38 screens, how deep each goes, the guided case) and `kit/02B-SITE-AND-MOTION.md` (the site's eight sections, the objects in the room, the motion rules, the eleven strips and the 43 interactions).

## The world and subject

One dark room. One human heart floats in the middle of it above a floor that reflects it softly. The heart is real tissue: wet, uneven in color, pale yellow fat along the grooves, fine vessels branching over the surface. It beats. Thin clear glass panels stand in the room to the left and right of the heart and turn inward toward it. Small facts sit on the tissue itself, each a number joined to its spot by one hairline. Controls are small real objects standing in the room. One flat line runs along the top and one along the bottom.

The site and the application are the same room and the same heart. The single rule that holds the world together: one heart, one room, one unbroken scene. Nothing reloads, nothing cuts, the heart never leaves, and every number on screen belongs to a place in the tissue or a fact of the case.

Brandon's words, Dec 1, 2026:

- "I wasn't thinking like a metaphorical heart either I was thinking like actual tissue and like a real, super hyper realistic heart beating"
- 7:00 PM MT: "I especially like the AR styled menus that turn in words I really like the scene feeling like it's within a 3-D space that's really cool"
- "interact 3-D objects throughout"
- "super high-end premium futuristic healthcare not current healthcare"

- Consistency: the same heart everywhere, with the same shape, vessels and fat pattern, in the application, the site, the film and the loop. The same room, the same glass, the same top and bottom line. A case's state only builds up: what is found stays found and what is drawn stays drawn. In a front view the tip points down and to the viewer's right.
- Scale and dimensions: one scene unit is one millimeter. The heart is an adult heart of `heart.lengthMm` from base to tip. Every distance the application shows is the true distance in the scene, within `checks.measureToleranceMm`. Wall thickness, channel sizes and distances to the artery and the nerve come from `cases` and the model is shaped to agree with them.
- Backdrop and environment: the room is near black, never pure black where interface is drawn. The floor reflects the heart and nothing else; no letter can be read in it. Clean film shots and the loop show the heart on black with no room. Light is light a studio could make: a large soft key from the upper left, a low fill, a thin rim. `R4-F` is the reference for it.

## Core parts and behaviour

| Part or group | Approved reference(s) | What it is and how it looks | What moves or changes |
| --- | --- | --- | --- |
| The heart's surface | `R4-F` | A whole human heart: four chambers, the large vessels rising from the top, arteries in the grooves, pale yellow fat along them and over a good part of the surface, a thin wet outer skin, fine fibers and small branching vessels, uneven color. Never an even gloss, never a net-like skin pattern, never plain red muscle | It beats: the muscle shortens and twists, the upper chambers lead the lower ones, the wet highlights slide and break up as the surface moves. The scarred wall moves less than the rest |
| The heart's inside | None | Chambers, walls of true thickness, the rings of the valves. Seen only through the cutting plane or under a peeled layer. The cut face is clean pale muscle. No blood, no fluid | The cut face keeps up with the beat. The thin wall reads paler, as if light came through |
| Layers | `K1` (the Layers panel) | Wave, Scar, Channels, Vessels, Fat. Each is part of the tissue, not a sticker on it | Each comes and goes in the tissue. Fat and vessels can also lift away from where the pointer touches |
| Scar and channels | `K1` | The scar is pale inside the muscle, low on the side wall of the main pumping chamber. Three channels run through it; the chosen one is lit in the view's accent | The chosen channel brightens; the others dim. Nothing blinks |
| The wave | `K1` | A heartbeat spreading as light in the muscle. Slow where the tissue is weak | Sweeps on every beat. In the fault it enters the channel, comes out the far side and loops. At a treatment line it stops |
| Flow | None | The arteries as one tree, tinted by flow in pale ice. Pins carry flow scores | The tree lifts off the heart. A pin opens its score |
| The room | `K1` | Dark, deep, quiet. A floor that reflects the heart. A thin ring on the floor under the heart | The ring lights when a heart lands, fills while a run goes and shows a warning mark if a run fails |
| Glass panels | `K1` | Thin clear glass with bright edges. Side panels turn inward. A panel that holds a list or a document stands square | Each opens from its control, turns to face the pointer, and thins away when closed |
| Hairline labels | `K1` | A number, one thin line, a dot on the tissue | The lines follow the heart as it turns and find new paths so that none cross |
| Top and bottom line | `K1` | Top: brand; Cases, Twin, Findings, Plan, Handoff; the view; the patient and case number; the "Demo data" chip. Bottom: the heartbeat trace and the time scrubber on one time axis | The lit word moves with the stage. The trace runs with the beat and turns ragged in the fault |
| Objects in the room | `K1` (stage ring, layer objects) | View orbs, layer objects, scan stack, artery tree, cutting plane, glass wedge, pacing and treatment dots, note markers, plan sheet, room dock, beads, tool row. All in `kit/02B-SITE-AND-MOTION.md` | Each answers a touch inside a tenth of a second |
| The pointer | None | A small bright dot in a thin ring. Never a mouse arrow, never a pen, never a hand | Over tissue the ring lies on the surface and lights it softly. Over glass it lights the nearest edge |

### States, variants, or progression

The heart has a named state on every screen, listed for each screen in `screens` in the config. The full list is `heart.states`. In the order a case meets them: `rest` (beating, no data), `assembling`, `outline`, `scar`, `channels`, `wave`, `wall`, `recorded`, `flow`, `tube`, `slice`, `peel`, `measure`, `upper`, `pacing`, `lines`, `run`, `split`, `safety`, `stent`, `rings`, `notes`, `sheet`, `sent`, `after`.

The case moves through four stages, Twin, Findings, Plan, Handoff, and a ring in four parts fills as it goes. The demo case, walked once from scan to room, is in `cases.clock`. Its six moments are in `cases.moments` and are the story the site, the application and the film all tell.

- Transition rules: a change of state happens in the tissue, by the tokens in `motion.tokens`. The heart never disappears, never jumps in size and never stops beating, with three exceptions: it starts beating only when whole on the build screen, the time scrubber can hold it still, and reduced motion slows nothing but removes travel. Mid-change must never show a missing heart, an unlit or untextured frame, two layers fighting on the same surface, a label line crossing another, or a panel passing through the heart.
- Motion and physics rules: the beat follows the numbers in `heart.beat`. At rest the heart beats at the case's resting rate and holds its place. A dragged heart follows the hand one to one and keeps its speed when let go, then coasts and settles. Things that fly, the small heart to the stage and the plan card to the dock, travel on one smooth path and land once. Nothing bounces more than once.
- Fit and layering rules: fat lies on the muscle and vessels lie in the grooves under and through the fat. When layers lift, fat goes first, then vessels; the muscle stays. Labels end on the surface, never inside it. Panels never touch the heart or each other. Only the cutting plane and the before-and-after divider may cover any part of the heart.

## The app (games, interactive 3D, apps and sites)

See `kit/shared/HOUSE-RULES.md`, Portfolio Live link (interactive 3D + film Live link goes to this interactive page; every film still has its public review page).
See `kit/shared/HOUSE-RULES.md`, Seeing the work (rule 5a: hosted apps/sites use live preview links plus screenshots in status messages).

### Layout and controls

- First view: on the site, the heart, large, real and beating, with one headline and the button "Open the platform". In the application, the cases in an arc. The sign-in screen exists at its own address and a visitor is never made to pass through it.
- Wide screen layout: as `K1`. The heart stands in the middle on its ring. A glass wing on each side, turned inward within `layout.panel.farEdgeRatio`. The top line and the bottom line are flat. At `layout.breakpoints.wide` and wider there are two wings; between `layout.breakpoints.medium` and that, one panel at a time; below it, flat sheets that rise from the bottom while the heart keeps the top `layout.phone.heartTopShare` of the screen. One main panel and up to two supporting ones may be open; a further one folds the oldest into a chip.
- Phone and tablet layout: phone size `layout.sizes.phone`, tablet size `layout.sizes.tablet`, minimum touch target `layout.minTouchPx`. On the site a finger on the page scrolls the page and never grabs the heart, except in the section that holds the live application. In the application one finger turns the heart, two fingers zoom, and a sheet is dragged by its handle.
- Controls and states: every control works by keyboard, has an accessible name, shows focus, and covers rest, hover, focus, pressed, selected, loading, and disabled states.
- Interface surfaces are never pure black or pure white. Copy lives in `src/copy/copy.ts` and config; no em dashes or exclamation points.
- Text: capital letters are at least `layout.text.minCapShare` of the screen height. Text on a turned panel slants no more than `layout.text.maxSlantDeg`; a panel under the pointer turns to face the visitor.
- Color: one accent means live, selected or actionable. It is warm amber in Rhythm and outside the views, pale ice in Flow and bone white in Structure, from `look.accents`. Red belongs to the heart alone. A warning is a small solid triangle and a word, used rarely.
- Every screen that shows patient data carries the "Demo data" chip, and the foot line in `brand.footLine` is one touch away from every screen.

### What a visitor can do

Every action below answers inside `motion.feedbackMs`. The full list, with timing, easing and a sound note for each, is `motion.interactions` in the config (43 rows) and is the checklist for polish.

- Turn the heart by dragging it, throw it, let it coast. Zoom with the wheel or two fingers. Press the reset control or `R` to bring it back.
- Pick a case: its small heart lifts off the card, crosses the room and lands on the stage.
- Move between Cases, Twin, Findings, Plan and Handoff on the top line, and between Rhythm, Flow and Structure where a view makes sense.
- Turn a layer on or off by touching its object. Lift a layer away from the tissue under the pointer.
- Play, pause and scrub the beat on the bottom line, and change its speed.
- Drag the glass cutting plane through the heart; it snaps to the standard cuts. Measure a distance on the tissue. Pin a note to the tissue.
- Start the fault on the twin, draw a treatment line on the tissue, move or remove a point, erase, run the heart again, cancel a run, and compare before and after by dragging the divider.
- Open the safety check. Try a stent on the flow case. Sign a plan. Open the one-page plan, send it to the room, and save a copy of it as a file made in the browser.
- Press "Play the case" and watch; touch anything to take over.
- Copy any screen's address. Opening it again shows that screen with the case in the right state.
- Turn interface sound on or off. Turn motion down.
- Reduced motion: with the system setting on, or the switch on the settings screen, travel becomes a fade of `motion.reduced.fadeMs`, the camera does not fly, scroll no longer drives the camera on the site, and nothing turns by itself. The heart still beats and the wave still runs, because they are the content.
- No-WebGL fallback: a plain page with the card still, the brand, and one sentence: "This showcase draws a beating heart with WebGL 2, which this browser does not offer." It links to the film's public review page once that exists.
- Developer/review menu: hidden behind `review.menuKey`. It sets the quality level, turns diagnostics on, jumps to any screen and heart state, scrubs the guided case and opens the fixed test views. It is out of the tab order.

### Performance and audio in the app

- Quality levels: auto-probe `perf.probeFrames` frames, step down below `perf.minFps`, aim for `perf.targetFps`. Levels are in `perf.tiers`. A lower level draws fewer pixels, smaller textures, a simpler wet layer, a softer reflection and less post. It never changes the heart's shape or color, the data, or any text.
- Progressive loading: first paint is the loading line and a light copy of the heart, inside `perf.firstPaintMb`. The loading line beats once and becomes the heart. Full surface detail, the inside walls, the scan stack and the artery tree load after that, each before it is first needed. Nothing blocks the visitor from scrolling or pressing.
- App audio: silent at first paint and until the visitor turns sound on. All of it is made in code; there are no audio files, so the audio size is 0 MB.

## The units

A unit is one part of the project judged together (a scene in a film, or a screen, level, or character group in a game or app).

See `kit/shared/HOUSE-RULES.md`, Seeing the work (rules 3–3d) and `kit/shared/quality-bar.md` (rules 29, 51, 54): each unit has 4 fixed stills and 1 fixed clip [quality-bar.md, rule 29]; during build, quality judges on fixed test views before the build freezes [quality-bar.md, rule 51]; no unit is marked finished while quality hours remain [quality-bar.md, rule 54].

The exact views, frames and sizes are `units[].stills` and `units[].clip` in the config.

| Unit | Built in | What it covers | Approved key(s) | Fixed stills and clip |
| --- | --- | --- | --- | --- |
| `heart` | Phase 3 | The look sample: the heart's tissue, wetness and beat; the room, the glass and the light; the wave on the key screen | `R4-F`, `K1` | Stills: the whole heart framed as `R4-F`; a close-up of fat and vessels along the front groove; the key screen `FI-4` framed as `K1`; a close-up of the wave at the scar's edge with one hairline label. Clip: the key screen through five beats with a slow turn |
| `twin` | Phase 4 | `IN-1` to `IN-4` and `TW-1` to `TW-4`: sign in, cases, find, notifications, new scan, brief, building, review | None | Stills: the cases arc `IN-2`; the scan stack fanned `TW-1`; the heart half assembled `TW-3`; one slice facing the visitor `TW-4`. Clip: pick a case and its heart flies to the stage |
| `findings` | Phase 4 | `FI-1` to `FI-11`: case home, the Rhythm, Flow and Structure views | `K1` for `FI-4` | Stills: case home `FI-1`; channels `FI-3`; the flow map `FI-7`; the heart mid-cut `FI-9`. Clip: the cutting plane dragged through the beating heart, then a layer peeled |
| `plan` | Phase 4 | `PL-1` to `PL-7`: start the fault, draw, run, before and after, safety, stent, rings | None | Stills: the loop running `PL-1`; two lines drawn `PL-2`; before and after `PL-4`; the safety check `PL-5`. Clip: a line is drawn, the heart runs, the wave stops at the line |
| `handoff` | Phase 4 | `HO-1` to `HO-5`, `PO-1` to `PO-3`, `SY-1` to `SY-4`: review, plan sheet, export, room, patient, record, follow-up, limits, history, settings, the states between | None | Stills: the plan sheet open `HO-2`; sent to the room `HO-3`; the beads `PO-3`; model limits `SY-1`. Clip: the plan unfolds, folds to a card and flies to the dock |
| `site` | Phase 4 | `S-1` to `S-8` and the change from site to application | `R4-F` for the heart in `S-1` | Stills: `S-1`; `S-4`; `S-7`; `S-1` at phone size. Clip: the site becomes the application |
| `film` | Phase 4 for the silent body, Phase 6 for the final | The showcase film, both cuts | `R4-F`, `K1` | Stills: frame 0; the landing; the wave stopped at the line; the last frame. Clip: the seconds around the landing |
| `loop` | Phase 4 | The portfolio loop and the portfolio screenshot | `R4-F` | Stills: frames at 0, a quarter, a half and three quarters of the loop. Clip: the whole loop played twice, to show the seam |

The whole product in motion, which stands where "the whole film in motion" stands in the quality rules for the application and the site: one recording of "Play the case" from start to finish, followed by one recording of the site scrolled from top to bottom and into the application.

## Framing checks (films and 3D)

Each is tested automatically from the config on every fixed view.

- Heart size: on Findings and Plan screens at wide size the heart's height on screen stays within `checks.heartFill.tolerance` of the share measured from `K1` at Phase 0 and written to `checks.heartFill.share`.
- Nothing covers the heart: no panel, chip or line of text overlaps the heart's outline. The cutting plane and the before-and-after divider are the only exceptions.
- Panel turn: every side panel's far edge is within `layout.panel.farEdgeRatio` of its near edge. Text slant is at most `layout.text.maxSlantDeg`.
- Text size: no capital letter is smaller than `layout.text.minCapShare` of the screen height.
- Hairlines: at most `layout.hairlines.max` to the tissue, none cross, each ends on its own dot.
- Panels: at most `layout.panels.main` main and `layout.panels.supporting` supporting open at once.
- Phone: the heart sits inside the top `layout.phone.heartTopShare` of the screen.
- Floor: the reflection holds the heart only. The floor region is identical with panels shown and hidden.
- The card: the heart stays inside every crop in `card.crops` on every frame of the loop, and the frame after the last matches frame 0 within `checks.loopSeam`.
- Front view: the tip is down and to the viewer's right on every screen that opens on the front.

## Settled differences and rejected directions

- Settled differences (where the build intentionally improves on an approved image), also in `settled` in the config. See `kit/06-ASSETS.md`, Settled differences.
  1. `K1` shows the wordmark "Systava". The build shows `brand.name`. Brandon, Dec 1, 2026, 10:27 PM MT: "Yes to all seven." Item 7 of the seven calls put to him that evening was the name on the screens, Priorbeat.
- No other difference is settled. The heart drawn inside `K1` is not a difference to settle: it falls under the tie-break between the two keys in `kit/00-README.md`, which gives the tissue to `R4-F`. If the build finds `K1` and the config disagreeing on anything else, log it in `kit/PROGRESS.md`, stay closest to the picture and say so in the next status.
- Rejected directions from earlier rounds (`references/drafts/`):
  - A symbol, a stylized heart or a glass heart. Brandon, Dec 1, 2026: "I wasn't thinking like a metaphorical heart either I was thinking like actual tissue".
  - The look of today's hospital software. Brandon, Dec 1, 2026: "super high-end premium futuristic healthcare not current healthcare".
  - A monitoring dashboard with the heart as decoration. The planner withdrew it in the concept and proposed the planning tool; Brandon, Dec 1, 2026, 3:43 PM MT: "OK looks good. I like your plan."
  - Dropped by the planner between rounds, not by Brandon, and not to be drifted back to without his word: a white stage (Round 4), smoked glass (Round 5), a pen or any tool drawn on the heart, rainbow color maps on the tissue, an even gloss over the whole heart, a net-like skin pattern, saturated blue, and panels turned further than the limit.
