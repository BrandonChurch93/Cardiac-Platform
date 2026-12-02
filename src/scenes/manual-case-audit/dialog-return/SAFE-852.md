# Ordinary PL-2 safe inset on 852b2f0: independent native comparisons

The corrected ordinary PL-2 Demo data target, label, and keyboard focus cue fit on both 375×667 and 390×844, at simulated top insets 20 and 0, after genuine scroll to y260. This is a result for PL-2, not a claim that every shell focus ring stays in the safe area. The unchanged TW-4 ring is documented separately below.

Predecessor `23e1077640b962b3f460c86d54514971fe33b4f8` was independently built at `8393d63408d84561dfcdfacccf9e4587c34d8b0f58ef6d1373f2477793ffee5e`; successor `852b2f0d20cc6a540f9bf254e2a53554dde844f4` at `a96e0b79a5748429816c21452b241b004950d6b376cde9ce15f034b89fd8f8a5`. On each, R4-F `076f5980a0ac13289148c25ab87590e65328e1ce4540010a31c8139ed94c1063` and K1 `fab1ba64cb6ca33b7d9161cf8b81ee0e768c6d2dd5120ef74c84a45a8f1a49c3` verified. All browser visits serial, local, DPR1. Top inset changed on the same live document, bottom remained 34. No device-notch, physical handset or other-browser inference.

## What changed on PL-2

The real target is 111.390625×44 on both widths, at x247.609375 / 262.609375. In every scored pose a real pointer Close, keyboard reopen and Escape returned to the exact trusted opener at the same rectangle and scroll, and all five physical corner/center browser hit probes succeeded. The measured pointer and keyboard states are separate whole screenshots. At y260, the predecessor 375/+20 original SHA also exactly matched the earlier [frozen negative](OUTCOME.md).

| Pose, both phone widths | Predecessor target Y | Successor target Y | Successor actual label ink; solid keyboard cue Y |
|---|---|---|---|
| At rest, either inset | 96.5–140.5 | unchanged | 112–122; 100–137 |
| Ordinary y260, top20 | 0.5–44.5; only 24.5 px safe | 20.5–64.5; all 44 px safe | 36–46; 24–61 |
| Ordinary y260, top0 | 0.5–44.5 | unchanged, all 44 px safe | 16–26; 4–41 |
| Editable chart and active point draft, top20 | 20.5–64.5 | unchanged | 36–46; 24–61 |
| Editable chart and active point draft, top0 | 0.5–44.5 | unchanged | 16–26; 4–41 |

At y260/+20 the pointer-state label changed from 42/229 sampled foreground pixels above the inset to 0/229 at either width. The successor keyboard cue has 432 solid accent samples in all PL-2 poses, none above the inset. At top0 the touch original did not change; the keyboard cue intentionally changed. Four endpoint rectangles retained equal 44px rails, with top20 Y348.34375 (375) or 382.859375 (390); at top0 each row was 20px higher. Test remained a full 44px at y583.5–627.5 or 760.5–804.5. Both chart and draft top20 touch originals had zero RGB difference vs 23e; their keyboard originals changed by 1,320 RGB pixels apiece. Both sizes retained the actual uncommitted v2 point selection and U64/V40 draft throughout the opens/closes. Back with Demo over the live draft went to PL-3 H1 “Run it”, not its disconnected opener.

| Untouched full pointer original at y260/top20 | Predecessor PNG SHA-256 | Successor PNG SHA-256 |
|---|---|---|
| 375×667 | `4cbcc46edff08aa9cdaf406bc825f16fb3702fc1300fee7ab0db6527577ffd59` | `91d444e25c98f27bde5b72236f172ae7401f6ac7a4701ba231228f1aa0a7f996` |
| 390×844 | `4e4f5df310f3946125d54803ee44c30e6b493088b3c359da9a4f5fe131d1cf38` | `e3d35cd607ae7f7f986935966fb7a1c5dc7c911493c657ad13abed2d541dc2c6` |

Seven new wide 1440×900 app/index/site dismissals against the retained 23e originals had identical real box, exact focus, hit checks, next ordinary Tab and H1 navigation. Five dismissed native frames were RGB-identical; two draft frames differed in 16 and 11 pixels respectively, maximum one channel level. No recenter or witness `.focus()` was used.

## Separate existing TW-4 ring finding

The visitor used the actual case chooser, MRI selection, reconstruction and recorded review until the Keep/hold dock was available. On both phones and both 23e/852, Escape from the alternatives dialog first returned to the Keep/hold button. Hold and Keep advanced genuine decisions A→B→C; no guide or injected decision. Those observations are distinct from the Demo chip measurement.

