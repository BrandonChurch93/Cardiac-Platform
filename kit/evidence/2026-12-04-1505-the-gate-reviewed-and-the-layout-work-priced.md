# Cardiac Platform — Status 155: The gate reviewed and the layout work priced

December 4, 2026 · 3:05 PM Mountain Time, with events to 4:12 PM · Phase 2 of 0–6, private build. One line is added to the open yes-or-no from Status 153. Nothing else is asked of you here.

In short: my finish estimate has moved from December 9–15 to December 11–18. The cause is the layout check. The product does not yet do several things the approved workspace look requires: side panels turned to the right angle, the heart's reflection in the floor on every screen, the pointer's light, labelled hairlines on the heart, bottom sheets on tablet and phone, and larger text. I ruled that all of it must work before Phase 2 closes. Three builders are on it and all three have pushed first commits. Two of the three failing gate checks now pass on the repair branch: the checking agent ran them on a fresh copy at 3:35 PM, and again around 4:00 PM after the text and panel changes, when it also found no text under the size limit on any screen. The branch has moved on since that second run. The gate command itself was attacked by an independent agent, which found three holes; a fix was pushed at 4:00 PM and has not been attacked yet. A second machine filled up; I refused to delete anything on it and moved the work. This report is more than an hour late, for a reason given at the end.

## The revised forecast

ESTIMATE. It is built from other agents' estimates of their own work, not from measured rates, and it does not count time spent waiting for you.

| Step | Estimate now | What it rests on |
|---|---|---|
| Phase 2 closes | about December 6 to 7 | The measuring tool: 22 to 33 agent-hours, its author's ESTIMATE at 3:56 PM, which the author calls weak. Product repairs: the three builders' own ESTIMATES are 10 to 16 hours, about 12 hours, and 6 to 8 hours, running side by side; my earlier split of the scoping numbers came to 43 to 80 agent-hours in total. One measuring pass: 9 minutes 53 seconds MEASURED for the first group of rules, 30 to 60 minutes ESTIMATE for the whole tool. Every stream is read by a second agent and fixed before it merges. |
| Phases 3 and 4: the look sample, then the finished parts | about 2 to 4 days after Phase 2 closes | Unmeasured. The heart is the risk: no tested close-up has passed (Status 104), and whether the live heart reaches the approved one is UNKNOWN. |
| Phases 5 and 6: integration, your one review, the 4K render, final checks | 1 to 2 days plus the render | Render: two 4K test frames took 71.83 and 140.99 seconds (MEASURED), which puts 2,700 frames at 54 to 106 hours on one machine. They were test frames, not film shots. |
| Finish | December 11 to 18 | 7 to 14 more days from now. At 1:05 PM I gave December 9 to 15. |

An agent-hour is the agents' own unit, not a clock hour. So far the work has gone faster than the unit suggests: the measuring tool's first slice took its author about 25 minutes. I have not moved the dates earlier on that evidence.

What can move it:

- The heart. If the live heart cannot reach the approved bar, the route changes and so does this table. Your 1-to-10 on the moving heart decides which way I go.
- Your track. The site and the app can finish without it. The film cannot.
- The render. Splitting it across machines, including your MacBook Pro, would shorten it. That is untested.
- Storage. See the yes-or-no below.

## What the layout check found, and what I ruled

A second agent measured the layout with its own tools on all 38 screens at all four sizes: 152 visits, none failed, 0 page errors, 0 requests to any outside address (MEASURED by the checking agent, 3:15 to 3:23 PM, on the build of commit `5f79259`). Its limit: each screen was entered cold at one frozen frame, with reduced motion on and nothing clicked.

