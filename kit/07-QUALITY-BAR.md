# 07 · The quality bar

Project: Cardiac Platform

## The standard

A person opens the site and takes the heart for footage of a real one. It beats, it is wet, and it holds when they lean in. They scroll, press one button and are inside the application with no cut and no reload. Without help, they follow one patient from scan to handover: they see the fault, draw a treatment on the tissue, run the heart again and watch the wave stop at the line. Every panel opens and closes like a finished thing. A doctor finds the case sensible and the wording calm. A developer cannot tell how it is a web page. The film says all of that in about a minute and a half on Brandon's track, and it cuts on the music.

The approved references:

- `references/approved/Cardiac Platform - Round 4 R4-F - 1666x2182.png`, key `R4-F`: the tissue.
- `references/approved/Cardiac Platform - Round 5 K1 - 1672x941.png`, key `K1`: the key screen, the room, the glass, the type.

See `kit/shared/quality-bar.md` for the quality method. For a game, app, site or interactive 3D piece, read “scene” as a screen, level, character or other named unit, and use the whole product in use where the method says “whole film.”

## Three kinds of automated check

### Machine checks

Test the current build before asking anyone to judge it. Verify that it builds, tests pass and required files exist. Fix failed checks before judging the affected work; if no fix is available, record the failure and what is blocked. Don't relabel a placeholder as finished.

| Check | When | Pass evidence |
| --- | --- | --- |
| `npm run build`, then `npm run hostcheck` | Every gate from Phase 0 | A clean clone builds with only the repo's packages; the size lines in `kit/05-ARCHITECTURE.md`, Hosting and the live address, hold; the log is kept |
| `npm test` | Every merge to `main` | Every test in `kit/05-ARCHITECTURE.md`, Tests, passes; the count is logged |
| Approved pictures' hashes | Every task, first thing | Both files match `references/approved/MANIFEST.sha256` |
| `npm run parts` | From Phase 2. Phase 1 may register stand-ins. Phases 5 and 6 need zero stand-ins, except `film-cut`, `film-mix`, `prompt-opening` and `review-page`, which wait until Phase 6 (`units[film].finalPhase`) | The parts register, with no part in state `stand-in` where the gate says so |
| `npm run routes` | From Phase 1 | Every address in `screens` and `site` is a real page file; no dead link |
| `npm run screens` | Phase 1 with stand-ins, at each unit's end, Phase 5 | A still of all 38 screens and 8 site sections at every size; none blank; no error in the console |
| `npm run determinism` | Phases 0, 2 and 5 | Frame B after frame A equals B on a fresh load |
| `npm run enginecheck` | From Phase 2 | The case table is reproduced (see Measures) |
| `npm run guided` | From Phase 2 | The guided case runs start to finish untouched, and takes over and resumes when touched |
| `npm run a11y` | At each unit's end, Phase 5 | The working case can be finished by keyboard alone; every control has a name; no critical finding |
| A scan for keys, tokens and passwords | Every push | Nothing found in the tree or the history being pushed |
| No outside call | Phase 5 | With the network cut after load, every screen still works; the request log lists only the site's own files |

### Measures

Run the measures for the unit being judged. Record measured results separately from reviewer opinions. When a measure fails, log what it found and investigate the cause; don't change the work just to improve a number.

