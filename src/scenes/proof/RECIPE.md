# Cardiac Platform — Phase 0 calibration fixture

This is a technical scene for timing, not the finished anatomical model, a patient, or a clinical simulation. No external models, pictures, data, font or network request are used. The approved tissue and key-screen pictures inform the composition only; neither image supplies rendered pixels.

## Rebuild

Call `makeProof(THREE, scene, config, {heavy: false})` (the default) or `{heavy: true}` for the film stress fixture. Frame via `resize(width / height)` and `update(absoluteSeconds)`. The host supplies its WebGL2 renderer, positive-Z perspective camera, tone mapping and output sampling/post chain. The scene neither reads a clock nor renders on its own. Dispose before replacing it.

- Geometry: skewed polar ventricular mantle with a manually shaped tip and paired grooves; separate folded auricles, three variable-radius outlet/inlet tubes with recessed inner walls and rolled lips, asymmetrically branching tapered coronary paths, and an instanced lobulated fat ribbon. The rest envelope runs from minus to plus half the configured heart length. Squeeze and twist are intentionally simplified for this test.
- Maps: deterministic macro marbling, fat, direction, wetness and variation fields are bilinearly interpolated from a grid up to 512 square. Unique high-frequency fibre and pore values are evaluated per output texel. The three RGBA8 textures are sRGB albedo, tangent-space normal and linear packed coat-strength/roughness/thinness/specular-intensity. All upload and use their full mip chain. The fine detail of the heavy maps is not scanned biological information.
- Load: default mantle 144 by 100, three 512-square material maps. Heavy mantle 1024 by 736, three 4096-square maps and denser vessels. These are declared Phase 0 test levels, not known final film asset sizes. The `describe()` result derives counts from allocated geometry and texture dimensions; frame time, visible triangles/draws and GPU allocations require measurement by the host. Geometry totals include the five overlapping low-detail reflection taps.
- Room: generated half-float studio environment with three soft sources; reflected organ shape only, rendered beneath a translucent satin floor. The stage scale is separate; it is not itself a reflection. This cost model does not benchmark a full-resolution planar reflection target.
- Engraving: three beveled extruded plates with separate faces and edge lines; original vector-stroke glyph paths sampled deterministically into RGBA textures, applied on the front plane. No DOM fonts or canvas text dependence.

Run `npm test -- src/scenes/proof/proof.test.ts` from the repository root.
