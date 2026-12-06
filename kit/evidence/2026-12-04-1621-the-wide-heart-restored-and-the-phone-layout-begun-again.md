# Cardiac Platform — Status 156: The wide heart restored and the phone layout begun again

December 4, 2026 · 4:21 PM Mountain Time, with events to 5:13 PM · Phase 2 of 0–6, private build. One yes or no is asked of you: item 7, the temporary files, which now covers a fourth machine.

In short: on the working branch the heart on the wide Findings and Plan screens is back at the size of the approved key screen, reduced motion no longer stops the beat, and the floor's reflection is on every application screen. The first attempt at the phone layout was not accepted, and a second builder has begun it again from the phone drawing. Measuring found four new faults. Two of them touch what the key screen promises: the controls do not reach the heart (confirmed by two builders), and the true places of the speed labels are on the back of the heart. The independent checker's machine is full, so one of the Phase 2 checks could not be run on the newest commit it read. No new picture or video. The finish estimate stays at December 11–18 (ESTIMATE), with the two larger faults not yet priced.

Labels: MEASURED names who measured. "Author's own" means the builder measured its own work and nobody independent has repeated it.

## What I need from you

Item 7, asked in Status 153 and 155 and not yet answered: yes or no to deleting temporary files. I recommend yes to all four.

| | Machine | What would be deleted | Why it matters |
|---|---|---|---|
| a | Lead | Caches that rebuild themselves, and duplicates whose hashes match files already in the repo or already delivered to you | 1,146,880 bytes free (MEASURED by the lead, 5:03 PM). I cannot receive the whole-film blockout (9,807,834 bytes) to pass it to you. |
| b | Recorder | A picture's transfer pieces, only after that picture is in a verified record | Housekeeping |
| c | Film reviewer | One incomplete download, `/run/grid-cut-phase-two/repo/.git/objects/pack/tmp_pack_XR3xgp`, 657,698,816 bytes | Housekeeping |
| d | Independent checker (new) | Its failed clone of 4:43 PM (1,504,505,344 bytes) and the duplicate repo copies left by two failed turns (inside a folder of 4,522,818,048 bytes), only after a listing shows nothing exists only there. Its logs and attack records are kept. | Its disk has 0 bytes free (MEASURED by it). The determinism check refuses to start with less than 3 GB free, so it was NOT RUN on the newest commit the checker read, and cannot run there on any later one. |

Until you answer, nothing is deleted anywhere, by anyone.

## What changed in the product

