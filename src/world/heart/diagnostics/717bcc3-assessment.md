# Regional outlet and stroma study

Source `717bcc3005f6f491a5d49ba9d1437ad8f090a43f` is compared with `e8dc96c`. This study made a low-cost whole-heart still and an independent 448×448 native-density region. It did not render a full 4K frame or a clip. The result is not a credible R4-F match; no fault is closed and no framing limit is established.

## What changed and what still fails

The rising aorta and the shorter pulmonary opening now follow different hollow courses, with distinct oblique edges and unequal wall thickness. The anterior appendage is lower and fuller, rather than a raised, hooked arch. The pulmonary cut edge still looks sculpted, and the expanding skin below it meets the lip in a conspicuous plane. On the final geometry, all five central/half-radius sample points were in void at six terminal stations on each outlet (see outlet-audit.json). This supports local openness, not unobstructed flow through the entire model or medical validation.

In the matched fat/artery patch, the hard polygonal seams and repeated leaf-shaped fibre pairs are not apparent. The physical trunk has a contact edge, but the edge pinches into an angular bend at the right of the crop. Fine texture is unevenly visible, partly as broad wisps and small grid-like highlight breaks. Fat blends into a cloudy warm area; its depth and individual lobules are weak. R4-F distinguishes round lipid deposits, fine branches and a wet membrane much more clearly. The local visual comparison used a separate untouched-resolution 448×448 reference region at (960,1320); the reference has no registered scale or equivalent camera. No reference pixels were used to generate or texture the product.

## Reproducible evidence

The measured +Z surface anchor is [4,−5,47.34170397396542] mm (z +1.3178318545190 mm versus the preceding pin). The virtual gate is 3840×2160, frame 18, 16 original samples, 180° shutter, width 80 mm, azimuth/elevation 0°. Only 454×454 sample/accumulation targets were allocated. Discarding a 3-pixel guard gives the unscaled box (2132,1320,448,448); native density in the target plane is 0.0208333333 mm/px. This is a local check only; it cannot certify other parts of the field. The JSON is the original local ROI receipt. The raw images remain private and outside Git.

The full quick front input was frame 19 at 1280×720 and one sample, SHA-256 `d3bdf8d743a82a869856a49d29de237fa6df1e7c90df1a191f2dd165ba9cde86`. Running diagnostics/outline.py against unchanged R4-F yielded 170423 intersection pixels and 198212 union pixels: IoU 0.859801626541279, versus 0.8594641083660117 on the preceding pin. This is a front mask, not a tissue acceptance score. All 14 tests passed; the build, main and heart-only type checks were clean. There are 149,500 visible indexed triangles. The production bundler reported an 8.74 MB heart JS chunk (6.57 MB gzip), a web delivery liability rather than a passed first-paint budget.
