# 02B · The site, the objects in the room, and how things move

Project: Cardiac Platform. Annex to `kit/02-SUBJECT.md`.

## The site, one long page

Brandon, Dec 1, 2026: "just one big long site".

Eight sections in the same room as the application, with the same heart all the way down. The page moves past the heart; nothing reloads. Few words, large type, no claims about results. The copy is `site.sections` in the config.

| Code | Headline | The line under it | What the heart does |
| --- | --- | --- | --- |
| `S-1` | The heart, before the procedure. | Rehearse on a twin of the patient's own heart. | Large, real tissue, beating. Button "Open the platform" |
| `S-2` | Scan in. | 320 scan slices become one heart. | The slices fanned out in depth, the heart forming from them |
| `S-3` | Look inside. | Cut anywhere. Peel any layer. | The glass cutting plane and a layer lifting |
| `S-4` | See the fault. | Scar, and the narrow channel the beat slips through. | The scar side, the wave, the three channels |
| `S-5` | See the flow. | Which narrowing matters, as a number. | The artery tree lit, one pin with its score |
| `S-6` | Try the fix. | Draw the treatment. Run the heart again. | The application itself inside the page, opened on `PL-2`, with the words "This is the live application." and the button "Play the case" |
| `S-7` | One case, in numbers. | 320 slices in; 26 test points; 3 loops found; 2 lines, 46 mm; 0 loops after. | Five large numbers on hairlines. "Demo data. Invented for this showcase." |
| `S-8` | Hand it over. | One page for the team. One file for the room. | The plan sheet as a card beside the resting heart. "Open the platform" |

- The foot line of the page is `brand.footLine`.
- The site's top line shows on the first section only: the brand; the four words in `site.topLine` (Twin, Rhythm, Flow, Plan), each of which scrolls to its section; the button "Open the platform".
- Pressing the button does not load a new page. The words fade, the camera pulls back, and the same heart settles onto the first card of the case list. The address changes to the application's; the back button returns to the page where the visitor left it.
- Scrolling drives the heart: each section has a heart state and a camera pose, and the heart moves between them with the scroll, forwards and backwards, at any speed, without a jump.
- The numbers on the site are the demo case's numbers and come from `cases`, like everywhere else.

## Objects in the room

Brandon, Dec 1, 2026: "interact 3-D objects throughout".

Every control that is more than a word is a small real object standing in the room. Each can be touched, and each answers inside `motion.feedbackMs`.

| Object | Where | What it is for | What it does when touched |
| --- | --- | --- | --- |
| Stage ring | On the floor under the heart | Shows where the heart stands; shows a run in progress | Lights when a heart lands; fills as a run goes; stops with a warning mark if a run fails |
| View orbs | Case home; the same three as words in the top line | Rhythm, Flow, Structure | The heart's surface changes; the one accent color changes with it |
| Layer objects | Left panel | Wave, Scar, Channels, Vessels, Fat | Each turns over and lights; its layer comes or goes on the heart |
| Scan stack | Twin screens, the site | The patient's scan slices | Fans out in depth; one slice comes forward |
| Artery tree | Flow | The arteries as one piece | Lifts off the heart; a pin shows a score |
| Glass cutting plane | Structure | Cut anywhere | Dragged through the heart; the cut face keeps up; snaps to the standard cuts doctors know |
| Glass wedge | Wall screen | The thickness scale | The wall under the pointer shows on the wedge |
| Pacing dots and treatment dots | Plan | Where the twin is tested; where the lines go | A dot can be moved or removed; the line re-flows |
| Note markers | On the tissue | A comment from a colleague | Lifts onto a glass chip; opens the note |
| Plan sheet | Handoff | The one-page plan | Unfolds in three leaves; folds to a card |
| Room dock | Handoff | The procedure room's system | The card flies to it; the dock lights |
| Beads on a line | Follow-up | Device checks over a year | Each bead opens its check |
| Tool row | Plan | Draw, erase, accept | Small objects that pick a mode. No tool is ever drawn on the heart |

## The design: a room, glass and light

- One dark room for everything. The heart floats above a floor that reflects it.
- Small facts live on the tissue: a number joined to its spot by a hairline that ends on a dot.
- Longer reading lives on thin clear glass panels standing in the room, left and right of the heart, turned inward toward it. A panel that holds a list or a document stands square, because it is for reading.
- Controls are small objects in the room.
- One flat line at the top and one at the bottom.

The limits. Each is a number in `layout` or `look` in the config and is measured on every fixed view.

| Limit | Value | Where it comes from |
| --- | --- | --- |
| Side panels turn inward | The panel's far edge is `layout.panel.farEdgeRatio` of its near edge. `K1` reads 0.86 and 0.90, MEASURED in planning | The planner's number, set so angled text stays readable |
| Text on a panel | Slants `layout.text.maxSlantDeg` or less; a panel under the pointer turns to face the visitor | The same |
| Panels open at once | `layout.panels.main` main and up to `layout.panels.supporting` supporting; a further one folds the oldest into a chip. Cards and chips do not count | Published guidance for windows in 3D space, STATED in the planning record |
| Smallest text | Capital letters at least `layout.text.minCapShare` of the screen height, medium weight on glass | The same |
| What may cover the heart | Only the cutting plane and the before-and-after divider | The planner's rule |
| Hairlines | `layout.hairlines.max` or fewer to the tissue; none cross; each ends on its own dot | The planner's rule |
| Color | One accent that means live, selected or actionable: warm amber in Rhythm and outside the views, pale ice in Flow, bone white in Structure. Pale ice stays under `look.accents.flow.maxSaturation`; no saturated blue. Red belongs to the heart alone | The planner's rule |
| The pointer | A small bright dot in a thin ring. Over tissue the ring lies on the surface and lights it softly. Over glass it lights the nearest edge. Never a mouse arrow, never a pen | The brief Brandon approved: no hands, no tools |
| Reflections | Soft; no letter can be read in the floor | The planner's rule |
| A warning | A small solid triangle and a word. Used rarely | The planner's rule |
| The heart on every screen | The same real tissue as `R4-F`. Never an even gloss, never a net-like skin pattern | Brandon, Dec 1, 2026: "actual tissue" |

