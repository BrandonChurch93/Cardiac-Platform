# Cardiac Platform — Status 158: The controls reach the heart on a working branch

December 4, 2026 · 5:53 PM Mountain Time, with events to 6:52 PM · Phase 2 of 0–6, private build. One yes or no is asked of you: item 7, the temporary files.

In short: play, pause, scrub and speed now move the heart. That work is merged into the working branch, and a second agent repeated play, pause and scrub there on its own machine. It is not on main. All 38 application screens are held to the window at the two wide sizes, by the integrator's own measurement. The measuring tool finished its first whole pass: it passes nothing yet, partly because it is unfinished, and it fails phone and tablet on the commit it judged. I ruled how every screen starts: the beat line plays from the moment the screen opens, as the approved K1 picture shows. Still wrong: the layer switches change nothing, a case card changes brightness by itself in test pictures, and the label layer stood in front of the left panel and the bottom row until a repair at 6:41 PM, read so far on a test page only. My own machine's disk is nearly full.

Labels: MEASURED names who measured. "Its own" or "author's own" means a builder measured its own work and nobody independent has repeated it. STATED means told to me and not checked. ESTIMATE is a forecast. UNKNOWN means nobody knows yet.

## What I need from you

Item 7, asked at 1:46 PM today and not yet answered: yes or no to deleting temporary files. I recommend yes to all four.

| | Machine | What would be deleted |
|---|---|---|
| a | Mine (the lead) | Caches that rebuild themselves, and duplicates whose hashes match files already in the repo or already delivered |
| b | The recorder's | Its transfer pieces, each only after its picture is verified |
| c | The reviewer's | One incomplete download, 657,698,816 bytes |
| d | The independent checker's | One failed clone, 1,504,505,344 bytes, and duplicate repo copies |

New since 157: my machine's disk has 389,120 bytes free and its memory disk has 0 bytes free of 4,172,140,544 (both MEASURED by me, 6:26 PM). By 6:51 PM the disk was down to 331,776 bytes. I found the second at 6:04 PM, when a small crop I tried to write there failed. So this status carries no new picture, and I still cannot bring the whole-film blockout (9,807,834 bytes) over to send you. The independent checker cannot check any new commit. The measuring tool wrote 391,558,637 bytes in its first whole pass (its author's figure), so the gate will need about twice that free wherever it runs. Until you answer, nothing is deleted anywhere.

## What changed in the product

Main holds Status 157's commit and nothing newer (MEASURED by me through GitHub, 6:21 PM). All product work below is on working branches.

### The controls and the heart

Scene builder, commit `8488f6e`: 7 files, all in the scene's core, 361 lines added and 16 removed. The integrator merged it into the working branch at 6:09 PM as `ae9fbb7`. MEASURED by me through GitHub at 6:21 PM: `ae9fbb7` has two parents, `47f8412` and `8488f6e`.

The scene builder's own figures, on the wave screen at 1920×1080 and 390×844, on a test machine that draws in software with no graphics card:

- Pause holds the heart: in the 1.5 seconds after Pause no new picture was drawn and no pixel changed.
- Scrub moves it: at 0, 212, 400, 404, 600 and 833 ms the picture is different each time, and a scrub to 212 ms gives exactly the picture of a pause at 212 ms.
- Speed works: the heart's time ran at 0.970, 0.495 and 0.247 of real time at full, half and quarter speed (1.001, 0.499 and 0.250 at the phone size).
- The fixed-frame address that the film and the test pictures use ignores every control.
- Tests on its branch: 89 files, 473 passed, 2 failed (two known failures, since gone), 93 skipped, three runs.

Repeated after the merge by the integrator, which did not write this code, on its own machine at 1920×1080 and 1280×800, also in software:

- Play starts the heart from the page's 212 ms and it runs on.
- On Pause the heart held exactly at the page's figure: 725 = 725 and 591 = 591, three readings each.
- A scrub to 600 ms put the heart at 600 and held it there.
- Tests on the merged branch: 97 files, 576 passed, 0 failed, 93 skipped; typecheck and build clean. The film's own 29 tests in six files all passed and none was skipped. No film frame was rendered.

The reviewer, asked by me whether this change alters anything the film draws: no. It read the change line by line. With the film's call the same value reaches the heart as before (checked on 200,000 values), and nothing else the film reads was touched. No film frame was rendered at either commit, so equal pixels are UNKNOWN by measurement.

Still wrong:

