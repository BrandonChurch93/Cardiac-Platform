# 02A · The case, the people and every screen

Project: Cardiac Platform. Annex to `kit/02-SUBJECT.md`.

Everything here is invented for the showcase: the patients, the staff, the hospital, the numbers, the brand. The numbers were chosen inside published ranges so a doctor finds the case plausible; where they came from is in `references/CASE.md` and in the planning record. They are the planner's content, not limits from Brandon. He has seen them on the drawings and in the product definition and has not gone through them one by one. The copy you build from is `cases` in the config. Where this file and the config differ on a number, the config wins.

## The job

Rehearse the procedure on a copy of the patient's own heart, then hand the procedure room a plan.

| Step | Stage on the top line | What happens |
| --- | --- | --- |
| 1. Scan in | Twin | The patient's scans become a 3D twin of their heart |
| 2. See the fault | Findings | The twin shows the scar and the narrow strip of weak tissue that lets the heartbeat short-circuit |
| 3. Try the fix | Plan | The doctor draws the treatment on the twin and runs the heart again. The short-circuit stops, or it does not |
| 4. Hand it over | Handoff | One page for the team and one file for the procedure room. The outcome after the procedure lives here too |

Cases stands in front of the four. The view switch, Rhythm, Flow, Structure, shows only on Findings and Plan. Every case shows its stages as one ring in four parts that fills as the case moves on.

The application is honest about what a twin cannot know. "Model limits" is one touch from every 3D view, and the plan is shown as a starting point that the live map in the room confirms.

## The demo case

Tobias Wren, 64, case `C-0417`. A heart attack nine years ago left a scar low on the side wall of the main pumping chamber. He has an implanted defibrillator. It shocked him three times last month. Every number of his case is in `cases.wren`.

The case as six moments, `cases.moments`. The site, the application and the film all tell this same story:

1. His scan slices fan out and the heart assembles from them.
2. The heart turns. The scar shows pale. Three channels light up inside it.
3. The doctor starts the fault on the twin. The wave enters the channel, comes out the far side and loops. The trace below turns fast and ragged.
4. The doctor draws two short lines across the channel and runs it again. The wave reaches the lines and stops. The trace steadies.
5. Safety check. Thin lines show the nearest artery and the nerve with their distances.
6. The plan folds into one sheet and goes to the procedure room.

The first plan fails and the second, smaller one works. That is on purpose: the tool is for finding the smallest treatment that stops the fault. The clock of the case, from the scan on Friday to the procedure on Thursday, is `cases.clock`. Three people sign before anything is sent.

The lines are drawn on the outside view of the heart, but the approach is from inside the chamber. The Plan screens say so in one caption: "Shown through the wall. Treated from inside."

Three lighter cases share the same room and tools, each to give one group of screens something true to show:

- Henrik Osei, 71, `C-0419`: one narrowing, a stent tried on the twin. `cases.osei`. The Flow screens.
- Ines Calloway, 58, `C-0412`: a fluttering upper chamber. `cases.calloway`. The upper-chamber screens.
- Marta Ilves, 70, `C-0188`: a case finished twelve months ago, so the application can show what happened after. Good, not perfect, on purpose. `cases.ilves`. The record and follow-up screens.

The hospital is `cases.hospital`. The case list holds eight upcoming cases and the finished ones in `cases.list`, with status words in order of progress in `cases.statusWords`.

## The people

| Stage of a case | Who, in the demo | What they decide |
| --- | --- | --- |
| Scan | Imaging technician | Is the scan good enough |
| Twin | R. Castell, imaging specialist | Is the model right; sign it off |
| Findings | A. Lund, rhythm doctor | Which channels matter; inside or outside approach |
| Plan | A. Lund | The smallest treatment that stops the fault on the twin |
| Handoff | M. Okafor, senior doctor; the room team | Approve; export; prepare the room |
| Outcome | The doctor; the device clinic | Did the plan hold in the room and at 3, 6 and 12 months |

The visitor is signed in as A. Lund.

## State of the case

