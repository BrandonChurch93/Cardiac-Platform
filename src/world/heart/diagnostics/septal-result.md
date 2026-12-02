# Septal partition: separated tissue survives; the oblique second light fails

Retain the construction as a bounded diagnostic, not a visual result. Seven separated interiors persist, the actual native-indexed wet boundary moves, and exact query-time clipping removes material inside the real vessels. But the fixed second light in the oblique pose gives a gradient change of only 0.01196 per authored mm against the required 0.015. No image, product edit, alternate source, or post-result parameter adjustment.

## What geometry changes

The native daughter course supplies the longitudinal direction. One warped longitudinal septum, side-specific terminating forks, and a partial depth-wise shelf partition a finite three-dimensional bank. Lipid interiors occupy the eroded complement of those separating sheets. No ellipsoids are summed and no boundary is stamped onto the skin. A membrane with tension and bending receives a distributed load integrated over pocket depth. It changes 246 existing vertex positions by moving them in the junction-chart outward direction; it does not add a cap or another visible mesh. This is authored art, not a medical model.

- Seven substantial uniquely labeled components exceed 0.025 mm³ on both 0.055 mm Cartesian lattices, with a half-cell shift in all axes. There are also two and four subthreshold fragments respectively. The seven substantial volumes are 0.417–1.977 mm³ on the first lattice and 0.417–1.984 mm³ on the shifted one.
- All seven cores agree at all nine witness points on each of three orthogonal cuts. Six are the first lipid interior encountered along both viewing directions; number 7 is genuinely beneath number 5 in both. The predeclared unseen plane intersects 5 and 7 in distinct regions. These are geometry/ray results, not evidence that a viewer will perceive lobules.
- The entire shell retains 149,500 triangles and its original indices, versus 163,054 in the rejected over-allocation. There are 203 primary test faces, 280 neighboring face pairs, no triangle turned more than 90° from rest, and no new indexed seam. The local median/P95/max physical height change is 0.0673/0.1380/0.1704 mm; P75 actual face rotation is 5.03°. Boundary-edge P95 dihedral changes from 45.15° to 44.88°. The four previously documented remote multi-fan vertices remain inherited, not repaired.
- Minimum actual 3-D FJ2645–host clearance inside x=4.50–8.75 mm rises from 0.152261 to 0.230847 mm, with no triangle intersection in either case. This is not a full-host self-intersection audit. The original POSITION pin cannot be transferred to the diagnostic coordinates. The index/draw allocation fits; GPU cost of exact query clipping is unmeasured.

## Why the negative holds

The table measures RMS change in spatial light gradient against flat paint on the unchanged triangles. Both controls keep neutral pigment and a single fixed-roughness dielectric response; no colors or source-image pixels were used. The existing atlas normal-smoothing rule is a separate post-gate audit, not a second candidate.

| Pose | Light | Actual faces, per mm | Existing smoothing rule, per mm |
|---|---|---:|---:|
| Front | A | 0.04640 | 0.03933 |
| Front | B | 0.02769 | 0.02104 |
| Oblique | A | 0.13917 | 0.08178 |
| Oblique | B | 0.01196 | 0.00465 |

The fixed oblique B half-vector is poorly aligned with this patch: the smoothed median normal-to-half-vector angle is 44.69°, versus 22.46° for oblique A. Smoothing reduces P75 normal rotation to 2.58°. The recipe therefore proves material separation and actual shallow relief, not a sufficiently strong gradient under both lights. Stronger light-A response cannot substitute for the failed light B.

An adversarial add-on duplicates the 203 deformed faces and translates them 0.120 mm without changing their normals. With directional illumination, interior intensities differ from the genuine surface by at most 3.2×10⁻¹⁵. Attachment is distinguished by geometry, not reflectance: the duplicate introduces a separate component and 49 free rim edges. All 609 independent triangle-section rays through it meet two near-facing interfaces with a 0.120 mm intervening gap; the true patch is the original shell itself. The duplicate would also move corresponding points against the host by 0.0742 mm front and 0.0478 mm oblique in projection. No view was rendered.

The field gates the final queried value against exact indexed triangle intersections at that XY, not against an interpolated pre-clipped texture. Across 140,302 forbidden query points above the roof or inside FJ2631/FJ2645, the maximum returned lipid or septal fraction was zero at 0.005, 0.025 and 0.060 mm offsets. Ungated fields and permitted exterior-to-lumen witnesses returned nonzero values, so the test was not trivially empty. An independent solid-angle oracle on both complete source vessel polygon sets identified 835 interior face-normal probes at these offsets, with no ambiguous points or nonzero returns. These finite samples do not certify every possible deployment or interpolation.

## Reproduce without drawing

From the repository root, run:

```sh
OPENBLAS_NUM_THREADS=1 python3 src/world/heart/recipe/septal_test.py | cmp - src/world/heart/diagnostics/septal-frozen.json
OPENBLAS_NUM_THREADS=1 python3 src/world/heart/recipe/septal_limits.py | cmp - src/world/heart/diagnostics/septal-limits.json
```

Preregistration `0ab8386`; geometry freeze `a36dc05`; frozen test `a7765b2eef6a9eb8471a658531b58305f03a3976`. The two independent primary runs returned byte-identical JSON, SHA-256 `99b3a4a29b7ccf2ba1a7b3ecc7109237a89385cf365c45a25eb1d2a06683e5ba`. Frozen recipe SHA-256 `7559e2b6990bd724a1a7eea1914cb53b1fef2eed1b598ff22869eb2d66ec75e5`; frozen-test SHA-256 `d9842a52b4a869453e11215fefa1e3d7bca0455ab7171c62af966c18c4876cff`. The JSON records GLB, original POSITION/index, approval and experimental POSITION hashes. The local source-member checksums are FJ2631 `cfc23169e7f3f4397a6af0f020df798a0ef438ab51b9b47546895f5ae976347f` and FJ2645 `f28e774d2720ef81fb83979e9c7af1a7fd3d9c841b6dcebe71f0d30e5d017520`. Python 3.14.8, NumPy 2.5.5, SciPy 1.18.1; no new dependencies. The [BodyParts3D provider's credit](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) and [CC BY 4.0 adaptation terms](https://creativecommons.org/licenses/by/4.0/) are unchanged. Only the lead decides what to try or show next.
