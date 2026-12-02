# 01 · The brief: what is built and what Brandon receives

Project: Cardiac Platform.
Project type: interactive 3D piece + film. The interactive piece is two things on one heart: an application and a site.

This file states what is built, what Brandon receives at the end, and for any film, how it plays, cuts, and sounds. The subject itself is in `kit/02-SUBJECT.md`.

## What it is

One 3D human heart, real tissue, beating, drawn live in the browser. Three things are built around it:

1. The application. A planning tool for heart doctors, shown under the invented brand in `brand.name`. Its job in one sentence: rehearse the procedure on a copy of the patient's own heart, then hand the procedure room a plan. A visitor can follow it as four steps: scan in, see the fault, try the fix, hand it over. One invented patient's case works from scan to handover. All 38 screens exist. One button, "Play the case", walks the visitor through it in about `guidedCase.seconds` seconds.
2. The site. One long page that sells the application. The same heart stays on screen the whole way down, and at the end the page turns into the working application with no reload.
3. The film. A showcase of the application and the site, cut to a music track Brandon supplies, in two cuts, with its own public review page.

Brandon's words, all from Dec 1, 2026:

- On the heart: "I wasn't thinking like a metaphorical heart either I was thinking like actual tissue and like a real, super hyper realistic heart beating as like the hero for the marketing site"
- On the reaction: "users should see this and be like oh my God I can't believe AI actually made this"
- On the feel: "super premium and Modern" and "super high-end premium futuristic healthcare not current healthcare"
- On the site: "just one big long site"
- On the application: it "would actually be useful. That makes sense to doctors", and "we need to account for all the screens"
- On depth: "interact 3-D objects throughout", and "similar to the warehouse robot managing application that we built"
- On the point of it: "this needs to show that there is a new standard a web development coming"
- On motion, 7:00 PM MT: "I do want to emphasize that the animations in the micro interactions here should be super polished and well done. I especially like the AR styled menus that turn in words I really like the scene feeling like it's within a 3-D space that's really cool"
- On being a showcase, 7:00 PM MT: "Yes we want it to be jaw-dropping visually beautiful, but it also has to make sense as an application have a used case that is easy to understand, have animations throughout opening and closing and interacting with different things to make the showcase more cinematic"

- Every film frame is computed from the same scene the product draws; nothing is a screen recording or made by a video generation model.
- Product modes: a live interactive application, a live site, a showcase film and a portfolio loop. All four are drawn by one scene and one heart.

## The idea

A heart that looks like a photograph of real tissue is beating in a web page, and it is the thing the doctor works on, not decoration. The visitor turns it, cuts it, peels it, draws a line on the muscle and watches the faulty heartbeat stop at that line. The proof to land is Brandon's: a new standard of web development is coming.

## The viewer

- Primary viewer: a visitor who opens the live link from Brandon's portfolio on a laptop or desktop. Not a doctor. The hook window is `viewer.site.hookSeconds` seconds: inside it the heart is on screen, looks real and beats. For the film: someone scrolling a social feed, sound off at first, hook window `viewer.film.hookSeconds` seconds.
- Secondary viewer: a heart doctor or someone who builds health software. They look for a job that is real, words a doctor would use, numbers that are plausible and an honest "Model limits" screen. Brandon is the other secondary viewer: he judges it by eye on his MacBook Pro.

## Rules for the opening (films only)

- Frame 0 is already a finished picture: the beating heart in close-up, wet tissue, yellow fat and fine vessels filling the frame, on black, mid-beat. No fade in and no title card. The planner's rule, not a dated note from Brandon: start with close-ups. It comes from the Warehouse Robot Manager lesson that the film needed more 3D close-ups. Music on frame 0 of the body, and a short build screen, come from the film-finish skill.
- Something visibly moves or changes inside the first `viewer.film.hookSeconds` seconds: the muscle contracts within the first second and the camera drifts across the surface.
- Prompt opening (`With Prompt` cut): yes. See `kit/03-METHOD.md`, The prompt opening, and `kit/shared/openers.md`, Showcase film. Exact prompt text: UNKNOWN. Brandon has not given it. It had not been asked of him when this kit was written; the manager asks him for it together with the music track. `film.opening.promptText` is null until an addendum carries his exact words and their date; until then no `With Prompt` cut is rendered and nobody writes a prompt for him. It cuts hard to frame 0 of the body without re-timing the body. The music starts on frame 0 of the body, not under the prompt (the same Nov 24, 2026 note, STATED).

## Shot by shot (films only)

The order is fixed. Spans are not written here because Brandon's track sets them: each shot has a share of the body in `film.shots`, and `cut/MAP.json` turns the shares into bars once the track is in. Before that, the shares are laid on the default grid.

