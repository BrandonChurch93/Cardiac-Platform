# Linking a heart frame to its workspace

December 3, 2026 · 8:16 PM MT · Phase 2 private build work. The selected site and app, their retained installation and the Phase 1 result did not change.

## What ran

The lead fetched [the viewport adapter](https://github.com/BrandonChurch93/Cardiac-Platform/commit/9a8167e295eca3825654e823addc555437932edd) and replayed the frame, sampler and atlas tests from a clean detached checkout with the project's locked dependencies. **MEASURED:** 15/15 across three test files; the separate strict TypeScript check passed. The adapter is on the older presentation experiment, not on the [selected visitor source](https://github.com/BrandonChurch93/Cardiac-Platform/commit/2c72b0e951bc6e79c3c9274ac654e6d35f2b19cd). It is not a change to the installed application.

The experiment takes a caller-supplied rectangular region in the exact frame that was drawn, and converts it to coordinates within the canvas on the page. It refuses to give a position for an old frame, another canvas, changed route/case/layout, missing clipping bounds, or a region cut by the canvas or page. The successful cases use the actual draw routine and route resolver with a test renderer and supplied page measurements. They do not prove which piece of tissue was visible or which point a user selected.

## Is it the same surface in the selected build?

The lead independently recomputed the fingerprint of the complete staged distribution: `6422a5a96269577727b887d99700b0de2517abbec6fe163adbed378c419a6d4b`. For each of its three actual heart-resource importers, the lead read the content-addressed asset name and geometry boundary from the emitted JavaScript, checked the full asset hash, and decoded the geometry portion with the selected source's own unpacker and atlas reader. No renderer or browser was started.

| Delivered resource | Meshes decoded | Exterior position and index buffers |
|---|---:|---|
| Ordinary app heart | 66 | Both match the registration pin; 74,734 vertices, 149,500 triangles |
| First, lighter site heart | 1 | Both match the same pin and counts |
| Later site detail | 65 | No second exterior; this resource does not own another copy of that surface |

Both positive reads gave position SHA-256 `3d48db139b7b683861565ddbf95967f6d99414d9e02f45c101315c6c5a21a997` and index SHA-256 `45f55f7ca8c3abc862acdedc95b1c11af7acafbac63901a6d9cbad29028c8d21`. This is a match of resting geometry only. It does not establish a rendered pose, identical material, an unobstructed anatomical landmark, timeline synchronization, or a passing native close-up.

## Next connection

The selected visitor has a different drawing lifecycle: the same canvas moves between screens, the site queues a detail upgrade on an ordinary draw, and the Cases miniature temporarily draws at 192×192 before restoring the visitor stage. Do not copy the older renderer or let one of those frames masquerade as a case-workspace frame. Two source owners are connecting the existing transport to the selected draw routine and the committed case/layout, on separate branches rooted at the selected source. No overlay, material revision, new width study, release or final render is authorized by this check.
