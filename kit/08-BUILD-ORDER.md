# 08 · Build order

Project: Cardiac Platform. Kind: interactive 3D piece (also gets a film).

Work the phases in order, marking each in the Phases table of `kit/PROGRESS.md` (format: kit/shared/status.md). A phase ends when every gate line is met with evidence: run `npm run gate -- --phase N`, mark it `done`, commit, push, deploy, deliver the status, start the next phase. A status or a question is never a pause [HOUSE-RULES 7].

Build work has no hour cap; the only clock is the quality clock [HOUSE-RULES 3; kit/shared/quality-bar.md, rules 6 to 10]. A phase has a limit only where Brandon stated one.

How a gate line is met:

- Publish or push: done, or the failure logged; after Phase 0 neither holds the build.
- Machine check: green, or logged as a severe open item after `tries.limit` attempts. The parts check is met only when green; a stand-in is ended with its fallback, never logged. Four film parts stay outside that check until Phase 6: `film-cut`, `film-mix`, `prompt-opening` and `review-page`. That is what `units[film].finalPhase` means. A gate before Phase 6 does not wait on them.
- Quality: by kit/shared/quality-bar.md only, never by "rounds ran out" [HOUSE-RULES 3, 3c].
- Sound: exists, or the log says why not; it never holds a gate.
- Record: written; a failed lookup records `not found` and what was tried.

Statuses: kit/shared/status.md; HOUSE-RULES 2 to 7, 5a. Waiting on Brandon: HOUSE-RULES 22, 23.

Three things in this build wait on Brandon and none of them stops a phase: his track, his exact prompt text, and the Vercel connection. Each is asked for by the manager. Each arrives as an addendum. What to do while one is missing is written where it matters below and in `AGENTS.md`, Waits.

## Before Phase 0, in every task

1. Fetch and merge the build branch. Read `AGENTS.md`, `kit/00-README.md`, `kit/PROGRESS.md`, `kit/addenda/` and `kit/shared/`. Run `npm run clock -- --start` if it exists.
2. Carry on from the state in `kit/PROGRESS.md`: `complete` follows the stop rule in `AGENTS.md`; an extension, review round or quality check resumes after its last logged step; a review waiting for Brandon builds nothing and re-delivers its block.
3. Deliver the opening status. Never redo a `done` phase. Pick up running jobs, agents and open review items.

## Phase 0 · Ground truth

1. Check the opener and switch to its mode (kit/shared/openers.md).
2. Copy `HOUSE-RULES.md` and the whole `shared/` folder from studio-workflow into `kit/shared/`. Record its commit in `kit/PROGRESS.md`. If the fetch fails, use the repo's existing copy and say so.
3. Write `in progress` under Build and push. If the push fails twice, stop as `AGENTS.md` says.
4. Build `npm run clock` and `npm run look`.
5. Prove a delivered message carries attached screenshots and video; measure the largest file each hand-off way carries. Deliver the first status.
6. Record the workspace, versions and callable tools; run `npm run caps`; confirm `ffmpeg`; record whether the repo is private and the sound budget [HOUSE-RULES 17].
7. Test whether a sandbox agent can clone, return a video and push, and the largest image a reviewer sees unscaled.
8. Scaffold the config, seeded random, sampler, frame interface and `capture` mode, with a test scene as heavy as the project's heaviest scene. Build `clock`, `look`, `caps`, `budget` and `hostcheck`. Run `npm run budget` and the cross-machine PSNR test. Phase 1's gate needs `routes`, `screens`, `heartpack` and `probe`. Phase 2's gate needs `enginecheck`, `layoutcheck` and `guided`, and creates `parts/PARTS.json`.
9. Run the quality scale test in kit/shared/quality-bar.md, rule 37. It never blocks the build.
10. Deploy and record the address in `kit/PROGRESS.md` and `README.md`.

Steps for this project:

11. With step 2, copy `PERPLEXITY-FACTS.md` from studio-workflow into `kit/shared/` as well, and look for `anchors/` there (`kit/07-QUALITY-BAR.md`, The critics).
12. Check both approved pictures against `references/approved/MANIFEST.sha256`. Attach both to the first status.
13. Measure the heart's height on screen in `K1` and write it to `checks.heartFill.share`.
14. The test scene for step 8: a stand-in heart with the triangle count and map sizes planned for the film-only level, a shader with as many layers as the planned tissue and wet layer, the room, the floor's reflection, three glass panels with text, and the post chain. It is there to give honest seconds per frame, not to look right.
15. Prove or correct every line of `kit/05-ARCHITECTURE.md`, The baseline, and write MEASURED beside each in `kit/PROGRESS.md`. The clock handed in by the recorder is the first to prove.
16. Turn each UNKNOWN below into MEASURED, or leave it UNKNOWN with what was tried: whether headless Blender or an image-to-3D tool runs in the workspace; whether the compressed texture format and its fallback load under software rendering; whether a page published from the chat serves a build of this size; whether Vercel is connected yet, and the host's own limits on the day; which workspace skill renders the prompt screen; the licence text of the open heart model on the day; the output terms of each image tool.
17. Publish the working review page from `review/working/` in the build chat. It can stay private to Brandon's organization.
18. Set the repeating wake-up that keeps statuses coming (`AGENTS.md`, Showing the work).

