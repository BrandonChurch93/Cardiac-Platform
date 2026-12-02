# Crown study: native field and front silhouette

Visual source `e8dc96cb37d2b080af810800cc7ad5e7076f9dd4` does not demonstrate a credible 80 mm tissue field. This is the maker's read, not independent review or a closure of H-001–003. Only one 3840×2160 macro was rendered on this pin; the unchanged rig, camera direction, lights, seed and clock are not candidate variables. The private images have not been committed.

## What survives at native scale

A physical flank with a contact edge is evident on the lower-right coronary course. Smooth film separates the strand groups, so this no longer resembles the preceding all-over scored hide. Yellow lipid regions have underlying rounded depth rather than merely a painted tint. These changes are visible in the native sheets, not inferred from triangle counts.

The upper-right crop shows repeated, conspicuous leaf- or loop-shaped fibre groups rather than branching, interleaved connective tissue. The lower-right lipid surface has conspicuous polygonal septa; over the high-angle lower-left surface these seams and glints form white angular facets. The muscle between fans is comparatively smooth and under-detailed. Much of the lipid reads waxy, and the local membrane never convincingly unifies the vessels, fat and muscle. The two open root mouths are outside the four native crop boxes; this field cannot establish outlet anatomy quality. No passing field width is recommended.

## Measurement and front outline

The paired native capture uses frame 18 at 30 fps, 180° shutter, 16 samples, 3840×2160, +Z/0° azimuth/0° elevation, width 80 mm at target. The ray from the camera side at x=4, y=−5 mm strikes front shell triangle 58230 at z=46.02387211944642 mm, or −0.7835334456510736 mm relative to the preceding membrane and +1.2430171639658738 mm relative to the original fused view. Source scale there is 0.0208333333 mm/px. Four unscaled 448×448 crops have upper-left coordinates (880,848), (1696,856), (2372,456), (2132,1320). The complete engine receipt, machine renderer and image hashes are in e8dc96c-native.json.

For the separate full 1280×720 frame-19 cheap inspect, run `python3 src/world/heart/diagnostics/outline.py <unchanged-R4-F-path> <frame-19-path>`. Input hashes are `076f5980a0ac13289148c25ab87590e65328e1ce4540010a31c8139ed94c1063` for the approved reference and `12dfb813bfaec9ab6b0eff508dc2dde6098e0c213850dc698651f393a35c0f01` for this full cheap frame. It was captured before lossless browser packing; the unpacked stream is tested byte-for-byte against the exact GLB SHA used for the native capture.

The existing front silhouette method uses RGB max>24 and R−B>5, the largest four-connected mask with holes filled, inclusive bounds, isotropic height 600 with integer-rounded width, nearest-neighbour masks, horizontal bbox centering in 700×600, no fitted transform. Reference bounds are [136,148,1531,2068], width 436 after height scaling; study bounds are [452,125,824,614], width 457. Intersection 167,886 / union 195,338 = 0.8594641083660117, up from 0.8112311238894501 and numerically above 0.85 for this one view. It is not a tissue acceptance score or validation of shape through a turn.

The exterior has 74,734 vertices, 149,500 indexed triangles and one component; each of LV/RV/RA/LA separately has one component. The five audited surfaces have two incident triangles on every edge; counts do not certify that every cavity lies inside the epicardium throughout a motion or meets a clinical thickness target. The one private native capture reported no engine errors and took 67.46 s for render/readback on headless SwiftShader; this is not a mobile performance measure.
