# 09 · QA gauntlet

Project: Cardiac Platform

Run the acceptance list on the frozen build. Log pass, fail or not applicable with a command result, file, image or tested address under “QA results” in `kit/PROGRESS.md`.

None. Brandon set no cap on full QA passes.

After fixes, recheck what changed. Report remaining failures and what was tried; a failed required check stays open and blocks a finished claim. If progress stops, surface the blocker rather than running the same checks again. For readiness and below-minimum decisions, see `kit/07-QUALITY-BAR.md` and `kit/shared/HOUSE-RULES.md`, Seeing the work. See `kit/shared/closing-blocks.md` for handoff.

## The product (games, interactive 3D, apps and sites)

Verify startup, main tasks, input, layout and accessibility on the intended devices. Test state, reloads, links and fallback behavior where promised. Keep evidence from real use.

Devices: wide (at and above `layout.breakpoints.wide`), medium (from `layout.breakpoints.medium` up to wide), tablet (`layout.sizes.tablet`), phone (`layout.sizes.phone`). In the cloud only the workspace's pinned browser can be driven. Every other browser in `host.browsers` is UNKNOWN unless Brandon opened the probe page in it; write which ones were tested and which were not. Evidence for every line is a recording or a still from the live address, with its revision.

Critical paths:

1. First load. The live address opens signed out. The load line beats once and becomes the heart. The first `viewer.site.hookSeconds` seconds show real tissue, beating, with no blank frame and no jump when the full maps arrive.
2. The site. All 8 sections scroll in order with the heart doing what each row of `site.sections` says. Scrolling back up plays it backward. Nothing reloads.
3. Site to application. "Open the platform" in `S-1` and in `S-8` both lead into the case list with no cut and no reload. The browser's back button returns to the site.
4. The working case. From the case list, a fresh agent with one line of instruction opens the case for Tobias Wren and takes it from scan to handover: watches the twin build, approves it, sees the scar, the channels and the wave, cuts and peels, measures and leaves a note, starts the fault, draws two lines, runs the heart, compares before and after, passes the safety check, opens the one-page plan and sends it to the room. Every Works screen the Wren case offers is used. `PL-6` is a Works screen and Wren does not offer it.
5. The numbers. On the guided case, and on any figure the visitor did not draw, the figures on screen equal the config's. A line the visitor drew shows that line's own length and points. Every one of `cases.moments` appears, in order.
6. The second and third cases. The flow map and the stent try on the case for Osei work. The upper-chamber screens on the case for Calloway are shown and read correctly.
7. Every screen. Each of the 38 addresses opens directly, reloads in place, and shows its heart state. Every "Shown" screen is complete to look at, opens and closes its panels, and does nothing false when pressed.
8. The guided case. "Play the case" on the case list and in `S-6` runs untouched for `guidedCase.seconds`, shows its four captions, hands over the moment anything is touched, and "Resume" picks it up again.
9. Bad input. An unknown address, an unknown case and an out-of-range number each land somewhere real with no error on screen.
10. Keyboard. The working case can be finished with the keyboard alone. Focus is always visible and never trapped. The review menu is out of the tab order.
11. Reduced motion. With the setting on, every move becomes a short fade and nothing is lost.
12. Phone and tablet. Layout follows `layout`: flat sheets from the bottom on a phone with the heart in the top share, one panel at a time on medium. Touch targets meet `layout.minTouchPx`. What a phone cannot do says so plainly.
13. No WebGL2. The fallback page shows instead: the card still, the brand, the one sentence in `kit/02-SUBJECT.md`, and the link to the film's public review page once that exists. No blank page.
14. Levels. Each level in `perf.tiers` can be set from the review menu. The heart's shape, color, data and text are the same at every level.
15. Sound. Silent until the first press. Can be turned off and stays off.
16. Nothing leaves. After the background load has finished, cut the network. Every screen still works. A screen opened before its files arrive may show a stand-in until they do. It never calls out.

The eleven moments, each kept as a clip from the live address:

17. The loading line beats once and becomes the heart.
18. The site turns into the working application with no reload.
19. A case's small heart lifts off, crosses the room and lands on the stage.
20. Glass panels turn to face the pointer and catch the light on their edges.
21. A glass plane is dragged through the beating heart and the cut face keeps up.
22. Layers peel away from where the pointer touches.
23. The heart is thrown, coasts, and every label line finds a new path without crossing.
24. A line is drawn on the tissue; the wave runs and stops at it.
25. The scan stack fans out in depth and one slice locks into the heart.
26. The plan unfolds as a sheet of glass, folds to a card and flies to the room.
27. The view switch: Rhythm, Flow, Structure, each with its own accent.

Opening and closing: every row of `motion.interactions` is played once from the live address, opened and closed, and interrupted halfway. The `motioncheck` log is the evidence.

## The picture

Match captures and measures to the frozen build. Compare approved views, check that no placeholders remain, and log faults, declined issues and fallbacks. For films, see `kit/shared/HOUSE-RULES.md`, Resolution and rendering, for pre-render detail checks.

