# Cardiac Platform — Status 012: One point and three crops

December 2, 2026 · 12:04:59 PM Mountain Time. No decision is needed. The portfolio camera is on main; the new flat-chart point editor is on a separate tested branch, not in the main application. The two do not depend on a new heart surface.

## What changed on the phone

MEASURED · On the current main build, a visitor drew two lines, then tapped the endpoint of the first and tapped its proposed destination. The chart added a third, diagonal line instead of moving the endpoint. Plan study 03 shows the before and after at the same scroll position, with both whole native phone images and enlarged details ([original touch visit](https://github.com/BrandonChurch93/Cardiac-Platform/blob/194ee709d884e4d013e93ca87ca3f80552f6786e/src/scenes/manual-case-audit/point/OLD.md)).

MEASURED · On the candidate in Plan study 04, the visitor explicitly selected that endpoint, dragged it and applied the move. The first line went from vertical to horizontal; the second line stayed put, and no third line appeared. In the fictional calculation, the same two lines went from 13 to 15 mm, with two detected loops before and three after; the keyboard edit then gave 14 mm and three loops. Every run used the same 26 pacing sites. This tests that the edit reached the worker, not a medical effect ([independent touch, keyboard and solver record](https://github.com/BrandonChurch93/Cardiac-Platform/blob/bfaba6afa33fa7319b843aedd465e763d606e523/src/scenes/manual-case-audit/point/CANDIDATE.md)).

Cancel, undo, redo, point removal and a change of screen or plan were tested separately. The third phone image shows another case sitting: the visitor is editing a copy of the recorded plan, with its previous point and pending coordinates both visible. After the edit the copy measured 51 mm; reselecting the original still returned 46 mm. The custom sketch could not be signed or exported. An actual keyboard-focus return can scroll the chart partly out of view; the witness kept those originals separate from its deliberately recentered measurement. These are native Chromium inputs on an emulated 375 × 667 phone, not a physical handset. The chart still does not place points on the 3D heart ([native witness](https://github.com/BrandonChurch93/Cardiac-Platform/blob/bfaba6afa33fa7319b843aedd465e763d606e523/src/scenes/manual-case-audit/point/CANDIDATE.md)).

The candidate is not on main. The lead reproduced its 70-file bundle and passed 37 scoped UI and film tests plus 13 engine tests. The broader four-size screen, timed-guide and signed-file regressions must finish on this exact build. The prior short-phone repairs have not been cleared by transferring an old receipt to this new bundle ([frozen product change](https://github.com/BrandonChurch93/Cardiac-Platform/commit/61943f6fbc7a0291dbccb0312235d06e276afee9)).

## What changed in the portfolio camera

MEASURED · One 250-frame composition, 30 fps and ten resting beats, stays inside its 2:1, 4:3 and square crops. Across 5,250 exposures at three sampling levels, the closest projected heart surface was **98.48 master pixels** from the bottom on frame 64. The attached camera diagram shows the combined projected bounds, not a still of the heart. The first implementation matched at whole frames but not at the start of the shutter exposure. Sampling the card one complete cycle later corrected that mismatch without changing the film sampler or a byte of the shipped application ([production-camera replay](https://github.com/BrandonChurch93/Cardiac-Platform/blob/8729276ca6369076135a3ffaa0ec136df0087a87/kit/evidence/blockout-loop-camera-04.md)).

UNKNOWN · No portfolio frames were rendered. The 45 dB pixel match across the join, tissue appearance, encoding, sound-stream absence and exact match of the screenshot to the first frame have not been measured. The attached two-beat clip is the latest finished heart study, unchanged; it is not the portfolio loop ([camera limits](https://github.com/BrandonChurch93/Cardiac-Platform/blob/8729276ca6369076135a3ffaa0ec136df0087a87/kit/evidence/blockout-loop-camera-04.md)).

## Phase delivery

| Phase | Current state | What you receive |
|---|---|---|
| 0 · Tools and capture | Complete | Capture baseline and offline device tester |
| 1 · Heart test and rough cut | Seven of eight checks verified on main. Only the native 80 mm tissue close-up is held. | Native heart comparisons and latest movement study |
| 2 · Engine and working screens | Advancing locally. Camera source integrated; point editing remains under regression on its branch. | Manual case, guided walkthrough, working-screen comparisons and film blockout |
| 3 · Look sample | Pending | Key screen beside the two approved references, with a clip |
| 4 · Remaining units | Pending | Unit screenshots, silent film body and actual portfolio loop |
| 5 · Whole product and freeze | Pending | Whole-product walkthrough and low-resolution film on Brandon’s track |
| 6 · Review and finish | Pending; no approval given | Whole-film review on his track before any 4K final, then approved deliverables |

The carried heart faults are angular fat, repeated muscle marks and a branch that cannot be followed across its bed. The full workspace match to K1 remains unproven; the rejected surface experiment stays out ([fault register](https://github.com/BrandonChurch93/Cardiac-Platform/blob/8729276ca6369076135a3ffaa0ec136df0087a87/kit/FAULTS.md)). Project: not scored — comparison sets missing. No lowest unit is established. A stand-in would cap a score at 4 and a severe fault at 6; neither is an awarded score. Quality time: 0.00 hours used, 36.00 left, 18.00 reserved for the finished film.

Attached: Plan studies 03, 04 and 05; Camera study 01; the unchanged 50-frame heart study; and this report. No public page, new footage, final render or ElevenLabs spend. The film needs Brandon’s track and exact opening prompt. If the track has not arrived once independent work is finished, the build stops there, not complete.
