# Progress

The Builder's memory. Read it at the start of every task and after every compaction. Keep every section. Write `none` where there is nothing.

## Status

- Build: in progress
- Phase: 1 — The heart test and the rough cut
- Review: not reached
- Quality check: not reached
- Extensions: 0
- Shared rules: `kit/shared/` refreshed from `studio-workflow` main at `f3d58b2b2908e0f5203ea423ada4687ccb104ec0` on Dec 2. MEASURED: no `anchors/` or `SENT-BACK.md` in that revision. Partner notified; **not scored: comparison sets missing**.
- Review page: built and tested locally under `review/working/`; not published, per addendum 002.
- Live address: none; addendum 002 requires chat attachments only until Brandon answers.
- Repo is private: no. Public, MEASURED by the planner on Dec 1, 2026. It stays public until the build is complete.

## Latest pictures

Opening status: both approved targets attached, plus frame 19 of the technical stand-in (960×540), its full 3840×2160 calibration counterpart, a silent 512×288 file-handoff clip, and wide/phone screenshots of the local review. `out/kept/phase-0/` holds public machine receipts; its preview image files stay local and in this chat only. No live URL, final render or musical rough cut. Deliveries use disposable copies; both approved masters rechecked.

## Clock

Last tick of `npm run clock`.

Dec 2, 07:40 MT: 0.00 quality hours used; 36.00 left; 18.00 reserved for the finished film. Build clock only. The 15-minute source-thread heartbeat was paused during the file integrity stop and resumed after the manager's decision.

## Phases

| Phase | Plain summary (one line) | Brandon receives | Status |
| --- | --- | --- | --- |
| 0 | Prove the ground: the tools, the clock, the recorder, hosting, and what is still unknown | Both approved pictures, a test still, full-size still and the render-time estimate; no address per 002 | done |
| 1 | The heart test, and every screen and the film as a rough cut | The first live heart beside the approved one with a clip, hardware probe (address only if authorized), all 38 screens as stand-ins, a rough cut | in progress |
| 2 | The whole product working end to end on stand-ins | A preview address where one case works start to finish, and a blockout of the film | pending |
| 3 | The look sample: the heart on the key screen, taken to the bar | The key screen beside both approved pictures, with a clip | pending |
| 4 | The remaining units: twin, findings, plan, handoff, site, the silent film, the loop | Each part's screenshots as it lands, the silent film, the loop | pending |
| 5 | One whole product, then the freeze | The live address, and a low-resolution preview of the film on his track | pending |
| 6 | Quality finish, the review stop, the 4K render, delivery | The review cut on his track, then the final files, the review page and the live address | pending |

## Units

| Unit | State | Rounds run | Score | Lowest of the five | Commit | What ended its loop |
| --- | --- | --- | --- | --- | --- | --- |
| `heart` | not started | 0 | | | | |
| `twin` | not started | 0 | | | | |
| `findings` | not started | 0 | | | | |
| `plan` | not started | 0 | | | | |
| `handoff` | not started | 0 | | | | |
| `site` | not started | 0 | | | | |
| `film` | not started | 0 | | | | |
| `loop` | not started | 0 | | | | |

### Parts

Parts not built yet, with state and why.

none

## Sound

- ElevenLabs budget: 0. Brandon, Dec 1, 2026, 10:27 PM MT: "Yes to all seven." Item 5 of the seven calls put to him that evening was an ElevenLabs budget of 0.
- Ledger: no calls made, 0 credits spent

## Workspace record

MEASURED: Linux 6.1.155 x86_64; `nproc` = 2, approximately 8 GB RAM; Node 20.20.2, npm 10.8.2, bundled Chromium 156.0.8078.48; FFmpeg 8.0.1. The separate witness has a different kernel boot fingerprint. `gh repo view` reports PUBLIC. Vercel connector discovery reports DISCONNECTED; no Vercel authentication was attempted.

MEASURED: a separate sandbox cloned the repo, checked both approved hashes and pushed its own `agent/ground-witness` branch at `6e49723cca798a7d1c27cb28aae952585f28cf75`. A 3840×2160 PNG (70,685 B) and silent MP4 (7,640 B) arrived in agent mail; both file hashes matched the sender's values. This proves these sizes, not a transfer ceiling. The recipient of a chat attachment can keep the original file size; this is separate from the inline vision view. STATED by the witness: for near-16:9 images the inline view retained 1430×804 and downscaled 1432×805; a 1072-square PNG retained its size. Use exact-size crops. Phone playback remains UNKNOWN.

## Tool record

The full line-by-line MEASURED/STATED/UNKNOWN baseline and the remaining uncertainties are in `kit/evidence/PHASE-0.md`. Source and licence evidence is in `ASSETS.md` and `kit/evidence/asset-verification.md`. No external model, image, sound, or paid generation call for the build. `npm run caps`, `still`, `budget`, `look`, `clock`, `status`, `keep`, `review`, `hostcheck`, `test`, `build` and `determinism` exist. BC1 and a forced PNG fallback rendered correctly in software. Vercel is not connected here. No public page was made.

