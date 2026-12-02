# Cardiac Platform — Status 021: The right lobe improved, the body still looks stepped

December 2, 2026 · 3:32 PM MT phase clock. No decision needed from Brandon. Three new readers looked at the bare second construction beside R4-F at 390 px total width. All three noticed bands across the lower body first, rather than the tubes or side lobes. The right lobe is closer to the reference, but this is not a shape approval: the body looks stepped, the back outlet is too high, and straight polygon edges are visible in the 4K check.

## What to open

| Attachment | What it shows |
|---|---|
| Heart shape study 10 · Sheet A | Eight turns in 45° steps, plus top and bottom, of the unchanged first construction. This is the depth baseline, not a turn of the new shape. |
| Heart shape study 11 · Sheet B | Unaltered R4-F on the left; construction 2 at the same native framing on the right, under one upper-left key with no fill. Look at the right lobe and then follow the light across the lower body. |
| Heart shape study 12 · Sheet C | Unaltered 3840 × 2160 diagnostic of the front rim, shoulder and curled lobe; same geometry and light as B. The 48 mm horizontal field is for this check only. |
| Heart shape study 13 · Sheet C native edge details | Four untouched, unscaled 768 × 512 crops from C. Compare the exposed contour of the rim and the hook with the continuous surface in the inner-lip crop. |
| Heart study 07 · Two beats of the fitted tissue | The latest finished motion is still the earlier fitted heart: two beats, 50 frames at 30 fps, 416 × 546, silent. This is not footage of either bare construction. |

## What changed in the shape

MEASURED — In the same front view, the right lobe now turns back 41 px and drops 43 px from its peak. R4-F measures 43/47 px; the first construction measured 118/84. Across seven sampled rows beneath it, the median outer-wall error fell from 90 to 3 px. In contrast, the back-left outlet swung from too low to too high: its median error across seven columns grew from 24 to 28 px. The left lobe's median outline error stayed at 4 px. The lead reproduced all 69 sample coordinates across the three original pictures. The overall outline overlap of 0.98886 is not a quality score or a measure of depth.

MEASURED — The following numbers compare depth to width across the bare body at the same relative heights, not across the outlets. They compare two synthetic models to an atlas model; there is no side photograph or clinical scale to validate either shape.

| Body section | Atlas | Construction 1 | Construction 2 | Reading |
|---|---:|---:|---:|---|
| Near base, 80% of body height | 0.968 | 1.106 | 1.106 | Essentially unchanged. An alternative landmark gives 0.970 / 0.944 / 0.964; do not infer a general need to swell the base. |
| Middle, 50% | 0.920 | 0.844 | 0.917 | Close to the atlas at this section. |
| Near tip, 15% | 1.074 | 0.716 | 0.884 | More depth than before, still flatter than the atlas. |

OBSERVED — The earlier three readers in Status 020 first named the blunt right lobe on construction 1. A separate set of three, given B without a suggested fault, all named the bands across the front or lower viewer-right flank first. They did not say the outer silhouette was stepped. At native size two noticed overly even outlet lips; the third saw a pointed shadow at a branch junction, not a proven notch. The changed first impression meets the reader part of the manager's test only.

MEASURED — Two rays 12 pixels apart on the right flank land on unobstructed faces, yet their gray values fall from 74 to 52 as their orientation turns away from the key. A second pair on the left falls from 76 to 55. At the sampled right column, all 35 black points out of 65 faced away from the key; no positively lit sample there was blocked on its ray toward the light. The lead matched all 606 reported grayscale samples to the actual B frame. The sampled bands are not explained by cast shadows alone. This is evidence of changing slope, not of a vertical step of a known height. In the front bed, 123 of 165 samples had less than 0.10 of the model's pad-support attribute: the broad bare area is not just lost detail in shadow. That attribute is not a tissue percentage.

## What 4K exposes

MEASURED — C uses a 15° vertical lens and a 48 × 27 mm field at the rim plane (0.0125 mm per pixel), one image sample, with no smoothing pass or texture. The beauty pass draws **829,368 exterior triangles**; the shadow pass draws the same exterior again. The longest verified exposed straight segments in three crops are 36.60 px on the outer front rim, 42.33 px on the upper lobe and 52.74 px on the hook. The inner-lip crop contains no verified silhouette segment: its shading must not be reported as a jagged external edge. The lead matched every RGB pixel in all four crops to C and reprojected nine example edges from the frozen vertex data onto the actual picture.

MEASURED — The portable model's 15 position, normal and index streams match the captured field byte for byte. Its five surfaces each form one connected mesh, with oppositely paired edges and no zero-area faces. Only the exterior is drawn in B and C. These tests establish which geometry made the images. They do not prove an anatomically correct model, acceptable visitor performance or acceptable film detail. This is not the judged native 80 mm tissue frame, and the final opening-shot field is still unset.

## Phase status

| Phase | State | What Brandon receives |
|---|---|---|
| 0 · Ground truth | Complete. | Tool, calibration and file-handoff evidence. |
| 1 · Heart test and rough cut | Seven of eight verified. Native 80 mm tissue detail is still held. | R4-F studies, two-beat preview and silent default-grid rough cut. |
| 2 · Engine and blockout | Private work; no gate advanced. No case registration on either bare mesh. | Worked fictional case, guided walkthrough, workspace evidence and film blockout. |
| 3 · Look sample | Pending. | Matched R4-F/K1 comparisons and a five-beat workspace clip. |
| 4 · Remaining units | Pending. | Unit screenshots, silent film body and loop. |
| 5 · Whole product | Pending; public hosting held. | Interactive product and low-resolution film on Brandon's track. |
| 6 · Review and delivery | Not reached. | On-track review and a 4K still per shot before approved final cuts and portfolio files. |

Quality: 0.00 of 36.00 hours used; 36.00 remain, including 18.00 reserved for the finished film. Not scored: comparison sets missing. No lowest scene has been established; the stand-in cap of 4 and the severe-fault cap of 6 are not scores. In Status 020, the seam pattern disappeared in one sampled patch on the older fitted surface, but the 212 ms fictional wall wave was too broad on both desktop and phone. Neither old-mesh finding changes in this round.

The [manager's instructions](https://www.perplexity.ai/computer/tasks/d2adc00e-9946-41b2-94c5-81eaf90e04bc) require direction before construction 3 if the tubes or lobes still miss. At the status clock the actionable line had been queued once, the new tissue picture and case registration were held, and the build as a whole was not stopped. Source and plates remain private. No new AI picture, lead render, final render, publication or ElevenLabs use (0 credits). The film still needs Brandon's music and exact opening-prompt text; missing music stops the build only when everything independent of it is done.
