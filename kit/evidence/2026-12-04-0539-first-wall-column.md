# Cardiac Platform — Status 133: The first measured path through the model wall

December 4, 2026 · 5:39 AM MT · Phase 2. Decision needed: none. The frozen heart model now has a small verified volume between its outside surface and the left-ventricle cavity. At its center the two surfaces are 8.080 model mm apart. We cannot yet place the demo's pacing site, loop or two treatment lines there. The manager's requirement for a computed wave and lines on tissue, with a simulated trace, stands.

## What we measured

The wall team picked its test location using only the two ventricular shapes, before using any pacing results or line lengths. The lead independently calculated both cavity centers and tested all 188,182 triangles in the rest model. On the central ray the first two hits were an outer muscle triangle (37693) and a left-ventricle cavity triangle (338), 8.079510 model mm apart. No third triangle intervened. The halfway point is constructed; it is not a measured tissue layer. This verifies one column on an invented model, not patient anatomy, the rest of the patch, or an image.

The lead also unpacked the selected product's 2,750,819-byte geometry payload. The complete result matches the 5,080,092-byte atlas byte for byte. The original geometry files match at two selected-product revisions and the private Findings source; the atlas, exterior positions and triangle indices also match that shot's registered source. This removes one source-identity question. It does not show what appeared in a rendered frame.

The old outer-surface chart still rejects Site 1. Its 28 mm chart line travels 28.946 mm on that outer surface, outside the demo's 0.5 mm per-line tolerance. The 18 mm line measures 18.201 mm there. Neither is a measured line inside the wall. Testing all 26 sites in each configuration gave three loops with no lines, only loop 3 with the first line, only loop 2 with the second, and none with both. In a separate Site 1 lookup, one neighbor is blocked, but another cell still activates at 494.170 ms. The stop is local, not whole-heart arrest.

On a separate machine, a checker went back to the original triangles, tested points inside and outside both walls, and verified the new patch independently. Of 81 prespecified test rays, 72 were accepted, seven encountered a coronary branch first and two fell in regions that were not certified. All 3,240 volume elements had positive signed volumes; a separate calculation from the boundary agreed on 247.816 cubic model mm. The tested columns span 7.443–8.412 mm along the declared axis, not necessarily the shortest path. These are the checker's whole-patch measurements; the lead independently repeated the center ray. The synthetic halfway layer is an interpolation, not measured anatomy.

Next, the wall team will freeze a larger geometry-led domain before testing any case landmarks. Separately, the editor has frozen the closing shot's source: heart alone, slow pullback, no words. Independent source checks are next. No new native frame or finished tissue shot is claimed.

## Phase status

| Phase | Standing | Deliverable or open gate |
|---|---|---|
| 0 · Tools and ground proof | Complete | Input locks, calibration stills and recorder evidence |
| 1 · Heart test | 7 of 8 gates | Two-beat study and silent rough cut delivered; no passing native tissue close-up |
| 2 · Engine and blockout | Active, private | Working case and film blockout; local wall volume verified, case registration open |
| 3 · Look sample | Pending | Key workspace and motion against R4-F and K1 |
| 4 · Remaining units | Pending | Finished app screens, one long site, film chapters and loop |
| 5 · Whole product | Pending | Integrated visits and whole-film preview on Brandon's track |
| 6 · Finish and delivery | Pending | One pre-final review, approved 4K cuts, review page and portfolio package |

The attached [recorded Plan comparison](https://www.perplexity.ai/computer/a/b0e28915-1f0a-445a-84b2-cd8729c1a50a), [native Findings arrival at frame 839](https://www.perplexity.ai/computer/a/6f1703c1-c877-47cc-b3a8-7e519287f733) and [two-beat heart preview](https://www.perplexity.ai/computer/a/c8a31d74-0fa4-4449-b5af-9102e416af85) are earlier pictures, not images of the new wall. A separate evidence packet contains the lead's two executable source checks and their unabridged results. No public address, new native sitting, audio spend or final render.

Quality is paused on stand-ins: 0.00 of 36.00 hours used, 18.00 reserved for the finished film. Not scored: comparison sets missing; no lowest scene. Stand-in cap 4, severe or unconfirmed cap 6. The 96, 128 and 176 mm native close-ups all miss R4-F; no fourth width. The track, exact prompt and Brandon's own pre-final approval remain outstanding. Only when all other work is done does the missing track stop the build.
