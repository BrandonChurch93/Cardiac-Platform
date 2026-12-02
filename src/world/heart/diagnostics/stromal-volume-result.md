# Stromal volume: contact survives; optical read fails

Branch-only proof. Constructor `bac3bb279a4cdb6f5bb12d0505fb1a7e0674e2aa`, renderer `85b01a01c1c479dd79fbf30a66da473d21588788`, integrated base `a78abd0739924f7eee169be5de97d37d2349b745`. The two diagnostic views do not justify product use.

## What survives and what does not

The shared host supports real geometric cover and makes irregular, view-dependent wet reflections across the vessel and fatty bank. However, the fronts of the compartments form thick rounded outlines around smooth pockets, including a particularly conspicuous closed loop just above center. These read as waxy folds, not as irregular lobules partly obscured by fibrous tissue. The large red course stays saturated and broad in both views; the short diagonal receding passage attenuates only locally. The small branches can resemble red ink. The common wet response is demonstrable; perceptually convincing layered material is not.

The side of the main vessel was not optically occluded enough by the fine stromal weave. Positive geometric cover is not evidence that the viewer can see stratification. The numerical fields aggregate actual sampled columns into four moments; the renderer approximates lateral scatter using four nearby columns oriented to the incident light and view, not full volumetric transport. Its single film reflects one softened rectangular source. The half-float fields and render buffers are private diagnostics; no product shader or pin changed.

## Evidence and bounds

| Test | Result | Scope |
|---|---|---|
| Atlas contact | Parent/daughter junction gap 0; minimum sampled cover 0.115 mm; five successive daughter-cover samples 0.546, 0.118, 0.628, 0.200, 0.355 mm | 4,522 triangle-barycentric witnesses along the roof in the chart-height direction, not the global Euclidean minimum, self-intersection test, or a full-host proof. |
| Existing allocation | 149,500 shell triangles before and after; identical index array, 73,318 untouched vertices outside support, no second visible mesh | Crop submits 5,225 triangles in one draw. Two 640² RGBA16F scalar fields cost 6.25 MiB plus a 148,692-byte local mesh; no runtime certification. |
| Mesoscale relief | P5/P50/P95 −0.203/+0.008/+0.239 mm measured on the triangle-interpolated host relative to its broad contact-only substrate, after 0.23 mm smoothing | Maximum measured correlation 0.365 across chart-x shifts of 2, 3, 4, 5 and 6 mm. Does not prove perceptual nonrepetition or isotropy. |
| Join | All full-shell edges incident to two faces; 233 edges crossing the support threshold, external normals unchanged. P95 neighboring vertex-normal turn 19.084° → 19.305°; P95 adjacent face dihedral 31.579° → 31.896°. | No boundary-adjacent face normal rotates over 90° from rest. Inside the footprint, 14 face normals do rotate over 90° relative to their original normals: this does not by itself prove inversion, but interior deformation quality is unresolved. |
| Wet/optical variation | Roughness P5/P50/P95 0.144/0.220/0.319; thickness-weighted lipid fraction 0.092/0.502/0.788; stromal fraction 0.044/0.154/0.483 | Authored coefficients and fractions, not clinical or recovered source measurements. |

Two independent CPU constructions returned byte-identical mesh, volume, interface and JSON. Canonical atlas SHA-256 `923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc`; both approved image manifests passed. The private images were used for visual observation only and were never read by the constructor or shader. The recipe uses the real FJ2631 and FJ2645 centerlines from the existing attributed atlas and carried over the contact solve, not the rejected mesh, outlets, or visual fields.

The coarse and fine phase-field parameters (0.19 and 0.065 authored mm), stromal fiber integration (up to 0.91 mm per direction), and 20 depth samples from 0.035 to 1.58 mm are compositional choices. They give a visibly separated major-fold and finer-weave scale over an 11.5 mm crop; they are not biological measurements. The two-scale separation is detectable, but the finer weave does not convincingly interrupt the dominant macro rings.

## Private image receipts

Only one front and one oblique image at 552 × 408, 48 px per authored image-plane mm before foreshortening, frame 18 rest. Both use the same local rest anchor (15.13276, −12.96319, 46.03085), material, exposures and key direction; front +Z, oblique normalize(0.78, 0.29, 0.62). No WebGL errors. Local pose registration is diagnostic only: changed experimental POSITION invalidates product pin transfer; unchanged index count does not restore it.

- Front SHA-256: `bc707f33fb5121d822cf46b185527138286bc7c1c8ad7a15fdae5c53ddff3372`.
- Oblique SHA-256: `2fe056b2bb7035fb5340beb81f0ff3489998988810181f021766b1e0948c982d`.

No larger render, motion, post-render amendments to source, product change, or re-registration. Hold.