Brandon receives: the first status, with the two approved pictures, the test scene's still, the seconds-per-frame estimate for the film, the list of what could and could not be proved, and the first preview address.
Gate: a push succeeded; `kit/shared/` copied with its commit; records, delivery test and PSNR logged; deployed or reason logged; `build`, `test`, `determinism` and `hostcheck` green; both approved hashes match; every line of The baseline and every UNKNOWN in step 16 has its label and evidence.
Review stop: no.

## Phase 1 · The heart test and the rough cut

Builds: two things, by two groups at once.

The heart test. A first real try at the heart on the live route: the shape from the open model reshaped toward `R4-F`, a first set of maps, the wet layer, the beat, and the light read from `R4-F`. It is not finished work. It is enough to answer one question early: can a heart drawn live in a browser be taken for real tissue.

1. Build it by the methods in `kit/03-METHOD.md`, The heart. Register every piece as `stand-in`; this try does not count as built.
2. Run `npm run heartpack`: live frames at the `review` capture level and at the `balanced` visitor level, each beside `R4-F` at the same size, as the whole heart and two close crops, plus a clip of two beats.
3. Give the pack to three fresh reviewers with neutral names. Each lists faults by `kit/shared/quality-bar.md`, rules 38 to 45, and names the first thing that reads as not real. If the comparison sets exist they also score it by rules 31 to 34. No blind photograph test is a gate.
4. Build and publish the probe page at `routes.probe`. Log the code it gives in the cloud, as a check of its format only.
5. In the status, ask Brandon two things and keep working: his 1 to 10 for the moving heart, and the code from the probe page opened on his MacBook Pro. The aim on his machine is `perf.targetFps`, the floor is `perf.minFps`.
6. Read the result. The live route stays the plan when his number is 7 or more and his probe shows the floor at a level that holds the look. Until he answers, the live route is the working plan. If his number is under 7, or his probe is under the floor, the quality team carries his words into Phase 3 as severe faults and asks again on the look sample; and Phase 4 also makes the drawn-ahead version of the site's first section, so he can see both side by side. Taking the drawn-ahead route is his call alone (`kit/03-METHOD.md`, The heart: two routes). Log the route and the reason either way.

The heart test picks the route. It never holds the build.

The rough cut. For the application and the site, the screen flow: every address in `screens` and every section in `site` exists as a real page with stand-in panels, its title, its heart state by name and working ways in and out, at wide, tablet and phone size. For the film: `cut/SHOTS.md`, the cut list laid on `film.defaultGrid` at `film.length.planningSeconds`, and a rough cut made from the two approved pictures and, for the other shots, the nearest draft with the word DRAFT on it. If Brandon's track has arrived by then, load `beat-sync`, make the map and lay the rough cut on the real music instead.

Brandon receives: the heart test pack and its clip, with the two asks; the probe address; the preview address where all 38 screens and 8 sections can be clicked through as stand-ins; the rough cut as a low-resolution video, marked as a grid if it is one.
Also in this phase, before the gate: the tilted-text reading test on one turned panel, by both painters; a real 4K frame that sets `film.closeUp.minFieldMm`; measured `perf.budgets` for this heart, written over the starting values; and a logged result for the two-painter interface, which is UNKNOWN until this phase. If turned text fails, reduce the turn inside `layout.panel.farEdgeRatio` first.
Gate: the heart test pack kept and delivered; the three reviewers' findings in `kit/FAULTS.md`; the probe page opens signed out; the route logged as his answer or as "live, waiting for Brandon's number"; `routes` and `screens` green on stand-ins; the rough cut is on the review page and a status was delivered; the four Phase 1 results above are logged.
Review stop: no.

## Phase 2 · Engine and blockout

Builds: the whole product end to end on stand-ins; only the following is real: the one scene class with its cameras and stage; state by address; the case engine, proved by `enginecheck`; the beat formula and its mirror in code; the wall coordinates and picking; the layout solver that places panels and label lines; the guided case's script and timing; every row of `motion.interactions` wired to its token with a stand-in look; the film's cameras and timing on the cut list; the loop's camera. Every part listed as `stand-in`; remaining helper commands built.

