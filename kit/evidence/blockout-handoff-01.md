# First working local handoff

December 2, 2026, 09:02 MT. This checks an invented case in this tab, not a medical system, a real signature, a transmission, or an end-to-end patient workflow. The handoff file is produced by a browser download using local data. Working choices persist while navigating the tab; opening an address directly or reloading starts the recorded preset for that address.

The lead tested the integrated sources with `node src/app/verify-case-handoff.mjs` in Chromium 156.0.8078.48 at the 390 × 844 phone viewport. The run happened during the merge: the harness's parent commit was `50f348f`, while the app and UI source matched `00b3b42756d72c80556bb92968cc2bb2fa37803c` exactly (Git trees `4bade7f4f657982d5336200dd4b1067a3b6d48ea` and `6fe8aa972c2bf5049e1952828930f5bb0916e204`). This run used the actual app and atlas with the local Vite development server; it is not a production-host test.

| Action | Observed |
|---|---|
| Change plan on PL-2, visit PL-4, go back | Selection persisted. Restoring PL-2's initial state and choosing Undo recovered the changed selection. |
| Open handoff after changing plan | The plan was unsigned; the download button was absent. The review link led to HO-1, where the test signed the demo plan in this sitting. |
| Enter wrong name with correct ID; then correct name with wrong ID | Each attempt showed the rejection. Neither created a file or a received notification. |
| Enter the two correct fields | Exactly one real JSON download; SHA-256 `412b2051b6ad8b72cae83d20a9b0125d2ea7fcb207e283f3588a1c1c57f91b76`. The independently produced app-engineer download matched byte for byte. |
| Read the downloaded file | Matched config identity C-0417, destination Room 2, twin v3, plan v2 (two lines, 46 mm and 14 points), demo disclaimer and local-only transfer text. The manual demo signature contained no invented current time. |
| Open notifications and make a cold visit | The simulated receipt appeared in the same tab, the atlas DOM mount remained the same, and a fresh direct visit restored the recorded preset rather than inventing a new receipt. No page errors or off-origin requests were observed. |

The local integration also passed project typecheck, 18 product tests, the production build, all 51 static route-entry checks, and the static hosting preflight. A separate machine subsequently verified this same UI in the production static build at 390 × 844 and 1920 × 1080: both valid files matched the 1,345-byte hash above, with zero files or false receipts in either negative path and no outside requests or browser errors. Five inspected touch controls on the phone were at least 44 × 44 CSS pixels. The lead checked the private machine receipt (SHA-256 `2ce0ace34f427bce5b3483904535d2359146a345c162034624c461ba4deac820`) and viewed the native phone confirmation and desktop plan.

A completed 184-view sweep of earlier source `e787892` is valid for that source only; after this UI change the phase gate correctly asks for new whole-product screen evidence. This slice does not yet test a browser worker on the plan screen, a chart registered to the visible heart, or a full scan-to-handoff run.
