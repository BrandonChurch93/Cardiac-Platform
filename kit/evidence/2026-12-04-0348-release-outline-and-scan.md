# Cardiac Platform — Status 127: The heart outline at release and the first scan slice

December 4, 2026, 3:48 AM MT. Decision needed: none. The model puts the heart’s edge in the right place in both original browser pictures, but matching an outline does not make the lighting match or show the heart flying. The private site-to-Cases handoff and the first scan controls are now independently replayable.

## What matches the pictures

MEASURED · In the [original case card at frame 720](https://www.perplexity.ai/computer/a/0f30664e-fa80-4afb-9e1a-87c18ac6fe3a) and the [original Findings room at 839](https://www.perplexity.ai/computer/a/40ab8fcb-32d5-4f51-9821-40cffbbf5ee5), the lead checked the outer left and right contour at eleven preset heights per heart. The comparison used the original transparent browser buffers and the posed mesh, not a crop enlarged to fit. Across those 44 edges the largest discrepancy was 0.095 CSS px for the card and 0.239 CSS px for Findings (rounded up). No intermediate frame was drawn.

MEASURED · The [private source and independent replay](https://www.perplexity.ai/computer/a/38ad1b56-879a-4ef0-bb12-fee2a624f241) reproduces all 120 calculated frames. On the default grid the outermost tissue first crosses the card’s 38 px radius between 724 (37.75 px) and 725 (40.15 px). The two release poses project to effectively the same screen coordinates, but their depth ranges differ. At three sampled surface locations the largest uncorrected normal-component difference was 0.00932; a private adjustment to the relief units reduces this to about 1.3 × 10⁻¹² in the calculation. It has not been shaded or judged. The modeled tissue ends 35.92 CSS px above the bottom of the real heart viewport. That edge is not a floor. No visible landing, hit sync or clinical claim.

## What works in the application

MEASURED · The last site chapter and the original “Open the platform” link now share one mounted app with the case directory in a simulated browser environment. One deliberate link activation produces one Cases history entry; normal history Back returns to “Hand it over.” No patient is selected. All 91 directory states match the earlier private build; ten interruption and return checks match, including cancellation during loading. At the end of the site chapter the heart host is empty: this is not proof of an uninterrupted painted heart. Once the directory owns its surface, the newer hold retains the same mesh, camera, canvas and 210 app elements through frame 720. All 47 frame records match forward and backward; eight additional withdrawal checks match. No graphics context was opened.

MEASURED · In a separate start on Tobias Vellquern’s simulated scan workspace, an explicit “Open recorded review” action opens flagged slice 97. The real app requests an amber proposed outline and a mint reference outline, 89 segments each. All 178 corresponding points are exactly four canvas units apart horizontally and equal vertically. Both → reference → proposal → grayscale → both restores the original drawing commands; Undo restores the original slice-212 grayscale buffer. Frame seeking makes no decision, signs nothing and writes no history. The outlines were checked as drawing commands, not composited pixels. The scoped regression result is **32/33**, not all green: the one failing historical copy fingerprint also fails on the unchanged parent. The source checks did not change that baseline or the ordinary install.

## Phase status

| Phase | Standing | Deliverable |
|---|---|---|
| 0 · Ground truth | Complete | Locked references and verified capture baseline |
| 1 · Heart test and rough cut | 7 of 8 | Two-beat study and silent rough cut; passing native tissue close-up still missing |
| 2 · Engine and blockout | Advancing privately | Working simulated case, film handoffs and first scan controls |
| 3 · Look sample | Pending | Key workspace and motion beside R4-F and K1 |
| 4 · Remaining units | Pending | Finished screens, one-page site, silent film body and loop |
| 5 · Whole product | Pending | Integrated visits and preview cut on Brandon’s track |
| 6 · Finish and delivery | Pending | One pre-final review, approved 4K cuts, review page and portfolio package |

Next: assemble the scan sections into the heart and test the K1 Findings shot against the actual simulated case. Neither task needs another native sitting or makes a live review decision. The [attached two-beat study](https://www.perplexity.ai/computer/a/cee8b7e3-c7e7-4aa2-9b2c-82458aa42d0f) remains the latest finished MP4, not footage of the handoff.

Quality: 0.00 of 36.00 hours used; 36.00 left, 18.00 reserved for the whole film. Not scored: comparison sets missing. No lowest-scoring scene is established; stand-in cap 4, severe/unconfirmed cap 6. The native R4-F close-ups at 96, 128 and 176 mm still fail; no fourth width. No new render or native visit, zero ElevenLabs credits, no public address and no final. Brandon’s track, exact prompt and own pre-final word remain outstanding; there is still independent work to do.
