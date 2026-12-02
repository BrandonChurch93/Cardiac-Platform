# Cardiac Platform — Status 019: The fitted heart under live lighting

December 2, 2026 · 2:54 PM MT clock; pictures through 2:59 PM MT. No decision needed. The fitted heart now beats for two cycles in the real 3D scene. Relighting the same heart brought the right shadow closer to R4-F but made the lower fat too dark. The newest app views show the wave on the facing wall of the heart without turning it. Neither picture passes its target; nothing was published.

## What to open

| Attachment | What it establishes |
|---|---|
| Tissue map study 05 · The fitted heart under live lighting | Left: the unchanged R4-F. Right: frame zero from the actual WebGL scene with its wet material, not the flat bake or model output. Each side is 1666 × 2182. The camera aims for the reference’s three-quarter view; the live silhouette is wider and farther left, and the outlets remain more open. |
| Tissue map study 07 · R4-F and the relit heart | Newest native still, after changing the lighting and wet finish but not the mesh, base map, camera or beat frame. Right edge and recesses are darker; the body now loses too much warm detail. The separate Heart study 07 clip uses the earlier Study 05 lighting, not this later still. |
| Heart study 07 · Two beats of the fitted tissue | The same live camera and material at 72 bpm. Two beats, 50 frames at 30 fps, 1.67 seconds, silent. This replaces the earlier stand-in clip as the newest finished heart preview. |
| Tissue map study 06 · Fat, muscle and vessel bed | Three new native 1254 px squares and native-pixel center details. These are texture sources, not yet applied to that moving heart. Fixed glints, recognizable large patterns and discontinuities at the edges rule out wrapping them unchanged. |
| Findings study 04 · K1 and the desktop opening at 212 ms / Findings study 05 · K1 and the phone opening at 212 ms | Before relocating the case wall. The original visitor control is on but neither opening shows the broad front. The full screens retain their aspect ratios; the detail pairs show the heart at equal height. These are measured failures, not images of a claimed correction. |
| Findings study 06 · The wave reaches the opening view | Latest private builder captures, 2:57 PM MT. K1, desktop and phone at 212 ms: a narrow bright front now crosses the unturned wall, but forks near the tip and the isolated channel remains hard to see. Full desktop and phone views are included under the detail crops. Independent replay is underway. |

MEASURED — Both halves of Study 05 match their original decoded pixels. The two-beat test has 51 original captures including the unplayed closing frame; all 25 corresponding pairs from consecutive cycles match exactly, and frames 0, 25 and 50 are identical. There are 19 distinct poses in each 25-frame cycle. That proves repeatability, not the quality of the tissue or the motion. The project still needs its separate 80 mm, 4K native-detail test. The [surface trial record](private-surface-trial-01-log.md) includes the five exact image prompts and take counts.

The [manager's 2:52 PM direction](https://www.perplexity.ai/computer/tasks/d2adc00e-9946-41b2-94c5-81eaf90e04bc) is to keep the camera, shape and map fixed for the next comparison: measure matching muscle, fat and shadow patches, isolate the source of the milky finish, and reproduce the upper-left key and right-side falloff. Three fresh reviewers will report what first looks unreal on that next image. Then come the tucked appendages, thicker rounded outlets, thinner vessel relief, raised fat and stretched shoulder. A higher-detail base map at R4-F framing is owed before Phase 3; no blur or assumed 4K pass.

## Why the workspace opens on the wrong side

MEASURED — The old synthetic wall is registered toward negative Z while the unturned FI-4 camera looks from positive Z. The display also rounds to single cells and admits only the previous 12 ms of arrivals. At 212 ms the delivered outer-wall field has 49 active cells out of 5,120, and the front view shows no visible response. This explains why turning the heart could reveal isolated flecks without producing the facing wave shown in K1.

The private camera controls are functional. An independent visitor reached both 44 px-high controls with keyboard on desktop and touch on an emulated phone. The 212 ms button pose matched the manual 31-key turn exactly on phone and within two one-level pixels on desktop. The 184 route captures, two focused phones and 90.291 seconds of active guided playback were clean under their current checks, but three earlier phone screenshot hashes no longer match: the new control row shortened the canvas by 15.5 CSS px. No mixed-version screenshot was rescaled to make it pass. See the [camera and wall evidence](fi4-opening-and-camera-b9a99a3.md).

The first follow-up builder capture put a matte tan band on the facing desktop wall. Study 06 shows its successor at 2:57 PM MT: a narrower amber front is visible on both sizes, without a camera command, but the lower-right fork and missing distinct channel tracer fall short of K1. The lead checked both native file hashes and inspected them; independent visitor replay, Wave-off restoration and downstream case measurements on this exact build are still pending. A display-only stripe is not an alternative.

The finish comparison also has a measured starting point. The artist sampled 29 px-radius, semantically matched patches in the display images, excluding glints and texture edges. The right shadow is RGB 93/47/41 on the live heart versus 28/7/6 on R4-F; central muscle is 137/71/63 versus 109/45/43. Lower fat is already close (160/108/81 versus 165/109/81), so simply darkening the whole picture would not be a good fix. These samples do not by themselves distinguish lighting from material response.

On the new combined still the right shadow is 44/10/8, the center is 88/32/26 and the lower fat drops to 116/67/44. Testing light and finish separately at half size attributed most of this change to the lighting rig as a whole; it does not identify a single lamp. Both unmodified native halves and the exact camera pose were checked on the lead. Source pair SHA-256 `243a5a29c4c9aa77903276dab1c41dcb585823414a79e4a2fdcf45df6619769a`, actual right `2bd354ec9cc576dbd1bb77ff75dc9a523508c02c84dff1b5c6cff057b5645455`. The manager received the requested single-line notice in the queue; three fresh readers are being asked where the illusion first breaks at phone width and native size. None can sign it off for Brandon.

## Phase status

| Phase | State | What Brandon receives |
|---|---|---|
| 0 · Ground truth | Complete | Calibration stills, renderer checks and file-handoff proof. |
| 1 · Heart test and rough cut | Seven of eight verified; native 80 mm tissue detail is still held. | R4-F comparisons, the two-beat heart preview and the silent default-grid rough cut. |
| 2 · Engine and blockout | Advancing privately. Camera access is verified; the shared wall correction and its downstream checks are still open. | A worked synthetic case, guided walkthrough, workspace evidence and film blockout. |
| 3 · Look sample | Pending. | Matched R4-F and K1 comparisons and a five-beat workspace clip. |
| 4 · Remaining units | Pending. | Screenshots for each unit, silent film body and loop. |
| 5 · Whole product | Pending; public hosting remains on hold. | Complete interactive product and low-resolution film on Brandon’s track. |
| 6 · Review and delivery | Not reached; no final render. | On-track review cut and one 4K still per shot, then approved cuts and portfolio files. |

Quality: 0.00 of 36.00 hours used; 36.00 remain, including 18.00 reserved for the finished film. Not scored: comparison sets missing. No lowest scene has been established; stand-ins cap a scene at 4 and a severe fault at 6, neither of which is a score. The opening-to-cases transition remains parked today, not cancelled; it is owed before Phase 3. No public page, new final render, purchase or ElevenLabs use (0 credits). Brandon’s track and exact opening-prompt text are still needed; the build stops for the missing track only after all independent work is exhausted.
