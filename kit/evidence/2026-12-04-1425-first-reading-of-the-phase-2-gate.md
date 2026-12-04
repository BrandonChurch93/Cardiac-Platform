# Cardiac Platform — Status 154: The first reading of the Phase 2 gate

December 4, 2026 · 2:25 PM Mountain Time, with events to 2:50 PM · Phase 2 of 0–6, private build. Nothing new is asked of you here. The one yes-or-no from Status 153 is still open.

In short: the whole-film blockout passed an independent decode and a playback copy is ready, but it cannot reach you until that yes-or-no is answered. Separately, all eight machine checks that close Phase 2 were run together for the first time. Five pass and three fail. Two of the three are understood and under repair. The third, the layout check, is the serious one: it has never passed, and the first measurements say the product does not yet do several things the layout rules cover. Phase 2 is further from closing than a finished recording suggests, and the finish forecast is likely to move later.

## The whole-film blockout

| Time (MT) | What happened | Label |
|---|---|---|
| 2:12 PM | A second agent decoded the joined film from its bytes. All 2,700 frames are present once each, in order, and match their records: 960×540, 30 fps, silent, 90.000 s. The ten gap files of the second take also match, 175 of 175. | MEASURED by the reviewing agent |
| 2:12 PM | Two limits on that file. It is a lossy review copy, not the native pictures. Its timestamps are whole milliseconds, at most two-thirds of a millisecond from the ideal, with no missing or doubled frame. | MEASURED by the reviewing agent |
| 2:18 PM | A copy for playback was made on the reviewing agent's machine: "Cardiac Platform - Silent default-grid whole-film blockout - 960x540.mp4", 9,807,834 bytes, SHA-256 `801731ff918c3e6f7d5be7ef8c8d5e5a199cfe04905a32ac83bcf79cac4d9ae5`. No re-encode. Every frame sits exactly on the 30 fps grid and one decoder setting covers the whole file. It decodes start to finish with no error or warning. | MEASURED by the reviewing agent |

Not claimed: playback on a physical phone or laptop has not been tried, and I have not seen the film. Its frames come from three places: 2,447 from the first take's sealed segments, 78 from first-take pictures that were never sealed, and 175 from the second take. That the first-take pictures are the original native ones is STATED by the recorder agent beyond the evidence that was transferred.

## The Phase 2 gate at commit 5f79259

The kit closes Phase 2 on eight machine checks, the blockout, a registered parts list and a written judged list. MEASURED by the lead at 2:15 PM: the gate command only knew Phases 0 and 1, so no Phase 2 gate could have passed. A fresh machine with a browser then ran all eight at the published commit between 2:25 and 2:32 PM MT, changing nothing. Everything in this table is MEASURED by that independent checking agent on a full copy of the repo.

| Check | Result | What it found |
|---|---|---|
| build | Green | Exit 0. 8,994,499 bytes in 87 files. |
| test | Red | Exit 1, twice, with identical results. 6 tests fail in 4 files, and 2 more files hold tests the runner cannot load. 301 pass, 90 are skipped. |
| determinism | Green | Exit 0. On the kit's test scene, frame 19 is identical on a repeat and equal to the Phase 0 record, and frame 42 reached after frame 19 equals frame 42 on a fresh load. This proves the test scene repeats. It says nothing about the film's shots. |
| enginecheck | Green | Exit 0. |
| routes | Green | Exit 0. 51 page files verified. |
| screens | Red | Exit 1. All 184 pictures were taken in a real browser and 180 are clean. The 4 faults are one thing: "Demo data chip is not visible" on the site's first section, at all four screen sizes. No page errors or bad responses. |
| guided | Green | Exit 0. The guided case ran its 12 steps in 90.13 s of active time against 90 s, give or take 5, and paused and resumed when taken over. |
| layoutcheck | Red | Exit 1: "0 passed; 0 failed; 1672 unproven". |

The hosting-limits check was also green there, 4 of 4. An earlier run on the reviewing agent's machine gave the same test and layout results. It did not run the browser checks.

### Red 1: the tests

A second new agent traced every failure to its cause (MEASURED by it, stepping back through main). Its repairs are on a branch and nothing is merged. MEASURED by it at the branch head, on a fresh full copy: 1 test still fails, 315 pass and 93 are skipped, in 69 files.

