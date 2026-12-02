# 05 · Architecture

What every phase relies on. Inner workings are the builder's choice; a better structure is allowed if it keeps these names and rules, and is logged.

Project: Cardiac Platform. Kind: interactive 3D piece (also gets a film).

## Stack

- TypeScript, Vite, three.js on its `WebGLRenderer` (WebGL2), React with CSS Modules for the page structure the browser lays out, GSAP for sequenced interface motion, troika-three-text for text inside the scene, Vitest, sharp, axe-core. Ruled out: a WebGPU renderer or any feature that needs one; any server code, account system or database; any network call while the page runs; an interface framework inside the scene class; a game engine; any loader for real scans or real patient files; analytics and trackers.
- A headless browser driver on the workspace's own pinned browser; installing never downloads one.
- `ffmpeg` and `ffprobe` for video and sound (any project with a film).
- Build-time tools live under `pipeline/`: the heart's mesh preparation (clean-up, unwrap, wall coordinates, levels of detail), map baking and packing, texture compression, the scan-stack slicer and font subsetting. The builder writes each one, and each leaves a recipe (`kit/06-ASSETS.md`, Recipes).
- Phase 0 pins every version. Start from the versions in The baseline below. Move one up only when a part's proving test needs it, at a phase boundary, with the reason logged. Never during Phase 5 or 6.
- One render path in every mode and on every machine: three.js `WebGLRenderer` on WebGL2, with the same shaders, the same post chain and the same tone curve in `live`, `autopilot`, `capture` and `probe`, in the cloud's software renderer and on a graphics card. A level in `perf.tiers` changes sizes, counts and samples. It switches a pass off only where `perf.tiers` names that pass. At the start, every `off` list is empty and high and ultra share a pixel ratio. Phase 1 fills texture scale, reflection size and the off list for each tier, and logs them. Until then, levels differ by `perf.budgets` and `pixelRatioMax` only.

## The baseline

The route that built Warehouse Robot Manager. Every line is STATED from that build's own record. Phase 0 measures each one here and writes MEASURED or the correction in `kit/PROGRESS.md`.

- One scene class with no interface framework inside it. It owns the renderer, the scene, the cameras, the clock and loading. The application, the site, the film, the loop and the probe page all use this one class.
- A small set of commands every page answers (The frame interface, below).
- The recorder owns the clock. In `capture`, time moves only when the recorder says so. That build found the browser's own virtual time could not be trusted for this, so the clock is handed in. Phase 0 proves it here.
- Frames are drawn one at a time in software, in short runs on fresh pages, then joined. That build's 4K frames took 1.3 to 8.1 seconds each on 4 cores, with a fresh page every 80 frames and runs of at most 150 frames (120 at 4K). These are the starting values of `capture.freshPageFrames` and `capture.chunkFrames`.
- A static site on Vercel: install with `npm ci`, build with `npm run build`, serve `dist`, with trailing slashes on.
- Levels for visitors: low, balanced, high, ultra. Levels for capture: draft, review, final.
- Budgets at the balanced level in that build: 400 draw calls, 1.5 million triangles, 320 MB of textures. They are the starting values in `perf.budgets`; Phase 1 measures this heart and sets its own.
- What a build chat could not do there: connect or deploy to Vercel by itself; push from a supporting agent (only the lead pushed); show a reviewer a picture larger than about 1400 pixels on its long edge, which is why crops at full size exist; send Brandon a film any other way than as a file attached in the chat.
- Starting versions: Vite 8.3.8, TypeScript 7.0.2, React 19.3.1, GSAP 3.15.1, three 0.187.0, Vitest 4.1.12, Playwright 1.59.1 with Chromium 147, ffmpeg 8.0.1, plus sharp and axe-core at whatever installs cleanly.

## Folders

One owner per folder, so agents can work at once. From the blockout on, the build team and the quality team own separate folders; a change across the line goes in `kit/REQUESTS.md` and the lead passes it on. See kit/shared/quality-bar.md, Two teams.

```
config/showcase.json  every number, id, name and path the kit sets
src/core/          renderer, sampler, seeded random, time, post  (quality team: look settings)
src/world/<group>/ shared look: materials, light, effects        (quality team)
src/scenes/<unit>/ staging, cameras, timing                      (build team)
src/film/          timeline, shots, portfolio loop    films      (build team)
src/ui/  src/app/  interface, state, copy             apps, games, interactive (build team)
src/capture/       the frame interface
public/            what ships
audio/  cut/       music, sound, music map, cut list  films      (build team)
tools/             helper commands
references/        approved/ and drafts/, never rewritten
deliver/           files for Brandon; large films ignored by git
out/               kept stills and clips; out/work/ ignored by git
kit/shared/        house rules and shared files, copied in at Phase 0
```

