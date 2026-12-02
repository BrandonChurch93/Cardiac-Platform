# cb42e8d — handoff-only independent rebind

Four new uninterrupted visits on detached `cb42e8de7f3dd72453b561bfc5a0f8f9367ae416`, not inference from code. Independent clean build: 70 distribution files, standard static fingerprint `a3d68c911b98b1ddefb0ce4419fa34972fafb9ac6d65cbf89abded03b79c7878`. All files in the approved reference manifest checked. Each cell has the same route sequence, viewport, offsets, actual successful tap, button rectangle, working copy open/close, notification return and exactly one 2,335-byte signed file `ffb6db8e42b8d92cff01c2dc577f3935774913c58a738030495e37329cb04442` as both earlier builds.

The original untreated 375 screenshot and 390 control still differ from the successor immediate touch by 10,296 pixels in the button rectangle only. All 272/271 true exterior pixels have zero delta on the successor relative to its own settled panel; same-row spatial errors stay below 2.25 channels. Held contact and held Space have inward feedback, and the unchanged real Tab ring remains visible. Immediate 375 at both motion settings and 390 reduced are full-frame RGB identical to 327bc26. For every cell, JSON has the two separate cross-build results and every native screenshot compared, not just corner checks.

| Cell | cb42 vs 327, eight input-state screenshots |
|---|---|
| 375 no preference | 8/8 full-screen RGB identical |
| 390 reduced | 8/8 full-screen RGB identical |
| 375 reduced | 7/8 full-screen RGB identical. In the two-paints sample 327 still has the press at 218.5ms after click; cb42 has released at 277.1ms. All 9,450 differing pixels are within the exact pill bounding box. cb42's sample equals 327's settled RGB; both genuine immediate samples and both held-contact samples match. |
| 1920 reduced, mouse | Every pill/nearby frame region matches 327 exactly. Each of eight full-screen frames differs by 56 pixels, maximum one channel code value, only at the opposite (left) scene. No claim of literal whole-screen equality on wide. |

Two types of non-probe image variation are kept: the no-preference 375 return differs in the moving heart itself (inclusive x128–243/y275–424, visually verified), and immediate open-row feedback can differ by one or two RGB code values. Reduced wide auxiliary screenshots have up to 69 one-code differences near the left scene. All were retained rather than masked. This result is for the HANDOFF pill; it is not an intake-modal check or phase verdict.

The original baseline is immutable at `abac96c`; the first candidate witness remains `ea9dd55`. To reproduce, run the README's four fresh sittings on cb42. Compare original→cb42 and 327→cb42 separately with `pill-compare.mjs`, preserving each output. Run `node src/scenes/manual-case-audit/pill-all-images.mjs OLD_DIR FIRST_DIR NEW_DIR` to compare all native images. The private deduplicated archive's manifest gives exact actual PNG SHA-256, bytes and a byte-identical path in itself or either preceding archive for all 80 logical files. Native originals never entered git.
