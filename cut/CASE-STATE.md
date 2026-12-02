# Film case-state receipt

Source base `0e159e4`. Prepare once off the UI/render path with `const seek = createFilmCaseStudy()` from `src/film/case-state.ts`; then call `seek(integerFrame)`. This closed fictional chart study accepts no patient input, identifying fields, clock, renderer or outside service. Only F-06 through F-12 have workspace states. F-01 still returns `blocked-macro` and no workspace.

|Frame|Default recorded replay|
|---:|---|
|840 / 1079|Scan starts with four review items. Recorded twin v3 signoff loads only after all four ordinary review actions.|
|1740 / 1800|Baseline begins / its completed result becomes visible: 26 sources, 3 loops, no strokes.|
|1920 / 1980|Working chart starts empty / both actual fixture strokes have been added. Matching recorded coordinates does not make this a signed plan.|
|2040 / 2100|The plan test begins / its completed result becomes visible on the wave-stop landmark: 26 live sources, 0 loops, 2 lines, 46 mm and 14 chart points.|
|2220|Selecting recorded v2 clears the selected working calculation. Baseline and sketch calculations remain identifiable separately. Safety numbers are recorded panel data, not distances measured on the atlas.|
|2355 / 2475|Handoff starts unsigned. After the guarded recorded signoff loads, the last cue displays the historical room receipt, not a local transfer.|

`seek(frame, 'keep-visitor-sketch')` is a comparison lane, not a change to the guide: it retains those identical numerical strokes instead of selecting the recorded plan. It remains unsignable and held at handoff. Neither lane calls the app's sign, receive, identity or download actions; local receipts and transfers are always absent.

The adapter makes two numeric solves during explicit preparation and stores only summaries. Frame seeks read immutable cue checkpoints, never rerun the engine, and return detached copies. A pending result is an editorial hold, not a claim about worker elapsed time. The ordinary app's reducer enforces its original provenance and result-invalidation rules. Real route, cue and guide input tapes provide the schedule and points. Camera/atlas deficiencies remain in each result's missing list; no on-heart interaction, clinical result or product footage was proven.

Verification: `./node_modules/.bin/vitest run src/film/{case-state,timeline}.test.ts --maxWorkers=1` passed 12 tests; scoped TypeScript no-emit passed. Seventeen fixed source/reference hashes matched. Both lanes matched forward, shuffled and reverse seeks over all 2,700 frames. Two independent executions of the shipping worker returned all 26 progress messages each and matched the pre-existing complete-result SHA-256 oracles, including the transferred site-0 field: baseline `b9dc15a798b5a470ddc6c7131620afc5f6dfa006a598e7fd4cd57bb3d426a32c`; two strokes `b8a001d599ebcba91f0181c6846f91ae58256c41ce9df7f67882373d37c130a3`. No frame or movie was generated.
