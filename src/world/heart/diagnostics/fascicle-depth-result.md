# Keep the buried section; reject this fat-bank construction

The canonical model contains a measurable transition on FJ2645: about 1.69 mm of central cover at 5 mm of daughter arc length, dropping to 0.31 mm at 8 mm. Between chart x=4.50 and 8.75 mm the actual vessel surface does not touch the closed host. An original three-dimensional material exhibits depth-dependent attenuation, but it does not put a fat bank over this interval. A render would confuse visibility of a buried absorber with evidence of a convincing adipose/stromal transition. None was made or is requested.

## What geometry was measured

The existing canonical GLB was read, not edited. FJ2631 and FJ2645 are the product's adapted, redraped descendants of the [BodyParts3D archive](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/partof_BP3D_4.0_obj_99.zip). The cached source polygons match the two SHA-256 values in `atlas-members.json`. The [provider's notice](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) is “BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International”; [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) permits commercial adaptation with attribution, licence link and changes indicated, without implied endorsement. The host is an authored adaptation; measured gaps are not anatomy from an unaffected original specimen. The original fibrous and lipid fields in this experiment are procedural art, not licensed scans, external models or sampled source pixels.

The x axis is a chart tangent at the native junction of the adapted vessel courses; it is not daughter arc length. Two-sided triangle intersections on 0.025 mm-spaced transverse section rays determine cover and column chord, not centerline-radius subtraction. A second audit clips vessel faces to x slabs, then tests vertex/face, edge/edge and edge/face features against the actual host faces; the 2 mm bounding-box exclusion cannot omit any closer-than-2 mm pair.

- Restricted slab x=4.50–8.75 mm: 74 clipped daughter triangles, 38,800 candidate pairs, zero intersections, minimum unsigned 3-D clearance 0.152261 mm. The independent inside witness has odd upward-ray parity, and every exterior shell edge has two incident triangles.
- Wider slab x=3.40–12.10 mm: 51 unique intersection witnesses reaching from x=9.175445 to the cut at 12.10 mm. The sampled lateral gaps at daughter arc lengths 11 and 12.5 mm are negative. Do not extrapolate the restricted slab's result to the rest of the vessel, or imply contact throughout.

| Daughter arc length, mm | Central cover, mm | Minimum sampled transverse cover, mm | Native central neutral contrast, % |
|---:|---:|---:|---:|
| 3.5 | 1.514 | 1.211 | 0.367 ± 0.025 |
| 5.0 | 1.686 | 1.684 | 0.105 ± 0.012 |
| 6.5 | 0.868 | 0.741 | 0.872 ± 0.048 |
| 8.0 | 0.314 | 0.300 | 8.457 ± 0.212 |
| 9.5 | 0.323 | 0.243 | 8.782 ± 0.225 |
| 11.0 | 0.082 | −0.074 | 36.957 ± 0.274 |
| 12.5 | 0.060 | −0.028 | 40.419 ± 0.358 |

Parent control: 1.339 mm central cover, 0.288 mm minimum transverse cover, 0.408% ± 0.026 percentage points native contrast. A fractionally exposed flank must not be interpreted as a clinically penetrating vessel. All units, sizes, test cutoffs and optical lengths here are artwork coordinates and assumptions.

## Original material and its falsifier

620 finite 3-D arbors and 1,240 daughter branches carry 9,282 individual curved fiber paths. Lipid deposited from 550 separate spatial source clusters diffuses through the resulting permeable scaffold. No cell boundary is elevated or extruded. The experiment changes no shell positions, normal vectors, indices, assets, materials or product registration. Its 0.12 mm numerical lattice is intermediate CPU data, not a proposed runtime texture. No source pixels, renderer or wet-film normal map are read or produced.

The broad chart passes the non-extrusion check: compositions at 0.20 and 1.00 mm beneath the actual host correlate at 0.052 for fiber and 0.467 for lipid. But the restricted above-vessel bed fails: among 8,260 voxels within 1.30 mm in the chart plane of the course and 0.05–1.25 mm beneath the host, only 12 have lipid concentration above 0.20 (two clipped components of 11 and 1), and zero exceed 0.35. About 9.36% exceed fiber concentration 0.35. Elsewhere in the larger chart, 9.18% of 3,344 near-surface sites exceed lipid 0.35. These are authored unitless concentrations. Nonconstant material elsewhere is not evidence of fat beneath this window.

## Paired transport and ablation

At each probe, isotropic random flights explore the actual XYZ volume; scattering length and absorption vary with local stroma and lipid. Each path is evaluated twice with identical trajectories, first without vessel absorption and then with an added absorber inside the polygon-derived lumen interval. Contrast is one minus their ratio of returning neutral light. The computation has no display colors, drawn lines, coat, highlights, scene camera or visual score. At daughter arc length 8 mm the controlled experiment translates the lumen vertically to set cover; the separate native test table above never moves it.

| Central cover control, mm | True volume contrast, % | Depth-extruded control, % | Mean two flanks / center, true volume |
|---:|---:|---:|---:|
| 0.12 | 23.883 ± 0.361 | 23.782 ± 0.434 | 0.297 |
| 0.42 | 5.010 ± 0.104 | 4.817 ± 0.149 | 0.525 |
| 0.85 | 0.861 ± 0.052 | 0.771 ± 0.032 | 0.679 |

Flanks are ±0.65 local vessel widths from the center. The predeclared depth and lateral-spread gates pass, but the surrogate repeating its 0.20 mm sub-surface composition down each column also strongly attenuates with depth. At the deepest control their difference is about 0.09 percentage points, statistically detectable in these runs but too small to identify a convincing fibrous bank. At the shallowest control the difference lies below the Monte Carlo uncertainty. Do not equate attenuation, field variation or a clearance minimum with material success.

Results combine two independent transport seeds, 20 batches × 1,024 flights per seed per probe; ± denotes approximate 95% Monte Carlo uncertainty only, 1.96 times combined standard errors. It excludes discretization, material choices, camera and spectral uncertainty. The worst residual boundary/cap weight in the native runs was below 0.003% of no-vessel returning weight. The scalar fields repeated byte-for-byte; the random walks were independently reseeded. The mesh remains pinned by its original POSITION/index hashes. Zero triangles or runtime dependencies added; no motion, images or product modifications.

## Decision and replay

Retain the constrained covered-to-shallow geometry interval and the counterfactual harness. Reject the seeded tissue realization as a source of visible lobules at this location; re-rolling a seed until it lands above the course would not fix the missing construction constraint. A future different construction should form a lipid-bearing bed from an independently specified tissue-volume boundary condition, then prove multiple separated lipid-rich interiors interwoven with stroma inside this fixed region before testing vessel visibility again. If depth-extruded controls continue to explain almost all of the optical response, no distinctive volumetric appearance has been demonstrated.

Source `109f0bdc99cf52e9847054cc975b450d46cea48b`. Numerical output and two independent seeds are in `fascicle-depth-data.json`. From the repository root, run `OPENBLAS_NUM_THREADS=1 python3 src/world/heart/recipe/section_clearance.py`, followed by `OPENBLAS_NUM_THREADS=1 python3 src/world/heart/recipe/porous_transport.py 137809 20 1024` and the latter again with first argument `801223`. The programs emit JSON text to stdout only.