| Scene or shot | Span or length | Kind | What happens | Approved key(s) |
| --- | --- | --- | --- | --- |
| `F-01 tissue` | `film.shots.F-01.share` | clean | Three or four close-ups of the beating heart: fat along a groove, a vessel branching, the wet edge catching light. The camera drifts | `R4-F` |
| `F-02 load` | `film.shots.F-02.share` | interface | The site opens. The loading line beats once and becomes the whole heart. The headline settles beside it | `R4-F` |
| `F-03 scroll` | `film.shots.F-03.share` | interface | The page scrolls. The heart stays, turns and changes state with each section | None |
| `F-04 enter` | `film.shots.F-04.share` | interface | "Open the platform": the page becomes the application with no reload. The cases stand in an arc, each with its own small heart | None |
| `F-05 lift` | `film.shots.F-05.share` | interface | Tobias Wren's small heart lifts off its card, crosses the room and lands on the stage. The landing is the track's largest hit | None |
| `F-06 scan-in` | `film.shots.F-06.share` | interface | Case moment 1. His scan slices fan out in depth, the heart assembles from them, one slice locks into place | None |
| `F-07 fault` | `film.shots.F-07.share` | interface | Case moment 2. The heart turns. The scar shows pale. Three channels light up inside it. Then the key screen: the wave moving through the muscle, the speeds on hairlines, the trace below | `K1` |
| `F-08 inside` | `film.shots.F-08.share` | interface | A glass plane is dragged through the beating heart and the cut face keeps up. Layers peel away from the pointer. The heart is thrown, coasts, and every label line finds a new path | None |
| `F-09 loop` | `film.shots.F-09.share` | interface | Case moment 3. The doctor starts the fault on the twin. The wave enters the channel, comes out the far side and loops. The trace turns fast and ragged | None |
| `F-10 fix` | `film.shots.F-10.share` | interface | Case moment 4. Two short lines are drawn across the channel. The run starts again. The wave reaches the lines and stops. The trace steadies. Before and after stand side by side | None |
| `F-11 safety` | `film.shots.F-11.share` | interface | Case moment 5. Thin lines show the nearest artery and the nerve with their distances | None |
| `F-12 handoff` | `film.shots.F-12.share` | interface | Case moment 6. The plan unfolds as a sheet of glass, folds to a card and flies to the room | None |
| `F-13 close` | `film.shots.F-13.share` | clean | The heart alone, beating. A slow pull back. The last frame holds to the track's last sound | `R4-F` |

- Shortest shot: `film.minShotFrames`. Maximum shots: `film.maxShots`. A row above may be several shots.
- Continuity rules: one heart and one room in every shot. The case only moves forward: what has been found stays found, what has been drawn stays drawn, until `F-13`. In interface shots the heart beats at the case's rate and every number on screen comes from `cases`. In a front view the tip points down and to the viewer's right. Inside the application and the site the camera never cuts; a cut in the film is the film's own.

## Timing (films only)

- Length: Brandon's track sets it, and the track is UNKNOWN until he sends it. He stated no film length. `film.length.minSeconds` and `film.length.maxSeconds` are the planner's bounds, not his word. The builder may widen them to fit the track, and logs the change. If the whole track runs between those bounds, the film is the whole track. If it is longer, the film uses whole bars of it, rearranged with the `beat-sync` skill, to the nearest length under the maximum that keeps the track's opening, its largest hit and its ending; the review cut's status says what was left out so he can ask for all of it. The track is never stretched. If he names a length, that wins. Until the track is in, plan to `film.length.planningSeconds` at `film.fps` fps.
- Before final music is locked, cut to `film.defaultGrid` (beats per minute and beats per bar).
- Once the track is locked, `cut/MAP.json` drives every cut and event. Write `cut/CUTLIST.json` (by frame) and `cut/CUES.md` (in words).
- Fixed cuts and events, in `film.landmarks`:
  1. Frame 0 of the body: the first close-up, and the first sound of the track.
  2. The track's largest hit: the small heart lands on the stage, the end of `F-05`.
  3. The strongest accent after that: the wave stops at the treatment line in `F-10`.
  4. The last frame: the heart alone, held to the track's last sound.
- Cut tolerance: within `film.cutToleranceFrames` frames of an accent. Hard cuts only. Inside a shot, every change of screen is one continuous move of the camera and the panels, never a dissolve.
- Fitting priorities, highest first: the landing on the largest hit; the wave stopping on its accent; the six case moments in order, each held at least `film.minReadFrames` frames so it can be read; frame 0 and the last frame; everything else.

## The camera (films and interactive 3D)

- One heart at the center of one room. The camera orbits it, pushes in and pulls back. It moves on damped springs from `motion.tokens`, so it eases in, settles and never snaps. A thrown heart coasts and comes to rest. No shake, no roll beyond `camera.maxRollDeg`, no change of lens inside the application or the site outside `camera.fovDeg`.
- Clean shots show the heart alone on black: no panels, no text, no pointer. Shallow focus is allowed there and only there. Interface shots show the real screens drawn by the same scene, with the drawn pointer on an authored path. Nothing covers the heart except the cutting plane and the before-and-after divider.
- The builder writes `cut/SHOTS.md` with lens, move, framing, and focus for every shot.