| Rule | What the product did at that commit | Label |
|---|---|---|
| No capital letter smaller than 1% of the screen's height | Too small on one measure or the other: 758 of 1,669 pieces of text at wide, 291 of 1,528 at medium, 1,398 of 1,528 at tablet, 399 of 1,527 at phone. The smallest lettering is 10 px and its capitals paint 8 px high. The limit at wide is 10.8 px. | MEASURED |
| Side panels turn toward the heart within a set range | The left panel is turned too little: 0.944 against an allowed 0.85 to 0.92. That was measured by geometry on two screens; the other 33 wide screens with a left panel carry the identical turn and width. The right panel is flat on 35 of the 36 wide screens that have one. The one turned right panel (FI-4) reads 0.867, inside the range. | MEASURED |
| On tablet and phone, panels are sheets that rise from the bottom and the heart keeps the top 55% | No sheet exists. On all 76 tablet and phone visits every panel sat in the page's normal flow. On the phone screen measured (FI-4) the heart's lowest painted row is at 505 to 506 px where the line is 464. | MEASURED |
| The floor reflects the heart, and only the heart | The floor is drawn on one screen (FI-4), and only in a window of at least 1440 by 1080. | STATED from the source by the scene builder |
| Numbers keep equal widths | Lost in the built page on 8,455 of 8,455 pieces of text. Cause: the build tool reorders two style lines (STATED by the repair agent). | MEASURED |
| Text on glass has one weight | On glass, weights run from 470 to 700 where the config says exactly 500. 1,484 of 2,815 pieces of text there are at 500. | MEASURED |
| The heart's size at wide | On the screen measured (FI-1) it passes on all 25 frames of a beat: 693 to 720 px against an allowed 679 to 787. The margin is thin: if the tolerance were read as 5% of the target instead of 5% of the screen, three frames would fall under. Other screens are not measured yet. | MEASURED |
| The heart's position on the medium Plan screen (PL-2) | Left of centre and low: 203 to 212 px left and 140 to 146 px low by one reading, 112 to 117 px left and 162 to 168 px low by a more sensitive one. The kit gives no number. I set one below. | MEASURED |
| Touch targets of 44 px | Links 29 px wide on 10 screens, and one input 43 px high. | MEASURED by the measuring tool's author |
| The pointer's light, dimming of other panels, labelled hairlines, the fold of the oldest panel into a chip, the frame-rate fallback | Not built. | STATED from the source |

Other findings:

- Typeface. The product ships no typeface. The only font declaration in the source belongs to a test scene (MEASURED by me), so text is drawn in whatever font the visitor's machine has, and letter height, number width and weight differ by machine. I ruled that the product ships Inter, the open-licensed typeface already pinned in the project's asset list, provisional until the look sample. A builder starts on it after this status.
- Reduced motion. For visitors who ask for less motion the kit says: "The heart still beats and the wave still runs, because they are the content." The product stops the scene's clock for those visitors (MEASURED in the source by the scoping agent), and two test lines pin that behaviour. I ruled for the kit: the heart beats.
- The room. The room behind the heart is a flat backdrop, not 3D geometry (STATED by the scene builder from the source). The measuring tool will report the room as absent instead of passing it. I logged real room geometry as owed by Phase 3.
- Label points. Heart labels need points on the tissue to attach to, and nobody holds them. A survey agent starts after this status to derive each point from data the product already draws: the wave model, the wall's thinnest point, the artery paths.
- The measuring tool's first full pass (MEASURED by its author, 3:55 PM): 152 of 152 visits in 9 minutes 53 seconds. Of 1,672 cells, 0 passed, 456 failed and 1,216 were unproven. That is the expected reading, because the product it ran on carried no panel markers yet.

My rulings this hour:

1. All eleven layout limits are in force at the Phase 2 gate. Nothing is put off to a later phase. Stand-in art is allowed; geometry and behaviour must be real. Basis: the kit lists the layout check among the eight that close Phase 2, and a failed check holds its gate.
2. The layout check becomes a live measurement. It opens the current build in a browser and measures it. It accepts no file of earlier results, and a partial run can never show green. The first slice of it is built that way and pushed.
3. Numbers the kit leaves open are set from the approved pictures before anyone reads them off the product. From K1 (MEASURED by the scoping agent): the heart's centre sits at 0.411 of the screen's height from the top, not at the exact middle. So at wide the rule is that position within 0.05, and within 0.05 of the middle left to right. At medium the centre may sit between 0.361 and 0.55 from the top. On tablet and phone the heart stays inside the top 55%.
4. "Red belongs to the heart alone" is judged two ways: no strong red pixel outside the heart's outline, and no declared colour in the tissue's range anywhere outside the 3D view. Both together still prove less than the kit's sentence, and the report will say so: in K1 softer heart-coloured pixels do lie beside and under the heart, and whether they sit on glass or in the room is UNKNOWN.
5. A capital must pass on both the font's own height and the painted height. Weight on glass is exactly 500. The pale ice accent stays at or under a saturation of 0.15, the config's number.
6. The product marks each panel with its role, and the measuring tool treats those marks as claims to test, not as proof. Panel counts are ceilings: no panel is invented to fill a count. At most three chips show; when a fourth would appear the oldest folded panel closes, and "Demo data" is never the one dropped.
7. The scene may report its own state to the measuring tool only if every reported value is also checked against pixels.
8. For Phase 2 all small text on a screen takes one size, the smallest that passes the rule. That flattens the difference between labels and values for now. The hierarchy comes back at the look sample, where sizes are chosen against the approved pictures.

