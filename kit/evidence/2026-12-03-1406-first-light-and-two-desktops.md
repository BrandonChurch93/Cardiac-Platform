# Cardiac Platform — Status 087: The first visible heart and two desktop fixes

December 3, 2026 · 2:06 PM MT · Phase 1 active. The new private site showed a lighter heart before the browser requested its full-detail file. It still missed the planned opening: the first site picture had a line but no heart, and the heart went dark under the waveform after it had already appeared. On a separate private application build, the whole heart now fits the 1280 × 800 opening, and the entire plan name fits its closed selector at 1440 × 900. Neither change is installed. No decision is needed from Brandon.

## What actually appeared on the site

MEASURED: one fresh signed-out visit to `/`, with no input, retake or network shaping, at 1280 × 800, DPR 1, default motion, in software Chromium on a separate private host. These are native compositor pictures, not simulated frames, browser paint-event times or a continuous film.

| Native frame | Time from navigation | Visible result | Complete encoded response bodies / Chrome transfer |
|---|---:|---|---|
| 0000 | −6.4 ms | White before the new document began. The original is retained; it is not evidence that the site showed a blank. | Not a site measurement |
| 0001 | 421.8 ms | The real headline, top navigation, action and a straight gold line. No heart; no Demo data pill. | 21 complete, 2,812,877 / 2,820,372 B; none in flight |
| 0002 | 1,255.1 ms | A recognizable, lower-detail tissue heart under the line. The full-detail binary had not been requested. | 21 complete, 2,812,877 / 2,820,372 B. One small code request in flight: exact totals at this instant unknown. |
| 0004 and 0005 | 3,655.0 and 3,921.6 ms | The visible heart dims beneath a drawn waveform. Both binaries have arrived, but download completion does not mean the full detail is on screen. | 23 complete, 4,016,859 / 4,024,962 B |
| 0007 | 4,454.9 ms | First captured heart after full detail was applied; the line is gone. | 23 complete, 4,016,859 / 4,024,962 B |

All 23 decoded response digests match the independently checked 85-file distribution `9850a918…` for private source `ab06c8c`. Fourteen responses used gzip, nine identity. The 2,464,671-byte light model finished at 298.3 ms, before the first site photo. The 1,203,616-byte full-detail model was requested at 1,259.2 ms, after the first photo with a heart. At the five-second observation the browser had received 4,016,859 encoded body bytes, 4,928,528 decoded bytes and 4,024,962 bytes by Chrome’s transfer counter. This is below the strict decimal 5,000,000-byte limit for this one local visit. Other pages and quality levels on this exact build, a public origin and physical-device performance remain UNKNOWN.

The earlier packing-only build showed solid `#141311`, then the detailed heart, with no lighter stage pictured. This time none of the eight post-navigation samples was uniform, but the gaps do not prove that no blank or hitch occurred. The first screenshot is closer to the kit’s named line-alone fallback than its planned line plus light heart. It does not authorize choosing the fallback. The page already has navigation when the line appears, not the top line arriving last in M9.

The lead reconstructed both served binaries and compared all 66 original meshes, 201 position/normal/other attribute and index ranges (5,028,052 bytes), both full fields (8,912,896 channel bytes) and both four-step reduced fields. The original shape and full surface data survive. That does not make two moving frames identical: 67,069 RGB pixels differ between the old and new first detailed frames, all inside x680–994, y193–605. Everything outside that box matches. In the center of the tissue the mean brightness of a fixed 160 × 120 patch goes from 100.5 on frame 0002 to 75.2 on frame 0004, then 100.0 on 0007 (weighted sRGB, not a medical or quality score).

The private stylesheet explicitly targets 55% canvas opacity while the line is present and the light stage is set. The late full-detail download is not the trigger for that dimming. The source also waits for the decorative reveal before applying the detail. The evidence supports rejecting this handoff, not changing the heart or the lighting to compensate. Keep working text/links and input access; keep the visible heart steady as the line exits. The manager gets the pictures before any adoption. No second site visit is implied.

## What the two desktop visits proved

MEASURED: two separate ordinary visits on private spacing-only `6d19ab6`, distribution `e1cd2ec5…`. Each started in Cases, selected C-0417 and ran the baseline and recorded Plan v2 calculations before arriving at the result. Each yielded one natural opening picture at scroll zero, before any input on that screen. The first browser closed before the second began. The originals and independently replayed transcripts agree.

