# A synthetic chart attached to the exterior

This adapter registers only part of the invented Wren wall chart, on the actual indexed rest exterior from world revision `e8dc96cb37d2b080af810800cc7ad5e7076f9dd4`. It does not import scans, infer a clinical location, establish tissue identity, map wall depth to anatomy, or prove that a pointer selected the right place in a rendered view. It creates no pixels. The three-layer engine, cell times, editable stroke coordinates and frozen case results are unchanged.

## Reproduce without a render

~~~sh
sha256sum src/world/heart/cardiac-atlas.glb
node --test src/engine/*.node-test.mjs
node src/engine/registration/check.mjs
node src/engine/registration/check.mjs --mask
node src/engine/registration/check.mjs | diff -u src/engine/registration/measured.json -
~~~

`measured.json` is the output for this pin. The mask command additionally prints accepted inclusive ranges of integer u for every row v. It is not a continuous coverage guarantee: resolve each fractional hit and validate complete strokes. Node 20.20.2/Linux x64 was used; no runtime network, new packages, images or copied mesh are required.

The GLB SHA-256 is `923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc`. The offline reader checks the whole GLB before reading the primitive. In a browser the adapter takes the already-loaded outer geometry, snapshots the Float32 POSITION and Uint32 index arrays, and checks their separate SHA-256 digests with Web Crypto. It does not hash a caller's string or accept a geometry with merely the right size. A new surface or winding order needs a new measured registration. The heart team's existing BodyParts3D attribution, adaptation record and CC BY 4.0 credits are in `src/world/heart/RECIPE.md` and `ASSETS.md`; no geometry is included here.

## Patch definition and measured limits

The synthetic placement is a unit-scale, orthonormal tangent-plane chart over the lower viewer-right front exterior, the side that faces the default camera (re-pinned on 5 December 2026; before that it lay on the lower viewer-right/posterior exterior). This is a geometric description of the showcase mesh coordinates, not an electrophysiological identification. Origin, basis construction, in-plane roll, projection depth, permitted XYZ bounds and minimum normal cosine are in `pin.json`. Several candidate frames were compared to place both authored plans on a continuous region while retaining a portion of the pacing origins; the chosen frame is not an authoritative anatomical fit. No chart axis is scaled.

The chart is not drawn on a plane. Every projected query uses a 2 mm spatial bin of real indexed triangles, computes signed 2D barycentric coordinates and recovers the corresponding 3D point in those triangles. The nearest outward intersection must be inside the physical patch; a nearer disallowed surface cannot be skipped in favour of a deeper one. Distinct local sheets, a back-facing or grazing triangle, misses and off-patch points have no anchor. The distant opposite wall of the closed heart is outside the patch slab and is not an alternative fit. Coincident hits at an actual shared edge/vertex are the same surface point; the lowest incident index resolves ties deterministically. Reverse lookup projects a supplied rest point and requires reconstruction error at most 0.00001 mm, rather than snapping it onto a nearby face.

| What the check measures | Result on pinned geometry |
|---|---|
| Integer chart centres with unique valid anchors | 3,035 / 5,120 (59.28%) |
| Integer centres rejected | 814 outside physical patch; 1,066 ray misses; 180 ambiguous; 25 grazing |
| Valid pacing-site IDs (zero based) | 7, 11, 15, 19, 23. The remaining 21 are not on this patch |
| Maximum chart → rest → chart error over accepted centres | 1.59 × 10⁻¹⁴ mm |
| Maximum rest → chart → rest error | 2.76 × 10⁻¹⁴ mm |
| Original mesh topology | 74,734 exterior vertices, 149,500 triangles |

Tiny inverse errors verify that the same triangle was recovered; they do not imply that chart and physical lengths agree. To measure a continuous lifted stroke, split the chart polyline at projected triangle boundaries, depth/patch boundaries and depth-order changes, then sum the 3D lengths of pieces on individual faces. This measures the specified projected track, not a shortest-path geodesic between its endpoints. A rejected interval or even a rejected boundary point prevents a complete length: `surfaceMm` is null, with explicit covered distances and reasons. Nothing bridges holes with a straight chord.

| Stroke | Engine chart (mm) | Pinned surface (mm) | Difference (mm) |
|---|---:|---:|---:|
| V1 line 1 | 18 | 19.1058 | +1.1058 |
| V1 line 2 | 19 | 21.1241 | +2.1241 |
| V1 line 3 | 24 | 24.2148 | +0.2148 |
| V1 total | 61 | 64.4447 | +3.4447 |
| V2 entrance | 28 | 29.4548 | +1.4548 |
| V2 exit | 18 | 18.2289 | +0.2289 |
| V2 total | 46 | 47.6837 | +1.6837 |

All five paths were continuous. Neither plan total meets the case's 0.5 mm physical-length tolerance. Do not label the engine's 61/46 mm as lengths measured on this heart. Likewise the exposed surface is not the inside surface where the fictional treatment originates. The three engine depth layers have no measured correspondence to three mesh surfaces. Do not mark the world-space measurement, pacing or on-heart picking gate passed.

## Browser handoff

Import `registerExterior` from `./surface.mjs`; the TypeScript contract is `surface.d.mts`. At setup, pass the actual pinned exterior's position and index attribute arrays once, not the four cavities, vessels, skin normals, screen coordinates or transformed world vertices. The precomputation is not suitable for a pointer-move loop. On this 4-vCPU sandbox one standalone Node run measured 150.63 ms to verify/snapshot/index the geometry and 294.32 ms to query all 5,120 centres once. This is not a browser or handset timing.

~~~js
const reg = await registerExterior({
  positions: exterior.geometry.getAttribute('position').array,
  indices: exterior.geometry.index.array
});
const hit = reg.toSurface([34, 22]);
if (hit.ok) {
  // Use the renderer's real beat mirror on each ORIGINAL vertex, in mesh-local mm.
  const xyz = reg.attached(hit, (rest, vertexId) => deformVertexAtBeat(rest, vertexId));
  // Apply the organ's local-to-world matrix only after interpolation, for drawing.
}
~~~

- `toSurface([u,v])`: returns an immutable anchor with the actual triangle index, vertex indices, barycentrics, UV and rest XYZ, or a typed rejection. `fromRest(localRestXYZ)` verifies the inverse. `fromFace(faceIndex,bary)` checks the exact indexed face and coverage; use it to restore a saved anchor after the pin is checked.
- `fromDeformedFace(faceIndex,hitLocalXYZ,[currentA,currentB,currentC],incomingRayLocalDirection)`: for the actual nearest visible triangle from the current view, compute barycentrics in that deformed triangle, reject camera-backfacing, degenerate, outside or noncoplanar hits, then recover the rest anchor. The three supplied positions must be the deformed versions of that triangle's original indices, in the same order. No nearest-triangle search in a screenshot is performed.
- `attached(anchor,deformVertex)` or `attached(anchor,[currentA,currentB,currentC])`: interpolate three deformed vertices with the anchor's weights. In the explicit-array form order vertices by the returned `anchor.indices`, including after canonicalizing a shared edge. Deforming an interpolated point instead is not equivalent to interpolation of the shader-deformed triangle. Only anchors issued by that registration instance are accepted; reconstruct saved ones from their face and barycentrics.
- `measureStroke(path)`: returns chart and verified surface lengths separately. Supply unsmoothed picked local UV strokes; partial results have no total physical length. The two endpoints alone need not reveal an intervening fold. An example in tests is [31,18] → [33,18].

The integration still owns camera occlusion, deformed ray hit acquisition, pose and matrix timing, pointer-to-case state, disallowing invalid edits, and device/view testing. A raycaster against static CPU vertices of a GPU-beating mesh is not evidence that a visitor picked the visible tissue.