Project folders:

```
src/world/heart/   mesh loading, tissue, wet layer, beat, scar field, how the wave is drawn  (quality team)
src/world/room/    the room, the floor, the stage ring                                      (quality team)
src/world/glass/   panel bodies and edges; src/world/text/ text in the scene                (quality team)
src/world/light/   the rig and the light map                                                (quality team)
src/engine/        the case engine: cells, arrival times, loops, lines. Numbers only, no drawing (build team)
src/ui/layout/     the hidden page structure the browser lays out                           (build team)
src/ui/paint/      reads each box and asks the world to paint it; holds no look of its own  (build team)
src/site/          the long site: sections, scroll, the way into the application            (build team)
src/copy/copy.ts   every interface word that is not case data                               (build team)
src/probe/         the probe page                                                           (build team)
pipeline/          build-time tools and their inputs' recipes
assets-src/<part>/ source files and RECIPE.md for every loaded asset
parts/PARTS.json   the parts register
review/            the public review page's source
audio/supplied/    Brandon's track; ignored by git
audio/records/     the committed record of each sound
```

How units split across agents: one list, the same as `AGENTS.md`. The lead owns `config/`, `kit/`, `parts/PARTS.json`, `src/core/`, `src/capture/`, `pipeline/`, `tools/`, `review/` and every merge. The quality team owns `src/world/`. The build team owns `src/engine/`, `src/ui/`, `src/app/`, `src/site/`, `src/copy/`, `src/probe/`, `src/scenes/`, `src/film/`, `cut/` and `audio/`. Look keys live in `config/`. The quality team writes the values in `kit/REQUESTS.md` and the lead applies them. Each build-team agent owns one unit folder under `src/scenes/` at a time (`twin`, `findings`, `plan`, `handoff`), or `src/site/`, or `src/film/` with `cut/`, or `src/engine/`. The unit `heart` is the look sample and belongs to the quality team. The unit `loop` lives in `src/film/`. Nobody edits a folder they do not own; they write the request. The lead builds nothing from the blockout on. In Phases 0 and 1 the lead may build.

## The config

- One config file holds every number, id, name and path, validated at startup. No other file repeats its values.
- Startup fails loudly on a missing key, a reference to a unit, key or camera that does not exist, a missing approved picture, or any of these: a screen whose address has no page file in the build; a screen that names a heart state not in `heart.states`; an interaction that names a missing token, or whose `closing` is missing or names a row that does not exist; a case with no `opensOn`; film shot shares that do not add up to 1; a part id used by a unit and missing from `parts`; a wording entry whose `where` names nothing that exists (a screen, a site section or a scope in `cases.wordingScopes`); `card.frames` that is not `card.beats` whole beats at `card.fps`; an approved picture whose hash is not the one in `references/approved/MANIFEST.sha256`.
- A key may hold null only when it is listed in `open` in the config, which says who fills it and when. A null anywhere else fails startup. A key in `open` that is still null when its phase ends is an open item in `kit/PROGRESS.md`.
- `quality.aim` 9, `quality.minimum` 7 [HOUSE-RULES 3]. `quality.hours`: 36. Brandon, Dec 1, 2026, 10:27 PM MT: "Yes to all seven." Item 4 of the seven calls put to him that evening was the quality clock, 36 hours [HOUSE-RULES 3].
- The config name, README heading, package name, page title and every exported file prefix are the project name. See kit/shared/HOUSE-RULES.md, Project names. The project name is Cardiac Platform. The name on the screens is a different thing: it is `brand.name`, and it appears only inside the picture.
- Keys the builder may tune, each change logged: `look.light`, `look.tone`, `look.grade` and the colors in `look.accents`, until the look sample locks them; everything under `perf`, `capture` and `work`; `checks` and `layout`, only tighter; `engine`, as long as the case table still holds; the shares in `film.shots`, with the order fixed; `gen` and `tries`, only lower (the planner's caps, not Brandon's word); the poses, sizes and lengths of the fixed views in `units[].stills` and `units[].clip`, until the unit's first judged round; `heart.bake.views`, which may gain a view and never lose one; the numbers in `heart.beat`, inside the published figures `kit/03-METHOD.md` names, each change logged with its reason; the `ms` and `values` of a row in `motion.interactions`, inside `motion.rules`, logged with the row's number, the tokens themselves staying fixed; and each key in `open` that names the builder, filled once in the phase it names. Not open, as `kit/01-BRIEF.md` says: the case numbers and the motion token values. If the engine or a heart fact shows a case number to be wrong, write it under "For Brandon to decide" in `kit/PROGRESS.md` with the figure you would use, ask in the next status, and keep the kit's number until he answers. Any other key changes only on Brandon's word. The builder may add keys for numbers this kit does not set (a camera pose for each screen and site section, panel positions, the settings of a pass), each logged in `kit/PROGRESS.md`; an added key never changes what an existing key means. `review.menuKey` may change if a browser in `host.browsers` already uses that key.

