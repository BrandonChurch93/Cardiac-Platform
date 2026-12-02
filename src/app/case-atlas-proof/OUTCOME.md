# IN-2: a real shared atlas miniature in each upcoming case

Base: unchanged `852b2f0d20cc6a540f9bf254e2a53554dde844f4`. Built visitor fingerprint: `3406b53110123774eae03918b522c1017af4f3e427f26c37e6dcfba18e1c3af0`. Approved R4-F `076f5980a0ac13289148c25ab87590e65328e1ce4540010a31c8139ed94c1063` and K1 `fab1ba64cb6ca33b7d9161cf8b81ee0e768c6d2dd5120ef74c84a45a8f1a49c3` verified before branching. Neither master supplies any runtime image.

## What actually draws

On demand, the existing visitor SceneCore draws a single 192×192, straight-on, frame-zero study with its existing makeAtlasHeart, camera, tone mapper, lighting, surface and beat. It snapshots once, then restores prior stage dimensions, angle and frame in the same JavaScript turn. There is no sampler in the animation loop, no new model, no duplicated 3D context and no per-case draw. The eight case-card images share one immutable tab-local blob URL. Finished cards and the search grid do not request these miniatures.

The visible caption says “One shared atlas study · not individual patient anatomy.” Each stage ring and destination label use the configured opening screen. Card identity, day, time, name, procedure, status and href are case data; the displayed anatomy is deliberately not case-specific.

The existing native horizontally scrollable glass row remains the kit's flat-row fallback, not a new depth arc. Selecting a visible mini in ordinary motion moves a pointer-transparent copy of that actual raster toward the live visitor canvas and dissolves it into the stage. Source and destination are measured at activation; no hardcoded film endpoints. An interrupted or offscreen transfer is not forced. Reduced motion navigates directly without an image overlay. Back remains ordinary history navigation, not a reverse flight. This is a screen-space UI transition, not physical organ motion, registered patient geometry, or an F-05 picture.

## Native UI results

One final desktop and one final phone original; Chromium 156 at DPR 1. No screenshot is tracked. The desktop used ordinary motion; the phone used genuine reduced motion with top/bottom safe-area overrides of 20/34. Neither requested a freeze frame, film mode or capture mode.

| Measured | 1280×720 | 390×844 |
|---|---|---|
| Zero-scroll C-0417 card image, x/y/w/h | 65.703125, 441.390625, 76, 76 | 31, 580.78125, 64, 64 |
| Warm tissue pixels in actual card region of full screenshot | 1,252 | 884 |
| Untouched original PNG SHA-256 | `72ebd5ed80b0e260577e214478e42b4e6ab2bcf7b81b97f33df6a41252e52eb4` | `0356eaad9004022437627dda1fb494d04b61fabb9acf8491989554536eaa2e5f` |
| C-0417 FI-1 destination canvas + backing | 48.625, 278.296875, 777.40625, 369.6875; 777×370 | 16, 260.8125, 358, 287.21875; 358×287 |
| Real rail input | mouse drag 0→125; wheel 125→335; right at end 1333→1333, left 1333→1065, right 1065→1333 | touch swipe 0→229 |
| Contexts / PNG encodes / new atlas requests on rotation or navigation | 1 / 1 / 0 | 1 / 1 / 0 |

The phone original is after an ordinary scroll: its first image top is 518.78125, not the zero-scroll 580.78125. Across both runs 8/8 real links opened their own configured destinations and names. The four card-only cases displayed the “listed only” notice. C-0417 opened FI-1 with destination H1 focused, the same canvas node and one normal-motion transfer on desktop versus none on phone. Returning via Back, switching to Finished/Upcoming, then opening and closing Demo data did not recapture or lose the corresponding opener. Per navigation trace: one SceneCore chunk, one heart payload, one unpack payload per page lifetime; zero page errors and zero external requests. The built atlas raster SHA was the same in both runs: `5b6920a87c9048f3c2293028e2cd3e7b4b60649ff880ee03d0b49a09a5908061`.

The private pre-clip desktop development frame was not substituted for final proof. Its first 76×76 slot differs from the final slot in 1,233 surrounding pixels; zero differ more than two pixels inside the ring or in the tissue-bounds rectangle. The original source raster itself is unchanged. The final crop only clips the four dark corners.

A separate no-picture test launched Chromium with WebGL disabled at the same 390×844 size. Native WebGL2 creation returned null; the stage reported that it could not start, the rail explicitly reported that its preview was unavailable, all eight links remained, and no card image or substitute organ was displayed. Tapping Lucia still opened her HO-3 card-only page. No page errors.

## F-05: do not rebind the old source

The old input remains `agent/flight-endpoints@f4d62c9c73b7eb049f3ed1e63e4109e5f292898f`, authenticating the original `f8fe05cba2ece82f611c907e70c5fffdb5c211ef638f3f1b2160e8c7e3bea870` receipt from product `e5cc656`. Its checker still passes both original CSS-only 35px glyphs (33px interiors, zero descendant images). The unchanged film layout checker from `c4c03e0` accepts its original input and rejects this candidate's new audit. No film files, dimensions, tests or negative controls were rebound.

At 1280×720 the historical C-0417 glyph was [65.703125, 430.046875, 35, 35]. That glyph is absent now. The genuine affirmative source selector is `main[data-screen="IN-2"] [aria-label="Case gallery"] img[data-case-atlas-image="C-0417"]`. Its new box is [65.703125, 441.390625, 76, 76]; the link is [50.625, 402.375, 256.078125, 223.5625]; the gallery is [48.625, 394.375, 804.265625, 243.5625]. For the shared 192px source, comparison with the corner RGB [7,6,5] at ≥20 levels in any channel yields 8,374 non-background pixels, box [46,36,99,128]. Mapped into the desktop zero-scroll source: [83.91146,455.640625,39.1875,50.66667]. At 390: [46.33333,592.78125,33,42.66667]. This is a raster contrast extent, not a physical silhouette, contact or mesh registration.

At 1280 the FI-1 target matched its historical destination box and backing size. The historical other F-05 size (1920×1080) was deliberately not remeasured under the two-size UI limit. The film owner needs a separate positive registration before using the new card as a departure; the old fixture remains a valid negative.

Replay locally with `npm run build`, `node src/app/verify-case-atlas.mjs`, and `node src/app/verify-case-atlas-unavailable.mjs <first-output-directory>`. The observer counts native WebGL contexts and encodes while calling the browser's real APIs. No focus or application state was synthesized. `npm run typecheck` and 65 tests passed, including unavailable startup/encoding contracts. Phone touch and reduced motion were browser-emulated, not tested on physical iOS. The desktop transfer trace proves CSS keyframes and renderer identity, not frame-by-frame editorial quality.
