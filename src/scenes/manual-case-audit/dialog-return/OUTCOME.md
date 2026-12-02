# Demo dialog: actual opener return, route focus and the separate top-inset finding

The focus failure reproduced on `b57b01e5c1004c51cd2287096634038bef33c9e4` (dist `4b6387e141fbdd422a793ee9d799e6cd41f83535638068751f4e7460ebb4fa90`); the exact first invoker regained focus on `23e1077640b962b3f460c86d54514971fe33b4f8` (dist `8393d63408d84561dfcdfacccf9e4587c34d8b0f58ef6d1373f2477793ffee5e`). Both detached builds verified reference images R4-F `076f5980a0ac13289148c25ab87590e65328e1ce4540010a31c8139ed94c1063` and K1 `fab1ba64cb6ca33b7d9161cf8b81ee0e768c6d2dd5120ef74c84a45a8f1a49c3`. All work was local and serial. No witness focus injection, programmatic scroll, dialog interception, forced click or product edit. Desktop used mouse/keyboard at 1440×900; phone Chromium used 375×667 and 390×844, native touch/Tab/Enter/Escape, DPR1 and emulated 20px/34px top/bottom insets.

## What actually received focus

Seven matched dismissals at each size: scrolled PL-2 pointer Close; PL-2 keyboard Escape; keyboard Screen index Close; live point draft pointer Close; live draft keyboard reopen and Enter Close; site pointer Close; site keyboard reopen and Escape. All 21 old visits landed on BODY. All 21 new visits landed on the same connected DOM button that received the trusted opening click, not a second element with the same name. The modal initially focused Close each time. Landmark/disclaimer text, window and container scroll, opener rectangle, five physical browser hit probes, real reopen and the unapplied (64,40) draft were preserved. For keyboard dismissals all 12 new rows exposed a computed solid 2px gold outline with 3px offset. Comparing the complete native before/after screenshots in the 7px region outside the opener's box found 452–752 newly changed gold samples per keyboard case, so this is not just a CSS declaration. Touch/mouse Close restored focus without imposing a keyboard ring.

| Context | Old next ordinary Tab | New next ordinary Tab |
|---|---|---|
| Ordinary PL-2, phones | Priorbeat home | Heart control (“Atlas-derived beating heart. Drag to turn the study.”) |
| Active point draft, phones | Demo data | Close wall chart |
| Ordinary PL-2 and draft, wide | Priorbeat home | Start the fault |
| Site, all sizes | Priorbeat home | Heart control |
| Index ordinary dismissal, all sizes | Priorbeat home | Demo data |

Phone first pointer dismissal preserved actual scrollY 120 after a real finger swipe. Wide ordinary preserved y234; wide draft pointer y666; keyboard traversal could independently return scroll to zero before activation. Solid/stable scroll claims are measured within each dismissal, not between distinct operator actions. Every [paired receipt](paired-receipt.json) retains the relevant scroll vectors, exact-node state, coordinates and PNG hashes.

## A negative case where returning to the opener would be wrong

At each size and on each pin, the visitor entered PL-3 then PL-2 via actual Screen index links, tabbing to the destination and activating with Enter. The corresponding H1 received focus on all 12 transitions. For an independent additional challenge, the operator then opened a recorded-v2 copy, selected L2/P2, entered V40 without applying, opened and closed Demo twice and confirmed the selected point, U64/V40 draft and both displayed lines survived. With Demo open a third time over that actual active draft, native browser Back went to PL-3 H1 “Run it” on all six fresh sessions. No disconnected opener was focused. This is a different history path from opening Demo on PL-3 and returning to PL-2; there was no guide or fake route state.

## Separate ordinary sticky-header negative