## The state (apps, games, interactive pieces)

- The screen is a function of the address (which screen, which case), the heart state by name, the view (turn, zoom, layers on, slice position, what is selected), the plan (lines drawn, runs made), the guided case position, the level, the reduced-motion setting, and time. State enters by address: every address in `screens`, the site's address `routes.site`, and every address a case offers through `cases.list[].screens` (the screen's `pattern` with the case's `slug` in it), is a real folder with its own page file in the build, written from the config, so any screen opens directly and reloads in place with no rewrite rule and no hash. The review menu and the frame interface can also set any state by name. Bad input is repaired, never shown as an error: an unknown address opens the nearest real parent, down to the case list; an unknown case opens the case list; a number out of range is clamped; a saved plan that fails its check is dropped and the plan starts clean. Work in progress is kept for the tab's life only. Nothing is sent anywhere.
- Load order and memory: first the page text and the load line; then the heart at the lowest level with the room; then the maps for the chosen level; then glass, fonts and the first screen's panels; then the case tables; everything else in the background after first paint, never stalling a frame. "After load" in the offline check means after that background load has finished. The first download stays under `perf.firstPaintMb` and memory stays inside the level's row in `perf.budgets`. In `capture`, everything is loaded before a frame is drawn.

## Determinism

A computed frame is a pure function of its index (or its state), the format, the tier and the committed inputs. This is what makes frame-exact recording possible.

- No `Math.random`, `Date.now` or `performance.now` in anything that reaches a pixel. One seeded generator, a named stream per system.
- Film time is frame index divided by frame rate. Motion is either a function of time, or stepped in fixed steps from a seeded start and reachable from a checkpoint, so any frame renders alone and in any order.
- Frame B after frame A equals B on a fresh load; `npm run determinism` proves it.
- Phase 0 measures cross-machine difference (same still, two machines, PSNR logged). Two machines share a shot only above `checks.crossMachinePsnrDb`.
- A frame averages `capture.tiers.<tier>.samples` samples (pixel, lens, shutter), accumulated in linear light, with grading once after.
- Sound never changes a pixel.
- Here: the beat is a closed formula of time. The wave is read from arrival times the engine worked out before the frame, so it too is a function of time. In the film and the loop, every pointer move and press is written in the shot as a function of film time, and anything with a spring is stepped in fixed steps from a checkpoint at the shot's first frame. In `live`, the same code runs from the visitor's real input.

## Placeholders

- `parts/PARTS.json` lists every part with its unit, state (`stand-in`, `built`, `fallback`) and file hash. Nothing is removed from it.
- A stand-in flags itself in code and in a `standins` view. The parts check passes only when the state is not `stand-in`, the hash changed since it was one, and no flagged pixel or code path remains. A relabel never passes. Placeholder scoring: see kit/shared/quality-bar.md, rule 35.

## The frame interface

One object on `window`, at least: `ready`; `info()` (frame rate, format, tier, hashes, versions, stand-ins); `setFormat`; `setDiagnostic`; a call that renders one clean frame or still and resolves when it is drawn; for films, `film()` (frame count, shots, key frames) and `filmState(frame)` (camera and shot, without drawing). Its name is `capture.global` in the config. This project adds:

- `settle()`: resolves when loading is done and nothing is still moving.
- `setTier(name)` and `setPose(name)`: a level from `perf.tiers` or `capture.tiers`; a fixed test view by name.
- `go(address)`, `setHeartState(name)`, `setCase(id)`: any screen, any heart state in `heart.states`, any case.
- `seek(frame)` and `state(frame)`: the film or the loop at a frame, and what is on screen at that frame without drawing it.
- `layout()`: every panel's box, far-edge ratio and text slant, every label line, and how much of the heart each panel covers.
- `motion()`: what is moving now, with its interaction id and token.
- `engine(caseId, plan)`: the case engine's numbers for a case and a plan, with no drawing.
- `pick(x, y)`: what lies under a point on the screen.
- `guided()`: the guided case's steps and times.