Two layers. The record is the finished story in `cases`: the clock, the sign-offs, the versions. It never changes. The working copy is what this tab is doing. Opening a screen by its address sets the working copy to that screen's preset, below. A visitor's own drawing lives only in this tab. It does not rewrite the record.

The showcase "now" is Tuesday, after the twin was signed (Mon 16:10) and before the plan work (Tue 15:58). That is why the card says Twin ready and opens on `FI-1`. Later Tuesday lines in the clock are the record of the plan, shown when a screen's preset is that far along, and played back by the guided case. They are not "already happened" when the visit starts.

Presets when a screen is opened cold:

- `IN-1` to `IN-4`: no working case. Cards show `cases.list`.
- `TW-1` and `TW-2` on Wren: scan in, twin not built in the working copy. The record's later sign-offs are not on screen yet.
- `TW-3`: the build, replayable from the start.
- `TW-4`: review open, 4 slices still to review (`cases.wren.twinReview`). Signing plays the record's sign: "Twin v3 signed. R. Castell. Mon 16:10". It does not become v4.
- `FI-1` and the Findings screens: twin approved, no plan drawn in the working copy. Version line: Twin v3. Status ring: Twin.
- `PL-1`: no lines yet. The visitor, or the guided case, starts the fault.
- `PL-2` opened cold: the record's two v2 lines are on the heart, because that is the fixed still. Reset returns to those lines. A new line lives in the tab only.
- `PL-3` to `PL-5`: the record's v2 plan and its result. A tab that drew its own lines shows that plan instead, and says so.
- `HO-1` to `HO-5` and `PO-1`: the record, including "Plan v2 signed. M. Okafor. Tue 16:49" and "Plan v2, Twin v3".
- `SY-2`: the record's clock, plus one extra line if this tab signed something of its own.

What an action writes, in this tab only:

- Signing the twin on `TW-4` stamps the record's line, R. Castell, Mon 16:10. It does not stamp A. Lund.
- Drawing on `PL-2` updates length, points and distance live. It does not change `cases.wren.plans` in the config.
- A visitor who takes over and signs the plan stamps "Signed in this sitting. A. Lund." No new clock time is invented. The guided case does not do this. It stamps the record: M. Okafor, Tue 16:49.
- Export on the record's plan raises "Received by Room 2" and stamps A. Lund, Tue 16:52, from the clock. A visitor's own unsigned plan cannot be sent. The button says the plan is not signed.

The guided case is a replay of the record. It draws the record's lines and uses the record's names and times. The visitor watching is A. Lund. The signatures stay the record's.


## Every screen

38 screens in seven groups. Each has its own address under `routes.app`, written here with the case it is shown on. `screens` in the config holds the same list with each screen's heart state, group, unit, address pattern and, on Findings and Plan screens, its view. The case home `FI-1` has none: it offers all three.

The top line lights the stage of the screen's group, `groups` in the config: `IN` lights Cases, `TW` Twin, `FI` Findings, `PL` Plan, `HO` and `PO` Handoff. An `SY` screen keeps lit the stage that was lit when it was opened. Opened directly by its address, `SY-1` or `SY-2` lights the stage of the screen its case opens on, `cases.list[].opensOn`, and `SY-3` or `SY-4` lights none.

Depth is one of two words:

- Works: the controls do the real thing on the case data. The case engine computes the wave, the loops and the result from what the visitor actually does. A different line gives a different answer.
- Shown: the screen is finished to look at and to move through. Real layout, data from the config, real opening and closing motion, the heart in the right state, and no dead control: every control either does its small real thing or leads to another screen.

