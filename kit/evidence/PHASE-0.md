# Cardiac Platform — ground truth

Measured December 2, 2026, 07:16–07:38 Mountain. “Measured” describes the stated test and nothing larger. The calibration organ is a stand-in. It is not evidence that the final tissue, application or film meets the look.

## Architecture baseline

| Kit baseline | Result in this workspace |
|---|---|
| One shared scene class, no UI framework in it | MEASURED on the Phase 0 app: `SceneCore` owns one three.js WebGLRenderer, perspective camera, sample targets and linear accumulator. The proof and optical timing scenes use the same path. Integration across the finished site, film and all application routes is NOT claimed; checked in their respective phases. |
| Frame commands | MEASURED: `__cardiac.ready`, `info`, `caps`, `setFormat`, `setTier`, `seek`, `render`, `state`, `settle`, `pixels` answer on the capture page. Commands for routes, real film shots, picking and case simulation are later work, not fake passes. |
| Recorder owns time | MEASURED: seek 19 → 42 → 19, then 42 on a fresh page. The two 19s and the two 42s are exact; a wall-time wait of two browser callbacks without a seek changes nothing, and 19 differs from 42. Tested first on an optical timing target and separately on the actual calibration fixture. |
| Software frames / chunk numbers | MEASURED: WebGL2; ANGLE Vulkan SwiftShader; Chromium 156.0.8078.48; max texture 8192; float color targets. 2 logical CPUs, not the earlier build's 4. Forced page restart and isolated frame capture work. `freshPageFrames=80`, chunk lengths 150/150/120 are configured maximums, not measured crash thresholds; the full chunk recorder is not claimed complete. |
| Static install, build, trailing slashes | MEASURED: a separate sparse checkout at `eedba008434fc221f5714f2af151f5cd4b378962` ran `npm ci` and `npm run build`, then returned the same frame and index hash. Static output at that revision: 4 files, 860,525 B. `vercel.json` declares the commands, `dist` and trailing slashes. Real Vercel deployment unmeasured; disconnected and no public address authorized. |
| Visitor and capture tiers | MEASURED: four visitor IDs are recognized; draft/review/final perform 1/4/16 samples in linear light with one output grade. Benchmark tests all three. Adaptive visitor render savings and real visitor FPS require the actual heart and hardware and are NOT claimed in Phase 0. |
| Balanced draw/geometry/texture figures | MEASURED on the diagnostic fixture ONLY: normal 231,006 triangles / 8,577,572 owned texture bytes; heavy 2,050,478 triangles / 272,818,724 owned texture bytes, before culling and including geometric reflection, excluding driver copies/post targets. Heavy maps are three 4096² images. The inherited limits are not measurements of the production heart. Phase 1 must replace the initial budgets using its actual heart. |
| Supporting agents, review resolution, handoff | MEASURED: a second kernel cloned and pushed its own branch (earlier “lead only” limitation does not apply here). Original image and video in agent mail kept their byte hashes. Inline near-16:9 review is capped around 1430×804, so use crops for full detail. For this chat, stills including an 8,133,826-byte 4K PNG and a 7,640-byte MP4 were actually attached. These are tested lower bounds, NOT measured platform maximums; a delivery-scale film and phone playback are still unproven. No final is made simply to test a limit. |
| Starting versions | MEASURED in package lock: Vite 8.3.8, TypeScript 7.0.2, React/DOM 19.3.1, GSAP 3.15.1, three 0.187.0, Vitest 4.1.12, Playwright Core 1.59.1, sharp 0.35.6, axe-core 4.14.1, troika-three-text 0.54.0; Node 20.20.2, npm 10.8.2, FFmpeg 8.0.1. System Chromium is 156, not the kit's historical 147. |

## Cost and transfer measurements

Heavy fixture, fixed camera, same seven-layer surface and three legible glass panels; single Cloud machine. Times include submitted GPU work through readback and PNG encode/transfer; they do not include final video encoding. Cold/pipeline carry-over and warmed timings differ greatly, so the first two 4K frames do not establish a general standard for every shot.

