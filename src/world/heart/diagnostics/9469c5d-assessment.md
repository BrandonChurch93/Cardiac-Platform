# Phase 1 membrane study: native field and front outline

The 80 mm field on world pin `9469c5d541de7ce4381c76aed4270a8991e29a8f` did not demonstrate credible translucent tissue. This is the maker's assessment, not an independent review or a closure of H-001–003. No passing field width is established; leave film framing limits unchanged. No images are stored with these receipts.

## What the actual capture shows

The phone-size before/after suggested fewer broad pink lanes and less of a separate beige chain. At 4K the upper crops resolve fine crossing strands where the previous render showed broad, soft bands. The prior clipped cord fragments and angular pad glints are not evident in these particular crops, but losing a visible structure is not the same as repairing it.

The strands are too dense and too uniform in relief. Across the muscle and fat they look scratched or scored like leather; hard, speckled glints in the lower-left crop reinforce that reading instead of conveying a thin, wet, translucent membrane. The anterior/right coronary course resembles a faint stain rather than a raised, branching vessel. Adipose is now mostly a warm color transition and does not reliably read as distinct flattened pads. The result is smoother at phone size, not yet convincing at native scale. This close field does not independently verify the two outlet rims or the unseen back.

## Exact comparison

The accompanying JSON is the original receipt for the single private 3840×2160 diagnostic, 16 samples, frame 18. The camera looked from +Z (azimuth/elevation 0°). Recasting toward −Z at the fixed x/y (4, −5) mm located the revised front surface at z = 46.8074055651 mm, +2.0265506096 mm toward the camera relative to the preceding anchor. The field width is 80 mm at that point. The four 448×448 crops have the coordinates and row-major order in the JSON; they were extracted without scaling, with an eight-pixel gap in the private sheet. No second macro was rendered.

## Outline measurement

The existing front-view mask test used the unchanged R4-F reference and the full 1280×720 quick study at frame 19 (one sample; revised PNG SHA-256 `86864586dac6f93db126a9a35aa441982cd9613386d534f95bbec34c0f970b63`). This is separate from the frame-18 macro. In each RGB image, select pixels with max(R,G,B) > 24 and R − B > 5, keep the largest 4-connected component, fill interior holes, and crop its inclusive bounding box. Isotropically resize each mask to height 600 with nearest-neighbor sampling and width rounded to the nearest integer. Center each horizontally using floor((700 − width)/2) in a 700×600 canvas; divide intersection pixel count by union pixel count. No rotation, fitted offset or independent x-scale is used.

The inclusive reference bounds were (136,148)–(1531,2068); the revised study bounds were (457,124)–(824,614). Normalized widths were 436 and 450 pixels respectively. The front-mask IoU was 0.8112311238894501 (0.81123), below the 0.85 target; the preceding pin measured 0.8058706431269691 by the same method. This single-view threshold measurement does not qualify tissue, other views or anatomical accuracy.
