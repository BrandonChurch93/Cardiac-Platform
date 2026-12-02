# Cardiac Platform — Status 008: Two manual cases and the phone decisions

December 2, 2026 · 10:25 AM MT. No decision needed. Two separate visitors worked the same invented case from intake to a local handoff on a test build. They drew different plans; the app tested both but refused to sign or export either one. Only the recorded plan they explicitly chose and signed could be downloaded.

## What actually left the app

MEASURED on `e296b86`, a local candidate, not main or a public site. Each visitor started with an empty browser session, inspected four flagged outlines, made different choices, and worked through 19 route states without reloading. The lead [replayed the two original visit records](https://raw.githubusercontent.com/BrandonChurch93/Cardiac-Platform/cda197ca65f62559e9ccf92c100aec12f35900a2/src/scenes/manual-case-audit/receipt.json) against the actual downloaded bytes. Neither visit made an outside request.

| What the visitor did | Phone · 390 × 844 | Desktop · 1920 × 1080 |
|---|---|---|
| Drew and tested two lines on the fictional flat chart | 16.90 chart mm, 7 points; one loop remained | 9.00 chart mm, 5 points; one loop remained |
| Tried to hand off that sketch | Signing and export both refused | Signing and export both refused |
| Chose the recorded plan instead | One local file, 2,335 bytes | One local file, 2,296 bytes |

The attached files differ for a reason. The phone visitor held outline A before correcting it; the desktop visitor corrected A immediately. Each file preserved its own four outline histories, the recorded twin sign-off and the plan sign-off from that sitting. A wrong surname and a wrong case ID were each tested separately; neither produced a file. The successful files name recorded v2 (two lines, 46 mm, 14 points), not the visitor's sketch.

The lead rebuilt the exact product, reconstructed each sketch from the original taps and field edits, then reran the actual local solver. Its length, point count and remaining loop matched what each visitor saw on screen. The new checker also refused a different product bundle and a repeated copy of the phone visit. This is a software check on an invented chart, not drawing on the 3D heart, a medical finding or a transfer to a hospital.

## What changed on the phones

MEASURED: the [matched before views](https://raw.githubusercontent.com/BrandonChurch93/Cardiac-Platform/4f809a1ae82a04ec2b14b7e7c9b4e9e215b15906/src/scenes/route-audit/phone-action-zone-baselines.md) separate two different faults. The header in the older intake image really did show the page title through it. The combined build had already fixed that: on the 390-wide match, all 8,892 changed pixels were in the header; the clipped button below was unchanged.

On the [first repair candidate](https://raw.githubusercontent.com/BrandonChurch93/Cardiac-Platform/6d0ae6315d7c054f8fee9b747815959ccd6955ae/src/scenes/route-audit/phone-action-zone-2309d29.md), both lines of the chart instruction cleared the guide on both phones. The independent tester edited all four fields on each device size. The intake's main Review button also fitted and worked, but the shorter phone still cut off “Keep proposed outline”; on the taller one, “Hold” crossed the safe bottom. The alternatives were reachable by scrolling. We did not merge a fix that moved the presentation fault from one decision to another.

The last row of the attached phone study shows the [next repair](https://github.com/BrandonChurch93/Cardiac-Platform/commit/169e76d43c35dfa28744f7bcd7f709919f6dbf86): Review stays beside a Keep/hold control, which opens both alternatives together. These two pictures are the builder's original 375-wide captures. Independent touch, keyboard, layout and timed-guide checks on that exact version are required before integration. The broad 184+2 screen checks and 90.08-second guide belong to the [earlier combined build](https://raw.githubusercontent.com/BrandonChurch93/Cardiac-Platform/fc1fbbcf1d44e3cb7fcc46cb7ac01d627ff4ccd4/src/scenes/route-audit/intake-mobile-e296b867.md), not this one.

While packaging at 10:28 AM MT, the lead matched the new production bundle. The independent visitor opened and dismissed the new menu on both sizes and confirmed that real choices reached the outline history. One run did not immediately return keyboard focus after a choice; a repeat did. That uncertainty stays open rather than being called a pass.

## Why the heart has not changed

The top of the tissue study is the approved R4-F reference; the two lower views are the [same rejected experimental surface](https://raw.githubusercontent.com/BrandonChurch93/Cardiac-Platform/27779e08645115994a3113fe9cea57af93310d49/src/world/heart/diagnostics/stromal-volume-result.md) from different angles. In the reference, fine fibres cross irregular fat and the wet highlights break around the vessel. In the experiment the fat reads as waxy rings and the vessel as a thick stripe. Different regions and scales are identified on the plate; no reference pixels were used as a product texture.

The subsequent numerical study is not an improved picture. Its predeclared light tests did not distinguish the proposed material sufficiently from simpler controls, so no image or product change was authorized on that basis. The attached silent two-beat clip remains the latest finished motion study: the same 50 frames at 1280 × 720, with none of the rejected surfaces in it.

Separately, the lead replayed all 12 tests of the [film's case-state adapter](https://raw.githubusercontent.com/BrandonChurch93/Cardiac-Platform/ccbb2893e41acc63e9de7be906e6dd255ffbf571/cut/CASE-STATE.md). Seeking the planned frames forwards, backwards or out of order preserves the difference between a working sketch and the recorded handoff. This advances the film blockout; it does not produce footage or authorize the opening close-up.

## Phase delivery

| Phase | Current state | What you receive |
|---|---|---|
| 0 · Tools and capture | Complete | Approved targets, measured stills, offline device tester and capture baseline |
| 1 · Heart test and rough cut | Active. Six checks verified on main; the phone instruction and native heart close-up still hold the gate | Heart comparisons, motion, screen evidence and the existing silent drawings edit |
| 2 · Working product | Manual route demonstrated locally on phone and desktop; not a phase pass | A case worked by hand, guided case and film blockout |
| 3 · Key workspace | Pending | The moving key screen beside both approved targets |
| 4 · Remaining units | Pending | Finished app and site units, silent film body and portfolio loop |
| 5 · Integration | Pending | The integrated product and low-resolution film on Brandon's track |
| 6 · Review and delivery | Pending | Film and full-size shot stills for review; 4K finals only after approval |

Project: **not scored: comparison sets missing**. No lowest-scoring unit has been established. The visible weakness is the heart surface. A stand-in would cap a score at 4 and a severe fault at 6; those are caps, not awarded scores. No scene is free of stand-ins. Quality clock: 0.00 hours used, 36.00 left, 18.00 reserved for the finished film.

Four stills, two actual demo JSON files and the existing heart clip accompany this report. Two low-resolution views of the rejected tissue were made in its isolated test; no new film clip, final frame sequence, public address or ElevenLabs use. The film still needs Brandon's track and exact opening prompt. If the track has not arrived when all independent work is done, the build stops there. No review or approval is due now.
