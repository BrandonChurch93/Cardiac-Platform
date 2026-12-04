# Film case-state receipt

Prepare offline with `const seek = await createFilmCaseStudy(originalAtlasBytes)` from `src/film/case-state.ts`; then call `seek(integerFrame)`. Supply the bytes of the existing `src/world/heart/cardiac-atlas.glb`, not a path, evidence object, reference copy or patient scan. Preparation takes a defensive copy and checks its length (5,080,092 bytes) and SHA-256 before parsing. It does not fetch files, accept identifying fields, touch app storage or create a renderer. Only F-06 through F-12 have workspace states. F-01 still returns `blocked-macro` and no workspace.

## Frozen intake

The original oracle used the reducer from `0e159e4`. Before adapting, the same bytes on `fa5f0a5` hashed to `6eb60a7e9d74e856bf088f95702957423be3e18d43d0c53dbc1a7c8d9577aedc`. With UI `86c5a82bf440f4b1d8f11fc3a1e5e7892e8f6490` staged as a branch-local fixture, the old adapter failed the locked film typecheck at its removed `reviewOne` action. The frozen reducer hashes to `c22cb0364e18f35cf7f5117260e5394c6712471b421d73fedbbe4e84a9f79476`. Both versions can be checked with `git show <revision>:src/app/caseSession.ts | sha256sum`. The film tests pin the current reducer, slicer, flag definitions, app painter and atlas alongside the unchanged configuration, engine, guide and approved-reference inputs.

The indexed synthetic atlas SHA-256 is `923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc`. The film uses the app's slicer across its configured 320 rest-space planes and hashes the actual mesh intersection and offset proposal at each requested slice. These are authored QA examples, not patient findings or historical flag locations. The independent, stdlib-only `python3 src/film/intake-oracle.py` reproduces these receipts from the original indexed triangles without importing the app slicer or producing pixels.

|Flag|Slice and mesh|Segments|Reference ID|Proposal ID|
|---|---|---:|---|---|
|A|97 · LV|89|`4b1f8c99`|`93890971`|
|B|142 · exterior|997|`e9a97f15`|`d65934f5`|
|C|177 · RV|108|`4d640331`|`b0d38521`|
|D|212 · exterior|1,256|`3b051f5d`|`f61e3b4d`|

In the recorded-demo projection only, each ordinary `seen` action precedes its focused `decide(id, 'correct')` by one frame. Counts, next focus, decision history and record eligibility come from the frozen reducer. This is numeric preflight, not a click or an on-screen review: the app has a canvas painter in `TwinIntake.tsx`, but no film painter was bound or witnessed. The result labels the simulated evidence and decisions, reports `filmPaintVerified: false` and `actualReviewActions: 0`, and includes an explicit missing on-screen-witness status. No app signing button is invoked.

## Case and handoff

|Frame|Default recorded replay|
|---:|---|
|840 / 1079|Scan starts with four review items. Recorded twin v3 signoff loads only after all four specific simulated corrections.|
|1740 / 1800|Baseline begins / its completed result becomes visible: 26 sources, 3 loops, no strokes.|
|1920 / 1980|Working chart starts empty / both actual fixture strokes have been added. Matching recorded coordinates does not make this a signed plan.|
|2040 / 2100|The plan test begins / its completed result becomes visible on the wave-stop landmark: 26 live sources, 0 loops, 2 lines, 46 mm and 14 chart points.|
|2220|Selecting recorded v2 clears the selected working calculation. Baseline and sketch calculations remain identifiable separately. Safety numbers are recorded panel data, not distances measured on the atlas.|
|2355 / 2475|Handoff starts unsigned. After the guarded recorded signoff loads, the last cue displays the historical room receipt, not a local transfer.|

`seek(frame, 'keep-visitor-sketch')` forks the rehearsed working copy before the frame-2220 reselection; it does not run a second intake for a visitor. It retains those identical numerical strokes instead of selecting the recorded plan and remains unsigned and held at handoff. Neither lane calls the app's sign, receive, identity or download actions; local receipts and transfers are always absent.