From here two teams work at once; the lead builds nothing (quality-bar.md, rules 46 to 49). Sound starts now.

Sound here means the application's interface sounds, made in code, and the film's mix chain tested on a silent bed. Nothing is generated and no ElevenLabs call is made.

Brandon receives: the live preview address with stand-ins, where one case can be worked from scan to handover and "Play the case" runs; a blockout preview of the whole film; four screenshots.
Gate: `build`, `test`, `determinism`, `enginecheck`, `routes`, `screens`, `layoutcheck` and `guided` green; the blockout plays from the deployed address; every part registered; judged list written.
Review stop: no.

## Phase 3 · The look sample (quality team)

The quality team takes the unit `heart` toward the bar. It holds most of what the project shares: the tissue, the wet layer, the beat, the room, the floor, the glass, the type on glass, the light, and data inside the muscle, all on the key screen `FI-4`. The build team does not wait; Phase 4 runs alongside. The quality clock starts when the first scene has no placeholder [quality-bar.md, rule 8]. When the sample reaches 7, or a quarter of the quality hours are used, the quality team spreads to every unit [quality-bar.md, rule 50].

It writes "Look lock" in `kit/PROGRESS.md`: settings, what worked and its cost, recipes for the tissue and its maps at each level, the wet layer, the light rig, the tone curve and grade, the glass body and edge, text on glass, the wave's light inside tissue, the scar and the channels, the floor's reflection, the post chain, and the sample count that `capture.tiers.final` is held at from then on.

While the comparison sets are missing, "reaches 7" cannot be read from a score. Then the quality team spreads when Brandon gives the moving heart a 7 or more, or when a quarter of the quality hours are used, whichever comes first.

Brandon receives: the look sample beside `R4-F` and beside `K1`, a clip of the key screen through five beats, and the probe address again if the heart has become heavier. If his number in Phase 1 was under 7 or never came, the ask is repeated here.
Gate: comparison images committed; "Look lock" written; score and faults in `kit/FAULTS.md`.
Review stop: no.

## Phase 4 · The remaining units (build team)

Builds: `twin`, `findings`, `plan` and `handoff` at the same time, one agent or group per unit; `site` at the same time as those; then the silent body of `film` and the `loop`. What depends on what: `plan` needs the engine from Phase 2; `handoff` needs a finished plan to hand over; section `S-6` of the site holds the working application, so it lands after `plan`; the film's shots show the units, so each shot is built when its unit is; the loop needs only the heart. As each unit's look arrives from the quality team, its stand-ins end. If the route question from Phase 1 is still open, the drawn-ahead version of the site's first section is made here beside the live one. If Brandon's track arrives during this phase, the map is made and the cut list is laid on it the same day. No unit is marked finished while quality hours remain [quality-bar.md, rule 54].

Brandon receives: each unit's screenshots as it lands, beside `K1` or `R4-F` where the unit has an approved picture; the live preview address after each unit; a low-resolution preview of the silent film body when it first plays whole; the loop.
Gate: every unit built with no stand-in left, except the four film parts that wait for Phase 6; parts check green for the units this phase builds; a comparison image for every key.
Review stop: no.

## Phase 5 · The whole product

Builds: one whole piece, no stand-in path left, sound finished. Films: cuts on the beat, continuity, one grade. Apps and games: one visitor pass on wide, phone and tablet; shipped size fits the host. Then the build freezes [quality-bar.md, rule 52].

For this project the freeze has two halves, because the film needs Brandon's track and the application and the site do not.

1. The application and the site freeze as soon as they pass: one visitor pass by a fresh agent on wide, tablet and phone; the guided case; the network cut after load; the size and speed lines.
2. The film freezes once it is cut on his track: map, cut list, landmarks on their frames, one grade, the mix. If the prompt text has arrived, the opening is built with it; if not, the `Without Prompt` cut goes on alone and the other cut waits (`kit/03-METHOD.md`).
3. If no track has arrived when half 1 is done, do not invent one and do not freeze the film on the grid. Follow `AGENTS.md`, Waits: ask in the chat, send Partner one line, and go on. Phase 5 is marked done for the application and the site, and open for the film. The one gauntlet pass is not used up yet. Without the track, Phase 6 runs steps 1, 3, 4, 5 and 6 for the application and the site, and the gauntlet sections that do not need the film. Step 2, the film half of the gauntlet, and the portfolio package's film files wait for the track. When a later task finds the track, it carries on from Phase 5, half 2, then the rest of Phase 6. The quality clock does not run for the film while it waits.