At 375×667, top20, natural scrollY879, one ordinary Tab from a neutral pointer action focused the actual `BUTTON` named “Demo data” (not the Keep/hold trigger). Three separately built copies — then-current detached main `747fabb6d2fa41b14511fb76e277e01b7c287a7b` (dist `4b6387e141fbdd422a793ee9d799e6cd41f83535638068751f4e7460ebb4fa90`), 23e, and 852 — produced the same complete native keyboard PNG `8871699907c26999531fb78297d5822af76ce2665bc100c945e33f838fd88afa`. The real 44px target spans y20.5–64.5. Its keyboard-state glyph ink spans y36–46 (296 sampled pixels, all safe); pointer state had 229, also all safe. The solid accent ring runs y16–69: 684 samples physically on-screen, 250 in rows16–19 above the conservative inset, 434 inside y20–69. No restaging scroll was needed after Tab. Subsequent Enter/Escape on main dropped focus to BODY as previously observed; 23e/852 correctly restored the same Demo button. At 390/+20/y772 the 23e/852 whole pointer and keyboard frames also matched pixel-for-pixel, including the same 250/684 ring observation. No 852 regression here, and no general shell-safe-ring claim.

## Separate guarded signed-file and first-action checks

Four full new intake→review→chart→worker→guard→signed-file→return visits on exact 852: 375×667 touch (no-preference and reduce), 390×844 reduced-motion touch, 1920×1080 reduced-motion mouse. Each observed the sketch refusal, wrong ID and wrong surname without files or a room dock, then explicitly selected/signed the recorded v2 and produced one local dock/file with correct identity. File-count sequence was 0/0/0/1 when sampled, not inferred; the file was byte-identical to the corresponding original 87ae0ac file, `priorbeat-c-0417-v2-demo-handoff.json`, 2,335 bytes, SHA `ffb6db8e42b8d92cff01c2dc577f3935774913c58a738030495e37329cb04442`. It retained the original synthetic contour histories and recorded v2 (2 lines, 46 mm, 14 points). No external/non-GET request violations or page errors. Native held press/focus/Space, Working copy/notifications return and phone disclosure/checklist Back remained intact; all 32 registered whole-frame pill states were RGB-identical to their 87ae0ac comparator. These are independently executed handoffs, not conclusions from TW-4 color pixels.

A separate fresh 375 first-Make tap on 852 generated zero invalid or submit events and changed zero of 1,544 helper foreground samples immediately or after 250ms. Deliberate empty Add produced four invalid events; genuine valid Add submitted once. The historical premature warning remains recorded separately.

## Private originals, calibration and source replay

The first calibration intentionally remains in private controls: retapping the already keyboard-focused chip can retain the cue after a pointer activation. That run's “touch” and “key” frames both matched `:focus-visible`, making zero differential ring pixels invalid evidence of a missing ring. The calibrated run first tapped known noninteractive text in the same header; no direct focus/blur or edit to the product. It explicitly requires a non-keyboard pointer state and a keyboard-focused state before differencing originals. The initial direct TW-1 entry also selected a different initial workflow; the recorded successful TW-4 visits use the real case chooser. Neither issue was silently normalized or reported as a product failure.

| Native packet | Bytes | SHA-256 |
|---|---:|---|
| wren-safe-fit-375.tar.xz | 3,085,684 | `789e06220a1dc01b4e49cab3c977a9d38f0407e5a6bad7cea242e9f31beda684` |
| wren-safe-fit-390.tar.xz | 3,763,832 | `25ea7765fc3953facdade99d536f224fb75567db6fab18edaaf0aed89503d68b` |
| wren-safe-controls.tar.xz | 7,560,356 | `5aad9ba18aadbccd7eeaecbf2e7975f452c3de0be025aed824ce34ec11448d4e` |
| wren-safe-signed-delta.tar.xz | 371,272 | `6b564cc1688b8d56ed5044ee30f1b273175814634acdf032e2cb3b1ea91e50a3` |

All archives were cleanly extracted; the signed delta's 15 new files plus exact earlier originals rehydrated all 76 logical files. From this directory run `node bind-safe.mjs` and `node bind-safe-support.mjs` to validate the [geometry and original comparisons](safe-natives.json) and [TW-4, validation and signed controls](safe-support.json). Supply a common private root to each script for full rehashing and native comparisons: extract the four packets there, restore the previous `dialog-wren-new-1440` and four `pill-87-{cell}` folders from retained packs, then run `node signed-delta.mjs restore ROOT EARLIER_87_ROOT`. Fresh source visitors: `safe-visit.mjs CHECKOUT OUT DIST WIDTH`, `outline-ring.mjs CHECKOUT OUT DIST`, `visit.mjs CHECKOUT safe 1440 OUT`, and `first-warning.mjs CHECKOUT OUT DIST clear`. Signed visitor and input hook are those used for SIGNED-87, on this exact new static bundle. No native image, downloaded data or reference master in Git; no public publication or integration decision.