## Modes

Set by `?mode=`: `live` (what a visitor uses; the live address opens it; not films), `autopilot` (plays the film for a look, never for recording), `capture` (draws only when asked; used by every helper command and the final render), `probe` (frame rate on a real graphics card, ending in copyable text for Brandon; not films). No other mode. The guided case is part of `live`. The review menu opens on `review.menuKey` in `live` and `autopilot` (`kit/02-SUBJECT.md`); it is absent in `capture`.

## The helper commands

Scripts in `tools/`, run through npm. The names are fixed because the phases call them; the builder builds them (see `kit/08-BUILD-ORDER.md`). This project adds: `parts` (the parts check), `heartpack` (live frames of the heart beside `R4-F` at the same size, with crops), `screens` (a still of every address at every size in `layout.sizes`), `layoutcheck` (every limit in `layout` on every screen), `motioncheck` (every row of `motion.interactions` played and timed), `enginecheck` (the engine against the case table), `guided` (the guided case played and timed), `a11y` (keyboard path, names and contrast on the page structure), `routes` (every address is a real page file; no dead link), `probe` (builds the probe page and reads back a pasted code).

| Command | What it gives |
| --- | --- |
| `build`, `caps`, `budget` | The static site; graphics limits; seconds per frame and render time estimates |
| `clock`, `look`, `status` | The quality clock; the look log; status screenshots and preview |
| `still`, `crops`, `compare`, `sheet`, `seq` | A frame; full-size crops; frame beside approved picture; contact sheets; frame runs |
| `measure`, `pack`, `gate`, `determinism` | Measures; reviewer packs; a phase's pass or fail lines; repeatability proof |
| `audiomap`, `cut`, `mix`, `animatic` | Music map, cut list, soundtrack, rough cut (films) |
| `film`, `loop`, `stress`, `render:local` | Film in chunks; portfolio loop; compression check; final render on the MacBook Pro (films) |
| `keep`, `review`, `hostcheck` | Copy outputs to tracked folders; the review page; clean-build size check (sites) |

- Outputs go to `out/work/`; only `keep` and `status` write to tracked folders. Each output carries a record (code hashes, format, tier, machine) and is reused only while it matches.
- A command that can outrun one step (`work.stepMinutes` minutes) works in resumable chunks, detached, with a log.
- Every render checks free disk (`work.minFreeDiskGb` GB) and deletes frames once their chunk is encoded.

### The quality clock

`npm run clock`, the first command built, keeps `kit/CLOCK.json` by kit/shared/quality-bar.md, rules 6 to 10 and 24 to 25. It logs build time per phase as a measurement only: build work has no hour cap [HOUSE-RULES 3]. A tick after a restart adds no time. The script decides nothing.

### Status pictures

`npm run status` gathers the newest screenshots (`status.shots` of them, longest edge `status.longEdgePx`), the newest finished preview or the live address, and the status lines. It never waits for a render. Delivery: kit/shared/status.md and kit/shared/HOUSE-RULES.md, rules 4 to 6.

## Recording and rendering (films)

- Recording is frame-exact: each frame drawn alone in `capture` at the film's rate, never screen-recorded. Before and after, check frame count equals length times rate.
- Cloud machines record in software [PERPLEXITY-FACTS]. Never lighten a scene to fit a render.
- Chunks are cut at shot boundaries and encoded with final settings so they join without re-encoding; sound is added at the join. Render agents return chunks as attachments or on their own branch, fetched and never merged.
- Resolution, local render space, detail check, file names: kit/shared/HOUSE-RULES.md, rules 8 to 15.
- `render:local` runs from a fresh clone on Brandon's MacBook Pro with Chrome and its graphics card: `--test` (one still with PSNR, a few seconds, stop), then `--go` (whole film, resumable).
- Formats and encoding: the final is `formats.final.width` by `formats.final.height` at `film.fps`. Brandon, Dec 1, 2026, 10:27 PM MT: "Yes to all seven." Item 3 of the seven calls put to him that evening was the film's resolution, 4K only. The review cut is `formats.review.width` by `formats.review.height` at the `review` level, and status previews are `formats.preview.width` by `formats.preview.height` at the `draft` level; those two sizes are the planner's, and the builder may raise them. The loop follows `card`. Codec, container and bitrate are what the `film-finish` skill sets on the day it is loaded; log them in `kit/PROGRESS.md`.
- Render host for the final: the cloud. This is the planner's pick, because it asks nothing of Brandon; it is not his word. `render:local` is still built and tested with `--test` logic in the cloud. If the estimate from `budget` for the whole final is above `film.cloudRenderMaxHours`, show Brandon both routes with their hours in a status and ask, without stopping other work.
- A shot longer than `capture.chunkFrames` is drawn in several runs and encoded once as one chunk.
- The rough cut needs no 3D: approved pictures on the cut list with a small shot label. The music map (beats, bars, sections) is checked two ways that need no ears, else falls back to a marked grid. Music landmarks are `film.landmarks` and the cut rules are `film.cutToleranceFrames`, `film.minShotFrames`, `film.maxShots` and `film.minReadFrames`, all explained in `kit/01-BRIEF.md`. Until the track arrives the cut sits on `film.defaultGrid`, and every preview made that way says so on its first frame's label and in its file name. For this project the rough cut uses the two approved pictures and, for the other shots, the nearest draft drawing with the word DRAFT on it.