- The layer switches change nothing in the picture. The page records the switch and the heart ignores it (the scene builder's own finding). This stays severe.
- On a slow machine the heart fell behind the trace. Both agents saw it: in the builder's run the heart reached 474 ms where the trace had gone on to 129 ms of the next beat; in the integrator's the page ran 1,267 ms while the heart ran 1,000. Cause: the heart's clock added up drawn pictures and limited each step. I ordered the heart's time worked from real time. It was built and pushed at 6:20 PM as `b4476d0` (MEASURED by me at 6:21 PM: the branch pointed there). It is not merged. The builder's own figures: 98 files, 588 passed, 0 failed, 93 skipped; at the tablet and phone sizes the heart and the page's figure agree within half a millisecond; at the two wide sizes the heart reads up to 246 ms ahead of the older, taller transport's figure, and the gap does not grow. Its ESTIMATE of that gap: the older transport shows its figure one drawn picture late, about 4 ms on a normal screen.
- The trace repeats every 833 ms and the heart every 833.33 ms, so at full speed they drift apart by 24 ms a minute. The same push gives the scene one number for both. The page does not use it yet, so in the product the drift is still there.
- The heart is drawn at most 30 times a second. The kit's floor is 30 and its aim is 60. I asked for a price and did not order it.
- UNKNOWN for all of it: a real graphics card and a real phone.

Also on the scene builder's branch (`3164228`; MEASURED by me: its parent is `8488f6e`): the heart's worked outline box, which the labels and the measuring tool wait for, is ready sooner. Its own figures in software: 5 to 33 seconds after the first picture, against 13 to more than 45 before. Its ESTIMATE for a normal screen: about 1 second. The cost: a slow machine now waits longer before it lowers sharpness to keep up, so its first seconds are slower. I asked for the price of a cure.

### How each screen starts: my ruling

Until now the wave screen opened reading "212 ms" beside a Play button while the heart was already beating. I looked at the approved K1 picture again at 6:04 PM. Its bottom line shows 72 bpm, the Lead II trace with a gold marker, a scrubber marked 0, 212 ms and 833 ms, and 0.25x. It shows no Play button. The kit says "The trace runs with the beat" and, of reduced motion, "The heart still beats and the wave still runs, because they are the content."

My ruling, which you can overrule: nothing on the page may say paused, or offer Play, while the heart beats. On an ordinary visit every screen's beat line starts playing as the screen opens, with reduced motion too. The Wren case starts from 212 ms at quarter speed, as in K1. The others start from 0 at full speed. The film and the fixed test frames are unchanged. Ordered from the phone builder at 6:21 PM and not built yet. Until it is, the working branch still shows "212 ms" and Play over a beating heart.

### One working branch

Integrator, branch `agent/phase-two-subject`. MEASURED by me through GitHub at 6:21 PM, from the commit history: the commit `5f8f38c` of 5:52 PM holds the room held to the window at the two wide sizes, the faster outline calculation, the interface font and its credit, the label layer moved beside the heart's frame, the repair of the box behind the heart, and the first phone room. The figures below are the integrator's own, from its own smoke in software, never the full sweep.

- Tests at `5f8f38c`: 93 files, 547 passed, 0 failed, 93 skipped; typecheck clean.
- At 1920×1080 and 1280×800 all 38 application screens are exactly as high as the window, with nothing below or to the right of it.
- No box behind the heart at any of the four sizes, to within 2 levels of brightness. A darker rectangle once reported on other screens was not measured again: UNKNOWN.
- Heart height as a share of the window at 1920×1080: 0.667 on the 18 Findings and Plan screens and 0.354 on 18 others. At 1280×800: 0.381 on 36 screens.
- Not right: at 1280 px wide the top line's last item ends 29 px past the right margin. I ruled that this does not fit, and asked for a measurement over every patient name before any change. Two panels still scroll inside themselves at 1920×1080 (screen PL-4, 627 px of content in 552; screen TW-4, 1,154 in 552). At 1280×800 the heart's square overlaps the panel column by 21 px.
- A fault it found and repaired at 6:08 PM (`47f8412`; MEASURED by me through GitHub: one file, six lines removed): on screen PL-4 at 1280×800, with a result showing, an old rule made the heart's frame taller and its caption ran 87 px into the bottom row. After the repair the frame is the same with and without the result (the integrator's own).
- At 6:15 PM it stood the one-row beat line in the bottom row at the two wide sizes (`f8e9f63`; MEASURED by me through GitHub at 6:21 PM: the branch pointed there and the commit's subject says so). I have no figures for it yet.
- The gate's failure on the site's first screen has a cause (MEASURED by the integrator with git, repeated by the gate's author): the gate's branch lacks one commit that the product branch has. On the product branch the "Demo data" notice passes at all four sizes.

### Phone and tablet

Phone builder, branch `agent/phone-sheets`. MEASURED by me through GitHub at 6:21 PM: the branch pointed to `d935796`. At 6:23 PM the builder reported a further push, `626a0d5`. All figures below are the builder's own.

- The two case lists are exactly as high as the window on phone and tablet (844 of 844 and 1,194 of 1,194). Before, they were 937 and 1,811 px high on the phone. The list scrolls inside the sheet.
- A touch-drag fault on the sheet is repaired. With reduced motion the sheet fades in 150 ms.
- On the tablet the guided case's bar floated over the end of the sheet; it is now a row under the room, as on the phone.
- Tests at `626a0d5`: 97 files, 578 passed, 0 failed, three runs; typecheck and build clean; its three smokes report no failures.
- Not right: on arrival the first case card is not whole in view on the phone. It ends 91 px below the window on the Cases list and 20 px below on Find a case. The builder proposed dropping the list's second heading row on phone and tablet, which brings both cards into view; I accepted, and it is not built.
- Not right: a heading shown in capitals, against the sentence-case rule at every size. The integrator fixes it once.
- The heart on the phone stays at 0.367 of the window's height for now. If it shared the row of the "Workspace views" chip on the Plan screen it would reach 0.40 to 0.42, but at nine of the 25 frames of the beat it would come within 6.2 px of the chip, under my 8 px rule. I have set the conditions under which the row may be shared.
- New fault, from the gate author's trial of the older `screens` check on the working branch (a probe, three runs): 1 view of 184 fails, the wave screen on the phone, where two boxes reach outside the safe area and "Model limits" could not be reached by touch. It did not fail before the phone room. Whether the product or the check's steps are behind is UNKNOWN; the phone builder is measuring it by hand.

### Labels

Label builder. Nothing pushed by 6:21 PM; then `6c162cc` at 6:40 PM and a merge of the working branch on top, `7e2f5f6`, committed at 6:42 PM (MEASURED by me through GitHub at 6:47 and 6:52 PM). It works on made-up label places only, so none of this is product evidence. Its own findings: no stray ink at four sizes, and two faults. At 1920×1080 the label layer stood in front of the left panel and the bottom row, and at 1280×800 in front of the bottom row, which breaks the kit's depth order. (It first reported the top line and the right panel too; it had read the order from the picture alone and corrected itself at 6:40 PM.) The integrator's repair, `506f328` at 6:41 PM, cured both on the label builder's test page, read from the page's own stacking at both wide sizes (the label builder's measurement, 6:47 PM). Phone and tablet cannot be read until the phone builder's move is merged. On phone and tablet the labels sit inside the heart's faded frame, so they fade at its top and bottom; the phone builder moves them out. My ruling on pressing a spot on the heart: pressed always means its label is shown; where a label already holds the place, the spot is not offered.

## The measuring tool and the gate

The judge (`a9e1273`) finished its first whole pass at 6:21 PM. It judged the working branch as it stood at 5:52 PM (`5f8f38c`), which is older than everything merged or pushed since. These are its author's own figures, and the judge is not finished: most unproven readings wait for checks it has not built.

- All 152 screen-and-size pairs visited in 22 minutes, none with a load fault. Printed result: 0 passed, 468 failed, 1,204 unproven.
- Letters: none under the size limit, by font or by paint, in 5,723 pieces of text; no character without ink; only the product's own font is painted.
- Text cut by the window or by a box that cannot scroll: 132 pieces, all on 22 tablet views and 6 phone views.
- Something cut by or outside the window on arrival: phone 38 of 38 views and tablet 37 of 38. At the two wide sizes 58 of 76 pass, 1 fails and 17 are unproven.
- The 18 screens with the smaller heart at 1920×1080 fail the centre rule as written: the heart's centre is at 0.52 of the height, and the rule, taken from K1, is 0.41 give or take 0.05. The Findings and Plan screens pass it. That rule was made for those rooms; for the 18 I owe a table of where the heart belongs, and I have asked for the reference pictures of those screens to be measured.
- Two rules fail on every view, and I have not yet sorted product faults from missing marks: where the chips stand, and things painted outside the marked parts. Touch targets: 33 views fail and 119 are unproven.
- It visits the 38 application screens only. The eight site sections are covered by the older `screens` check alone.

Correction to Status 157. Its line "14 are still under and 14 show no ink" on the Find a case screen no longer stands. The first case card's fill changes between pictures of a page that is holding still (MEASURED by the judge's author; repeated by the scene builder and by the integrator, each on its own machine). It is set off when a style is added to the page, which the picture-taker does for each picture; the card also read different values from one load to the next. Cause UNKNOWN. Whether a real graphics card shows it, and so whether a visitor would see a card brighten by itself: UNKNOWN. Those 28 readings are unproven, not failed. The reviewer is probing the cause.

The older `screens` check has a hole on phones, found by the reviewer; the judge's author read the cause in its source. Under phone emulation its one width test compares the page with a window that grows with the page, so a line that is too wide cannot fail there; and text that is cut is never counted. The judge catches both on made-up pages. On the real pages: UNKNOWN until its trial has run.

The gate. Its author pushed six repairs on my word at 6:14 PM (`5db70e9`; MEASURED by me at 6:21 PM: the branch points there). Hidden bytes in the ledger now stop the gate; a neighbouring package can no longer answer for the tests; a forgotten "only" in a test now fails; a check that runs out of time is ended with all its children. Its own figures: 140 gate tests passed three times, and 200 of 200 runs in a row. The reviewer's repeat is under way. The gate has still never been run whole.

## Since 6:26 PM

Branch heads, MEASURED by me through GitHub at 6:52 PM: working branch `8613117`, labels `7e2f5f6`, phone `20a0d88`, scene `f5cfd49`, gate `1840d79`, judge `200ebeb`. Main is unchanged. Everything below is the named agent's own figure unless it says MEASURED by me.

- Working branch. The integrator put the one-row beat line on 37 screens at widths from 1024 px, merged the phone lists, set headings in sentence case, rounded the wide heart's box to whole pixels, and stood the panels and the bottom row in front of the labels. Its tests at `506f328`: 97 files, 578 passed, 0 failed. At 6:48 PM it merged the scene builder's `48b6aa5` (MEASURED by me: head `8613117`); I have no test figures for that head yet.
- Beat line against K1. The integrator read its one-row line against K1's bottom line: 1 of 6 items met (the gold marker) and 1 partly (the speed control).
- Top line. It clears the right margin by 28.8 px on nine screens at 1280 px and runs over by 207.5 px at 1024 px.
- PL-4. The result card is 800 to 848 px high in a 552 px window at 1920×1080, and 835 to 876 px in a 280 px window at 1280×800.
- Scene. `48b6aa5`: pressing Pause before the first outline box is ready now redraws the heart; 98 files, 592 passed, three runs. `f5cfd49`: a drag that starts on a spot turns the heart and does not select it; 100 files, 605 passed, three runs; not released.
- Scene, cost. Since the outline box became ready sooner, a slow machine takes 13.9 to 43.4 s to lower its sharpness for the first time, against 3.6 to 7.8 s before. The cure is ordered.
- Scene, prices (ESTIMATE): sixty pictures a second 1.5 to 2 hours; throw and coast 1 hour 15 minutes; the R key 20 minutes; a reset control 30 minutes; the slow-machine cure 75 minutes; the Fat and Vessels switches 3 hours.
- Film safety. The reviewer read the scene changes from `8488f6e` to `48b6aa5` at 6:49 PM: no path the film uses is touched. It followed every import from the film's 13 files, 42 files in all, and none is a changed scene file. Read, not rendered.
- Gate. The reviewer read the gate's repairs (`5db70e9`): the six wrong passes, the three ledgers and the font case are closed, with 140 tests. Still open: one new way through one rule by a deliberately hidden setting; a file whose first line is `---` cannot be read on GitHub's page; a decoy heading is accepted; a skipped broken test still counts as verified. I ruled on each at 6:42 to 6:44 PM. The gate author pushed `1840d79`, not yet reviewed.
- Labels. `6c162cc` on its test page: 104 files, 751 passed, three runs; 1 px of clear space built; a pressed spot showed its label in every frame of 1,240 and 1,030. On the real page there are no label places yet, so it draws nothing.
- Label places. The surveyor measured the heart model at 6:47 PM: none of the five true speed sites faces the camera at the opening view, and three of K1's figures (wall 2.1 mm, artery 11 mm, nerve 23 mm) have no true site in the model. I owe a ruling on where the labels go, and it may come to you with pictures.
- Phone and tablet. `20a0d88`: 97 files, 583 passed, three runs. The beat line plays from arrival. On Pause the page and the heart agree to 0 ms, a scrub lands exactly, and the heart runs at 0.993, 0.504 and 0.251 of real time at the three speeds on the phone's wave screen. Not right: while both run they drift apart, by up to 367 ms on slow software drawing. The stated cure is the scene builder's real-time clock, which I released to the phone builder at 6:51 PM.
- Approved pictures. The candidate visitor measured, on its own private machine with nothing saved or sent, the heart's box in K1 and 17 more approved pictures (three others show no rendered heart), and the box of every item in K1's bottom line. K1's heart is 0.679 of the picture's height, centred 0.493 across and 0.412 down. These set the targets for the 18 smaller-heart screens and for the beat line.
- Releases to the integrator, one merge each with tests after each: phone `20a0d88`, scene `48b6aa5`, labels `6c162cc`.

## Design calls I made, which you can overrule

1. Every screen's beat line starts playing as the screen opens. With reduced motion it still plays: the kit says the heart still beats and the wave still runs.
2. One beat line on all 38 screens is the aim. The wave screen keeps its older, taller transport until I have compared the two against K1's bottom line.
3. Pressing a spot always shows its label; a spot under a label already on screen is not offered.
4. The heart's outline may pass its worked box by under a tenth of a pixel between frames (the builder's sweep found 0.092 at most); labels keep clear by a pixel.
5. The top line at 1280 px must end inside the right margin for the longest patient name.
6. The outline box being ready sooner is accepted with its cost on a slow machine, while a cure is priced.
7. On the phone's and tablet's two case lists the second heading row is dropped, so that the first case card is whole in view on arrival. Proposed by the phone builder, accepted by me, not built.
8. The one-row beat line is to match K1's bottom line at the two wide sizes, keeping its own clock. Today it meets 1 of K1's 6 items. I name its builder next.
9. The top line must fit at every width from 1024 px: on one line from 1280 px, and from 1024 to 1279 px with the view words on a second row beneath it.
10. On PL-4 and TW-4 the right panel may scroll, on three conditions: the repeated heading goes; the plan name and the first before-and-after pair are whole on arrival at both wide sizes; and its window at 1280×800 becomes at least 400 px high (a proposal first, not built).
11. Small headings above titles are set at weight 500, and captions in sentence case at weight 500.
12. Build order for the scene: sixty pictures a second, then throw and coast with the R key, then the slow-machine cure. The Fat and Vessels switches wait for Phase 4 and your eye, because they touch a file the film pins; until then they are a known gap.
13. A press on a spot becomes a turn of the heart once the pointer has moved 6 px (mouse or pen) or 10 px (finger). With reduced motion there is no coast and the reset is instant.
14. A selected label whose tissue turns away from the camera leaves, and returns when the tissue comes back.
15. No label is drawn while the heart has no outline box.
16. While both play, the page's position and the heart's time may differ by no more than the longest gap between two drawn pictures, times the speed, plus 1 ms. The phone builder's test must fail on anything more.
17. The gate's one known way through, a deliberately hidden setting, is written down as a limit and not engineered against.
18. The seven calls in Status 157 stand.

## Disclosures

- Mine: at 6:04 PM I tried to write small crops of the approved K1 picture to the machine's memory disk, which was almost full of earlier scratch files. The first write failed and left a partial file of 8,192 bytes. Nothing was removed.
- Mine: this report closed about an hour and a quarter after its tick, and the next tick is about three quarters of an hour late. Mail up to 6:50 PM changed several facts, one publishing attempt failed on a tool limit at about 6:27 PM, and I answered nine agents before publishing. I re-checked the branch heads against GitHub at 6:52 PM.
- Mine: at 6:42 to 6:44 PM I gave nine agents my own machine's disk figure (under 350,000 bytes) as if it were theirs and ordered no new folders. They run on separate machines: the phone builder and the label builder each measured 16 GB free, the judge's author 10.7 GB. I corrected it at 6:48 PM. The judge's author had paused its test runs for a few minutes.
- The judge's author: it committed its change for the text-caret rule (`200ebeb`) before my "do not commit" reached it. It is left in place and not accepted.
- The phone builder: it wrote one line in a shared file a few minutes before telling the integrator, who agreed at 6:35 PM. Nothing was committed or pushed before the agreement.
- Mine: at 6:21 PM I told the integrator not to merge the scene builder's outline commit. The clock repair sits on top of it, so at 6:42 PM I released both together, and the integrator merged them at 6:48 PM, with the slow-machine cost still open.
- The integrator: at about 5:18 PM it ran `git checkout` over its own uncommitted edits in two files, against the no-checkout rule. Nothing was lost (STATED by it). Two of its mails carried clock times a few minutes off, by its own correction.
- The phone builder: three `mv -n` moves of its own scratch files, one amend of its own unpushed commit, and one guessed time stamp. At 6:26 PM it corrected two figures it had labelled MEASURED three minutes earlier without having measured them as stated. It stopped one of its own running tests with a kill command; nothing was removed.
- The scene builder: it pushed one commit before sending me a new readout key's name, as it had said it would do first, and merged the working branch into its own before my yes arrived. Both stand.
- The disclosures in Status 157 stand.

## Where the build stands

| Phase | State |
|---|---|
| 0 Calibration | Done |
| 1 Subject | In progress |
| 2 Whole product on stand-ins | Active. ESTIMATE to close about December 6–7 |
| 3 Look sample | Pending. The 36-hour quality clock starts here |
| 4 Remaining units | Pending |
| 5 Whole product, then freeze | Pending |
| 6 Quality finish, review stop, 4K render, delivery | Pending |

Finish, ESTIMATE: December 11–18, unchanged. Not priced into it: the layer switches, the label places, the gate's repair and the case card.

## Still open with you

Your 1-to-10 on the heart; the audio track; the With Prompt text; a public preview link; Vercel; the optional MacBook code. None of these blocks today's work. The MacBook check has become more useful: it would show on a real graphics card how many pictures a second the heart reaches, and whether the case card fault happens there.

## Clock and spend

- Quality clock: 0.00 h used of 36.00 h, paused. It starts at the look sample. Before build freeze: 18.00 h available.
- Build hours at 6:21 PM: Phase 0 0.30, Phase 1 36.46, Phase 2 15.15.
- Project score: not scored: comparison sets missing. Lowest scene: not established.
- Renders: none. ElevenLabs credits: 0. No new generated picture or video.

## Links

- Main, the Status 157 commit: https://github.com/BrandonChurch93/Cardiac-Platform/commit/bec451733780245ca1f23a58902a56db32e1bd53
- The working branch with the controls merged: https://github.com/BrandonChurch93/Cardiac-Platform/commit/ae9fbb7d36ef7d5f98f64714817f1c4d3dc138e7
- The controls reach the heart: https://github.com/BrandonChurch93/Cardiac-Platform/commit/8488f6e975629fe66b73ddd8a2250fba95b16588
- The heart keeps real time, one beat length: https://github.com/BrandonChurch93/Cardiac-Platform/commit/b4476d0aaf149c43ed7f23542b4c6b64633b2871
- The working branch at 5:52 PM: https://github.com/BrandonChurch93/Cardiac-Platform/commit/5f8f38c3383a010633584eccb873b17e2a38d168
- The phone and tablet lists: https://github.com/BrandonChurch93/Cardiac-Platform/commit/d9357962ef50e159045bbd6fd60a4949eed9ac27
- The judge: https://github.com/BrandonChurch93/Cardiac-Platform/commit/a9e12731afa1ab12c23ccaa5970ddb2ac468c1ca
- The gate's repairs: https://github.com/BrandonChurch93/Cardiac-Platform/commit/5db70e9bf23e79f2e27352d9e22e1f6313ace3e2
- The working branch at 6:52 PM, with the real-time clock merged: https://github.com/BrandonChurch93/Cardiac-Platform/commit/8613117b9bc16142780e18ea64bdc838f7b3d14a
- Panels in front of the labels: https://github.com/BrandonChurch93/Cardiac-Platform/commit/506f3289687ad672da47c0f93610ed779bc2fada
- Pause before the first outline box: https://github.com/BrandonChurch93/Cardiac-Platform/commit/48b6aa5050f10f70c52b7997aa6f644f4aaab24e
- The beat line plays from arrival on phone and tablet: https://github.com/BrandonChurch93/Cardiac-Platform/commit/20a0d88cf302a86569fc6f6522655fe116fc6c6f