Two corrections to my own orders, both made at 4:10 PM. I had told the integrator to change one pointer in the config. It showed from the config's own reading rule that the pointer was already right and did not apply the change; I checked the rule and withdrew the order. And my working notes called the 0.15 figure a limit for neutral colours. The config and the kit give it for the pale ice accent only, so ruling 5 above is worded that way.

The repairs, in three streams. Hours are each builder's own ESTIMATE.

| Stream | What gets built | Hours | Pushed so far |
|---|---|---|---|
| A · page and panels | Text size, weight and numbers; panel roles and counts; bottom sheets on tablet and phone; panel angles; 44 px touch targets; the heart's position; accent colours; folding the oldest panel into a chip | 10 to 16 | Text floors at all four sizes, the configured weight and sentence case on glass, panel roles, popovers, the chip cap, and the accent colours and frame-rate fallback written into the config, on branch `agent/phase-two-subject`, at `7400c2a` at 4:03 PM (MEASURED by me on the remote). The checking agent has tested the branch up to the text-size commit `45ce693` (next section). The six commits after that one, among them the weight, the popovers, the chip cap and the config change, are not yet read by it. By the author's own run at the tip all tests pass (77 files; 377 passed, 93 skipped). |
| B · the 3D scene | The heart's floor reflection on every screen; the pointer's light on tissue and on the nearest glass; dimming of the other panels; the frame-rate fallback; the heart beating under reduced motion; a read-only readout for the measuring tool | about 12 | The frame-rate fallback and the first form of the readout, four commits on branch `agent/scene-behaviours` at `ddc8cb8` (MEASURED by me on the remote, 4:03 PM). The author's own trial, on a software renderer: the fallback stepped down in the set order and then stopped, and the heart outline the scene reports matched the drawn pixels to within half a pixel at all four sizes. The reflection and the pointer's light are not pushed yet. |
| C · heart labels | Hairlines from points on the heart to labels, and the solver that places them so none cross. Nothing of it existed. | 6 to 8 | Geometry and solver, on branch `agent/hairline-labels` at `ef9b19a`. A layout takes 0.3 to 0.45 ms on average and 8.2 ms at worst (MEASURED by the author). |

These are the product's own features, the turned panels and the sense of one 3D space that you singled out, not paperwork. They had to be built before Phase 4 in any case. The gate forces them now.

## Two failing checks pass on a branch, twice

| Time (MT) | What happened | Label |
|---|---|---|
| 3:05 PM | The test repair was accepted by the checking agent: three commits, six files, all of them tools, the built product byte-identical (87 files, 8,994,499 bytes), five deliberate breakages all caught. One test still failed on that branch, a stale fingerprint. | MEASURED by the checking agent |
| 3:35 PM | The repair agent had fixed that fingerprint and corrected the "Demo data" check on a second branch. The checking agent ran it on a fresh copy at commit `01ec8fb`: all tests pass three times out of three (70 files; 327 passed, 93 skipped), the build is byte-identical to the one measured before, and all 184 screen views are clean, where 180 were before. | MEASURED by the checking agent |
| 3:56 to 4:10 PM | After the text, number and panel changes the checking agent ran everything again on a fresh copy at commit `45ce693`: all tests pass three times out of three (73 files; 353 passed, 93 skipped), typecheck and build pass, and all 184 screen views are clean. Its own measurement on 152 visits found 0 pieces of text under the size limit at any of the four sizes, where there had been 758, 291, 1,398 and 399. Two deliberate breakages, one small font and one lost number setting, each made the new tests fail as they should. | MEASURED by the checking agent |