| Code | Screen | Address | Depth | Heart state | Its job | Main things on it |
| --- | --- | --- | --- | --- | --- | --- |
| `IN-1` | Sign in | `sign-in/` | Shown | `rest` | Get in | Name, hospital, one button; the room dark, the heart beating quietly |
| `IN-2` | Cases | `cases/` | Works | `rest` | See what is coming up | "Upcoming", eight cases as glass cards in an arc, each with its own small heart, day and time, patient, procedure, status and stage ring. "Play the case" |
| `IN-3` | Find a case | `cases/find/` | Shown | `rest` | Search every case | Search line, three filters, a dense list of every case in `cases.list` |
| `IN-4` | Notifications | `notifications/` | Shown | `rest` | Know what changed | "Twin ready", "Plan needs your sign-off", "Received by Room 2" |
| `TW-1` | New scan | `case/c-0417/twin/scan/` | Shown | `rest` | Decide if a scan is usable | Wren's MRI stack: type, slices and device glare from `cases.wren.scans`. Coverage whole heart. Verdict usable. "Build twin" |
| `TW-2` | Patient brief | `case/c-0417/twin/brief/` | Shown | `rest` | Give the clinical question | History, pumping strength, drugs, shocks, the recorded rhythm on twelve traces, and one question in large type |
| `TW-3` | Building the twin | `case/c-0417/twin/build/` | Works | `assembling` | Show progress | Slices sweeping, the heart assembling, steps done, time left |
| `TW-4` | Twin review | `case/c-0417/twin/review/` | Works | `outline` | A person approves the model | One slice facing the visitor with the drawn outlines, accepted and to review, sign-off |
| `FI-1` | Case home | `case/c-0417/findings/` | Works | `rest` | One heart at a glance | The heart, three views, the five key findings in `cases.wren.keyFindings`, model version |
| `FI-2` | Rhythm: scar | `case/c-0417/findings/rhythm/scar/` | Works | `scar` | Show what is damaged | Dense scar, border zone and healthy muscle in grams, in the words `K1` uses |
| `FI-3` | Rhythm: channels | `case/c-0417/findings/rhythm/channels/` | Works | `channels` | List the paths the fault can take | Three channels with length, width and speed; the chosen one lit in the tissue |
| `FI-4` | Rhythm: wave | `case/c-0417/findings/rhythm/wave/` | Works | `wave` | Show how a beat spreads | Wave as light in the muscle, speed in m/s, trace and scrubber. The key screen, `K1` |
| `FI-5` | Rhythm: wall | `case/c-0417/findings/rhythm/wall/` | Shown | `wall` | Show thin wall | The thin wall paler, as if light came through; a glass wedge as the scale; no rainbow colors |
| `FI-6` | Rhythm: recorded rhythm and device | `case/c-0417/findings/rhythm/recorded/` | Shown | `recorded` | Tie the twin to the real fault | The twelve-trace recording, the device's log of shocks, the match to Loop 1 |
| `FI-7` | Flow: map | `case/c-0419/findings/flow/map/` | Works | `flow` | Show which narrowing matters | Artery tree, flow score pins, the line a score must stay above. Also offered on `c-0417`, where nothing is under the line |
| `FI-8` | Flow: narrowing | `case/c-0419/findings/flow/narrowing/` | Shown | `tube` | Size it | The artery straightened as a glass tube, a cross-section, widths, plaque by kind |
| `FI-9` | Structure: slice and peel | `case/c-0417/findings/structure/slice/` | Works | `slice` | Look inside | Glass cutting plane, layers lifting away, chamber sizes |
| `FI-10` | Structure: measure and notes | `case/c-0417/findings/structure/measure/` | Works | `measure` | Measure and mark | Distances, notes pinned to tissue, saved list |
| `FI-11` | Rhythm: upper chamber | `case/c-0412/findings/rhythm/upper/` | Shown | `upper` | The second kind of rhythm case | Veins, wall thickness, the food pipe's distance |
| `PL-1` | Start the fault | `case/c-0417/plan/start/` | Works | `pacing` | Find the real circuit | The pacing points, the loops found, the match to the recorded rhythm |
| `PL-2` | Draw the treatment | `case/c-0417/plan/draw/` | Works | `lines` | Place the lines | Lines on tissue, length, treatment points, distance to the artery. Pane rows: Loops, Lines, Length, Points |
| `PL-3` | Run it | `case/c-0417/plan/run/` | Works | `run` | Test the plan | The wave sweeping, a progress ring, cancel |
| `PL-4` | Before and after | `case/c-0417/plan/result/` | Works | `split` | Prove it on the twin | Loop on the left, normal beat on the right, three result numbers |
| `PL-5` | Safety check | `case/c-0417/plan/safety/` | Works | `safety` | Show what not to hit | Arteries, nerve, distance rings, the distance rule, clot flag, approach |
| `PL-6` | Flow: try a stent | `case/c-0419/plan/stent/` | Works | `stent` | The stent case | Landing points, stent size, score before and after |
| `PL-7` | Upper chamber: treatment rings | `case/c-0412/plan/rings/` | Shown | `rings` | The second rhythm case | Rings around the veins, strength by wall thickness, research-only extras |
| `HO-1` | Team review | `case/c-0417/handoff/review/` | Shown | `notes` | Agree and sign | Notes pinned to the heart, who signed, what is open |
| `HO-2` | One-page plan | `case/c-0417/handoff/plan/` | Works | `sheet` | The sheet the team reads | Heart view, targets, approach, dangers, key numbers, sign-off |
| `HO-3` | Export | `case/c-0417/handoff/export/` | Works | `sent` | Send to the room's system | System, what is included, file, patient check, sent |
| `HO-4` | Room checklist | `case/c-0417/handoff/room/` | Shown | `rest` | Prepare the team | Plan file, approach, sedation, device settings, expected length |
| `HO-5` | For the patient | `case/c-0417/handoff/patient/` | Shown | `lines` | Show the patient their own heart | Plain words, the heart, the plan in three steps, no numbers |
| `PO-1` | Room view | `case/c-0417/room/` | Shown | `lines` | A large hands-off view for the room wall | The plan, big and flat, readable from across a room |
| `PO-2` | Procedure record | `case/c-0188/record/` | Shown | `after` | Planned against done | Lines planned and delivered, minutes, final test |
| `PO-3` | Follow-up | `case/c-0188/follow-up/` | Shown | `after` | Did it hold | Device checks at 3, 6 and 12 months as beads on a line |
| `SY-1` | Model limits | `case/c-0417/limits/` | Shown | `rest` | Say what the twin cannot know | The day of the scans, the thresholds used, sharpness, glare, "a starting point" |
| `SY-2` | History | `case/c-0417/history/` | Shown | `rest` | Who changed what | Versions of the twin and the plan, by whom, when |
| `SY-3` | Settings and team | `settings/` | Shown | `rest` | Units, limits, roles | Short lists; motion and sound switches |
| `SY-4` | Empty, loading, a failed run | `states/` | Shown | `rest` | The states between | An empty stage, a heart filling in, a stopped run with "Run again". Three states, each also met where it happens |