## Pinned versions

`package-lock.json`; full table `kit/evidence/PHASE-0.md`. Workspace Chromium is 156.0.8078.48 and FFmpeg 8.0.1. On a clean separate checkout `npm ci` and `npm run build` produced the same `dist/index.html` hash.

## Render budget

Full diagnostic workload at 2,050,478 triangles and three 4096² tissue maps; actual means: 2.36 s/frame preview, 8.76 s/frame review, 106.41 s/frame at 4K/16 samples (two frames: 140.99 s and 71.83 s). 79.81 h extrapolated single-machine for the planning 2,700 frames, not a quote for the future film. Re-budget on actual shots; bring any above-threshold choice into the single REVIEW. Only calibration stills were made. See `out/kept/phase-0/budget.json`.

## Judged list

Phase 1 / heart test 01. Pin `3e3ba702298010525553dad407c85830ef10765c` (world `8c5f572`, pixels unchanged from `2fbd940`). Three fresh critics have not yet returned. The comparison sets are absent, so this is a fault-finding pass only.

## Look lock

none

## Decisions made by the Builder

- MEASURED: the heart on K1 occupies 639 of 941 vertical pixels (top row 67 to row 705 inclusive). Largest connected warm-tissue region in x=555–1092, y=54–715; red/green thresholds 14, 20 and 26 gave the same height, checked against the opened image. `checks.heartFill.share = 639/941`. This measures the drawing, not geometry.
- At 07:25 MT `npm run build` refused both working-copy reference hashes following chat attachment. `origin/main`, both Git blobs and the independent worktree still matched. Both local PNGs had a new 12,733-byte `caBX` metadata chunk (+12,745 file bytes); decoded RGBA pixels were identical. No altered reference was staged or committed. STOP sent to manager immediately; agents and heartbeat held. At 07:26 MT the manager explicitly authorized restoring exactly these two files from `origin/main`, sharing disposable copies only, and resuming. `git restore --source=origin/main --worktree` on only those files, both manifest entries OK, zero reference diff. Build resumed; direct attachment of a protected or tracked master is prohibited. Copy to `out/work/delivery/` first and recheck originals after delivery.
- Partner sent proposed kit mends at 07:24 MT. They are proposals, not build instructions; the manager authors addenda. No gate, score, budget or final release was changed on their basis.
- 07:27 MT: received `001-partner-check.md` from the manager and recorded it verbatim. Phase 0 working previews authorized; no new paid service; actual names/drugs/demo thresholds must clear preflight. Failed gates stay failed; no premature complete/final. Numeric judgments wait for the comparison sets and Brandon's eye. Quality or film approval, budgets, visibility changes, freeze as his approval and final portfolio page require Brandon's own words. The track wait and exact prompt are disclosed in statuses. All later clauses will be applied by their named phase.
- 07:31 MT: received and applied `002-partner-check-clarifications.md`. No public preview URL or publication until Brandon answers; attach Phase 0 previews to this chat only. Build/test the review page locally. No deploy/publish action was taken. UTC machine stamps are permitted, MT in delivered text. Record free-use library terms before import.
- 08:10 MT: first measured probe showed high/ultra both made identical 1-sample draws on a shared DPR ceiling. Keep low/balanced at 1 sample; run high at 2 and ultra at 4 through the shared scene pipeline. Capture settings and the balanced heart-test pixels do not change. Actual budgets are to be derived from measured mesh/pass calls plus texture storage, not renderer object counts. An isolated worker will measure the changed workload. The manager was asked whether a private, double-click offline hardware tester may be attached; no address or tester has been published or sent.

## Notes from Brandon

none

## Probe results

The private pre-integration device-test receipt is format-only. No result from Brandon’s hardware and no public test address. High and ultra at this revision share a resolution ceiling and shader workload; do not describe them as different material levels.

## Declined issues

none

## Open items

- Not scored: comparison sets missing. No lowest unit established. Released visual quality is unproven; the calibration surface has uniform grooves, beaded fat and straight outlet lips. No stand-in may ship.
- Unmeasured hard transfer ceiling/phone playback, visitor GPU FPS, compression of an actual production map, 4K scale of the final film and public hosting. Results proven up to the exact samples are in the Phase 0 evidence. Addendum 002 forbids public hosting until Brandon answers, so no publication was attempted.
- Track and exact prompt are missing. If the track has not arrived when all other work is done the build stops there, not complete. A With Prompt cut is not rendered without his exact text.

## Review items not done

none

## For Brandon to decide

Written by the planner on Dec 1, 2026. None of these stops the build. Each arrives as an addendum when he answers.