## The soundtrack (films and projects with audio)

- See `kit/shared/HOUSE-RULES.md`, Music and sound.
- See `kit/shared/HOUSE-RULES.md`, Voiceover. This film has no voiceover.
- Music source: one track that Brandon supplies. His words, Dec 1, 2026, 10:10 PM MT: "I do want to provide an audio track with this one. For the showcase, but I'm gonna provide that at a later time." No track is in hand at the start of the build. It arrives as an addendum that names the file. It is cleared (house rule 16), it is never copied into the repo, and it is never stretched.
- Sound effects and ambience: none in the film. His track is the whole soundtrack. The application has its own small interface sounds, made in code, off until the visitor turns them on; see `kit/03-METHOD.md`, Sound.
- ElevenLabs credit budget: 0. No calls, not even tests. Brandon, Dec 1, 2026, 10:27 PM MT: "Yes to all seven." Item 5 of the seven calls put to him that evening was ElevenLabs at 0 credits.
- Mix: deterministic offline mix from `cut/CUTLIST.json` at `film.mix.sampleRate`, `film.mix.lufs`, true peak under `film.mix.truePeakDb`. Every frame reads with sound off.

## Deliverables

- See `kit/shared/HOUSE-RULES.md`, File names.
- See `kit/shared/HOUSE-RULES.md`, Resolution and rendering. The final resolution is settled: 4K only, `formats.final.width` by `formats.final.height`. Brandon, Dec 1, 2026, 10:27 PM MT: "Yes to all seven." Item 3 of the seven was the film in 4K only. Do not ask again before the final render.
- See `kit/shared/HOUSE-RULES.md`, Portfolio Live link. This project is both an interactive 3D site and a film: the Live link goes to the site, and the film has its own public review page.

Brandon receives at the end (item 2 of the seven, same words and date):

1. The application and the site, live at one public address that opens signed out: the site at `routes.site`, the application at `routes.app`. Portfolio button: "Try it out".
2. The showcase film on his track in two cuts: `export.files.withPrompt` and `export.files.withoutPrompt`.
3. The film's public review page, made new at the end, with its source in `review/`. It opens signed out, looks like the project and carries no link to a live film. Portfolio button: "How it's made".
4. The portfolio files, `export.files.portfolioLoop` and `export.files.portfolioScreenshot`, and the portfolio package sent to the chat that keeps the portfolio, with Partner copied.

## The card (portfolio card)

See `kit/shared/HOUSE-RULES.md`, File names (portfolio files).

- Length and format: `card.frames` frames at `card.fps` fps, which is `card.beats` whole heartbeats. No interface, no text, no sound.
- Source: a seamless loop of the heart alone on black, where the frame after the last matches frame 0. Starting key: N/A.
- Framing: the heart stays inside the crops in `card.crops`.
- Web copy: `card.web.width` px wide, max `card.web.maxMb` MB, plus frame 0 as the card still. The web copy is `card.web.width` by `card.web.height` px and is the file `export.files.portfolioLoop`. The card still is that file's own first frame, saved as `export.files.portfolioScreenshot`.
- The rest of the portfolio package, which is a poster, five stills from the film and the entry text, follows the `film-finish` skill. This project's live link is the site, so the package is checked as a project that plays in the browser [HOUSE-RULES, Portfolio Live link].

## Not in this project

- No voiceover and no ElevenLabs call of any kind.
- No blood, open chest, surgical scene, hands or tools. The heart is clean and lit like a product in a studio.
- No real company, hospital, product, device or person. No medical claim and no claim of approval. Every screen that shows patient data carries the "Demo data" chip, and the line in `brand.footLine` is one touch away from every screen.
- No stock photos, no decorative gradient blobs, no rainbow color maps.
- No frame from a video generation model and no screen recording, in the film or on the site.
- No accounts, sign-up, upload or server. The site and the application are static files; all data comes from the config.
- No second patient worked end to end. The other cases are shown, not worked.
- No vertical cut of the film unless Brandon asks.
- No title card and no end card in the film body. The words on screen are the product's own.
- The name "Systava" from the drawings ships nowhere.

## What the Builder may tune

- Open to tuning: camera paths and lens numbers inside the limits above; shot holds; where cuts fall between the fixed landmarks; which bars of a long track are used; the pointer's path in film shots; the card's camera path; the heart's rate in clean shots, so a beat can land on the music; how much sits on a panel, inside the limits in `layout`; the wording of body copy on the site that this kit does not quote.
- Not open to tuning: the shot order; the six case moments and their order; the opening rules; the fixed landmarks; the exact prompt text; the case numbers; the list of screens and their addresses; the brand name and the foot line; every wording this kit quotes; the motion token values; and anything Brandon says in review.
- Log every tuning decision in `kit/PROGRESS.md`.
