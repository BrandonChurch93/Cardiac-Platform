# UI-006: candidate cf4a014

The original clipping is repaired on the two tested phone sizes. The entire Working copy row is visible and tappable after a real identity-checked download, without centering the receipt or swiping. This is a footer finding, not a screen or phase completion.

Product `cf4a014d4e8a75129a09bac41cd06b0087cc62ce`; fully built static bundle `d2a335c2fe7397cd1b6993fac8ec11e34a79dfebaafe88af9a0930c8b4393e6e`. The two approved references passed their manifests before testing. The same chooser-to-handoff history as BASELINES.md produced one 2,335-byte fictional file per visit, SHA-256 `ffb6db8e42b8d92cff01c2dc577f3935774913c58a738030495e37329cb04442`. No second document request or off-origin service. All PNGs and original exports stayed outside this repository.

| Candidate pose | 390×844, safe top20/bottom34 | 375×667, safe top20/bottom34 |
|---|---:|---:|
| Before valid download, untouched success, Status008 centered, at bottom, returned HO-3 | Row y766–810 | Row y589–633 |
| Success: visible / safe text-ink pixels | 631 / 631 | 631 / 631 |
| Success: receipt y | 522.16–653.83 | 358.89–490.56 |
| Scrolling pane offset: untouched / Status008 centered / natural max | 630 / 785 / 813 | 726 / 806 / 920 |

One 44px row has all three hit-test samples inside itself and inside safe bounds. The schema also checks each text range, actual native raster ink and the absence of duplicate rows. At untouched and centered success the receipt, download button, notifications link and recorded-delivery control fit; their sampled centers and edges hit their elements. The centered sketch-refusal row is also intact. The document stayed at scroll zero while normal touch swipes moved the real content pane. A touch opened and closed Working copy; Notifications → Open the handoff restored the same receipt. A separately hit-tested physical tap on Room checklist after swiping opened HO-4, and ordinary Back returned to the existing HO-3 receipt. Returning to HO-3 restarts the content pane at its top, not its former scroll offset.

Retained limits:

- The old e296b86 and 86c5a82 red poses are preserved byte-for-byte in the previous witness revision and measured in BASELINES.md.
- At 375 in the historical centered pose, Room checklist is below the content pane, not initially tappable: its box starts at y587.16, the pane ends at y588; its center misses. At the natural pane bottom the same link fits at y473.16–517.16 and the physical tap navigates. Row visibility is not evidence that every workflow control fits at once.
- 1920×1080 uses the original long desktop page. Untouched success puts its row at y1399.69–1443.69 and the receipt ends at y1188.5; this is not an all-in-one-frame pass. At document scroll446 the receipt and row (y953.69–997.69) fit; the row opens/closes and the real file/route restore worked. Untouched, centered and natural-bottom desktop PNGs are each byte-identical to their 86c5a82 equivalents. The centered PNG is also exactly the historical Status008 wide file, `f6e6830b690b0a4ee12857e7c1c1602e9180e88337a66e1bbc0f24af32f4a41a`.

Run `node src/scenes/manual-case-audit/footer/verify-records.mjs` to validate the retained records. Run the existing witness with `EXPECT_BUNDLE=d2a335c2fe7397cd1b6993fac8ec11e34a79dfebaafe88af9a0930c8b4393e6e CONTROL_DRILL=1` to repeat the native case and extra physical touch drill using the instructions in BASELINES.md.