At exact scrollY260 on 375×667, the original and candidate whole frames were byte-identical: PNG SHA `4cbcc46edff08aa9cdaf406bc825f16fb3702fc1300fee7ab0db6527577ffd59`, raw RGB SHA `c126232ddb6573122dad0cf68fad9c390063ad7c6c1ce5f6ed2b531efc6893f5`. Starting at zero, a real wheel advanced 260px; there was no after-the-fact recenter. Header y0–45, chip x247.609375/y0.5, width111.390625 and height44. The chip is physically on screen, center and five hit probes pass, yet only 24.5px of its 44px height are inside the conservative safe rectangle starting at y20. The label's DOM range was y12.34375–31.34375; thresholded foreground ink x274–345 on rows16–26, with 42/229 foreground samples above y20. This is an inset failure on both builds, not a focus-return regression, and is not a physical-notch claim. The active phone chart chip was at y20.5, distinguishable from ordinary sticky chrome. Both y260 originals and both private receipts are preserved.

## Invalid-warning and signed-file controls

On the earlier independent `ecb81c4` checkout the first native Make tap produced four premature trusted invalid events and no submit; 1,009 of 1,544 helper foreground samples differed from the clean same-state helper reference after 250ms. On b57b01e and 23e1077 the first tap on each produced zero invalid/submit events and zero helper-foreground changes both immediately and after 250ms. On all three checkouts, separate deliberate empty Add produced four invalid events and focus on Start u, changed 1,000 helper samples, and valid Add later submitted exactly once. This supplementary one-cell reproduction is not a replacement for the earlier extended timed matrix.

One new complete signed-file handoff on candidate 23e1077, 375×667 reduced motion, reproduced sketch refusal, wrong ID, wrong surname and valid authorization, with counts 0→0→0→1. Exactly one `priorbeat-c-0417-v2-demo-handoff.json` of 2,335 bytes, SHA `ffb6db8e42b8d92cff01c2dc577f3935774913c58a738030495e37329cb04442`, matched the original signed file. It retained recorded v2, two lines, 46 mm and 14 points; room/Working copy/checklist and return persisted without a second file. Native held press had 8,327 changed interior samples and zero corner changes; the attached signed original was independently compared to the prior 87ae0ac visitor data.

## Native originals and replay

Four private original-byte archives were cleanly re-extracted and checked. Each size archive contains both product pins' native open/dismiss frames plus live history Back and the audit with exact image hashes. The controls archive contains the y260 frames, historical and two successor warning comparisons, and the actual guarded local handoff. No screenshots, masters or download payloads were added to Git.

| Private archive | Bytes | SHA-256 |
|---|---:|---|
| wren-dialog-375-native.tar.xz | 1,636,520 | `5d97c60b9a0f62092637f6ba8fbad8e814e5b0d62c604e4ab080885a170b2f95` |
| wren-dialog-390-native.tar.xz | 2,189,416 | `ede75a08066e38352c947b6cb7696ac14d787c5a7e668dd2347042588ce23ed2` |
| wren-dialog-1440-native.tar.xz | 7,133,196 | `7a0f1ddd6f6a6e787b905be7d2823510228193bf2171e3fb38c27b56ebdb9bf5` |
| wren-dialog-controls-native.tar.xz | 1,880,572 | `86a4da5e7e84e9b3926c5e22a165382cbf8e8208b3cb7794c84411d9f0398b24` |

Run `node bind.mjs` in this directory to validate the compact committed receipt, or supply a directory containing the four extracted archives to rehash originals, resample keyboard-ring pixels, regenerate the receipt and validate all controls. Fresh visits: `node visit.mjs CHECKOUT old|new WIDTH OUT`, `node sticky.mjs CHECKOUT OUT FINGERPRINT 375 20`, and `node first-warning.mjs CHECKOUT OUT FINGERPRINT old-warning|clear`. Signed replay uses the independent signed visitor from db66f15, the signed-inputs chart hook from 1077733, and the same 375-reduce options as SIGNED-87, on this candidate digest. This record scopes the focus fix and separately records the inset finding; it does not authorize integration.