Brandon receives: the live address of the whole product; a low-resolution preview of the whole film on his track. This is a status, not the review stop.
Gate: `build`, `test`, `parts` with zero stand-ins except the four film parts if the track has not arrived, `routes`, `screens`, `layoutcheck`, `motioncheck`, `enginecheck`, `guided`, `a11y`, `determinism` and `hostcheck` green; freeze logged, each half with its date; the product opens from the deployed address.
Review stop: no.

## A review round

At a review stop, log Brandon's notes in his words as severe faults [quality-bar.md, rule 43]. Deliver a status listing them and the order of work; it is not a question. Work them, then re-deliver the review block with one line on what changed.

This project has one review stop. It is in Phase 6, step 2.

## After the review

Log his approval in his words with the date, and his choices (whether the review page links to the live site, the heart's route if it is still open, the prompt text if he gives it then), then carry on. A review item never causes a second stop; one not done is listed in the final block.

## Phase 6 · Quality finish and delivery

1. The quality team finishes on the frozen build; the last round, in motion, gives the final scores [quality-bar.md, rules 53, 18 to 27; HOUSE-RULES 3c].
2. Films: ask resolution and render host, check fine detail first [HOUSE-RULES 8 to 10], render With Prompt and Without Prompt, portfolio loop and screenshot [HOUSE-RULES 11 to 15].
3. Deploy, run the deploy check (HOUSE-RULES, Repos), open the live address signed out. Films: while the final film renders, make the public review page new from `review/`, final film on top, published and opened signed out (HOUSE-RULES, Portfolio Live link).
4. Run `kit/09-QA-GAUNTLET.md` and record the evidence. One pass on the frozen build. A line that fails is fixed and run again, with every line the fix could touch.
5. Write `README.md`: addresses, MacBook Pro render steps, deploy, credits.
6. Send the portfolio package (HOUSE-RULES, Portfolio Live link). Write `complete` under Build.

How step 2 runs here:

- The resolution is not asked again. It is settled: 4K only (`kit/01-BRIEF.md`, Deliverables). The render host is the cloud unless the estimate says otherwise (`kit/05-ARCHITECTURE.md`, Recording and rendering).
- Load `film-finish` before any full render.
- Before the 4K render comes the review stop. Render the whole film on Brandon's track at `formats.review.width` by `formats.review.height`, and one full-size 4K still from every shot for the detail check. Deliver them with the `REVIEW` block and stop the film there. Brandon, Dec 1, 2026, 10:27 PM MT: "Yes to all seven." Item 6 of the seven calls put to him that evening was this one stop.
- While he looks, everything that is not the film goes on (`kit/07-QUALITY-BAR.md`, Rounds and their limits).
- When he approves, the picture he saw is final [HOUSE-RULES 3c]. Render it in 4K unchanged. A change to the picture after his approval needs his word.
- The `With Prompt` cut is rendered only if an addendum carries his exact prompt text. If none has come by the review stop, ask for it in the `REVIEW` block under "For the user to decide".

Other delivery steps for this project:

- The live address: Vercel if an addendum has brought it; otherwise the page published from the chat, made public and checked signed out (`kit/05-ARCHITECTURE.md`, Hosting and the live address).
- A fresh agent finishes the working case once from the live address with no help, on wide and on phone size, and its recording is kept.
- The repo stays public. Say in `BUILD COMPLETE` whether the build's machines still need it public [HOUSE-RULES, Repos].

Brandon receives: `export.files.withoutPrompt` and, if the prompt text came, `export.files.withPrompt`; `export.files.portfolioLoop`; `export.files.portfolioScreenshot`; the live address; the public review page's address; the repo link.
Gate: final scores from the frozen build; gauntlet evidence; files delivered with measured sizes; signed-out check done.
Review stop: yes, once, inside the phase at step 2, before the 4K render. None at the end.

## REVIEW

kit/shared/closing-blocks.md, REVIEW. Pictures: the review cut of the whole film on his track, attached as a file; one sheet with a full-size 4K still from every shot; four 4K close crops of the tissue; the live address. The block's Music line gives the track's name, which bars were used and the frames of the landmarks.

## BUILD COMPLETE

kit/shared/closing-blocks.md, BUILD COMPLETE, with the frozen build's scores. Pictures: the final cuts and the loop as attached files; the portfolio screenshot, the poster and the five stills; the key screen at wide, tablet and phone size; the live address and the public review page's address.

## BUDGET REPORT

Only when a limit Brandon stated is reached (kit/shared/closing-blocks.md). Quality hours used up below 7 use the quality check instead.

## Extensions

kit/shared/closing-blocks.md, EXTENSION. Log each step number and push, so a later task resumes. Extension limit: none stated.
