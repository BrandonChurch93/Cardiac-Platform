# Cardiac Platform — Status 129: Findings plays and two scan layers draw out of order

December 4, 2026, 4:14 AM MT. Decision needed: none. The private Findings study now uses the simulated application’s own Play and Pause controls, and the private scan uses the ordinary application’s grayscale data on all 26 sections. Testing the scan also caught a visible-order risk where two transparent sections pass one another. These are geometry and application-state results; there is no new rendered frame.

## What plays in Findings

MEASURED · One deliberate Play advances both the schematic trace’s cursor and the time sampled by the heart material. In the 180-frame test at a controlled 60 callbacks per second, the application supplied 359 callbacks, the cursor visited 180 different positions, wrapped twice, and one Pause plus a normal range restore returned the controls and material to their starting 212 ms. The case record, browser history and trace drawing did not change. Seeking an unplayed frame never starts playback.

A directly supported Channel 1 wave crest faces the camera in 29 sampled frames, on 22 different model faces. On the other 151 no qualifying crest was found; the build did not invent one. Nothing here proves that a viewer could see the crest, a continuous channel path, or a clinical result. The ordinary and private programs were rebuilt in memory; the eight controlled playback, interruption and timeout results exactly matched their original receipts.

The distinction between app playback and film timing matters. The lead independently reconstructed the cursor from the original application callbacks in two full runs: the replay with fixed 60 Hz callbacks and an earlier real-time simulated-browser run. Both wrapped at film frames 1305 and 1405, but the displayed millisecond differed on **162 of 180 frames**. The largest cursor difference was 4.002 ms at frame 1351. This is not a hardware refresh measurement. The film needs a fixed clock; a free-running demonstration is not its render clock.

## Where the scan overlap fails

MEASURED · All 26 grayscale buffers matched the ordinary synthetic scan byte for byte. The textures are mapped the same way from either physical side of each section. Even the selected grayscale section tests against the front of the heart; only the separate colored outline can show through. On the locked section, 58 of 81 sampled rays met opaque tissue first at each of three tested frames. The other 23 samples were merely eligible to be seen.

During assembly the order between transparent sections is not always right. The lead checked 425 camera rays at each of seven frames. At 942 there were 2,081 pairwise comparisons along overlapping rays. Of those, 171 were in reverse depth order; 105 were not hidden by nearer opaque tissue, and on 30 of those both sections contained different, nonbackground gray. For example, at preview coordinate (376.19, 267.53), section 154 is 5.45 mm nearer than section 142 but would be drawn first. The farther gray would then blend over the nearer one. At frame 851 there were 74 inversions, but all involved identical background gray in these samples. These are sampled layer comparisons, not a count of defective pixels or proof of visible flicker.

The [source and verification packet](https://www.perplexity.ai/computer/a/44cecc9e-852c-4b0d-b4c2-bdb36bdf4da4) preserves both source increments, the unmodified receipts, the failing coordinates and the repeatable Findings checks. The ordinary 91-module build fingerprint is unchanged. The retained scan suite is still 33/34, failing on the same inherited copy fingerprint; the new scan source and compiled probes pass. The builder is correcting layer order without moving the camera, recoloring the images or hiding a section.

## Phase status

| Phase | Standing | Deliverable |
|---|---|---|
| 0 · Ground truth | Complete | Locked references and verified capture baseline |
| 1 · Heart test and rough cut | 7 of 8 | Two-beat study and silent rough cut; passing native tissue close-up still missing |
| 2 · Engine and blockout | Advancing privately | Working simulated case, scan sections and reversible Findings demonstration |
| 3 · Look sample | Pending | Key workspace and motion beside R4-F and K1 |
| 4 · Remaining units | Pending | Finished screens, long site, silent film body and loop |
| 5 · Whole product | Pending | Integrated visits and preview cut on Brandon’s music |
| 6 · Finish and delivery | Pending | One pre-final review, approved 4K cuts, review page and portfolio package |

Attached for context: [ordinary phone scan review](https://www.perplexity.ai/computer/a/2de3555e-5dc8-4b79-b035-43516f8f8843), [ordinary desktop Wave workspace](https://www.perplexity.ai/computer/a/9b803bd5-56b4-4b04-9b7f-9657d6beeb88), [last native film frame of arrival in Findings](https://www.perplexity.ai/computer/a/384e00a2-99f4-47c1-92a6-6208c1023a30) and [latest finished two-beat MP4](https://www.perplexity.ai/computer/a/f9fe33dc-7d52-455f-9ebd-00e514bb8866). These are earlier captures; none is a picture of the new grayscale assembly or moving K1. The card-to-room flight remains unpictured. Zero new renders, native visits or ElevenLabs credits.

Quality: 0.00 of 36.00 hours used, 36.00 left, 18.00 reserved for the whole film. Not scored: comparison sets missing. No lowest scene established; stand-in cap 4, severe/unconfirmed cap 6. The close-up at 96, 128 and 176 mm still misses the approved tissue; no fourth width. Public launch and the final remain held. Brandon’s track, exact prompt and own pre-final word are outstanding. The build stops for the missing track only when everything else is done.