UNKNOWN: no source gives a tested reading limit for tilted text on an ordinary flat monitor. Phase 1 tests it on the key screen; if text on a turned panel cannot be read at the smallest size, the turn is reduced inside the limit before anything else changes.

## Motion and micro-interactions

Brandon, Dec 1, 2026, 7:00 PM MT: "the animations in the micro interactions here should be super polished and well done" and "have animations throughout opening and closing and interacting with different things to make the showcase more cinematic".

The rules, `motion.rules` in the config:

- Feedback inside a tenth of a second. Most moves take 100 to 500 ms. Closing is faster than opening. The one exception is the light of a hover, which fades out a little slower than it came so it never flickers.
- Everything can be interrupted. Nothing makes the doctor wait.
- Keyboard actions and things done hundreds of times a day do not animate. Rows 2, 11 and 28 say so: by key, instant. The pointer or the drag keeps the row's times. A spring (row 3) counts as settled when the change left is under a tenth of a percent. That moment is the duration the check uses. A card lifting (row 21) is the stated exception to "closing is faster": it settles back a little slower, like the light of a hover.
- Dragged things follow the hand one to one and keep their speed when let go.
- With the system's reduce-motion setting on, travel becomes a short fade.
- Every opening has a closing. A thing leaves the way it came, faster.
- Every move uses a token from `motion.tokens`. No move is timed by hand.

The 43 interactions, each with its trigger, timing, easing and sound note, are `motion.interactions` in the config. That list is the checklist for polish: an interaction is done when it matches its row, can be interrupted, has its reduced-motion form and has been watched at quarter speed. Each row's `closing` says how the thing leaves: by another row, by its own shorter way out in the same row, or not at all, with the reason.

The eleven strips. Each key interaction was drawn in planning as five frames: closed, opening, open, in use, closing. The strips are in `references/drafts/` under their codes. They guide the build; they are not targets.

| Code | Interaction | What the five frames show |
| --- | --- | --- |
| `M1` | A glass panel opens, turns to the pointer, closes | Control only; a thin lit plane growing from it; the panel open and turned inward; the panel facing the visitor with one row lit; thinning away |
| `M2` | Pick a case: its small heart flies to the stage | Card chosen; heart lifting off; halfway and growing; landed, the cards gone; panels arriving |
| `M3` | Draw a line, run the heart, see the result | First point; the line following the pointer; the wave reaching the line; the wave stopped; the numbers set |
| `M4` | Drag the cutting plane | The plane in front of the whole heart; a third of the way in, a shallow cut face; the middle, snapped to the four-chamber cut; further in, the labels following; drawn back out, the heart closing |
| `M5` | The scan stack fans out and becomes the twin | Stack closed; slices fanned in depth; one slice out, outlines drawn; slices sweeping through a forming heart; the twin whole |
| `M6` | The plan unfolds, then goes to the room | Folded; one leaf open; the full sheet; shrinking to a card in flight; the dock lit |
| `M7` | Switch view: Rhythm, Flow, Structure | Rhythm; mid-change; Flow; mid-change; Structure |
| `M8` | The site becomes the application | The first site section, the button under the pointer; the words fading; the camera pulling back; the heart settling onto its card as seven more arrive; the case list |
| `M9` | First load: a line beats once and becomes the heart | Black and a level line; the line drawing; one beat; the heart resolving from the beat; the top line arriving |
| `M10` | Turn the heart: grab, throw, coast, settle | At rest; grabbed; mid-turn with the labels following; coasting, hairlines finding new paths; settled, none crossing |
| `M11` | Lift a layer | The pointer on the fat; a small bare area around it; half the heart bare; all the fat gone; the fat returning |

A strip that was not drawn in planning is built from its row above and its rows in `motion.interactions`.

## Eleven moments

These are what should make someone say they cannot believe this is a website. Each is also a shot in the film.

| Moment | Strip |
| --- | --- |
| 1. The loading line beats once and becomes the heart | `M9` |
| 2. The site turns into the working application with no reload | `M8` |
| 3. A case's small heart lifts off, crosses the room and lands on the stage | `M2` |
| 4. Glass panels turn to face the pointer and catch the light on their edges | `M1` |
| 5. A glass plane is dragged through the beating heart and the cut face keeps up | `M4` |
| 6. Layers peel away from where the pointer touches | `M11` |
| 7. The heart is thrown, coasts, and every label line finds a new path without crossing | `M10` |
| 8. A line is drawn on the tissue; the wave runs and stops at it | `M3` |
| 9. The scan stack fans out in depth and one slice locks into the heart | `M5` |
| 10. The plan unfolds as a sheet of glass, folds to a card and flies to the room | `M6` |

The view switch, `M7`, is the eleventh. Each of the ten is a line in the gauntlet, `kit/09-QA-GAUNTLET.md`.