1. His track for the film. Dec 1, 2026, 10:10 PM MT: "I do want to provide an audio track with this one. For the showcase, but I’m gonna provide that at a later time." Not yet received.
2. The exact words typed in the prompt opening of the `With Prompt` cut. UNKNOWN. Not yet asked; the manager asks with the track.
3. Connecting the repo to Vercel. Not connected (MEASURED, Dec 1, 2026). The manager asks.
4. Whether the public review page carries a link to the live site. Not yet asked.
5. The heart's route, only if the heart test or his probe says the live heart misses the bar (`kit/08-BUILD-ORDER.md`, Phase 1).

## Running jobs

- Phase 1 heart test 01 (08:08 MT): one local serial `npm run heartpack`, expected 7 minutes, overrun check at 14 minutes. Review: 1280×720, four temporal/spatial samples; separate balanced still from the real visitor canvas. Registered whole-heart plates and two native crops per tier; 50 frames at 30 fps/72 bpm. Never drop the review tier.

## Running agents

- Phase 0 closed: `proof_scene_engineer`, `asset_evidence_researcher`, `independent_capture_witness`, `demo_copy_reviewer`. The first three provided the benchmark scene, licence record and independent capture. The last checked fictional display-name collisions, not identities or clinical data. Six patient display names were changed; case IDs and measured values stayed stable. The hospital is now a showcase facility code, drug names are omitted and both comparison markers are explicitly demo-only.
- 07:44 MT, Phase 1: `atlas_heart_engineer` owns `src/world/heart/`, branch `agent/world`; `screen_flow_engineer` owns `src/{app,ui,site,copy}/`, branch `agent/app`; `grid_cut_editor` owns `cut/` and `src/film/`, branch `agent/film`. Separate sandboxes; first source heartbeat at 15 min and at least every 15 thereafter; current assignments return what exists by 45 min. Each helper reports to this lead; nobody is publishing.
- 07:54–07:58 MT: `hardware_probe_engineer` on `agent/probe` (`src/probe/`), `glass_type_engineer` on `agent/readability` (`src/scenes/readability/`), and the independent capture witness on `agent/route-audit` (`src/scenes/route-audit/`) take the four-tier hardware probe, two-painter readability fixture, and actual integrated-screen capture respectively. Same 15/45-minute bounds; each runs only on its separate machine. The film editor delivered the private 90 s default-grid animatic; independently checked 2,700 frames at 30 fps, 960×540, no audio. The live heart is a different output.
- 07:59 MT: `macro_detail_examiner`, branch `agent/detail-study`, owns the isolated full-size camera-field measurement in `src/scenes/detail-study/`. One 16-sample 4K diagnostic still at a time, never a final film. Same 15/45-minute bounds.
- 08:09 MT: `proof_scene_engineer` writes the standalone texture/draw telemetry in its separate worktree, `agent/visitor-budget`, but shares the lead machine and is not authorized to render here. `visitor_budget_witness` owns physical execution in a separate sandbox, one render at a time. Same 15-minute source heartbeat and 45-minute assignment bound.

## Rounds

- STARTED 08:08 MT: Phase 1 heart test 01, first real atlas, source `3e3ba70`. Committed/pushed before judging or sending files to fresh critics. All parts stay registered as stand-ins. Awaiting measured pack, two-beat clip and three independent fault lists. No earlier calibration or agent work-in-progress is this round.

## Final scores

none

## QA results

Phase 0: build, Vitest (3 assertions grouped as 3 tests), determinism on optical target and on real calibration fixture, hostcheck, both reference hashes, two-machine PSNR and browser review controls passed at their stated scopes. Two Cloud machines rendered identical frame 19 (zero differing RGB values). See `kit/evidence/PHASE-0.md`. The review showed no horizontal overflow at 390 px and no browser page errors; it was not published.

Phase 1 integration, 08:02 MT: the browser's site, app, capture lab and probe now load the same registered atlas fixture. Rerunning the engineer's frame 19 on the lead machine gave zero RGB-channel differences at 960×540. Production build, physical page-file validation, hostcheck and 11 automated tests passed on the first integration. This is not a screenshot/interaction pass, not an opinion on realism, and not a Phase 1 gate. The silent rough cut has 2,700 frames at 30 fps and no audio stream. Actual screenshots, clips and the protected input PNGs are kept out of new Git evidence.

## Failed QA items

none

## Last report block

Status 001, Dec 2 07:44 MT. Phase 0 done; Phase 1 started in three independent workspaces. `npm run gate -- --phase 0` green. Not scored: comparison sets missing. Calibration limits only, 0/36 quality hours used, no ElevenLabs. Chat attachments only; `kit/evidence/Status 001 - Renderer calibration.md` is the durable report. Track and exact prompt outstanding; the build waits if the track has not arrived after all independent work is done.