| Measure | Threshold | What it catches |
| --- | --- | --- |
| The heart's outline from the front against `R4-F` | Overlap at least `checks.outlineOverlap` | The shape drifting from the approved heart |
| The beat in code against the beat in the shader | Within `checks.beatMirrorMm` | Picking, labels and the cut face sliding off the moving tissue |
| Heart size on Findings and Plan screens | Within `checks.heartFill.tolerance` of `checks.heartFill.share` | The heart shrinking to make room for panels |
| Cover | No panel, chip or text over the heart's outline, except the cutting plane and the before-and-after divider | The interface hiding the subject |
| Panel turn and text slant | `layout.panel.farEdgeRatio`, `layout.text.maxSlantDeg` | Panels turned so far that text stops reading |
| Text size | No capital under `layout.text.minCapShare` of the screen height | Text too small to read on glass |
| Label lines | At most `layout.hairlines.max`, none crossing, each on its own dot | A tangle over the tissue |
| Panels open at once | `layout.panels.main` and `layout.panels.supporting` | Dashboard clutter |
| Phone and tablet | Heart inside the top `layout.phone.heartTopShare`; every target at least `layout.minTouchPx` | A desktop layout squeezed down |
| Floor | Identical with panels shown and hidden | Panels leaking into the reflection |
| Every interaction in `motion.interactions` | Uses its named token; duration within one frame of its row; closes as its row's `closing` says; can be interrupted | An opening with no closing; a stray easing |
| First answer to a press | Within `motion.feedbackMs` | Lag that reads as broken |
| Reduced motion | Every move becomes a fade of `motion.reduced.fadeMs`; nothing is lost | Motion with no off switch |
| The case engine | Loop count and loop lengths equal the case table, within `checks.loopToleranceMs`; each plan's result matches; a run inside `engine.maxRunMs`. Arrival times are compared to the maps the builder stored in Phase 2, not to a table the config does not hold | A simulation that looks right and says the wrong thing |
| Scar mass from the field | Within `checks.scarMassTolerance` of the case's figures | The picture and the numbers disagreeing |
| The measuring tool | Within `checks.measureToleranceMm` | A ruler that lies |
| The guided case | Whole length within `guidedCase.toleranceSeconds` of `guidedCase.seconds` | A demo that drags |
| Frames per second, from the probe | At least `perf.minFps` at the level picked; aim `perf.targetFps` | A heart too heavy for a real machine. Only Brandon's machines can give this number |
| Budgets | The level's row in `perf.budgets`; first download under `perf.firstPaintMb` | A page that loads slowly or runs out of memory |
| The loop's seam | Frame after the last against frame 0 within `checks.loopSeam`; heart inside every crop in `card.crops` | A visible jump on the portfolio card |
| The film's cut | Every cut within `film.cutToleranceFrames` of its place on the map; no shot under `film.minShotFrames`; every reading shot at least its `film.minReadFrames` | Sync that only nearly lands |
| Words | No em dash, no exclamation point; no "Systava"; the "Demo data" chip on every screen that shows data, and `brand.footLine` one touch away | The wrong name, or a claim |

### Deliverable checks

At the phases named in the build order, verify that the expected files or live versions exist and match the current build. Record the evidence or the missing item.

| Deliverable | Phase | Evidence |
| --- | --- | --- |
| A live preview address for the current build | Every gate from Phase 0 | Opened signed out in a fresh browser; a still kept |
| The probe page | Phase 1 | Its address, and the code it gives in the cloud as a format check |
| The heart test pack | Phase 1 | The live frames beside `R4-F`, attached to the status |
| All 38 screens and 8 site sections | Phase 1 as stand-ins, Phase 5 as built | The `screens` sheets |
| The silent film body and the loop | Phase 4 | A preview on the default grid, marked as a grid |
| The review cut on Brandon's track | Phase 6, the review stop | The file attached in the chat, with its length, size and the track's cut range |
| The two final cuts, the loop, the screenshot | Phase 6 | Each file named by `export.files`, with frame count, resolution, length and size measured by `ffprobe` |
| The public review page | Phase 6 | Opened signed out; the film plays; a still kept |
| The live address | Phase 6 | Opened signed out; the working case finished once by a fresh agent with no help |
| The portfolio package | Phase 6 | Sent to the chat that keeps the portfolio, Partner copied; the send confirmed |

### Sound checks (projects with sound)

Check files, cues and sync where applicable. Direct listening and measured results are separate evidence. See `kit/shared/HOUSE-RULES.md`, Music and sound and Voiceover.