- Two files are written for a different test runner, so `npm test` fails on them without running their tests. Repaired on the branch with the same import line other test files in this repo already use. Both now run under `npm test`: 3 pass, and 5 pass with 3 skipped for want of private inputs.
- Two tests fail because a change to the Phase 1 gate tool on Dec 3 at 7:59 PM MT stopped printing its sub-check lines. Nothing a visitor sees is involved. Restored on the branch: the gate's output differs only by four added lines. An independent read is still owed.
- Three tests check the kept close-up evidence for the heart. That evidence was captured on an earlier version of the heart, and nine of its nineteen source files have changed since. The gate tool is right to refuse old evidence for a new surface, so the evidence is not edited. On the branch the tests now run against the version the evidence belongs to, and a new test pins the refusal on today's version. The gate's own output is byte-identical before and after. The heart close-up still has not passed at any tested width.
- One test holds a hand-typed fingerprint of a text file that four intended commits changed on Dec 3. The film's two frozen 2,700-frame transcripts still match. Retyping one fingerprint fixes it, but I am holding that change. The test file sits inside the source that Phase 1's visitor measurements are tied to, and the Phase 1 gate treats any change there as a new product to be measured again. It will land together with the next real source change, followed by one re-measurement. Until then `npm test` stays red by this one test.

The earliest failing commit on main is a merge on Dec 3 at 5:41 PM MT. I searched the build ledger and it holds no full-suite total after that merge; the entries since then report focused runs. That was a gap in my reporting. Every status from here carries the full count.

### Red 2: the "Demo data" label

The rule is addendum 001, item 15: "The Demo data chip is readable at phone size in every interface shot, including the film."

The label is not missing. MEASURED by the checking agent in a separate read-only visit: at all four sizes the first section shows a notice reading "Demo data. Invented for this showcase.", 304.6 by 44 px, on screen and in front, from the moment the check looks until at least 15 seconds later. The check does not see it because it looks only for a button reading exactly "Demo data". Since Dec 3 at 3:00 PM MT the first section has used a different element with the longer wording, likely so that it shows before the page finishes loading, when buttons are still hidden. Status 102 reported these same four warnings on Dec 3. They were then written into Phase 1's bookkeeping as expected. The Phase 2 gate does not allow that.

My decision, which you can overrule: the page keeps its notice, and the check is corrected to test that notice the way it tests the chip everywhere else: present, in front, at least 44 px tall, with the exact wording from the config. Changing the page instead would shorten the wording and would probably hide it until the page finishes loading. An agent other than the checker writes the change and the checker reruns all 184. Whether any film shot shows the first section's long wording is UNKNOWN and will be checked, because the rule covers the film.

### Red 3: the layout check

The kit defines it as every layout rule on every screen: 38 screens, 4 sizes and 11 rules make 1,672 cells, and each needs proof from the running product. None has it, and no tool in the repo can yet produce a pass. A scoping agent started at about 2:36 PM MT. Its first report covers three screens, MEASURED unless marked:

- The heart on the wide Findings home measures 694 to 716 px tall against a required 679 to 787, so the failure recorded on older versions does not reproduce there at the three poses seen. A full beat was not covered, and the other 17 wide Findings and Plan screens are not yet measured.
- The smallest capital letters are too small: 9 px against a required 10.8 at wide size, and 8 px against 8.44 on the phone.
- No floor reflection is drawn on any of the three screens.
- On the Findings wave screen two panels are open at once on the phone. The rule allows one below wide size.
- STATED from the source: the product has no hairline labels, no pointer light, no dimming of the other panels, no step-down when the frame rate falls, and no folding of an extra panel into a chip. The layout rules cover each of these.

Its second report arrived as this one closed. More from the same three screens, MEASURED: on the medium Plan screen the heart sits about 205 px left of centre and 140 px low, with no tolerance set in the kit to judge it by; on the phone the heart ends at 506 px where the rule's line is 464, a likely failure; the left panel's turn is just outside the allowed range (0.944 against 0.85 to 0.92); and the even-width numerals set in the source are lost in the built page.

So this is not only missing proof. Text size, panel behaviour, heart position and the floor reflection need product changes, and some layout behaviour has not been built. ESTIMATE by the scoping agent, not yet checked by me: 16 to 24 agent-hours for the measuring tools, and 32 to 55 agent-hours of product repairs, or 40 to 70 if hairline labels must be built, in three streams that can run side by side. Four limits have no number in the kit yet (how close to centre, the accent colours, what counts as red, the exact text weight), and one rule inside the check needs a decision before it can ever read green. I will log those decisions, and which of this must exist by the end of Phase 2, in the next status.

