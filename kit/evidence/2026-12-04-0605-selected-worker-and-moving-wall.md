# Cardiac Platform — Status 134: What the pacing trace can show

December 4, 2026 · 6:05 AM MT · Phase 2, private. Decision needed: none. The demo trace can now use first-arrival times from the simulation worker shipped with the selected app. With both sketch lines, none of the three tested loops returns, but 5,658 chart cells still activate. The film must not show the whole heart falling silent.

## What changed

MEASURED — The lead ran the shipped JavaScript worker and its source side by side for nine requests: four line configurations, each tested across all 26 sites and again with Site 1 mapped, plus one deliberately mismatched request. All 117 corresponding messages matched, including every integer in the four 15,360-cell fields. The all-sites results contain no field. Asking for an unpaced site's field returned an error, not a substitute map.

| Lines in the invented case | Loops remaining across 26 sites | Cells reached from Site 1 | Last first arrival |
|---|---|---:|---:|
| None | 1, 2, 3 | 6,720 | 321.743 ms |
| First only | 3 | 5,673 | 461.975 ms |
| Second only | 2 | 6,678 | 502.278 ms |
| Both | None | 5,658 | 502.278 ms |

MEASURED — A separate checker reproduced all four fields using a different shortest-path calculation and recounted the resulting 204 ten-millisecond bins by layer. With both lines, the marked cell first activates at 108.533 ms and its immediate neighbor is blocked; 1,089 cells elsewhere activate later. A trace of these counts is simulated activity in a synthetic chart, not an ECG or voltage. Film timing must reveal only events its cursor has reached. The chart remains a Phase 2 stand-in: the manager requires actual registration before these results or lines can appear on tissue.

MEASURED — The lead checked the original beat code at two reference poses. At the center of the test patch, the corresponding outer and inner points were 8.080 model mm apart at rest and 7.435 at peak contraction. On the inner triangle, applying the beat after interpolating the point would put it 0.046 mm away from the product's actual triangle. The wall checker also reproduced a moving local patch, not a mapping of the case. The prespecified larger placement still misses Site 1 and parts of both lines. No line length across those gaps has been inferred.

MEASURED IN SOURCE, NOT PICTURED — The Safety shot now mounts the selected heart in the original Plan workspace with its 25° camera. The editor and a separate checker replayed all 135 Safety frames in three seek orders, verifying all 74,734 exterior vertices per frame. The heart left its host on the cut. The checker confirmed there was no extra visible geometry; an intentional in-place change to a borrowed vertex was not detected. The Handoff heart, its card flight and the finished treatment-on-tissue shots are not signed off. No clinical safety geometry was invented from recorded measurements.

## Phase status

| Phase | Standing | Deliverable or open gate |
|---|---|---|
| 0 · Tools and ground proof | Complete | Input locks, calibration stills and recorder evidence |
| 1 · Heart test | 7 of 8 gates | Two-beat study and silent rough cut delivered; native tissue still misses R4-F at 96, 128 and 176 mm. No fourth width |
| 2 · Engine and film blockout | Active, private | Working demo case; timing verified. Connect the trace to the pacing and sketch shots, then verify registration and Handoff |
| 3 · Look sample | Pending | Key workspace compared with R4-F and K1 |
| 4 · Remaining units | Pending | Finished app screens, one long site, film chapters and loop |
| 5 · Whole product | Pending | Integrated visits and whole-film preview on Brandon's track |
| 6 · Finish and delivery | Pending | One pre-final review, approved 4K cuts, review page and portfolio package |

Attached are the [earlier recorded Plan comparison](https://www.perplexity.ai/computer/a/f4b2997f-bb2e-44a0-bc64-b9fc2067ab44), [earlier native Findings arrival at frame 839](https://www.perplexity.ai/computer/a/a0af8067-8e07-4d8c-bc16-c815467305a0), and [unchanged two-beat preview](https://www.perplexity.ai/computer/a/a916fef6-5a2d-4dbf-a88a-d86901ba4fa6). None depicts the new trace, wall check or Safety shot. The separate evidence packet includes the lead's executable checks and full results. No new render, public address or audio spend.

Quality: 0.00 of 36.00 hours used; 36.00 left, including 18.00 reserved for the finished film. Not scored: comparison sets missing; no lowest scene. The stand-in cap is 4 and the severe or unconfirmed cap is 6. Brandon's track, exact prompt and own pre-final approval remain outstanding. Only when all other work is exhausted does the missing track stop this build.
