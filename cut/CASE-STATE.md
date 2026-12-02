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