What each working screen must really do:

- `IN-2`: every card opens. The arc turns by drag, wheel and keys. Picking a case sends its small heart to the stage. A case opens on the screen that fits its status, `cases.list[].opensOn`, with its own name and numbers. A case whose `cases.list[].data` is `card-only` opens that screen in card-only form: the room, the heart in the screen's state, the case's own line from the list, its stage ring, and the sentence with the id `card-only` in `cases.wording`. Anything that would need numbers the config does not hold is absent, never invented.
- `TW-3`: the slices are true cross-sections of the heart model, so the outlines fit the heart that assembles from them. The build can be replayed. It ends on `TW-4`.
- `TW-4`: slices can be stepped through. The outlines are computed from the model. The corrected slices are marked. Signing changes the twin's version line.
- `FI-1` to `FI-4`: the views and layers switch on the heart. A channel picked in the list lights in the tissue. The wave plays, pauses, scrubs and changes speed, and the trace keeps time with it. The speed labels read the tissue under them.
- `PL-1`: the visitor starts the fault from a pacing point or tests them all. The case engine finds the loops.
- `PL-2`: the visitor draws lines on the tissue. Length, points and the distance to the artery update as the line moves.
- `PL-3`: the run is the real computation. The ring shows pacing points tested. Cancel stops it.
- `PL-4`: the divider drags. The result numbers come from the run. A plan that leaves a loop says so, as the first plan in `cases.wren.plans` does.
- `PL-5`: distances are measured in the scene and agree with `cases.wren.safety`.
- `HO-2` and `HO-3`: the sheet is made from the plan as it stands. Export checks the patient's name and case number, sends the card to the room dock, raises "Received by Room 2" in notifications and can save a copy as a file made in the browser.
- `FI-7` and `PL-6`: the tree lifts off, a pin opens its score, the stent's landing points drag and the score after follows the stent chosen.
- `FI-9` and `FI-10`: the plane cuts anywhere and snaps to the standard cuts, layers lift, two touches measure a true distance, a note pins to the tissue and joins the saved list.