| Size | On arrival | What a real scroll reached |
|---|---|---|
| 1280 × 800 | Both vessel openings and the tip fit. The tissue component extends from y321 to y678; 121 screen rows remain below the tip. Before the fix 385 tissue pixels met the bottom row. The new heart is smaller, not merely shifted up. | Wheel positions 0 → 304 → 579. All 90 words of the result card, including the complete final sentence, and the workflow controls were reached. |
| 1440 × 900 | The full 270-pixel plan label and arrow are separately visible. The final word ends at x1380; the arrow begins at x1404, leaving 23 clear columns. The right page margin is 10.86 px. | Wheel positions 0 → 342 → 462. All 90 words, including the last sentence, and the workflow controls were reached. |

The result cards still extend 324 and 257 px below the initial folds; access by normal scrolling is measured, not single-screen fit. The 1440 rail moved between the brackets of its photo, without a measured overlap. The selector in both originals still reads “Plan v2 — recorded approved version.” These are not pictures of the combined spacing-and-wording fix. A single combined private copy and a real 834 × 1194 visit to the final line are next. No tablet result is claimed here.

## The manager’s 2:04 PM corrections

For the earlier 1920 comparison, the kit checks heart height as a share of the picture: **0.6791 ± 0.05**. With the manager’s tissue mask the lead independently found 720/1080 (0.6667) in Status 082 and 699/1080 (0.6472) in the private whole-card photo. Both meet that size line. The former 12-pixel threshold was a Builder diagnostic, not a kit gate. The top moves from y90 to y109, the sides shift unequally, and the tip moves from y809 to y807. The change is real, but these two natural screenshots do not isolate its cause. Do not shift the heart just to make the boxes match. The whole-card photo also exposes six gold rows of the following control at the bottom of the screen; it needs a spacing review.

Before delivery, a numerical projection of all 25 heartbeat phases reproduced the four silhouette edges and the shorter vessel rim to within 1.3 px on each original using a separate fixed tissue-component mask, unchanged stage and camera, and no fitted translation or scale. The lead reproduced the full table from the model bytes and beat equations. A resting or near-rest phase matches the earlier image; an active phase matches the later image. Different points in the beat are therefore sufficient to explain the apparent change; the original captures did not record exposure phase or actual matrices, so this is not proof of their exact phases. The aligned originals, outline overlay and complete numeric test are in `earlier-1920/` in the archive. Card padding, not the heartbeat, explains the left menu rising by 18 px and the top of the following gold control entering the fold.

The teal rectangle in the earlier 390-wide Findings photo is in the captured browser surface, not painted on by the recorder. The lead confirmed 4,884 teal-dominant pixels at x263–373, y97–140. The stock immediate post-tap capture covers the button’s hit area, and the color agrees with [Chromium’s version-matched mobile tap highlight](https://chromium.googlesource.com/chromium/src/+/refs/tags/156.0.8078.48/third_party/blink/renderer/core/layout/layout_theme_mobile.h). A visitor on a comparable touch browser can see transient feedback; its exact duration on this visit and physical-phone behavior were not measured.

## Phases, clock and delivery

| Phase | State | What Brandon receives |
|---|---|---|
| 0 · Calibration | Complete | Input, capture and delivery checks; full-size calibration still |
| 1 · Heart and rough screens | Active; selected source last at 5/8, retained installation last at 6/8 | Moving-heart comparison, screen flow, hardware-probe result when available, silent rough cut |
| 2 · Working case | Advancing privately, not promoted | Scan-to-handoff case, guided walkthrough and film blockout |
| 3 · Look sample | Pending | Key screen beside R4-F and K1; motion sample |
| 4 · Remaining units | Pending | Working-screen pictures, silent film and loop |
| 5 · Whole product | Pending | Product preview and low-resolution cut on Brandon’s track, subject to publication authority |
| 6 · Review and finish | Pending; no final-render approval | Review cut, approved 4K files and portfolio delivery |

Quality is unscored: comparison sets are missing; lowest scene not established. The quality clock is paused at 0.00 h used, 36.00 h left, including 18.00 h reserved for the finished film. Build work continues. Three natural browser visits on separate operator hosts; no lead-side renderer, no new film render and zero ElevenLabs credits. The two-beat silent MP4 is the unchanged latest finished preview, not a movie of the site transition. No public address or installation. The showcase still needs Brandon’s track, exact prompt text and his own approval for the final render. If everything else finishes first, the build waits for his track.