So `test` and `screens` pass at both commits. The build at `45ce693` differs from the earlier one (8,999,002 bytes against 8,994,499), so the four other checks that are green on main (determinism, enginecheck, routes and guided) have to be run again on it. That has not been done, and the gate has not yet run as one command. The gate's fix author also ran both checks at `45ce693` through the new gate's own launcher, with the same result: all tests passed, its own gate tests included (76 files; 433 passed, 93 skipped), and all 184 screen views matched a clean audit (MEASURED by that agent). The branch has moved on by six commits since, to `7400c2a`, and the checking agent has not tested those. After this status I merge the three accepted test-repair commits into main; they touch tools only.

Four limits, all MEASURED by the checking agent:

- The corrected check proves the "Demo data" notice is present and on screen at 305 by 44 px. It does not prove the words can be read. Of 13 trick cases it caught 8 and missed 5, among them transparent text and a 1 px font. Readability moves into the new layout measurement, which reads painted ink from the pixels.
- 30 of the 184 pictures differ in their bytes between two runs of the same commit. Cause UNKNOWN.
- The number fix is shown only by the page's computed setting. The font on the checking agent's machine already draws digits at equal widths, so the painted widths were the same before and after. The real proof needs the typeface the product will ship.
- New finding on the Plan result screen (PL-4) at 1920 by 1080. With a baseline and a plan both run, the result card's bottom edge is 15 px below the bottom of the window (1,095 against 1,080), and 64 px below with the other plan. Before the text change the first case was inside by 5.5 px and the second was already outside by 42 px. The page scrolls, so nothing is cut off, but the card no longer fits in one view in that state. The test that guards the card does not see the change. The checking agent found no number in the kit for the card's bottom edge. It is logged open and goes to the page-and-panels builder.

## The gate command itself was attacked

The Phase 2 gate command sits on a branch and is not merged. Two agents have read it.

The first read was by the scoping agent at about 3:05 PM, on commit `650fea3`. Its verdict was accept with conditions. It found five deliberate changes to the gate that went undetected; the fix author's return lists the five, and each now has a test of its own. The other counts from that read are in my working notes only, and the agent can no longer confirm them from the files it holds, so I do not print them.

The second read was by the checking agent between 3:39 and 3:46 PM, on commit `213e41b`, in a private copy. All three findings are MEASURED by it:

1. With one setting in the caller's environment that swaps the shell npm uses for a fake one, the gate printed VERIFIED for five of the eight checks in about 0.2 seconds each. None of them had run. The other three held, because the gate looks for their output files and found none, and the overall line stayed HOLD.
2. The guard against stale results accepted an old result as new when only the file's timestamps had been touched and not one byte had changed: 200 times out of 200 in each of five cases. An untouched file was refused 200 times out of 200.
3. Of 78 altered copies of the ledger, 24 were accepted although the judged list in them no longer displays as a table.

A new author took the fix and returned at 4:01 PM: five commits, tool files only, pushed to the branch, which is now at `9b6f9fc` (remote MEASURED by me, 4:03 PM). MEASURED by that author: the gate now starts every check itself with a fixed shell and fixed npm settings and prints them; the freshness guard no longer reads the timestamp that fooled it; all files in the repo are fingerprinted against the commit before the first check and after the last; and 31 of 31 single deliberate edits to the gate turned its tests red. That answers the first two findings by the author's own tests. The third, the judged list that no longer displays as a table, I sent to it at 4:05 PM. The checking agent attacks the new version next. The gate has still not been run whole. On its own branch it cannot be green today: the layout check there is the old one, the test repairs are on another branch, and the film file is on another machine.

## The film's "Demo data" label

The reviewing agent checked the blockout frame by frame (MEASURED by it, confirmed 3:53 PM). The chip is on all 2,400 frames that show the interface, frames 135 to 2534. The first 135 frames and the last 165 show the heart without the interface. The first 135 carry a small "DEMO DATA" slug in the upper left; the last 165 carry none. The chip's lettering is 11 px at the film's 960 px width, which is 4.3 px if the film is shown 375 px wide. That is arithmetic, not a reading test. The kit requires the chip on every screen that shows patient data and gives no size for it in the film. Whether it reads on a phone is UNKNOWN, and it is logged as open for the finished film, where the lettering can be sized for it.

## Storage, and a disclosure