28. The heart beside `R4-F`: the whole heart at the same size and two close crops, from the live site at the `high` level and from the film.
29. The key screen `FI-4` beside `K1`, at `K1`'s own size.
30. The `screens` sheets of all 38 screens and 8 sections at every size, from the frozen revision.
31. The `standins` view is empty on every screen and every film shot. The parts register has no `stand-in`.
32. Every measure in `kit/07-QUALITY-BAR.md` is run on the frozen build and logged with its number.
33. The heart facts in `kit/06-ASSETS.md` hold in every view: four chambers, vessels in the grooves, fat, tip down and to the viewer's right from the front.
34. Nothing forbidden is in any frame, including the review page: no blood, open chest, hands or tools; no real name or logo; no "Systava"; the "Demo data" chip on every screen with data, and `brand.footLine` one touch away.
35. `kit/FAULTS.md`: no severe fault open. Every declined fault has its reason. Every fallback taken is listed with what it replaced.
36. Before the 4K render: one full-size 4K still from every shot is checked at full size for softness, seams, banding and shimmer [HOUSE-RULES 10].

## The film, sound and card (where applicable)

Verify requested cuts, files, timing, sound and card behavior against the plan. Check that the exported files play. See `kit/shared/HOUSE-RULES.md`, File names, Music and sound, Voiceover and Portfolio Live link.

37. The cuts. `export.files.withoutPrompt` exists. `export.files.withPrompt` exists if an addendum carried the prompt text; if not, it is listed as not done, with the reason. Each is the size in `formats.final` at `film.fps`, its frame count equals its length times the rate, and it decodes from start to end with no error.
38. Length. The body is the whole track when that falls between `film.length.minSeconds` and `film.length.maxSeconds`, and whole bars of it otherwise. The track is never stretched.
39. The opening rules in `kit/01-BRIEF.md`: frame 0 is a close-up and the first sound is on it; in the `With Prompt` cut the music starts on the body's first frame.
40. Order and landmarks. The shots run in the fixed order. The largest hit is the small heart landing. The next strongest accent is the wave stopping at the line. The last frame is the heart alone.
41. Sync. Every cut is within `film.cutToleranceFrames` of its place on the map. The log gives each cut's frame and its beat.
42. Sound. Brandon's track alone: no voice, no added effects. Loudness and true peak as `film.mix` says, measured. How it feels is UNKNOWN until he has listened.
43. Reads with the sound off, at phone size, for the first `viewer.film.hookSeconds` seconds and as a whole.
44. The loop. `card.frames` frames at `card.fps`, the heart alone on black, no text, no sound. The seam is inside `checks.loopSeam`. The heart stays inside every crop in `card.crops`. The web copy is `card.web.width` by `card.web.height` px and under `card.web.maxMb` MB.
45. The screenshot. `export.files.portfolioScreenshot` is frame 0 of the loop's own file, at the loop's size. The portfolio package passes the check script of the `film-finish` skill, run for a project that plays in the browser.
46. File names follow `<Project> - <What it is> - <Resolution>` [HOUSE-RULES, File names].
47. The public review page opens signed out, the film at its top plays, it carries no link to a live film, and it looks like the project.
48. The portfolio package was sent to the chat that keeps the portfolio, with Partner copied, and the send was confirmed.

## Hosting and the machine

Build from a clean clone and run the planned checks. If hosted, open the deployed product and applicable review page as a visitor. See `kit/shared/HOUSE-RULES.md`, Repos and Portfolio Live link.

49. A clean clone: `npm ci`, `npm run build`, `npm test`, `npm run hostcheck`, all green, with the sizes logged.
50. The deploy check [HOUSE-RULES, Repos]: build with the Vercel ignore file applied, folder rules starting with a slash, and Vercel's status read for the pushed commit. If Vercel is still not connected, log "not connected" with the date and run the rest.
51. The live address opened signed out in a fresh browser, with a still. The deployed revision equals the pushed one.
52. The probe. Brandon's pasted code is in the log with its machine, browser and frames per second at each level. If he has not sent one, frame rate on a real graphics card is UNKNOWN, and `BUILD COMPLETE` says so on its own line.
53. `render:local`: its steps are in `README.md` and its `--test` logic runs in the cloud. Whether it runs on his MacBook Pro is UNKNOWN until he runs it; it is needed only if the final is rendered there.
54. Free disk was checked before the final render and frames were deleted after each chunk was encoded.

## The repo

Verify the README, asset records, approved references, required files and the decision log. Check that no secrets are tracked and the intended revision is pushed.

55. `README.md`: what this is, the addresses, how to build, how to render, how to deploy, credits.
56. `ASSETS.md`: a row for every file the build did not make, and the terms of every tool used.
57. A `RECIPE.md` beside every loaded asset; an `audio/records/` file for the track and for the application's sounds.
58. `references/approved/`: the two pictures and the manifest, unchanged. `references/drafts/`: every file that was there at the start is still there, unchanged.
59. `kit/PROGRESS.md` carries the decision log, the workspace record, the look lock, the QA results and the list for Brandon to decide. `kit/FAULTS.md`, `kit/REQUESTS.md`, `kit/CLOCK.json` and `parts/PARTS.json` are current.
60. No key, token or password in the tree or its history. Brandon's track is not in the repo. No file is over `repo.maxFileMb`.
61. The repo is public. The intended revision is pushed and is the one deployed.