- The track: its record exists in `audio/records/supplied-track.md` with length, sample rate and hash; the file is not in the repo.
- The map: beats, bars and sections found two ways that need no ears and agreeing; if they do not agree, the marked grid is used and the status says so.
- The mix: one file per cut at `film.mix.sampleRate`, loudness `film.mix.lufs`, true peak under `film.mix.truePeakDb`, length equal to the picture's, no clipping. The film's sound is Brandon's track alone: no voice, no added effects.
- Sync: the landmarks in `film.landmarks` fall on their frames; in the `With Prompt` cut the music starts on the body's first frame, after the opening.
- The application's sounds: off until the first press, each under `sound.app.peakDb`, each row in `audio/records/app-sounds.md` measured.
- No voiceover, so the Voiceover rule does not apply.
- How any of it feels is UNKNOWN until Brandon has listened. Say so wherever sound is reported.

## Freshness

Keep the source revision with each still, clip and measure. When a shared change can affect a previously judged unit, compare fresh evidence with the kept evidence. Record any regression on the carried fault list; no fixed number of fixes applies.

## Judged stills and frames

The eight units, their four fixed stills and one fixed clip are in the table in `kit/02-SUBJECT.md`, The units. The exact views, frames and sizes are `units[].stills` and `units[].clip` in the config.

| Unit | Approved picture |
| --- | --- |
| `heart` | `R4-F` for the tissue; `K1` for the key screen still |
| `twin`, `plan`, `handoff` | None of their own. Tissue is held to `R4-F`; room, glass and type are held to `K1` |
| `findings` | `K1` for `FI-4`; otherwise as above |
| `site` | `R4-F` for the heart in `S-1` |
| `film` | `R4-F` for frame 0 and the close shots; `K1` for the shot `F-07 fault` |
| `loop` | `R4-F` |

The route through the full product, which stands where the method says "whole film": one recording of "Play the case" from start to finish, then one recording of the site scrolled from top to bottom and into the application. The film is also judged whole, as the review cut and again as the final.

See `kit/shared/quality-bar.md`, rules 28–37 and 51–53.

## Packs

Use neutral file names, consistent formatting and full-detail crops where they show a fault. Send files, not repo access. Keep the key to the names private until the reviews are in.

## The critics

See `kit/shared/quality-bar.md`, rules 28–37. Use the prompts below to find faults, not to create extra pass scores.

The comparison sets are missing. `anchors/` does not exist in `studio-workflow` at commit `f3d58b2` (MEASURED, Dec 1, 2026), so there are no Delivered pictures, no Sent back pictures, no held-out test files and no `anchors/SENT-BACK.md`. Partner's note 005 in that repo says the sets were not started (STATED). What follows from that:

- Phase 0 fetches `studio-workflow` again. If `anchors/` is there, copy it into `kit/anchors/`, record the commit, pick the four Delivered and four Sent back pictures that suit an interactive 3D piece with a film, log the pick, and run the scale test in rule 37.
- If it is still missing, say so on the first line of the first status and send Partner one line asking for the sets. Do not make a set of your own: a score needs pictures Brandon chose.
- Until the sets exist, no unit gets a number from rule 33. Each status reports, per unit: the caps from rule 35 (a placeholder holds it at 4 or less, an open severe fault at 6 or less), the count of open faults by severity, the match against the approved pictures, and "not scored: comparison sets missing". Brandon's eye decides [HOUSE-RULES 3c]. The fault list, the measures and the quality clock all run as written.
- If the quality hours are used up while the sets are still missing, run the quality check in rules 18 to 27 with "not scored" in place of the score, in those words, and with every open severe fault listed.

### The severity scale

See `kit/shared/quality-bar.md`, rules 38–45.

Kinds added for this project (rule 40 allows it): reads as plastic or as a model; anatomy wrong against the heart facts in `kit/06-ASSETS.md`; data looks stuck on the surface; text on glass shimmers or cannot be read; an opening with no closing; gory or clinical in the wrong way.

### R1 · Match

Compare the same views against their approved pictures. Look for meaningful differences in design, light and composition.

For the heart: color range, how much fat and where, the vessels, the size and breakup of the highlights, the light's direction. For the key screen: where the heart sits and how large, the panels' places and turn, the weight and size of type, how the wave reads in the muscle, the room's depth.

### R2 · Jury (retired)

Do not run the old blind photo test. Use the shared comparison method above.

### R3 · Surface and detail

Check detail at delivery size. Look for unwanted softness, stretching, seams or inconsistent material.