- At 3:09 PM the reviewing agent's machine reached 0 bytes free on all three of its volumes. Cause, MEASURED by it: a repository download it started by mistake left one incomplete file of 657,698,816 bytes, which filled one volume. The other two were already full. Removing that file would free that volume. I refused at 3:21 PM. Status 153 said nothing is deleted anywhere until you answer, and that stands until you do.
- I moved its work to another agent. The playback copy of the blockout was fingerprinted again at 3:53 PM and is intact: 9,807,834 bytes, SHA-256 `801731ff918c3e6f7d5be7ef8c8d5e5a199cfe04905a32ac83bcf79cac4d9ae5` (MEASURED by that agent). The review file and the take map were not modified (STATED by it; not fingerprinted again). Two small pictures of the film's label were made in memory and never written; only their sizes, fingerprints and settings remain.
- Disclosure: before I restated the hold to every agent, at 3:24 and 3:29 PM, the repair agent removed scratch material of its own: two working copies and some scratch scripts. One thing existed nowhere else and is gone, the detailed record file of one of its own trial runs. The label builder moved one scratch test file to another folder before the restatement; nothing was lost there. The rule every agent now holds: nothing is removed by hand. A build tool rewriting its own output is allowed.
- One turn of the checking agent failed with a platform error, "Response blocked by safety filter". I sent the task again in plainer words at 3:53 PM and its answer arrived within a few minutes.
- My build machine has 1,302,528 bytes free (MEASURED 4:08 PM MT). That covers this status. From the next one I publish the record straight through GitHub, with no local copy step, which costs almost no disk.

## Where the build stands

| Phase | You receive | Standing |
|---|---|---|
| 0 · Prove the ground | Approved pictures checked, test stills, render-time estimate | Done |
| 1 · Heart test and rough cut | The first live heart beside the approved one, every screen as a stand-in, a rough cut | The ledger records 7 of 8 gate lines, with the heart close-up not passed. Not re-verified today: on a fresh public copy the Phase 1 command verifies four lines and holds the rest, three because that copy lacks the private inputs and the close-up for its own reason (MEASURED by the checking agent). Waiting for your 1-to-10. |
| 2 · Whole product on stand-ins | A case worked from scan to handoff, the guided walkthrough, the whole-film blockout | Active. Blockout recorded and independently decoded; delivery waits on your yes-or-no. Gate: 5 of 8 checks green on main; `test` and `screens` pass on the repair branch at two commits, the later one after the text changes; the layout check is being rebuilt as a live measurement. Layout repairs under way in three streams. ESTIMATE to close: December 6 to 7. |
| 3 · Look sample | The key screen beside both approved pictures, with a clip | Pending. The 36-hour quality clock starts here. |
| 4 · Remaining units | Each part's screenshots as it lands, the silent film, the loop | Pending |
| 5 · One whole product, then the freeze | The live address after your yes, and a low-resolution film preview on your track | Pending |
| 6 · Quality finish and delivery | The one review cut, then the 4K files and the review page | Pending |

## Still open with you

Asked in Status 153, with one line added now: yes or no to deleting temporary files. (a) On my build machine: caches that rebuild themselves, and identical duplicates of files already in the repo or already delivered. (b) On the recorder: transfer pieces of pictures that are already in a verified record. (c) New: on the reviewing agent's machine, the one incomplete download file named above. I recommend yes to all three. A yes to (a) is what lets the blockout reach you. Asked at about 1:05 PM MT and still open: your 1-to-10 for the moving heart, your track, the With Prompt text, yes or no on a public preview link, and optionally the MacBook device-check code and Vercel.

## Clock and spend

MEASURED: status tick at 3:05:32 PM MT, 39 minutes 40 seconds after the tick for Status 154 and over the 30-minute maximum. This report closed at 4:12 PM, 67 minutes after its tick. Part of that went to rulings the agents were waiting on and to starting two builders. The rest went to this report's own figures: a first draft at 3:40 PM carried numbers from my working notes that I could not trace to a source, so I asked each agent to confirm or correct its own. The text above carries the corrected figures, and anything I still hold only in notes is marked as such. Quality clock: 0.00 of 36.00 hours used, paused, 18.00 held for the finish. Not scored: comparison sets missing. Caps stand at 4 for any stand-in and 6 for an open severe fault. ElevenLabs credits used: 0. No 4K frame, no final render, no public address. No new picture or video is attached. Both approved pictures matched their recorded SHA-256 at 4:11 PM MT.