| Workload | Actual frame times | Mean | Single-machine extrapolation, 2,700 frames |
|---|---|---:|---:|
| 960×540 / 1 sample | 4.26, 1.34, 1.48 s | 2.36 s | 1.77 h |
| 1280×720 / 4 samples | 13.46, 6.64, 6.17 s | 8.76 s | 6.57 h |
| 3840×2160 / 16 samples | 140.99, 71.83 s | 106.41 s | 79.81 h |

This is a calibration estimate for the 90-second planning length, not an estimate for a locked film. It exceeds the planner's routing threshold; reassess on real shots, disclose it inside the single on-track review if still relevant. No final render, no sample reduction, no soundtrack substitution. The quality clock did not run during these tests.

Independent PNG at pinned `eedba00`: SHA-256 `0810f6a162111c64ae2d83a065a69d8f69eb822ae014b708ef2cd18d6889d45c`; RGBA SHA-256 `a22761a0921918b2b745880a019e28f8e779c887f838a3870b3b986915e12472`. Direct pixel comparison of the two received files: 1,555,200 RGB samples, mean squared error 0, maximum channel error 0, PSNR infinite. This clears 45 dB for THIS exact scene/tier/browser. Repeat before splitting any materially changed shot across machines. The independent capture and RGB comparison receipts are `out/kept/phase-0/independent-frame-19.json` and `two-machine-pixels.json`. Transfer and texture probe evidence is in `out/proof-witness/`. Phase 0 preview image files stay local and in the planning chat, not in new public Git commits.

## Asset, host and delivery unknowns

- MEASURED separate-machine sampled texture readback: an 8-byte raw BC1/DXT1 colour block and a forced, decoded PNG fallback each drew all 16 expected RGB texels in software. KTX2/Basis transcoding, other codecs, final charts and cross-browser support are not implied. Reproduce with `node out/proof-witness/texture-probe.mjs`.
- MEASURED: no Blender executable on PATH or in the checked workspace install locations, and no importable `bpy`. No image-to-3D tool was exposed in the available tool catalog; no model was called. Running a separate Blender installation or paid service is UNKNOWN and not required for the selected mesh path.
- MEASURED locally: responsive review page with three switchable image plates at 1366×900 and 390×844; all controls and pictures opened, no page error or horizontal phone overflow. Generated target media stays local/ignored. UNKNOWN on public hosts: actual size/acceptance/auth/signed-out behaviour. Addendum 002 forbids a public preview address pending Brandon; attachment-only at Phase 0. Vercel discovery returned DISCONNECTED; no sign-in or new service. Hosting rules and official current limits: see `ASSETS.md` and the asset evidence.
- STATED: `org:synthetic-query-typing` is the available prompt-screen skill; not invoked since this is not the opening build. `user:beat-sync`, `user:film-sound` and `user:film-finish` are available for their named later stages. Exact prompt text and track not received. No ElevenLabs calls; zero credits.
- BodyParts3D mesh licensing checked against official provider; geometric elements, not clinical images. Image output terms checked; generating account rights for external reuse UNKNOWN. No approved target used as product pixels. See `ASSETS.md` and `kit/evidence/asset-verification.md`.
- MEASURED: `studio-workflow` `f3d58b2b2908e0f5203ea423ada4687ccb104ec0` has no comparison sets or held-out files. Rule 37 cannot run; **not scored: comparison sets missing**. A stand-in caps a scene at 4; an open severe fault caps it at 6. These are caps, not awarded scores. The current material's regular grooves, beaded fat, isolated highlights, tube-like vessel mouths and outline-like glass do not match R4-F/K1. No clinical or visual-fidelity pass is inferred.
- Detached command returned before its validation receipt and completed across tool calls. Survival across the end of a whole conversation turn is UNKNOWN. A source-thread heartbeat was installed at 15-minute intervals (96/day while active), paused and resumed correctly around the brief integrity stop. It must pause again at a real stop.