| Change | Commit | Evidence |
|---|---|---|
| Main: the test-repair branch merged in | [`a118871`](https://github.com/BrandonChurch93/Cardiac-Platform/commit/a11887113426f7c3245368aa8ec9b13a1b7ca7ea), 4:21 PM | The merged branch's build is byte-identical to the build checked earlier: 87 files, 8,994,499 bytes (MEASURED by the checker, recomputed 4:46 PM). Main has not been run alone (UNKNOWN). |
| Wide Findings and Plan: the heart back at the key screen's size | `979fbe9` | Author's own reading at 1920×1080 on all 18 Findings and Plan screens: outline from 684,90 to 1231,810; centre at 0.499 of the width and 0.417 of the height; height 0.667 of the screen. The approved key screen reads 0.409 and 0.675 by my rough reader. The allowed band for the centre's height is 0.361 to 0.461. |
| Reduced motion keeps the heart beating and removes travel | `55cc904` (merge of the scene branch `b23b5e5`) | kit/02-SUBJECT.md line 49: "reduced motion slows nothing but removes travel". Tests below. |
| The floor that reflects the heart, on every application screen at every size | `0854536` (merge of `a67fb33`) | Author's own browser reading: on 38 of 38 screens at 1280×800 and on FI-4 at four sizes, taken before its last test-line edit and not repeated after it. |

| A layout frame, first step only | `029ebf1`, pushed 5:09 PM | Its author says plainly that it does not yet hold any page to the window: page lengths are what they were, and every box stands where it stood (author's own reading, seven screens at three sizes). Each size is switched on by its owner in the commit that makes that size fit. |

`agent/phase-two-subject` stands at `c423148a5f200d40925770c635e627852bfa99a2` (MEASURED by the lead through the GitHub API, 5:11 PM): the four changes above, the frame, and one config commit with the three phone layout numbers. It is not on main.

### Checks at these commits

| Commit | Who | `npm test` | The other checks |
|---|---|---|---|
| `b52bced` | Independent checker, fresh clone, 4:46–4:50 PM | 3 of 3 green: 79 files, 389 passed, 93 skipped | build, determinism, enginecheck, routes and guided all exit 0. Frames 19 and 42 carry the same file hash and the same pixel hash as at `5f79259`; the pixel hashes equal the Phase 0 record. |
| `55cc904` | Independent checker, second fresh clone, 4:58–5:06 PM | 4 of 5 green: 83 files, 428 passed, 93 skipped. Run 1 failed: one test took 5,679 ms against its 5,000 ms limit (`tools/ordinary-native-fields/gate.test.mjs`); it took 1,308 to 1,463 ms in the other four. Run 1 began in the second the install ended; that cause is not proved. | typecheck, build (87 files, 9,011,655 bytes), enginecheck (13 of 13), routes and guided (12 steps) exit 0. determinism NOT RUN: stopped by the tool's own free-space guard. |
| `0854536` | Its author only | 3 of 3: 84 files, 430 passed, 93 skipped | typecheck and build exit 0. |
| `c423148` | Its author only | 3 of 3: 85 files, 434 passed, 93 skipped | typecheck and build exit 0. The checker was asked at 5:13 PM to read this commit. |

None of these commands measures whether a page is longer than its window or how large the heart is. The layout judge does. Its author ran it on `55cc904` and reported at 5:09 PM (author's own run; 152 of 152 views, 18 minutes 1 second):

- 1,672 cells: 0 passed, 481 failed, 1,191 unproven. On the old layout (`b8971b0`) an earlier version of the judge read 0 passed, 608 failed, 1,064 unproven. The two readings come from different versions of the judge, so the fall from 608 to 481 is not yet a like-for-like result; the old build is being judged again with the same version.
- The page is longer than the window on 138 of 152 views: wide 27 of 38, medium 37, tablet 37, phone 37.
- No text is under the size limit by the font's own measure: 0 of 6,684 pieces, against 3,086 of 6,558 on the old build. This was measured with the test machine's fonts, not the product's font, which is not merged yet.
- Its author found a hole in its own judge while writing the report: text that lies wholly outside the window was neither judged nor counted. So its figure of 131 views passing the text-size rule is an upper bound, not a result. It is repairing that and will judge both builds again.

## The phone and tablet layout, begun again

- The first change (`b52bced`) was not accepted. Author's own reading at 390×844 on eight screens: the head ends 221 to 300 px down a screen 844 px tall, the page is 976 to 1,212 px long, and the heart's outline is as small as 86 px tall. A separate reading by the surveyor on FI-4: canvas 358 × 162 px, heart about 100 px tall. The kit names this failure: "A desktop layout squeezed down" (kit/07-QUALITY-BAR.md line 51).
- The guide is the Round 7 phone drawing P-3. My rulings, provisional until the look sample: the page is never longer than the window; the head has two rows, three on Findings; the heart's outline stays inside the top 0.55 of the screen (config), is no smaller than before today's change (0.229 of the height on phone, 0.268 on tablet) and aims at the drawing's 0.416; a row of layer marks and a one-row bottom line (trace, scrubber, play, speed) stand between heart and sheet; the sheet rests with its top at 0.749 of the height, rises to the 0.55 line and never over the heart, is dragged by its handle and worked by keyboard.
- A second builder started at 4:58 PM on branch `agent/phone-sheets`; nothing is pushed yet. Its plan was accepted at about 5:03 PM. It waits on the integrator's frame before it touches three shared files.

## Wide and medium

- Author's own reading at `55cc904`, all 38 screens: the page is longer than the window on 25 of 38 at 1920×1080 and on 37 of 38 at 1280×800. The judge counts 27 of 38 at its wide size; the two counts come from different tools and I have not reconciled them.
- The integrator pushed the first step of one frame for all four sizes at 5:09 PM (above). The aim: the application is one window-high box and every panel scrolls inside itself. Its ESTIMATE at 5:10 PM: 90 minutes to a first push that holds the wide size.
- Rulings 50 to 53, about 5:03 PM: wide and medium screens lose the title block, the context row and the foot row, none of which the approved key screen has. The view words, the patient, the case number and "Demo data" go into the top line (kit/02-SUBJECT.md line 39). The screen's title becomes the main panel's heading. The foot line's sentence goes into the Demo data notice, "one touch away" (line 67). The bottom line keeps its row on every application screen.
- On the 18 screens outside Findings and Plan the heart stands at 0.355 of the screen's height (author's own reading). Their drawings show 0.54 to 0.79 on most of them (my rough reader). Ruling 46: the heart runs behind the head there as on Findings. I owe a screen-by-screen table checked by eye.

## Four new faults

1. The controls do not reach the heart. Only `src/app/Wave.tsx` sends the controls event and nothing in the scene listens for it (MEASURED by the phone builder, by search at `55cc904`). So on FI-4 play, pause, scrub, speed and the layer toggles change nothing in the scene; play moves only the trace's own marker. The scene builder confirmed it at 5:11 PM, also by search. kit/02-SUBJECT.md line 77: "Play, pause and scrub the beat on the bottom line, and change its speed". Repair ESTIMATE 2 hours (the scene builder's), once two facts about the trace and the layer names are in hand. Not yet in the finish estimate.
2. The settings screen has no switches. SY-3 shows names and roles only (MEASURED by the integrator, by reading). The kit owes it units, limits, and the motion and sound switches (kit/02A-SCREENS.md line 138).
3. Labels and their true places (MEASURED by the surveyor by running the model; branch `agent/anchor-sites` at `e4cabd1`, with a test). Five of the eight hairline labels have a true place: the five conduction speeds. All five places are on the back of the heart. None faces the camera in the default view, at either size, at any moment of the beat; all five face a camera turned about 179 degrees. Three labels have no true place: the thinnest wall, "2.1 mm" (the model gives the whole chart one thickness); and on PL-5 "11 mm" to the nearest artery (the model's treatment line runs 0.075 mm from one) and "23 mm" to the breathing nerve (the model holds no nerve). kit/02-SUBJECT.md line 13: "every number on screen belongs to a place in the tissue or a fact of the case." I have not ruled. The choices are to turn the view, to move the chart to the front of the heart, or to change the labels. The first two change what the key screen shows, so the ruling will come to you with pictures.
4. One test is slow on a cold start: the 5,679 ms run in the table above.

Still open from before: the ring shows through the heart's tip (ruled; repair ESTIMATE 1.5 hours, its builder's). New at 5:06 PM, its author's own fixture run: two label boxes overlap on 8 of 420 frames on the phone with reduced motion while the heart is turned.

## The other streams

- Gate command: `agent/phase-two-gate` at `7665da6`, with main merged in and the layout judge's time limit set to 36 minutes. Author's own: 116 gate tests, 3 of 3 runs; 200 of 200 consecutive runs of its main test file, 4:49:37 to 4:54:30 PM; `npm test` on that branch 1 failed, 431 passed, 93 skipped, the failure being the film's input pin in `src/film/case-state.test.ts`. A second reader is attacking the gate. It has never been run whole.
- Layout judge: `agent/layout-live-judge` at `dcfd80d`. Run on `55cc904` as reported above; not yet on `c423148`.
- Scene: `agent/scene-behaviours` at `32baf17`, pushed 5:05 PM: the scene now announces each drawn frame, with the box that holds the heart's outline through a whole beat. The label layer and the phone layout both wait for this. Author's own: `npm test` 3 of 3, 84 files, 437 passed, 2 failed, 93 skipped; the two failures are tests already repaired on the integration branch. Not yet merged there.
- Hairline labels: `agent/hairline-labels` at `a528296`. Author's own: `npm test` 3 of 3, 90 files, 573 passed, 93 skipped. Every browser number so far is from made-up anchors and is not evidence.
- Interface font: `agent/fonts` at `d70477e`. MEASURED by its builder: a subset of Inter Variable 4.1 of 55,632 bytes against 352,240 for the whole file, with 234 characters, weights 400 to 700 and figures of equal width; capital height 0.7275 of the font size, from the font's tables and from painted pixels. It adds about 55,700 bytes to the first download, which its builder puts at about 4,079,000 bytes on a compressing host against the 5,000,000 limit (ESTIMATE from compressing the built files, not from a hosted visit). Not yet merged.

## Design calls I made, which you can overrule

All are provisional until the look sample.

1. Where a drawing and the kit disagree, the kit wins (kit/02A-SCREENS.md line 194). Ten drawings put the heart left of the middle (PL-4, PL-4b, PL-6, HO-2 to HO-5, SY-1 to SY-3, by my rough reader); the build puts it in the middle.
2. The phone head keeps the five stage words, which the kit puts on the top line and drawing P-3 leaves out. On Findings screens the head is therefore one row taller than P-3.
3. Wide and medium screens lose the title block, the context row and the foot row, as described above.
4. The interface font ships as a renamed subset of Inter rather than the whole file, to stay inside the 5 MB first-download limit. The licence and a notice of the change ship with it.

## Disclosures

- Mine: I set a file hash beside a pixel hash, concluded that the test picture had changed between two commits, and asked two builders about it. The checker corrected me at about 5:00 PM and I withdrew the question within about two minutes. The picture is unchanged.
- Mine: this status is late. Its tick was 4:21:07 PM and the 30-minute limit passed at 4:51 PM. The time went to rulings that builders were waiting on. Status 155's report was shared at about 4:15 PM without its chat message; one chat message now covers both.
- Mine: I read the clock with the status flag at 4:46:07 and 4:58:42 PM and with an unknown flag at 5:03:19 PM. Those three stamps in `kit/CLOCK.json` are readings, not statuses. Several of my messages to agents carried a time two to four minutes ahead of the machine clock.
- Two agents ran remove commands that removed nothing, against my rule, and reported them themselves: the checker once (`rm -rf /nonexistent-noop`) and the scene builder twice (`rm -f /dev/null` at about 4:44 PM and `rm -f /nonexistent` at 5:03 PM).
- The integrator used `git stash` and `git stash pop` at about 4:13 PM. The hairline builder moved a probe script with `mv`. The gate author's first 200-run attempt failed at run 21 before its fix. The font builder committed one cache file of 18,397 bytes by mistake; at 5:11 PM it took the file out of the branch's index, and the file is still on its disk with the same hash (MEASURED by it).
- The checker's two failed turns earlier today are the source of the copies that filled its disk.

## Where the build stands

| Phase | What it is | You receive | State |
|---|---|---|---|
| 0 | Prove the ground | Both approved pictures, test stills, the render-time estimate | done |
| 1 | The heart test, every screen and the film as a rough cut | First live heart beside the approved one, 38 stand-in screens, a rough cut | in progress |
| 2 | The whole product working end to end on stand-ins | A case worked from scan to handoff, the guided walkthrough, four screenshots, the whole-film blockout | active, private; ESTIMATE to close about December 6–7 |
| 3 | The look sample | The key screen beside both approved pictures, with a clip; the 36-hour quality clock starts | pending |
| 4 | The remaining units | Each part's screenshots as it lands, the silent film, the loop | pending |
| 5 | One whole product, then the freeze | The live address and a low-resolution preview of the film on your track | pending |
| 6 | Quality finish, the review stop, the 4K render, delivery | The review cut on your track, then the final files, the review page and the live address | pending |

## Still open with you

Besides item 7: your 1-to-10 on the heart, the track, the With Prompt text, whether a public preview link is allowed, Vercel, and the optional MacBook code. None of these blocks today's work.

## Clock and spend

- Quality clock: 0.00 of 36.00 hours used, paused; 18.00 hours available before the build freeze.
- Score: not scored: comparison sets missing. The caps still apply: a placeholder holds a unit at 4 or less, an open severe fault at 6 or less. Every unit still holds stand-ins. Lowest scene: not established. Of the four new faults, the first (the controls) is logged as severe; the other three have no severity yet.
- Match against the approved pictures: the wide Findings and Plan heart is inside the key screen's band for place and size by its author's own reading; the tissue was not re-read for this status.
- Build hours on the lead's working clock: Phase 0 0.30, Phase 1 36.46, Phase 2 14.02.
- Renders: none. ElevenLabs credits: 0.
- Agents: 12 of 12.