## Hosting and the live address

- Live address: Vercel, as a static site built from `main`. The address itself is UNKNOWN. The repo was not connected to Vercel when this kit was written (MEASURED, Dec 1, 2026), and a build chat cannot make that connection (STATED, The baseline). The manager asks Brandon for it; an addendum will carry the address when it exists. Until then, publish each gate's build from the build chat as a page of its own and give that address in the status [HOUSE-RULES 5a]. Whether a page that size serves well from there is UNKNOWN; Phase 0 tests it with the first build. If the Vercel address still does not exist when everything else is done, that published page, made public and checked signed out, is the live address that ships, and the status says so. `npm run build` on a clean clone with only the repo's packages makes the whole static site: relative paths, no server code, no outside calls.
- `vercel.json` names build and output; `.vercelignore` lists what must not ship. Deploy check: kit/shared/HOUSE-RULES.md, Repos.
- Limits: the whole build under `host.maxTotalMb`, the largest file under `repo.maxFileMb`, the first download under `perf.firstPaintMb`, a clean build under `host.maxBuildMinutes`, on the browsers in `host.browsers` and the sizes in `layout.sizes`; `hostcheck` measures them. These are the planner's numbers. Read the host's own limits on the day in Phase 0 and log them; where the host is stricter, the host wins.
- After each deploy, open the live address signed out in a fresh browser and keep a still. A sign-in wall means it is not public [PERPLEXITY-FACTS].
- The review page is plain HTML where everything plays, never part of the app or a hash. Pictures that still show the old wordmark "Systava" are cropped or covered so the word does not appear. Check 34 of the gauntlet covers this page. Sections: the finished film at the very top as a plain video; what this is, in three lines; the two pictures it was built to, with the old wordmark covered; how the heart was made, step by step with stills (shape, maps, wet layer, beat); data in the muscle; the room and the glass, with the layout rules shown on stills; motion, as short clips of the ten moments in `kit/02B-SITE-AND-MOTION.md`; all 38 screens as a grid that opens each one large; the case, with the line that every number is invented; the rounds of drawings that led here and what changed at each; what was tried, what fell back and why; credits and licences; the line in `brand.footLine`. Look: the application's own room, glass, type and one accent, its controls and its calm, exact wording, so the page feels like part of the project. For films the public one is made new at the end from `review/` in this repo: kit/shared/HOUSE-RULES.md, Portfolio Live link.
- The review page carries no link to a live film. Whether it carries a link to the live site is not decided in the house rules (Portfolio Live link, Nov 27, 2026) and Brandon has not been asked. Build the page with a place for one such link, switched by `review.linkToSite`, which stays false until an addendum carries his answer. It is listed under "For Brandon to decide" in `kit/PROGRESS.md`.

## Tests

Config failure cases; repeatable random, sampling and motion; the clock; films: no gap or overlap in the cut list; apps: saved states round-trip. For this project: the beat in code and the beat in the shader agree within `checks.beatMirrorMm` at fixed points and times; the engine reproduces the case table (loop count and loop lengths, which the config holds, within `checks.loopToleranceMs`, and each plan's result) inside `engine.maxRunMs`. The config holds no arrival times and no positions for the 26 pacing points. The builder places those points and the stored maps in Phase 2 and logs them; the scar's mass from the field is within `checks.scarMassTolerance` of the case's figure; wall coordinates round-trip; picking returns the right region at fixed points; a measured distance is within `checks.measureToleranceMm`; every address in `screens` resolves to a page file; every interaction names a real token and closes as its row's `closing` says; no em dash and no exclamation point in any copy; the loop's last frame against its first is inside `checks.loopSeam`.
