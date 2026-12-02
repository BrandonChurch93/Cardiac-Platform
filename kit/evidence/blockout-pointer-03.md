# Picking the frontmost surface of the moving study

December 2, 09:29 MT. MEASURED on `301f72abc0b80168628b63e4a18c534fcecb9d7c`, not on a public screen. A development fixture uses the actual beating mesh, camera, sidedness and visible vessel group. It reads a depth-tested face ID and deformed position, independently intersects the original deformed triangles on the CPU, and asks the unchanged registration to accept or reject that face. It does not substitute the chart coordinate behind an obstruction.

The private receipt SHA-256 is `bbf93dccfe9b2e5d8992e6f235b063f869d3226dc94b0a9e3c2e7231ac7f5861`. The lead checked it against the pinned GLB, the original four screenshot hashes and the individual event fields using `node tools/verify-picking-receipt.mjs`. The fixture type-checked and the existing surface tests passed. No lead-side render. The separate witness reports matching development- and production-bundle results; the lead audited the returned bytes, not a second live browser execution.

| Private input | What was actually measured |
|---|---|
| Wide (10) and narrow (9) trusted Chromium mouse inputs | CPU and GPU agreed on the frontmost mesh and face or empty background. Maximum GPU-position versus CPU-mirror difference: 0.013484 synthetic mm. Both viewports showed the same 720 × 536 raster. |
| Three known targets during different beats and turns | Sites 14, 19, 22 hit faces 54874, 19724, 43720. Largest target-to-hit distance in deformed scene space: 0.075753 synthetic mm; one saved point moved 3.595181 mm with the beat and rotation. |
| Same pixel, vessel toggled | With the branch hidden the exterior face 88661 registered. With it visible the coronary-sinus mesh face 583 was 0.222135 mm closer; no chart coordinate was returned. |
| Turned-away, opaque unregistered and empty views | A nearer unregistered sheet at a half turn blocked the earlier point; the interior-facing chart test and empty background also returned no chart point. |

This is not physical touch, a performance test, a clinical measurement or a working on-heart planning editor. Only 6/26 sites register. The existing surface lengths (63.669759 and 47.146394 mm) still differ from the flat demo chart (61 and 46 mm) by more than its allowed 0.5 mm. An edited geometry asset voids the current proof; it must never be treated as registered by copying its file name.
