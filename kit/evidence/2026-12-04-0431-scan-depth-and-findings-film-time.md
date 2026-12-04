# Cardiac Platform — Status 130: The scan draws in depth order and Findings keeps film time

December 4, 2026, 4:31 AM MT. Decision needed: none. The private film build now puts overlapping scan sections in the right depth order at every tested point. Findings also has a repeatable film clock after a genuine demo Play and restore. These are working scene and interface changes, not new footage.

## What changed in the scan

MEASURED · At frame 942, one unobstructed ray through the heart still samples gray 46 on section 142 and gray 44 on section 154. The nearer section, 154, used to draw first. Now the farther section draws first, so it no longer covers the nearer one. At two other positions, sections 140 and 142 require opposite orders. Moving an entire sheet earlier or later could not fix both; the new pass splits the crossing geometry.

Across 240 frames and 382,901 overlapping pairs sampled on a 425-ray grid, **1,196 reversed comparisons fell to zero**. Original face, texture location and gray values were preserved at the sampled hits. The lead also checked the affected rays separately by intersecting the actual 3D triangles. This closes the measured geometry fault on the private successor, not a visual defect across all pixels.

The first correction needed up to 791 draw groups for the scan sheets. The new version submits the sheets in **one indexed pass**, using all 26 original grayscale layers. The whole shot peaks at 53 modeled submissions against a balanced limit of 60; its separate peak of 262,573 triangles is below the balanced limit of 370,000 but above the low-tier limit of 190,000. These are submission counts, not measured GPU calls, frame rate or a native shader result.

## What plays in Findings, and what the phone actually shows

MEASURED · The film uses 60 frames for the recorded scar, 90 for the channel view, then 180 for the Wave workspace. These are editorial cuts between separate prepared app views, not automatic navigation by a doctor. After the ordinary Play/Pause demonstration returns to 212 ms, the film advances without live animation callbacks. Steady, uneven and 120 Hz seed runs produced identical film states; the archived wall-clock seed matches too. At frame 1351 the material reads 387⅓ ms while the interface correctly rounds to 387 ms. No seed means no playback.

The joined sequence supplies the original 3D scene, camera and mesh together with a passive copy of the app interface. Two complete runs, using steady and uneven callbacks for setup, reproduced all 330 frame fingerprints in both seek directions. The original visitor controls were restored. The [private source and replay packet](https://www.perplexity.ai/computer/a/3cc69fe8-fe0b-42b5-8a7a-9050a2452194) contains all six increments, the original inputs and the independent checks; it contains no newly rendered frames.

The field supports local patches, not three measured 3D conduits. Channel 2 has just nine admitted mesh faces in four disconnected pieces. A directly supported Channel 1 crest faces the camera in 29 of the 180 Wave frames; the build does not fill the other 151 with an invented crest.

In the [original FI-9 phone screen](https://www.perplexity.ai/computer/a/711e5057-4cc0-486f-98ff-92de05320a5e), “Slice and peel” shows the whole stand-in heart and two stored demo measurements: main chamber 58 mm, dividing wall 11 mm. The separate film cutaway reuses five existing mesh owners across 270 frames and restores the whole exterior for the last 18. It does not turn the phone record into an interactive peel. Native stencil behavior and the appearance of the cut remain unconfirmed.

## Phase status

| Phase | Standing | What you receive |
|---|---|---|
| 0 · Ground truth | Complete | Locked references and verified capture baseline |
| 1 · Heart test and rough cut | 7 of 8 | Two-beat study and silent rough cut; passing native tissue close-up still missing |
| 2 · Engine and blockout | Advancing privately | Working demo case and film blockout; the new scan, joined Findings sequence and cutaway are not native footage |
| 3 · Look sample | Pending | Key workspace and motion beside R4-F and K1 |
| 4 · Remaining units | Pending | Finished screens, long site, silent film and loop |
| 5 · Whole product | Pending | Integrated visits and preview on Brandon’s music |
| 6 · Finish and delivery | Pending | One pre-final review, approved 4K cuts, review page and portfolio package |

Also attached: [earlier ordinary desktop Wave workspace](https://www.perplexity.ai/computer/a/0661f564-0480-4338-811e-bead6408c787), [last native film frame of arrival in Findings](https://www.perplexity.ai/computer/a/e055cf56-b2f9-4861-96f3-2a92ae0fc972) and [unchanged finished two-beat study](https://www.perplexity.ai/computer/a/ae74b47b-f143-4f6b-b997-24931e7760c8). No new picture of the card-to-Findings flight, the corrected scan, the moving Wave or the cutaway. Zero new renders, visits or ElevenLabs credits.

Next: connect the sorted scan to its existing lit film stage and bind the next pacing shot to the demo app’s actual result without passing a schematic loop off as a measured surface path. Quality remains 0.00 of 36.00 hours used, 36.00 left, 18.00 reserved for the whole film. Not scored: comparison sets missing. No lowest scene established; stand-in cap 4, severe/unconfirmed cap 6. The 96, 128 and 176 mm tissue close-ups still miss R4-F; no fourth width. Public launch and the final remain held. Brandon’s track, exact prompt and own pre-final approval are outstanding. The build stops for the missing track only when everything else is done.