## Push log

- `cdd401d` enabled the build and quality clock; `23380bd` recorded addendum 001; `eedba00` integrated the diagnostic renderer/fixture and independent machine receipt; `39e1e3c` recorded addendum 002; `82956e1` integrated the independent BC1/PNG test. Both manager addendum hashes were returned in mail.

## Session log

- Dec 2, 07:16 MT. The manager's separate BUILD MODE message started the build on `ef43fa596f99c30b0cba1a9788c480e79ea99803`. Multi-agent; Cloud; 4K only; no track or prompt yet; ElevenLabs zero; 36 quality hours; only review is the whole film on Brandon's track before the 4K render. Do not change the chat title. On a stop tell the manager at once. The plan commit alone did not authorize a start.
- 07:19 MT: loaded and checked the kit in order. Both approved files verified; refreshed shared rules, notified Partner of missing comparison sets, and began Phase 0. No quality time started.

## Planner's record

Written by the planner on Dec 1, 2026, for the Builder and for Partner's check. The Builder does not edit this section.

Where this kit differs from the template on purpose:

1. `kit/02-SUBJECT.md` has two annexes, `kit/02A-SCREENS.md` and `kit/02B-SITE-AND-MOTION.md`, because 38 screens and the motion table would bury the subject file.
2. `kit/shared/` also holds `PERPLEXITY-FACTS.md`, so the kit's pointers to it open.
3. Phase 1 is "The heart test and the rough cut". The heart test is the first build phase and has a named fallback.
4. The one review stop sits inside Phase 6, before the 4K render, not at the end of Phase 5, so that the picture Brandon approves is the picture that is rendered.
5. `kit/05-ARCHITECTURE.md` adds a section, The baseline.
6. The final resolution is settled, so the lines that say to ask before the final render say instead that it is settled and give his words.
7. The interface fallback is the Warehouse Robot Manager route (turned page panels), not the template's shorter line. Brandon, Dec 1, 2026: "similar to the warehouse robot managing application that we built".
8. Brandon's track is never committed. `beat-sync` forbids audio in a repo. The record of the track (name, length, hash, map) is committed. The file is not.
9. There is no contact sheet. Approved pictures are two files plus `MANIFEST.sha256`.
10. Determinism names a fixed step and a checkpoint interval only after Phase 2 measures them. The template asks for both numbers up front. They are UNKNOWN until then.
11. Waiting for the track, once nothing else is left, is a true stop. The template has no such stop. His words of Dec 1, 2026, 10:10 PM MT, say the track comes later and the build starts without it.
12. The freeze has two halves, because the film needs the track and the application does not.
13. The manager's messages carry Brandon's word on this project. Brandon, Dec 2, 2026, 1:53 AM MT, in the planning chat: "Listen to the manager he is going to take the lead on this project. He will be speaking for me going forward if you have any questions go to him and he will give you guidance on how to proceed."
14. `cases.ilves.planned.points` is 13, not the 12 in the planning sheet. Two lines of 41 mm at `plan.maxPointGapMm` of 4 need at least 13 points. 12 would break the gap rule. The planning sheet is the one that was wrong.
15. Frame 0 as a close-up is the planner's rule, from the Warehouse Robot Manager lesson. Brandon did not say it.
16. `film.length.minSeconds` 60 and `film.length.maxSeconds` 150, `film.maxShots` 48, `host.maxTotalMb` 500 and `host.maxBuildMinutes` 15, and the caps in `gen` and `tries`, are the planner's numbers. He stated none of them. The builder may widen the length bounds to fit the track, and may only lower `gen` and `tries`.

What was UNKNOWN when the kit was written:

1. Whether a heart drawn live in a browser reaches the bar. Phase 1 tests it.
2. The exact prompt text. `film.opening.promptText` is null.
3. The live address. Vercel is not connected.
4. The comparison sets for scoring. `anchors/` is absent from `studio-workflow` at `f3d58b2`.
5. The full text of the seven calls as they were put to Brandon at about 10:15 PM MT. The chat's history keeps only the first 500 characters of a sent message, and that message's list falls after them. What is on file word for word is the start of the confirmation he was sent at 10:30 PM MT: "Locked at 10:27 PM MT: all seven, on your "Yes to all seven." Target pictures: the real-tissue heart and the key screen. Every other drawing stays a draft that guides layout. You receive: the application, the one long site, the showcase film on your track in two cuts, its review page and the portfolio files. Film in 4K only. Quality clock 36 hours. ElevenLabs 0 credits. One review stop: the film in low resolution on your track, before the 4K render. Name on the screens:" The record cuts off there. The name was Priorbeat, by the manager's log. Brandon has not corrected any of it.
6. Frame rate on a real graphics card. Only Brandon's machines can give it.
7. How any sound feels. No model can hear it.
