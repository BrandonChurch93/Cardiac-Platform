# Intrinsic chart experiment: measured, not selected for the editor

5 December 2026: this experiment measures the back-wall place the product used before 5 December 2026 (the box and outward direction in `construction.json`); the product's pin (`src/engine/registration/pin.json`) now stands on the front of the heart. Nothing here was run again.

An unscaled tangent projection is not an intrinsic parameterization. This separate, offline candidate assigns UV coordinates to actual exterior vertices by minimizing a conformal energy constructed from intrinsic triangle edge lengths. It calibrates one axis with a straight 15 mm geodesic across the mesh. It does **not** make the 80×64 case chart isometric, cover every pacing site, or establish that a visitor picked the intended tissue.

The construction and the 100 held-out probe definitions were committed first (`f297c69`). The case-blind solver and mesh helpers were frozen at `7348cffcb9b7ca03e8a25db1bee2bf387384141a`, before either plan was read into the experiment. No position, scale, pin, boundary or probe was changed after evaluation. The pre-existing engine, registration diagnostic, commercial credits, UI and case JSON are untouched.

## Reproduce on the pinned mesh

From the repository root, no install or renderer:

~~~sh
sha256sum src/world/heart/cardiac-atlas.glb
OPENBLAS_NUM_THREADS=1 python3 -B src/engine/intrinsic/construct.py
OPENBLAS_NUM_THREADS=1 python3 -B src/engine/intrinsic/test_intrinsic.py
OPENBLAS_NUM_THREADS=1 python3 -B src/engine/intrinsic/check.py
OPENBLAS_NUM_THREADS=1 python3 -B src/engine/intrinsic/check.py --full --mask
~~~

`measured.json` is the fourth command’s output. The last additionally emits every held-out result, all 67 geodesic face IDs and leg lengths, and the complete accepted integer-centre mask. The formula/seed/site enumeration comes from the existing offline engine CLI, and is read **after** the map is built. No runtime network, WebGL, screenshot or patient scan is used. Linux x64, NumPy 2.5.5 and SciPy 1.18.1 are the same already-present offline geometry tools used in the heart recipe. Sparse numerical last digits are not portable assertions; the vertex UV array hashed after rounding to micrometres is `611fd07d155855d796b85bd4a93e2123c1a74254f3122c09513db34e76a0529a`.

The whole GLB SHA-256 is `923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc`. The loader accepts only the pinned “Fused epicardium and outflow walls” muscle primitive. The existing atlas’s attribution and adaptation notices are in the heart recipe and project asset credits. Nothing is rendered or duplicated here.

## How coordinates and inverse work

The XYZ bounds, outward-facing limit, seed ray, orientation hints and intrinsic length pin are in `construction.json`. The first anterior-directed (positive Z) ray crossing at fixed rest (x,y) = (20,−24) lands on indexed face 145948. The initial U direction is the projection of positive rest X onto this face. Across each adjacent triangle, the geodesic retains its signed component along the shared edge and continues into the neighbour; it is not a shortest route on graph edges, a straight 3D chord, or a trace on the prior chart. A would-be continuation through a vertex pole, missing edge or nonmanifold edge fails rather than selecting a continuation. The actual path reached face 20872 through 67 faces with exactly 15 mm summed arclength.

Each triangle's 2D local edge basis is reconstructed by the law of cosines. The sparse area-weighted least-squares Cauchy–Riemann equations measure the map’s deviation from conformality. The two measured interior barycentric points constrain four coordinates, fixing rotation, global scale and translation without a plan-derived scale factor. V is oriented toward positive rest Y. Pin error was 1.42 × 10⁻¹⁴ mm. Only the ends of that calibration path are pinned; the straight UV line between them lifts to a different 15.0068 mm path. This is not a global geodesic-distance coordinate for every pair of points.

`chart.Chart().to_surface(uv)` finds all containing intrinsic UV triangles, verifies orientation and shared indexed topology and recovers the actual barycentric rest position. `from_rest(xyz)` finds and verifies the outward-visible rest surface before mapping barycentrically back to UV; `from_face(face,bary)` checks the supplied indexed face and inverse. An outward orthographic visibility test against the **entire** exterior, including potential occluders outside the chosen patch, rejects hidden or ambiguous hits. This outward direction is only a patch validity check, not a substitute for the live camera. No method snaps to the nearest allowed triangle, clamps a point to the patch or invents a fallback location.

`measure(path)` clips each segment at intrinsic triangle edges, then again at potential occluder edges and depth transitions for every lifted piece. It sums 3D lengths on the actual indexed faces. A hole anywhere, even between two valid endpoints, gives a null total with covered distances and explicit reasons. The tests independently trace all five complete case strokes by intersecting them with **all unique mesh edges**, verifying the lengths without the production clipping algorithm. This is the length of the supplied lifted track, not an unconstrained shortest geodesic.