Here: a texture seam in a groove or behind the heart; a repeat in the fibers; relief that goes flat in a close-up; the cut face of the slice; glass edges; small text on a turned panel.

### R4 · Motion

Check clarity, continuity and timing in motion or during use.

Here: does the heart shorten and twist, or only swell; do highlights travel; do labels and the cut face stay with the moving tissue; does every panel open from its source and close back to it; does anything pop, snap or float.

### R4 blockout · Early layout only

Check framing, movement, pacing and use before judging finish.

### R5 · The whole

Check that the parts feel like one product and that nothing important is lost between them.

Here: is it one room and one heart from the site's first frame to the last screen; is the change from site to application seamless; does the film show the same product a visitor gets.

### R6 · Scroll stop (films only)

Check what the opening shows and whether it gives a reason to keep watching.

Judge the first `viewer.film.hookSeconds` seconds at phone size with the sound off. The site gets the same question for its first `viewer.site.hookSeconds` seconds.

### R7 · Compression (encoded video only)

Check the delivered encode for detail loss, banding and blocky areas.

The dark room and the red tissue are where it will show first.

### R8 · Interface (games, interactive 3D, apps and sites)

Check legibility, focus, layout, feedback and whether someone can use it without help.

Give a fresh agent the live address and one line: "Open the case for Tobias Wren and stop the fault." It gets no other help. Record where it hesitates. Then the same at phone size for what a phone can do.

### The pick · Not part of any round (portfolio card, if needed)

No cover pick is needed. The card still is frame 0 of the loop, saved from the loop's own file as `export.files.portfolioScreenshot`. The builder chooses the portfolio package's poster and five stills from the finished film, as the `film-finish` skill says, and lists them in `BUILD COMPLETE`. Not a pass gate.

## The pass bar

See `kit/shared/quality-bar.md`, rules 1–5 and 11–15, and `kit/shared/HOUSE-RULES.md`, Seeing the work. Use the exact QUALITY CHECK in shared rules 18–27, subject to house rules.

`quality.hours` is 36. Brandon, Dec 1, 2026, 10:27 PM MT: "Yes to all seven." Item 4 of the seven calls put to him that evening was the quality clock, 36 hours.

## What to do with a critic's issues

Fix the cause, not the symptom. See `kit/shared/quality-bar.md`, rules 38–45, for adding, closing or declining faults. Record work outside the current phase for the phase that owns it.

One departure from an approved picture is settled: `K1` shows the wordmark "Systava" and the build shows `brand.name`. Brandon, Dec 1, 2026, 10:27 PM MT: "Yes to all seven." Item 7 of the seven calls put to him that evening was the name on the screens, Priorbeat. A critic's note that the wordmark differs from `K1` is declined on that ground. There is no other settled departure.

## Rounds and their limits

Log the judged revision, checks, evidence, findings and next action in `kit/PROGRESS.md`. Resume an interrupted round from its saved evidence rather than restarting it. Do not add per-unit critic quotas or a fix-once rule. See `kit/shared/quality-bar.md`, rules 6–10 and 46–54, and `kit/shared/HOUSE-RULES.md`, Seeing the work. For phase-end status format see `kit/shared/status.md`; use the house rule for any difference in preview format.

One approval stop. Brandon, Dec 1, 2026, 10:27 PM MT: "Yes to all seven." Item 6 of the seven calls put to him that evening was one review stop: the film in low resolution on his track, before the 4K render. It blocks the 4K render and everything that needs the final film: the final files, the film at the top of the public review page, and `BUILD COMPLETE`. It does not block anything else: open faults in the application and the site, the review page's other sections, the portfolio package's text, the deploy check and the local render test all go on while he looks. The quality clock does not run while the build waits for him [quality-bar.md, rule 7].

No other limit. Brandon gave no hour box, no round cap and no limit for any phase.

## The plateau rule

See `kit/shared/quality-bar.md`, rules 16–17.

## The record round

See `kit/shared/quality-bar.md`, rules 52–54, and `kit/shared/HOUSE-RULES.md`, Seeing the work, for Brandon's acceptance. If a later fix affects what was judged, refresh affected evidence subject to those rules.