The adapter makes two numeric solves during explicit preparation and stores only summaries. Frame seeks read immutable cue checkpoints, never rerun the engine, and return detached copies. A pending result is an editorial hold, not a claim about worker elapsed time. The ordinary app's reducer enforces its original provenance and result-invalidation rules. Real route, cue and guide input tapes provide the schedule and points. Camera/atlas deficiencies remain in each result's missing list; no on-heart interaction, clinical result or product footage was proven.

Verification: run `npm run typecheck:film` and `./node_modules/.bin/vitest run src/film/{case-state,timeline}.test.ts --maxWorkers=1`. The tests cover missing, truncated, non-byte and same-length tampered inputs, before/after decision checkpoints, and both lanes forward, shuffled and reversed across all 2,700 frames. Two independent executions of the shipping worker check 26 progress messages each and the pre-existing complete-result SHA-256 oracles, including the transferred site-0 field: baseline `b9dc15a798b5a470ddc6c7131620afc5f6dfa006a598e7fd4cd57bb3d426a32c`; two strokes `b8a001d599ebcba91f0181c6846f91ae58256c41ce9df7f67882373d37c130a3`. No frame, movie or audio is generated by this check.

## Phone presentation compatibility witness

MEASURED, offline. The original film suite passed 14/14 on the before tree. On the first phone candidate, 13/14 passed: the only failure was the strict full-file painter SHA. This witness compares the underlying source and behavior before accepting any new bytes. It does not certify atlas visibility, colors, focus, accessibility-tree output or touch geometry.

|Source revision|Full `TwinIntake.tsx` SHA-256|What changed|
|---|---|---|
|`eb60c141bbb09ff1c910f90e297d3c4ec5df2020`|`b071439cfdc316ae68c37189e33de3d19ece8f02010ce1e1889ccb2d00c8e99b`|Before presentation changes; independent seek and payload baseline.|
|`327bc26756fb76785f38867c2d385d8f27221d98`|`21fce3a92f0ba67510f0db12f2a4e2bc2d1082438574bf699124d18ecd5829e1`|Changes phone disclosure placement and handoff pointer contact. Not a new case action.|
|`cb42e8de7f3dd72453b561bfc5a0f8f9367ae416`|`ebc50d56cdaae1cf34480f53cb76b4638545d77a0ee1cecb5ecbe193d337b94c`|Moves the modal description into the dialog; changes header/notes presentation. Numerical compatibility only, not a phone visibility pass.|
|`6bb95bd6cd96046abea969e9e097a576d85ac525`|`4ee9ff3964a39d985258659ebd6c4de1b979fd16ca8de580b093bf786cb83953`|Chooses a dock and scroll delta when shown; restores scroll/focus after dismissal. Only this successor is pinned by the film test.|

Run `node cut/check-intake-wiring.mjs <full Git SHA> ...` from the repository root with these Git objects available. Against the before tree this compares the complete section painter and readiness path, current flag/section binding, correction and both sets of keep/hold buttons, four-correction/sign visibility, dispatcher types, review-history display, and identity-gated manual form/submit body. It rejects in-memory negative controls that remove a seen guard, change a decision, suppress readiness, substitute an identity, or make pointer contact request a submit. No controls are clicked and the app is not mounted.

The test transcript is SHA-256 of UTF-8 `JSON.stringify(seek(frame, lane))` plus a newline for each of frames 0 through 2699, with all fields and no filtering. Measured on the before tree: recorded replay `f52a12e83958ebc77b299a48d44c141315c5f723c23c2cd236b6ef44e4a064e6`; keep visitor sketch `ad88f4b541cb457181d3702b39fc6433d20e5911297638645b02ac8f9ff951fe`. These independent fixed hashes supplement, not replace, each lane's forward, shuffled, and reverse comparisons.

