# Cardiac Platform — Status 013: The phone chart and the first tap

December 2, 2026 · 12:28:23 PM Mountain Time. No decision is needed. The three layout faults the manager marked are fixed in the tested phone views on a separate branch. The editor is **not on main**: opening a sketch can still display a browser warning before the visitor has tried to add a line.

## What the pictures show

- **Plan study 06 · The complete phone sketch.** Two entire 375 × 667 browser frames after the same point move, at native size. The earlier picture cuts the chart instruction and the test action. The revision shows the whole instruction under the patient header and the full “Test this sketch” button inside the safe area. Neither phone picture was reframed or retouched.
- **Plan study 07 · Four aligned fields.** The 390 × 844 phone shows 11, 12, 13 and 14 entered in keyboard order, with focus still on End v. All four fields are 44 pixels tall. The visible digit rows match across all four fields: rows 399–410 here and 364–375 at the short size. The 44-pixel test button ends 5.5 pixels above the safe bottom on both phones.
- **Plan study 08 · Previewing a point.** On the short phone, a visitor selected the second point of line 2 in a copy of the demo plan. The saved position is (64, 35) mm; the pending position is (64, 40) mm. Running the fictional case without applying the move still gave 46 mm. Applying the move before testing gave 51 mm. The sketch is a flat chart, not an edit to the 3D heart.
- **Plan study 09 · The premature field warning.** A separate first-touch visit caught “Please fill out this field” over the drawing instructions immediately after “Make an editable sketch,” before the visitor typed a coordinate or pressed Add. The short-phone frame is unaltered. The same warning is fainter but visible in the taller-phone frame. Passing a later editing state does not clear this failure.

The [historical phone record](https://github.com/BrandonChurch93/Cardiac-Platform/blob/e918336e15acd20bdb611cb4a80839eef9361540/src/scenes/manual-case-audit/chart-fit/NEGATIVE.md) and [independent ten-visit comparison](https://github.com/BrandonChurch93/Cardiac-Platform/blob/4016f5316fd6d0baae097e1fd42b59cd69539423/src/scenes/manual-case-audit/chart-fit/POSITIVE.md) use separate product revisions. On the [revised source](https://github.com/BrandonChurch93/Cardiac-Platform/commit/ecb81c4f5d29b990511d409eb3e17b521eb1ab75), the lead rebuilt the same 70-file bundle, passed 58 unit tests, 13 engine tests and the application typecheck, verified all 12 builder frames, and matched the independent originals for the ten scored visits. The separate first-entry failure remains in [the fault register](../FAULTS.md). These are native Chromium mobile-emulation interactions, not tests on physical handsets or with an operating-system keyboard.

The next fix must remove the unsolicited warning on first touch **without** removing useful validation when somebody actually submits an empty line. The unchanged and changed plan summaries both return keyboard focus to a visible, working Open chart button. A changed summary is shorter and can clamp the document scroll; that is not proof of an exact scroll return. Broader route, guided-case and handoff evidence belongs to the revision that produced it; it does not transfer to the next fix.

## Phase delivery

| Phase | State | What you receive |
|---|---|---|
| 0 · Tools and capture | Complete | Capture baseline and offline device tester |
| 1 · Heart test and rough cut | Seven of eight checks on main; the native 80 mm tissue close-up is still held | Native heart comparisons and the latest motion study |
| 2 · Engine and working screens | Advancing privately; phone chart remains off main | A working demo case, guided walkthrough, screen comparisons and film blockout |
| 3 · Look sample | Pending | Key screen beside the approved heart and workspace, plus a clip |
| 4 · Remaining units | Pending | Unit screenshots, silent film body and actual portfolio loop |
| 5 · Whole product and freeze | Pending | Whole-product walkthrough and low-resolution film on Brandon’s track |
| 6 · Review and finish | Pending; no approval given | Whole-film review on his track before any 4K final, then approved deliverables |

No score: comparison sets are missing, and no lowest unit is established. A stand-in would cap a score at 4 and a severe fault at 6; neither is an awarded score. Quality time: 0.00 hours used, 36.00 left, 18.00 reserved for the finished film. The unresolved 80 mm tissue detail and the full workspace match to K1 have not been improved by this phone work.

Attached: four phone studies, the unchanged 50-frame heart study, and this phase report. No new footage, public page, final render or ElevenLabs spend. The rejected heart experiment stays out. The exact opening prompt and Brandon’s track are still missing; if the track has not arrived when independent work is exhausted, the build stops there, not complete.