Screens are not offered on a case that has no data for them. The control is absent, never dead. Which screens a case offers is `cases.list[].screens`. A screen's address on another case is the address in the table with that case's number in place of the one shown, and every address a case offers is a page file of its own.

## Which scan TW-1 shows

The address in the table is Wren's. `TW-1` on `c-0417` shows Wren's MRI: type, slice count and device glare from `cases.wren.scans`. Coverage is the whole heart. Verdict is usable. The 4 slices marked corrected are a count, `cases.wren.twinReview.toReview`. The builder chooses which 4 in Phase 2, logs the slice numbers, and uses those same numbers on `TW-4`. Wren's MRI has no motion-blur count. Do not borrow Whitlock's.

Whitlock (`C-0421`) offers only `TW-1`, at `case/c-0421/twin/scan/`. That screen shows her CT from `cases.whitlock.scan`: coverage, motion blur on 2 slices, verdict usable. "Build twin" is absent, because her case does not offer `TW-3`. A control with no screen behind it is absent, never dead. Her card day is Tuesday, and `cases.today` is Tuesday: she is today's new scan. She is not a slot later this week.

## The guided case

One button, "Play the case", on `IN-2` and in the site's sixth section. The application walks itself through Tobias Wren's six moments in about `guidedCase.seconds` seconds using the real screens and the real controls, with the pointer moving on its own.

| Step caption | Moments | Screens it passes through |
| --- | --- | --- |
| "Step 1 of 4. Scan in." | 1 | `TW-3`, `TW-4` |
| "Step 2 of 4. See the fault." | 2 | `FI-2`, `FI-3`, `FI-4` |
| "Step 3 of 4. Try the fix." | 3, 4, 5 | `PL-1`, `PL-2`, `PL-3`, `PL-4`, `PL-5` |
| "Step 4 of 4. Hand it over." | 6 | `HO-2`, `HO-3` |

- One plain caption per step, low in the middle, above the bottom line. A thin line shows the four steps. Beside it: "Touch anything to take over".
- Any press, key, wheel or touch hands the application to the visitor on the screen then showing, with the case in that state. The button then reads "Resume".
- It is the spine of the film: the film's case shots use these same steps, re-timed to each shot. They are not the 90 second run played whole. `F-08` (cut, peel, throw) is not in this list. It is authored on its own.
- Step lengths are `guidedCase.steps`.

## Rulings made after the drawings

Where a drawing in `references/drafts/` differs, these win. The exact sentences are also in `cases.wording`.

- The button on the site reads "Open the platform", never "Open planner". A treatment line is called a "treatment line", never an "ablation line".
- Areas are written "cm²" and volumes "mm³".
- Chips sit under the right end of the top line, `layout.chips.max` at most.
- Anything that can be counted is drawn by code from the config, never copied from a drawing.
- The plan's sign-off line reads "Plan v2 signed. M. Okafor. Tue 16:49". The version line reads "Plan v2, Twin v3".
- The model limits screen opens with: "Built from scans taken Friday. The heart may have changed since."
- The foot line is `brand.footLine`: "A design showcase. Every patient and number is invented. Not a medical device."

## Layout guides

The approved pictures are targets for two things only: the tissue (`R4-F`) and the key screen (`K1`). Every other screen is laid out from its newest drawing in `references/drafts/`, whose file name carries the round and the screen's code, for example `Cardiac Platform - Round 6 FI-5 - 1672x941.png`. A drawing guides where things stand and how much there is of each. It is not scored against, and where it breaks a rule in this kit, the kit wins. A screen may look better than its drawing.
