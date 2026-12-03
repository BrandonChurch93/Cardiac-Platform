# Status 030 · Thin cut walls and a shelf behind the heart

December 2, 2026, 6:34 PM MT. The untextured mesh now has two thin cut tubes instead of two rolled rims. Turning it 32° exposes a shelf behind the upper tissue. The manager received the actual front and turned views at 6:32, ahead of the 7:00 deadline; the new upper tissue images have **not** been generated. Decision needed from Brandon now: none.

## What the plain model shows

[Heart shape 17](https://www.perplexity.ai/computer/a/0a9a0d25-9db9-486b-a4be-546836956356) shows the whole approved R4-F front photograph, the plain model from the matched front camera and the same model turned +32°. [Heart shape 18](https://www.perplexity.ai/computer/a/6b7497de-89af-498f-9a51-9ca1ba0e5808) shows the collar and both appendages; [Heart shape 19](https://www.perplexity.ai/computer/a/0087850b-6c18-49dd-b2f0-e2aad0cd858b) shows the cut ends at native scale. The lead checked every RGB pixel of all three full panels against the photograph and the two original 1666 × 2182 renders. There is no invented turned target.

MEASURED on the plain candidate `41185b88…`:

- The front outline overlaps R4-F by **96.6404%**. That is above the kit’s 85% threshold but below the manager’s previous tighter 97% target. Of the 63,405 disagreeing pixels in a union of 1,887,275, 46,260 are on or nearest the upper, editable region. The lower body was not reshaped.
- The aortic cut wall is 2.24–2.44 mm thick, with a top-to-neck diameter ratio of 1.005. The pulmonary cut has median thickness 2.30 mm, but at the join it ranges from 1.47 to 3.59 mm; its external waist is not verified. Each edge has two shallow dips, with 1.84/2.39 mm of variation.
- The bores are physically open for more than their respective diameters. That is not the same as seeing that far down them. The front and +32° views reveal only 2.62/3.18 mm of inner aortic wall and 2.85/3.12 mm of pulmonary wall. The viewer-right appendage is bulky. The rear shelf persists in even light, the original side key and overhead light: 4,569 downward samples from its underside encountered more than 1 mm of air before reaching the body (median 6.26 mm), and 1,396 more missed the body entirely. The mesh remains connected. Darkness is not hiding a passed join.

## What made the front vessel look carved

Tissue map 20 shows the real frame-19 vessel, then the same region with pigment alone, the large-scale height effect removed, and cast-shadow reception disabled. In the front coordinate system, the actual mesh crest is only about **0.011 mm above** its nearby flanks. Dark pigment was present before lighting. Lighting driven by the surface-normal map makes the original dark channel read deeper: its median contrast was −56.1 luma codes in the rendered image, versus −29.2 for pigment only and −23.3 without that height effect. Disabling cast-shadow reception left the crop unchanged. The replay matched the delivered 48 × 37 region within one RGB code everywhere.

Tissue map 21 shows a **separate** defect: moving the native sampling grid by one row changes the apparent steps. On the existing full and balanced heart, compute the large-scale slope from the tissue map itself rather than neighboring screen pixels, with all other terms fixed: the registered branch differences fall from 6.898 to 2.389 and from 6.707 to 2.032 RGB codes respectively. The dark trough stays on the same row at 29/33 full and 33/33 balanced columns instead of 2/33 in both. The eight imaged crops are native; the larger copies use nearest-neighbor pixels for inspection. This isolates a shader cause. It does not create physical fat or vessels, approve the new shape, or change the device file.

## What happened to the planning controls

Plan study 13 shows the genuine closed and open “Working copy” disclosure. With it closed there is no visible or tabbable Restore, Undo or Redo button; apparent footer hits were a QA false alarm. Open, the enabled controls worked by pointer and keyboard; an ordinary +12 px scroll made all 44 rows of each button reachable. The photographed later scroll is +142 px, labelled separately.

Plan study 14 shows why those controls matter. Restoring the recorded template brought back its existing demo entries; Undo returned to the manually edited sketch without inventing safety measurements. Going to Team review and Back preserved the exact third line on desktop and phone emulation. There was no product patch. The [device and working-copy receipt](2026-12-02-1830-device-and-planning-checks.md) distinguishes actual checks from unknown physical-device performance.

## Phases and handoffs

| Phase | State | What Brandon receives |
|---|---|---|
| 0 · Calibration | Complete | Tool and recorder checks, full-size still and private file-handoff proof. |
| 1 · Heart test and rough cut | In progress. Last integrated test 7 of 8, not a result for the new model; native 80 mm detail remains open. | R4-F pairs, two beats, private device file and silent default-grid rough cut. |
| 2 · Working blockout | Advancing privately. Edited-plan history and Back checked; the whole gate is not passed. | A case worked end to end, guided route and film blockout. |
| 3 · Look sample | Pending | Key screen beside K1, tissue beside R4-F and five beats. |
| 4 · Remaining units | Pending | Working units, screenshots, silent film and loop. |
| 5 · Whole product | Pending; public address held | Interactive product and a low-resolution film on Brandon’s track. |
| 6 · Review and delivery | Not reached | Review on the real track before the two 4K cuts, plus portfolio files. |

Latest finished movie: **Heart study 09**, 50 silent frames, 1280 × 720, 30 fps. It shows the second attempt; it is not footage of the new cut walls. The separate 7:05 PM MT handoff is one unchanged offline HTML file from attempt two. Low, balanced and high are included; ultra is explicitly unavailable. No Mac FPS or owner rating has arrived. The manager alone relays the two questions together.

Route: **live, waiting for Brandon's number**. Quality hours: 0.00 used of 36.00, 36.00 left, 18.00 reserved for the finished film. Not scored: comparison sets missing; no lowest scene. This is the third and last counted fallback attempt, with one formal pack and three fresh file-only readers due at 8:45 PM MT. No fourth attempt or switch of hero without Brandon. No public page, ElevenLabs use or final render. The supplied track and exact opening-prompt text are still needed; the absent track becomes a stop only after independent work is finished.
