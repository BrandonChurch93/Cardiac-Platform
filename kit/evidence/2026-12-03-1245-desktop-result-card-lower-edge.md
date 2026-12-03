# Cardiac Platform — Status 083: The missing bottom edge of the desktop result card

December 3, 2026 · 12:45 PM MT. Phase 1 is active. No decision is needed on this change. The full heart and all ten recorded and calculated values are visible in the existing desktop comparison; the rounded bottom of the Result card is not. A private layout fix has passed its source checks, not its visual check.

## What the two pictures show

MEASURED · The full picture is the same unscrolled 1920 × 1080 opening reached from Cases in [Status 082](2026-12-03-1218-comparison-from-cases.md). The new exhibit contains an untouched 444 × 280 crop of that original, starting at x1424, y800. The last calculated value, “14”, ends at y992. The closing sentence ends at y1051. Both sides of the card continue to y1079, the last row of the picture, with no bottom border between them. The rounded edge of the card cannot be located below the frame from a photograph that stops at y1079.

## What changed in the private build

MEASURED · The single shipped change on `9a876ec` is to the vertical padding of this completed comparison card at widths of at least 1800 pixels, outside the guided walkthrough: **30 → 12 CSS pixels** at both top and bottom in the tested desktop layout. It does not change font sizes, horizontal padding, the selector, the four recorded pairs, the six calculated pairs, the final sentence, or the heart. The lead reproduced the parent’s failing fit check, the candidate’s passing source check, both existing layout tests, both type checks and the complete production build. Another clean build agreed on all 70 files. The private output is 7,894,865 bytes, fingerprint `21de149831b5779780138b54000f90f960a2697f05ecfb8d76ecbda0e2ccdb5b`.

ESTIMATE, NOT A NATIVE RESULT · Using the original text boxes, line heights and border widths, the change would leave **27.2 pixels** below the card at 1920 × 1080. One additional line of closing text would leave about 4 pixels; two would not fit. No browser has photographed the changed card. “Whole card visible” remains open until the native picture shows both lower corners, the continuous bottom stroke, the complete closing sentence, all values, and the unchanged whole heart at scroll zero.

The new check rejects the old original as evidence for the changed build. On isolated controls it also rejects removed lower corners, a broken or square lower edge, a truncated or hidden final sentence, and a clipped upper heart rim. A passing manufactured control proves the check can see the intended condition; it is not shown as a product picture.

## What happens before installation

The three builds remain distinct. The installed app is still `f6bdd7aa…`; the source already seen in the browser is `2d4a610` / `dc6e15e1…`; the private padding change is `9a876ec` / `21de1498…`. No result transfers between them.

The [manager’s December 3 decision](https://www.perplexity.ai/computer/tasks/d2adc00e-9946-41b2-94c5-81eaf90e04bc) is to measure the exact build intended for installation: four device tiers, six floor presentations and the case gallery, in three separate visits. If the first slot becomes executable before the border repair has been verified, the lead allows one ten-minute wait, then proceeds on `2d4a610` rather than delaying installation indefinitely. That wait has **not started**. The first-probe files and 465 Playwright files have been verified; the receiving machine has not demonstrated an independent protected writer for the returned measurement. No slot has been booked, no frame-time result is claimed, and a source estimate is not installation approval. Recheck the same opening on the actual installed app after the visits.

## Phase status

| Phase | State | What Brandon receives |
|---|---|---|
| 0 · Calibration | Complete | Tool, capture and delivery checks |
| 1 · Heart and rough screens | Active | Heart comparison, rough screens and silent preview |
| 2 · Working demo | Advancing privately | A complete invented case from intake to handoff |
| 3 · Look sample | Pending | Key screen and moving-heart comparison with the two approved references |
| 4 · Remaining units | Pending | Finished app and site sections, film sections and portfolio loop |
| 5 · Whole product | Pending; public address held | End-to-end QA and a preview cut to Brandon’s track |
| 6 · Finish | Pending; final render not approved | Final 4K cuts, loop, review page and portfolio package |

Last formal gate results, not retested here: **5 of 8 on `2d4a610`, 6 of 8 on the older installed build**. No gate result is claimed for the private successor. Both approved image checksums passed again. Project: **not scored: comparison sets missing**. Lowest scene: not established. A stand-in caps a unit at 4 and a severe open fault at 6; these are caps, not scores. The broader screen sweep, resource measurements and vessel/fat detail at native close-up remain open.

Quality clock: **0.00 hours used, 36.00 left, 18.00 reserved for the finished film**. The attached two-beat clip is the latest finished preview, unchanged and silent. No new render, public address or ElevenLabs spend. The separate heart-route or wider-close-up decision remains with Brandon. The film needs his track, exact prompt text and final-render approval. If independent work finishes first, the build waits for his track.