## Coverage, seams and metric error

The connected construction uses 13,267 exterior triangles, 7,049 vertices and 20,370 edges. It is not a topological disk: Euler characteristic −54, 31 boundary-graph components and 25 boundary vertices of degree other than two. There are no nonmanifold edges, flipped faces or singular UV triangles on this pin. Nevertheless, convex-polygon clipping detects **eight positive-area overlap pairs** above 10⁻⁸ mm², summing to 0.02817 mm² with multiplicity. For example, faces 74611 and 84796 both contain UV (55.26773434, 41.72485210); the forward API rejects it. A no-flip count is not evidence of injectivity.

The editable rectangle extends from (0,0) to (79,63), an area of 4,977 mm². Even counting overlapping triangles multiply, their clipped area in this rectangle is only 3,341.6898 mm². At least **1,635.3102 mm² is uncovered** before the additional visibility exclusions: this is a continuous bound, not an estimate from the samples.

Of 5,120 chart centres, 3,357 pass both uniqueness and visibility. The other centres are 1,737 outside the parameterized patch or in holes, 10 on ambiguous local sheets and 16 hidden or not on the visible surface. At integer resolution the accepted mask has three four-connected components and eight enclosed holes (sizes 5, 3, 2, 2, 2, 1, 1, 1 cells); these are not a count of all subcell holes. Independently, 11,950 of 13,267 patch-face centroids pass the reverse test; 1,047 are outside the case rectangle, 171 not outward-visible and 99 ambiguous. Maximum accepted centre UV round-trip error was 3.18 × 10⁻¹⁴ mm. This tiny arithmetic error does not describe physical length accuracy.

Only pacing IDs **18, 19, 22 and 23** genuinely register. The other 22 have no valid candidate; the earlier tangent chart covered six sites and remains separate. Do not select one chart per favourable point without a verified common coordinate system.

Intrinsic conformality mostly preserves local angles, not scale. Before visibility filtering, physical-area-weighted median principal lengths were 0.947 and 0.952 surface mm per chart mm; the 95th percentiles were 1.096 and 1.132. Overall extrema across the constructed triangles were 0.792–1.933. Median anisotropy was 1.0047 and its 99th percentile was 1.0801. Near-isotropy is not unit scale.

These are the fixed 10 mm held-out strokes. Each direction has 25 prespecified centres; none was selected for completeness. Errors below use only completed strokes, with all attempted counts preserved:

| Direction | Complete / attempted | RMS error (mm) | Largest absolute error (mm) |
|---|---:|---:|---:|
| Along U | 13/25 | 0.699 | 1.126 |
| Along V | 12/25 | 0.611 | 1.164 |
| Diagonal U+V | 13/25 | 0.697 | 1.157 |
| Diagonal U−V | 12/25 | 0.614 | 1.144 |
| All | 50/100 | 0.658 | 1.164 |

Only 16 of 100 were both complete and within the case's 0.5 mm tolerance. The median absolute error over the 50 complete strokes was 0.557 mm; signed errors ranged from −1.164 to +0.941 mm. Results include partial tracks that encounter UV overlap, holes, ambiguous sheets or occlusion; incomplete tracks are never assigned a total.

| Recorded stroke | Case chart (mm) | Surface track (mm) | Surface minus chart (mm) |
|---|---:|---:|---:|
| V1 line 1 | 18 | 18.609715 | +0.609715 |
| V1 line 2 | 19 | 17.706251 | −1.293749 |
| V1 line 3 | 24 | 22.132032 | −1.867968 |
| V1 total | 61 | 58.447999 | −2.552001 |
| V2 entrance | 28 | 28.926459 | +0.926459 |
| V2 exit | 18 | 16.575785 | −1.424215 |
| V2 total | 46 | 45.502244 | −0.497756 |

All five recorded paths trace continuously. **No individual recorded stroke meets ±0.5 mm.** V2's aggregate happens to fall 0.002244 mm inside the tolerance only because its two errors cancel. It is not a passing physical plan, and is not grounds to retune its coordinates.

## What a second chart would need

The missing pacing origins occupy the invented chart’s low-U healthy slab, not 22 identified physical tissue locations. A second chart needs an independently declared adjacent exterior domain and genuine overlap with this one, not extrapolated UVs, per-site nearest vertices, or a scale picked from these failures. A proposed transition must be measured bidirectionally on common indexed faces, agree on orientation and beat-attached barycentrics, and provide unambiguous ownership at shared boundaries rather than “try the other chart if this fails.”

Then re-run coverage at all 26 sites, complete cross-seam arbitrary strokes, the same residual and fold/occlusion tests, and a fresh held-out set. A second chart by itself does not correct this chart's local scale error: metric-accurate stroke lengths must still come from the physical lifted path and must be reconciled with the fixed case constraints without hiding discrepancies. This offline experiment changes no application integration or approval status.
