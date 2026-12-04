# Cardiac Platform — Status 148: Recording resumes in Cases

December 4, 2026 · 11:27 AM Mountain Time · Phase 2, private build. Decision needed from Brandon: none.

The [new Cases preview](https://www.perplexity.ai/computer/a/9824d41b-2dc8-45e2-8a7b-39af2e05f425) plays frames 660–674 as recorded: half a second of the beating heart above five demo case cards. The first new production picture after the stop was [frame 661](https://www.perplexity.ai/computer/a/c3b0dd06-b7d4-4912-85e4-848b8d53ae22), confirmed **by 11:23:21 AM MT**. Frame 660 came from its existing original, not another shutter. [Frame 674](https://www.perplexity.ai/computer/a/e04196bd-8a4e-49c2-94ec-2c21e4c7633a) is the end of the segment. This is a directory view: no card was selected, the bottoms of the descriptions are clipped, and the site-to-card transition is not present.

## What plays and what does not

MEASURED on the lead: all 15 frames of the new clip match the original recording’s decoded pictures, frame positions and times. The attached MP4 copies the original video stream, without re-encoding. The three separately recorded calibration pictures at 635, 636 and 637 also matched the earlier native inputs pixel for pixel; none counts as new footage.

In the [new 2.40-second gallery shot, 720–791](https://www.perplexity.ai/computer/a/ac842070-095b-428a-af97-1acc33d89e3e), the heart grows larger over the card row. At [frame 791](https://www.perplexity.ai/computer/a/655c9d27-e4d8-4387-9f2a-e6a2c0cb4016) its dark rectangular backdrop is visible; the heart still has not landed inside a card. The lead matched all 72 decoded pictures to the [three original segments and their ledgers](https://www.perplexity.ai/computer/a/6aea3511-cce8-40f6-a124-36553c103fd2). Combined with the Cases restart, that adds 87 frames since Status 147.

At the 11:27:12 AM MT evidence cutoff, **632 of 2,700 frames were in verified video**: five disjoint stretches, 36 original segments, 2,762,093 encoded bytes. The recorder reported 698 accepted; 66 were stills not yet in verified video (300–313, 534–539, 585–592, 640–650, 675–687, 699–706 and 792–797). The 2,068 positions outside verified video include those 66. Neither an accepted still nor a calibration picture is counted a second time.

The [opening, 0–299](https://www.perplexity.ai/computer/a/07427f24-f19a-475c-8589-ac684e5afadb), [site, 320–533](https://www.perplexity.ai/computer/a/c67c87cb-0f30-49cf-9536-b9a3bd2e9fcc), and [earlier Cases, 609–639](https://www.perplexity.ai/computer/a/a23ba12c-755a-491b-9fd3-694ebba3e371) remain separate. The opening is still the longest uninterrupted run from the start: **10.00 seconds**. As an additional custody check, the lead decoded all 32 earlier original video files and matched all 545 frame hashes and sample positions. For 27 of those files, the native videos and transferred hash maps survive; the verbatim per-unit JSON was not found off the recorder. That is a difference in documentation, not 27 lost video files.

## Recording limits and the next milestone

The manager authorized one recorder with a transport that retains every consolidated copy and its parts. No temporary copy was removed or repurposed, including 660. The original, unchanged refusal is recorded exactly:

> Manually deleting frame 660's transport copy and parts in the live serial store has no visible evidence that 660 was durably committed and verified, which the authorization required. It also looks like a manual workaround of the driver's cleanup, which the user said never to retry or bypass if refused.

Later, the camera-plan check refused two new shots before the shutter: 688 (442.5807694493672 vs 442.58076944936727) and 707 (401.32929019218534 vs 401.3292901921854). The accepted prefixes 675–687 and 699–706 stayed intact; 688–698 and 707–719 were not recorded. These are native validation failures, not new platform deletion refusals. The recorder moved on to the next independent unit, without relaxing the check or patching the camera. The earlier intervals 300–319, 534–584, 585–608 and 640–659 still need recovery. All ordinary recoveries are later, separately numbered and limited to three attempts; a platform refusal is not retried. No picture is duplicated to fill a gap.

The recorder measured **3,487,207,424 bytes free at 11:27:12 AM MT**. The disk floor is 3,000,000,000, but the per-shutter safety check requires 3,315,886,528 before it can expose a frame: a maximum 119,832,576 for this unit’s retained transfers, 195,800,000 for other peaks and 253,952 allowance. That leaves **171,320,896 bytes**, not 487 MB, for further progress between checks. All retained film transfers already occupy 27,074,560 physical bytes; the separate calibration occupies 761,856.

Since the restart, 113 new frames were accepted in about four minutes (about 29/min), with 87 frames sealed, including the adopted 660. The next testable milestone from the cutoff was the rest of the gallery through 839; the operator reported that stretch sealed by 11:28:44, after the cutoff, and reported a pre-shutter refusal at 847. Neither post-cutoff result is counted above. The next storage check is halfway through the remaining 171 MB of headroom, about 350 more accepted frames at this mix, or sooner if the per-shutter guard trips.

At the recent ~234,000 physical bytes per retained frame plus ~4,370 encoded bytes, the headroom would buy roughly **718 further accepted frames** before other costs: about 24–25 minutes at the short observed pace, not a fixed last frame or finish time. At the heavier frame-660 allocation it buys about 663. The 1,902 forward positions after 797 alone would need roughly 453 MB at the recent mix, about 282 MB more than is safely available, before pickups or other overhead. A gap-free 90-second target would require sufficient storage and verified pickups; the earlier **6:50 PM MT** target depended on resuming by 11:15 and is withdrawn. No automatic transfer cleanup, weakened guard, parallel recorder or final render is being proposed.

The [private evidence archive](https://www.perplexity.ai/computer/a/33245549-41fd-4f15-97d7-51e4262de4d1) includes the original Cases video and full ledger, four new native PNGs, all 32 previous original segments, and the two new refusal records. For the later assembly, the lead reproduced 21 tests of frame ownership, time, missing or duplicate positions, and both sides of pickup joins. The separate future-camera page and the frozen primary page both compiled from the full source closure without execution. Both still have the same three React declaration errors in the whole-page type check. Neither the fix nor a new renderer entered this recording.

## Phase standing

| Phase | Standing | What Brandon receives |
|---|---|---|
| 0 · Tools | Complete | Input verification and capture calibration |
| 1 · Heart test | 7 of 8 gates | Two-beat study delivered; macro tissue still misses R4-F |
| 2 · Engine and film blockout | Active, private | Working demo case; four required native stills delivered; silent film in separate pieces |
| 3 · Look sample | Pending | Key workspace and motion compared with R4-F and K1 |
| 4 · Remaining units | Pending | Finished screens, long site, silent film and portfolio loop |
| 5 · Whole product | Pending | Integrated product and film on Brandon’s track |
| 6 · Finish and delivery | Pending | One pre-final review, approved 4K cuts, review page and portfolio package |

At the 11:27:14.660 AM MT lead tick: **0.00 of 36.00 quality hours used**, 36.00 left, including 18.00 reserved for finishing. No project score or lowest scene yet: the judged comparisons do not exist. A stand-in caps a unit at 4; severe or unconfirmed work at 6. The 96, 128 and 176 mm macro tests missed; no fourth test was opened. K1’s workspace look remains unapproved. Both approved image hashes passed.

One recorder, no new public address under addendum 002, zero ElevenLabs credits, no final render. The build still needs Brandon’s music, his exact prompt for the With Prompt cut and his own pre-final word. If the track has not arrived when all independent work is finished, the build stops there.

