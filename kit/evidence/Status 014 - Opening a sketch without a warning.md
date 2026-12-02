# Cardiac Platform — Status 014: Opening a sketch without a warning

December 2, 2026 · 12:52:42 PM Mountain Time. No decision is needed. The corrected point editor is [on main](https://github.com/BrandonChurch93/Cardiac-Platform/commit/b57b01e5c1004c51cd2287096634038bef33c9e4). Opening a sketch no longer tells the visitor to fill out an empty field. Pressing Add with an incomplete line still does.

## What changed on the phone

| Attached study | What to look for |
|---|---|
| Plan study 10 · Opening the sketch | Two whole 375 × 667 browser frames, ten seconds after the same tap. On the left, the old warning hides the instruction. On the right, the entire instruction and “Test this sketch” stay visible. No coordinates were entered and Add was not pressed. |
| Plan study 11 · Deliberate empty submission | On the corrected short phone, the visitor actually pressed Add with no coordinates. The browser now shows “Please fill out this field” at the first missing value. The fix did not hide genuine errors. |
| Plan study 12 · Keyboard entry | Pressing Enter to open the sketch on the taller phone puts the caret in Start u. All four fields line up, the helper is clear, and no warning covers it. |
| Plan study 13 · The applied point move | The short, light line at the upper left is part of the visitor’s editable copy. After Apply, the chart confirms “Point moved in the sketch.” The two recorded lines are untouched. This edits the flat sketch, not the 3D heart. |

MEASURED: Two phone sizes, opened once by touch and once by Enter, gave four independent ten-second visits. Across 48 images all 73 non-space instruction characters remained visible; no invalid or submit event fired. An intentional empty Add still flagged four fields, and a value above the allowed range flagged one. A valid Add and applied move succeeded. An independent touch/Enter check also exercised Continue; the first attempt at that check used a stale locator and was retained as a failed test setup, not counted as a pass. These are native Chromium mobile-emulation interactions, not physical handset or operating-system keyboard results. See the [independent route and first-entry record](https://github.com/BrandonChurch93/Cardiac-Platform/blob/3e2d34d4209e512765504c7d20269d3fef5f6fb5/src/scenes/route-audit/first-copy-87ae0ac.md).

MEASURED: The merged app produced the same 70 files as the independently tested build. Its typecheck, 63 app tests and 13 engine tests passed. The full check covered 184 standard views plus two phone findings checks, the earlier intake and Download repairs, and four guarded local file handoffs. Each handoff produced no file on the three incomplete attempts and exactly one identical 2,335-byte demo file after the required confirmations. The guided case ran for 90.160 seconds of active time across 12 routes, completed both study workers and restored the starting case. The [layout study](https://github.com/BrandonChurch93/Cardiac-Platform/blob/41d77aee5d4df14be797e0447e0b3d3705cd503e/src/scenes/manual-case-audit/chart-fit/FIT-87.md), [handoff record](https://github.com/BrandonChurch93/Cardiac-Platform/blob/7fae42f902b698e261c11dc4a73741a4963e50d9/src/scenes/manual-case-audit/chart-fit/SIGNED-87.md) and [lead replay record](https://github.com/BrandonChurch93/Cardiac-Platform/blob/b57b01e5c1004c51cd2287096634038bef33c9e4/kit/evidence/first-copy-native-87ae0ac.md) distinguish those separate tests. One accessibility finding remains: dismissing Demo data can leave keyboard focus on the page body rather than its opener.

## Phase delivery

| Phase | Current position | What you receive |
|---|---|---|
| 0 · Tools and capture | Complete | Capture baseline and offline device tester |
| 1 · Heart test and rough cut | Seven of eight checks verified on the merged editor. The native 80 mm heart close-up is the sole hold. | Heart comparisons and the latest two-beat motion study |
| 2 · Engine and working screens | Advancing privately. The flat point editor is in the app; the film clock is separately tested, not a rendered shot. | Working invented case, guided walkthrough, screen studies and film blockout |
| 3 · Look sample | Pending | Key workspace beside the two approved pictures, plus a clip |
| 4 · Remaining units | Pending | Unit screenshots, silent film body and actual portfolio loop |
| 5 · Whole product and freeze | Pending | Product walkthrough and low-resolution film on Brandon’s track |
| 6 · Review and finish | Pending; approval has not been given | Whole-film review on his track and a full-size still per shot before any 4K final |

Quality clock: **0.00 hours used, 36.00 left, 18.00 reserved for the finished film**. No scene is free of stand-ins. The comparison sets are missing: there is no project score or lowest scene. A stand-in caps a future score at 4 and a severe fault at 6; neither is an awarded score. The full workspace match to K1 is unproven, the rejected heart surface is out, and the 80 mm heart detail is not approved.

The attached two-beat clip is the unchanged latest finished preview: 50 frames at 1280 × 720, not footage of the new editor. The next film task is to connect its tested clock to a private capture entry that refuses unready shots. No new film render, public page or ElevenLabs spend. Brandon’s track and exact opening prompt are still missing; if the track has not arrived when all independent work is exhausted, the build stops there rather than being marked complete.
