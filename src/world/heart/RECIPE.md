# Registered atlas heart study

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International.

[Official catalogue](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) · [official data licence](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) · [licence correction applying to files in this archive](https://dbarchive.biosciencedbc.jp/update_histories/180) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). No endorsement is implied. Preserve this wording, licence and adaptation notice in the product credits. Every case is invented; the source here is the published polygon atlas, not clinical or patient imagery.

## Rebuild

From the repository root, run `npm ci`, `python3 src/world/heart/recipe/fetch.py`, then `OPENBLAS_NUM_THREADS=1 python3 src/world/heart/recipe/derive.py`. No signup, paid tool, image generation, network-at-runtime, reference textures or source scans are used. Python's standard library uses the project's strict archive range reader; its bounded 86-entry cache is ignored. The offline derivation uses the workspace's NumPy 2.5.5 (BSD/MIT-compatible component notices) and SciPy 1.18.1 (BSD-3-Clause). Neither is added to the app or distributed. Compare the output hash against `atlas-members.json`.

The [source archive](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/partof_BP3D_4.0_obj_99.zip) is joined through the [official element crosswalk](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/partof_element_parts.txt). Exact member names, byte counts and SHA-256 for the geometry actually used, archive ETag and derivative hash are beside the GLB in `atlas-members.json`. Not every member of the bounded cache is an input. Run date 2026-12-02, zero generator takes. The approved R4-F and K1 hashes were verified before work and are not used in derivation.

## Adaptations and boundaries

The four named lumen surfaces and the two atrial walls are welded indexed atlas triangles. The atlas's ventricular myocardium group includes papillary muscles and valve tissue, not a continuous epicardium: do not label it as an intact body model. A sealed epicardial envelope is derived from the registered ventricular cavities and coronary extent, thickened and remeshed. Physical fat relief is modulated by distances to actual coronary trunks; seventy mesh objects include the two great-vessel stumps reconstructed from cross-section intersections and a hollow rolled lip. Source artery and vein triangles are draped to the adapted surface, not replaced with strings of beads. Position, face and lipid attributes are baked in the local binary glTF. No separate artistic or photographic surfaces are put on the back of the model.

The original seeded volume is sampled in rest coordinates for asymmetric marbling, directionally stretched fibre variation, micro-relief, membrane clearcoat and wetness. Code creates the neutral soft boxes and their directional complements. Atrial shortening leads ventricular systole; basal descent, opposite rotations and radial shortening follow config, with a CPU picking/label mirror of the deformation field. All components sample the same field so branches do not float off during the beat.

This is a demo specimen and work in progress. This checkpoint does not verify diagnostic wall thickness, final 4K close framing, matched silhouette, tier performance or quality. Chamber volume shells are hidden for the exterior view but retained individually. All quality/phase gates remain the lead's responsibility.
