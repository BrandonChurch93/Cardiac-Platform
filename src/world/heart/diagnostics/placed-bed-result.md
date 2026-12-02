# Do not render the placed FJ2645 bed

The authored cluster reaches the correct location and produces real sub-surface sections. It fails both predeclared optical comparisons, and its coarse representation leaks into the vessel. No pixels were generated, no production surface or material changed, and there was no post-holdout adjustment. Keep this as a negative.

## What survives and what fails

| Preregistered measurement | Result |
|---|---|
| Placement at daughter arc lengths 5.0 / 6.5 / 8.0 mm | Lipid ≥0.35 occupies 29.47% / 25.29% / 26.06% of each cut; veil ≥0.25 occupies 12.52% / 13.02% / 3.93%. These are dimensionless authored material thresholds, not histology. |
| Near / far at 0.20 / 0.80 mm under the host | Six / three lipid interiors in the layers. The frozen held-out Cartesian plane cuts two lipid interiors and two veil sections, at 24.57% and 6.14% occupancy. |
| Three-dimensional separation | Lipid occupies 23.58% of 157,437 bed samples. All nine named bodies contribute 0.057–0.762 mm³ each, but their ≥0.35 interiors form one large connected mass. Shifting the sampling lattice produces only a four-voxel satellite. Separate donor IDs or attractive sections are not proof of nine distinct lobules. |
| Exact host and lumen boundary | At sampled analytic sites, material-positive centers are ≥0.0575 mm under the top and, under a vessel footprint, ≥0.0453 mm from its interval vertically. None lie inside a lumen. Host/lumen gating removes 1.51%/5.15% of raw lipid mass and 0.90%/15.03% of raw veil mass. These are sample bounds, not global Euclidean material distances. |
| Coarse transport interpolation | At 0.02 mm outside the true host, 7.89% of sites retain material >0.03. At 0.02 mm inside FJ2645, 14.73% retain >0.03 and 0.75% exceed 0.35. This invalidates an unconditional no-leak claim. |
| Native topology and allocation | 149,500 shell triangles, zero added, versus 163,054 in the rejected contact patch. The covered slab x=4.50–8.75 mm still clears by 0.152261 mm; 38,800 triangle pairs, no intersection. All 224,250 shell edges have opposite paired directions; one component and no open edge. Four pre-existing vertex pinches have two disjoint link cycles each (16265, 25247, 25927, 26923), all at chart x below −32 mm, well outside this bed. Thus edge-closed, not globally vertex-manifold. |

## The decisive controls

First / second numbers below are native vessel contrast and absolute neutral light returned, both in percent. Both named primary detectors are lateral, at ±0.65 local vessel widths. Each value uses 49,152 trajectories in two independent seed families; these are transport measurements, not display values or clinical measurements.

| Model | Negative flank, s=6.5 mm | Positive flank, s=8.0 mm |
|---|---:|---:|
| Full placed volume | 1.429 / 65.276 | 2.658 / 65.663 |
| Depth only, pooled over the bed laterally | 1.339 / 66.590 | 2.685 / 64.432 |
| Local 0.20 mm composition extruded through depth | 1.344 / 65.947 | 2.697 / 66.458 |
| Lipid optical contribution removed | 1.313 / 65.068 | 2.715 / 63.342 |
| Veil optical contribution removed | 1.580 / 66.388 | 2.777 / 66.523 |
| Both contributions removed | 1.471 / 66.009 | 2.764 / 64.169 |

Neither flank reaches a 1.0 percentage-point contrast change or a 2.0-point return change versus both simplified controls. Left–right full-minus-neutral vessel-contrast differences at the three transverse stations are only +0.024, −0.001 and +0.036 points; the geometry accounts for nearly all lateral vessel contrast in this model. The supplementary column-mean control and the approximate Monte Carlo intervals are retained in the expected JSON. The coefficients, 0.12 mm optical grid and neutral incident law are assumptions; they do not prove that no physically different material could work.

## Offline replay

Preregistration `b8c6b4a` preceded any construction or cut reading. Material and cutting planes froze at `770810b`; the runnable diagnostic is `2679e070aedf6d601039cc3ab5695b1748f42fa5`. It reads the already attributed, adapted BodyParts3D polygons in the canonical GLB, not original specimen/stroma measurements. [Provider attribution](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) and [CC BY 4.0 adaptation conditions](https://creativecommons.org/licenses/by/4.0/) remain unchanged. The two approved image hashes are checked separately, never used to generate material.

Run `OPENBLAS_NUM_THREADS=1 python3 src/world/heart/recipe/placed_replay.py` from the checkout; `--structure-only` skips the long flights. It writes JSON to stdout and no image or asset. `placed-bed-expected.json` supplies reference results and SHA-256 hashes for the geometry, POSITION, indices, pin, approved inputs, original two source polygons, scalar fields and computation modules. Keep the failed construction off product and leave choosing a next method to the lead.