The separate reducer witness uses real original-GLB contours: an unfocused or unseen decision is refused. Hold A, correct B/C/D, then keep A: the reducer reports zero remaining but refuses the recorded twin sign-off. Correcting A preserves its full `hold → keep → correct` history and allows the recorded sign-off. The separately selected recorded plan refuses an unsigned or wrong-identity handoff. With the recorded plan approval and matching fictional identity, its pure in-memory payload is 2,324 UTF-8 bytes, SHA-256 `b29e3cb468c3ad95690594badaaac1c12570404212eacb8bc4e67e4ab8d24ec8`. Receipt remains null; switching to a sketch blocks the payload again. No file is written or transmitted.

The cold HO-3 recorded preset is a separate byte oracle: 1,401 UTF-8 bytes, SHA-256 `a9cd6771f475077b03b956a975b3b0c744481c83ef366e7b234d153818d29fdd`, matching the pre-existing downloaded-file digest in `kit/evidence/blockout-browser-worker-02.md`. This offline proof prepares only the body in memory, not a file.

The film guard rejects whole evidence objects, changed GLB bytes, and an equal-length synthetic byte stream. Two substitutions preserve the exact original GLB SHA but change the slicer result: a 0.25 mm offset of every LV segment (same count), and a fabricated single segment. In both cases preflight stops at flag A before any signed state or film seek is made available.

MEASURED on the docking tree: with the original strict pin, 36/37 scoped checks passed and only the painter SHA failed. After binding the single full-file SHA, the locked film typecheck and all 37 scoped checks passed (18 film; 19 reducer, guide, route and numerical docking). Reproduce with `npm run typecheck:film` and `./node_modules/.bin/vitest run src/film/{case-state,timeline}.test.ts src/app/{caseSession,guideActions,routes,outlineDock}.test.ts --maxWorkers=1`. The two frame transcripts, both handoff bodies, refusal controls and original section/worker oracles are unchanged. This is not a full rendered test-suite or download replay.

Balanced-tier budget rebind: `config/showcase.json` SHA-256 changed from `d639340982e2dc94e14e180a532bb83331e4c3d7d5b0f3375f5969775e14bf94` to `bc7400fe2c978ec2efe559c54fb08d54b6501f6957bec0deea7441a6f3dafcda`. The only changed values are `perf.budgets.balanced.maxTriangles` (190000 → 370000) and `maxTextureMb` (200 → 460). Before rebinding, both frozen 2,700-frame transcripts above matched the new bytes; only the old config pin failed in the case-state suite. No transcript expectation or refusal guard changed. This CPU replay does not validate renderer performance.

Panel-record rebind, December 4, 2026 (3:05 PM MT): `src/copy/record.ts` SHA-256 changed from `b19ef2882fe07b9b133a116bb8cbd38b8a0d38ec6c7fe59f03446ad0d3b0c416` (the bytes left by `a3b15a0`) to `9cbbb28d6e567d7d3e77e509b68ad2c80de701ec765b3779674d198a72645ddf`. Four commits changed the file, in order: `c6c5925` (FI-11 upper-chamber rows, +9 −2), `a4efccd` (PO-2 planned and delivered summaries, +4 −1), `69b5a56` (PL-7 ring count and plan rows, new `recordedRingCount`, +5 −1) and `7431ce3` (PO-3 device checks, +10 −1); 27 lines added and 4 removed in total. They reached main with merge `0966398`, after which only this one pin of the twenty failed. The pin moves because the file is a named input of the film case study (`src/film/case-state.ts` reads `record()` from it) and its bytes changed on purpose; the pin is bound to the bytes at `7431ce3`, which are the bytes on this tree. MEASURED, offline, before rebinding: both frozen 2,700-frame transcripts above were recomputed from the new bytes with a separate loop and are unchanged (recorded replay `f52a12e8…64e6`, keep visitor sketch `ad88f4b5…51fe`, 2,700 frames each); the other ten tests in `src/film/case-state.test.ts` passed with the old literal and all eleven pass with the new one. No transcript expectation, refusal guard or other pin changed. This CPU replay does not show how the four changed panels look and does not validate any rendered frame. `src` is inside the Phase 1 measured-subject pin, so this edit is part of a new measured subject.