### The other gate lines

- Judged list: written into the ledger with this status. 42 rows: the 40 fixed stills and clips of the eight units and the two whole-product recordings. MEASURED by the lead: my copy is byte-identical to the generator's output (5,658 bytes, SHA-256 `ef8609162cf8a90340ec449ba240890f0faa42d112e62334cea4c81ce4136139`). It lists the views that will be judged. It is not a set of judgments. Three heart poses and six whole-product fields are not set by the kit and read that way.
- "Every part registered": not yet shown. The register lists 69 stand-in parts in 8 units (MEASURED by the gate's author). No claim of completeness is made.
- "The blockout plays from the deployed address": withheld, because there is no public address (addendum 002). It is never shown as green and does not hold the build. A separate private line passes only when the gate hashes the actual film files on the machine it runs on.
- The gate command itself: written on a branch to fail closed. It runs the eight checks itself, and a check that did not run counts as failed. Its own 25 tests pass (MEASURED by its author). It has not run for real. Its first real run will be by the independent checking agent, after an independent read.

## Decisions logged

1. "Judged list written" means the 42-row Phase 2 list, recomputed by the gate from the config. The three Phase 1 entries stay as history and do not count for it.
2. The gate runs every check live. Results from an earlier run are never accepted in place of a run.
3. The first section keeps its notice and the `screens` check is corrected to test it, as above. This replaces what I ruled before the cause was known.
4. Test repairs: no assertion weakened or removed, no evidence edited, nothing captured. The fingerprint retype is held.
5. Source changes are batched. Phase 1's visitor measurements belong to the exact source measured on Dec 3 at 6:39 PM MT, and nothing since has touched it. The held fingerprint, the corrected check and any layout repair will change it, so they land together and the measurements are repeated once.
6. A correction to my own notes: times I typed into messages between 2:15 and 2:43 PM ran up to about three minutes ahead of the clock. The measured times are in the ledger.

## Where the build stands

| Phase | You receive | Standing |
|---|---|---|
| 0 · Prove the ground | Approved pictures checked, test stills, render-time estimate | Done |
| 1 · Heart test and rough cut | The first live heart beside the approved one, every screen as a stand-in, a rough cut | 7 of 8 gates. The heart close-up has not passed. Waiting for your 1-to-10. |
| 2 · Whole product on stand-ins | A case worked from scan to handoff, the guided walkthrough, the whole-film blockout | Active. Blockout recorded, joined and independently decoded; delivery waits on your yes-or-no. Gate: 5 of 8 machine checks green; layout work estimated, not yet scheduled. |
| 3 · Look sample | The key screen beside both approved pictures, with a clip | Pending. The 36-hour quality clock starts here. |
| 4 · Remaining units | Each part's screenshots as it lands, the silent film, the loop | Pending |
| 5 · One whole product, then the freeze | The live address after your yes, and a low-resolution film preview on your track | Pending |
| 6 · Quality finish and delivery | The one review cut, then the 4K files and the review page | Pending |

Forecast: the last number I gave you, at 1:05 PM, was an ESTIMATE of 5 to 11 more days of work, roughly December 9 to 15. It did not count the layout work above. I am not replacing it with a number made in the last five minutes. The next status carries a revised ESTIMATE built from the scoping numbers. Expect it to move later, not earlier.

## Still open with you

Asked in Status 153 and not repeated as new: yes or no to deleting temporary files again, on my build machine (caches that rebuild themselves, and identical duplicates) and on the recorder (transfer pieces of pictures already in a verified record). A yes to the first is what lets the MP4 above reach you. Asked at about 1:05 PM MT and still open: your 1-to-10 for the moving heart, your track, the With Prompt text, yes or no on a public preview link, and optionally the MacBook device-check code and Vercel.

## Clock and spend

MEASURED: status tick at 2:25:52 PM MT, 39 minutes 51 seconds after the tick for Status 153 and over the 30-minute maximum. Quality clock: 0.00 of 36.00 hours used, paused, 18.00 held for the finish. Not scored: comparison sets missing. Caps stand at 4 for any stand-in and 6 for an open severe fault. ElevenLabs credits used: 0. No 4K frame, no final render, no public address. No new picture or video is attached. My build machine has 1,523,712 bytes free (MEASURED 2:38 PM MT) and nothing has been deleted anywhere. Both approved pictures matched their recorded SHA-256 at 2:38 PM MT.
