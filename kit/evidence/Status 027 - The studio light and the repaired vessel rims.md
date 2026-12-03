# Cardiac Platform — Status 027: The studio light and the repaired vessel rims

December 2, 2026, 5:52 PM MT clock; evidence through 5:54 PM MT. The upper vessel mouths are still open, but the row of light and dark teeth along their rims is gone in matched front and turned views. A real upper-left studio light on black now gives the moving-test heart nearly the same broad falloff as the approved photograph. These are measured improvements to a test, not approval of the tissue, visitor file or film. Decision needed now: none.

## What to open

| Private attachment | What it shows |
|---|---|
| Heart comparison 10 · The reference and the two studio lights | Full approved R4-F at left. The middle and right show the same resting heart, camera and material with the prior even light and the new upper-left light. There is no digital grading. |
| Heart comparison 11 · The repaired pigment at both outlet rims | The same native edge before and after the shader repair: pigment only and studio-lit, front and 32° turn. These isolate the lip on the same held body finish, not a simultaneous body change. |
| Tissue map study 18 · The fine vessel under the reference light | At native size the main branch keeps its shoulder; the secondary cuts are shallower on the right. This is the elected body finish on the repaired heart. Some cuts still look needle-thin. |
| Heart comparison 09 · The retained fold and the rejected undercut | The turn exposes a real depth break under the right-side fold. Removing the lower bulge produced a torn-looking edge; the original fold stays. This is not the pigment fault seen on the tube rims. |
| Heart study 08 · Two beats of the selected heart | Latest finished preview at this checkpoint: the earlier 50-frame, silent 1280 × 720 clip of the original C3. It does **not** show the new lips, finish or lighting. |

## What changed on the heart

MEASURED — On actual review frame 19, the mean brightness of the left/middle/right thirds is **88.46 / 84.38 / 50.88**, against **89.54 / 83.07 / 50.98** in R4-F. The old frame was 77.75 / 80.14 / 62.79. Right-to-left ratio is 0.575, versus the target’s 0.569; the darkest 5% threshold is 16.31, versus 15.15. The old and new frame masks are identical. Inside the narrower right-flank strip the new value is still 47.38 versus 36.73, and the hottest highlights are brighter than the reference. This is not a match everywhere.

MEASURED — A cutoff inside the pigment shader switched between two surface patches even within the same triangle. On matched native front and 32° beauty frames, the repair changes 56,207 and 43,226 pixels respectively, all confined to the mouths; it requires no new image generation or smoothing of the tubes. At four declared rim points, contrasts fall 86→11 and 73→4 in front, 81→10 and 72→10 in the turn. Across the lip bands, 916 original large contrast jumps disappear; six isolated new ones remain. The under-fold edge is a separate, real depth discontinuity.

MEASURED — The selected finish keeps the main branch while reducing scores and pinpoints on adjacent fat. Under the deliberately raking light, near-white samples drop from 819 to 605. The crown and a 45,600-pixel muscle control stay unchanged under the ordinary key. The relief changes the surface normals, not the shape or the projected pigment. Remaining faults include flat areas in the fat, overly bright local glints, a doubled-looking right fold and generic rear sleeves. No one has yet reported how this revised heart reads in continuous motion.

## Visitor cost and the next decision

MEASURED on the isolated test host — The intermediate reduced meshes now fit the triangle budgets with shadows and samples counted. The **texture budgets still fail at every level**. These figures are not MacBook performance measurements or a visitor release.

| Actual offline engineering tier | Mesh triangles | Submitted triangles/frame | Draw calls | Texture/target allocation vs cap, MB |
|---|---:|---:|---:|---:|
| Low | 72,500 | 145,004 | 6 | 402.36 / 104 |
| Balanced | 82,500 | 165,004 | 6 | 406.09 / 200 |
| High | 86,250 | 345,006 | 11 | 411.33 / 332 |
| Ultra | 89,500 | 716,010 | 21 | 411.33 / 332 |

At the same native 652 × 543 balanced frame, the 82,500-triangle and full 1,185,748-triangle meshes overlap over 99.89% of their silhouettes. The 95th-percentile edge difference is one pixel; 4,822 of 112,976 common foreground pixels differ by more than 16 levels in at least one colour channel. A front-frame match does not establish rear quality. The 1280 × 720 four-sample review draw uses the full mesh: 21 calls and 9,485,994 submitted triangles. It is not a low-cost visitor frame.

STATED by the [project manager](https://www.perplexity.ai/computer/tasks/d2adc00e-9946-41b2-94c5-81eaf90e04bc) at 5:52 PM MT — the second formal reading remains due **6:20 PM MT** independently of the offline file. The manager shares that pack without questions. At **7:05 PM MT** the builder returns either the verified budgeted file with one full-versus-balanced native pair at the same frame and light, or an explicit blocker. Only then does the manager bring Brandon the rating and device-check questions together; a blocked file is not replaced by an old or over-budget tester. Route: **live, waiting for Brandon's number**.

At 5:52 PM all six elected native angles were complete: front, 32°, rear and overhead under the fixed light, plus separately labelled 32° and rear with a camera-side light. At 5:54 the lead authorized one 50-frame test sequence on the isolated pack machine. The formal test uses the full mesh for motion and the disclosed intermediate reduced mesh for the balanced visitor still. It is not the final device-file version.

## Phases and clock

| Phase | State | What Brandon receives |
|---|---|---|
| 0 · Ground truth | Complete | Calibration, device baseline and file-handoff proof. |
| 1 · Heart test and rough cut | In progress; seven of eight on the last integrated test. Native 80 mm tissue detail is still held. | R4-F comparisons, the two-beat test and the silent default-grid rough cut. |
| 2 · Engine and blockout | Private build continues. The Findings floor reflects the ordinary beating heart in a separate test, not the interface. An initial version exceeded its triangle allowance; its optimized successor is under independent replay. | The worked demo case, guided walkthrough, workspace studies and film blockout. |
| 3 · Look sample | Pending | Key screen beside K1, tissue beside R4-F and five beats. |
| 4 · Remaining units | Pending | Unit screenshots, silent film and loop. |
| 5 · Whole product | Pending; public hosting held | Interactive product and low-resolution film on Brandon’s track. |
| 6 · Review and delivery | Not reached | Review on the real track and full-size shot stills before the approved final cuts. |

No public address, new finished clip, final render or ElevenLabs use. Both approved image hashes still match. Quality clock: **0.00 of 36.00 hours used**, 36.00 remaining, 18.00 reserved for the finished film. Not scored: comparison sets missing; no lowest scene. Stand-in 4 and severe-fault 6 are caps, not scores. The music track and exact opening-prompt text are still needed; the absent track is a stop only after independent work is exhausted.
