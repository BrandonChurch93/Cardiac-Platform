# Shell dialog return — local Chromium evidence

Parent product: `b57b01e5c1004c51cd2287096634038bef33c9e4`. R4-F and K1 verified against their recorded SHA-256 before branching. The static fingerprints were `4b6387e141fbdd422a793ee9d799e6cd41f83535638068751f4e7460ebb4fa90` before and `8393d63408d84561dfcdfacccf9e4587c34d8b0f58ef6d1373f2477793ffee5e` after.

## Same visits on both builds

Focus directly after close / next real Tab. Each fixed return is an object-identity match against the node which received the trusted activation, not a match by accessible name. The table shows window scroll before opening → after closing on the fixed build; all measured scroll offsets and the invoking control's bounding rectangle were unchanged within each visit, including on the old build. Coordinates are CSS pixels. Native Tab movement between these visits can independently change scroll.

| Viewport | Visit | Before: focus / next Tab | After: focus / next Tab | Scroll Y | Invoker x, y, w, h after |
|---|---|---|---|---:|---|
| 375×667 | ordinary-touch | BODY / Priorbeat home | Demo data / Atlas-derived beating heart. Drag to turn the study. | 260 → 260 | 247.609375, 0.5, 111.390625, 44 |
| 375×667 | ordinary-keyboard-escape | BODY / Priorbeat home | Demo data / Atlas-derived beating heart. Drag to turn the study. | 0 → 0 | 247.609375, 96.5, 111.390625, 44 |
| 375×667 | chart-touch-close | BODY / Demo data | Demo data / Close wall chart | 0 → 0 | 247.609375, 20.5, 111.390625, 44 |
| 375×667 | chart-keyboard-close | BODY / Demo data | Demo data / Close wall chart | 0 → 0 | 247.609375, 20.5, 111.390625, 44 |
| 375×667 | chart-backdrop | BODY / Demo data | Demo data / Close wall chart | 0 → 0 | 247.609375, 20.5, 111.390625, 44 |
| 375×667 | index-simple-dismissal | BODY / Priorbeat home | Screen index / Demo data | 0 → 0 | 243, 3, 116, 44 |
| 390×844 | ordinary-touch | BODY / Priorbeat home | Demo data / Atlas-derived beating heart. Drag to turn the study. | 260 → 260 | 262.609375, 0.5, 111.390625, 44 |
| 390×844 | ordinary-keyboard-escape | BODY / Priorbeat home | Demo data / Atlas-derived beating heart. Drag to turn the study. | 0 → 0 | 262.609375, 96.5, 111.390625, 44 |
| 390×844 | chart-touch-close | BODY / Demo data | Demo data / Close wall chart | 0 → 0 | 262.609375, 20.5, 111.390625, 44 |
| 390×844 | chart-keyboard-close | BODY / Demo data | Demo data / Close wall chart | 0 → 0 | 262.609375, 20.5, 111.390625, 44 |
| 390×844 | chart-backdrop | BODY / Demo data | Demo data / Close wall chart | 0 → 0 | 262.609375, 20.5, 111.390625, 44 |
| 390×844 | index-simple-dismissal | BODY / Priorbeat home | Screen index / Demo data | 0 → 0 | 258, 3, 116, 44 |
| 1440×900 | wide-keyboard-escape | BODY / Priorbeat home | Demo data / Start the fault | 0 → 0 | 1273.890625, 79.5, 111.390625, 44 |
| 1440×900 | wide-keyboard-close | BODY / Priorbeat home | Demo data / Start the fault | 0 → 0 | 1273.890625, 79.5, 111.390625, 44 |
| 1440×900 | wide-reopen | BODY / Priorbeat home | Demo data / Start the fault | 0 → 0 | 1273.890625, 79.5, 111.390625, 44 |
| 1440×900 | index-simple-dismissal | BODY / Priorbeat home | Screen index / Demo data | 0 → 0 | 1257.28125, 13.5, 128, 44 |
| 1440×900 | story-reopen-escape | BODY / Priorbeat home | Demo data / Atlas-derived beating heart. Drag to turn the study. | 0 → 0 | 1273.890625, 85, 111.390625, 44 |

Note added 5 Dec 2026, 12:09 PM MT, under row 27 (story-reopen-escape), which keeps its words as the record of what was read then. Since `e2a467b` the opening notice at `/` is a disclosure (details > summary), not a chip that opens a dialog. Read today at 1440×900, BUILT from `b14aee8626a3df41012abd9bff4692f1f41a7679`, three runs of `verify-dialog-return.mjs fixed dist`, each the same: Enter opens the notice and focus stays on the summary itself; after Escape focus is on that same node (SUMMARY) with the 2px focus indicator; next Tab: Atlas-derived beating heart. Drag to turn the study.; scroll 0 → 0; summary x, y, w, h after: 1093.953125, 85, 291.328125, 44. Its name, from the browser's own accessibility node: “Demo data. Invented for this showcase.” The open notice holds the foot line. There is no Close button in this pose, so “All dialogs initially focused Close” below does not speak of it.

All dialogs initially focused Close. Every Demo dialog retained “A design showcase. Every patient and number is invented. Not a medical device.” Keyboard dismissal returned the existing 2px focus indicator. Touch did not require a painted keyboard focus ring. The matrix includes tapping the actual Close control and activating it with Enter; Escape and a tap on the modal backdrop are separate cases. Reopen and active point-editor combinations use the still-mounted opener.

On each of the three viewports, keyboard activation of the PL-3 index link focused the destination PL-3 H1, not the disconnected index button; Back from PL-3 with Demo open focused the PL-2 H1 rather than either chip. Simple Screen index dismissal instead restored its own button. Zero external requests and page errors in either matrix.

## Reproduction and limits

Build the integrated baseline and this candidate independently. In the candidate checkout run `node src/app/verify-dialog-return.mjs baseline /absolute/baseline/dist`, then `node src/app/verify-dialog-return.mjs fixed dist`. Each command prints a private temporary directory with native open/dismissed PNGs and a JSON audit of focus events, per-node geometry, scroll offsets and SHA-256s. Inputs were real browser touch, Tab, Enter, Escape, wheel and history navigation; no witness focus injection. Local Chromium emulates phone touch, viewport and safe-area insets (20 top, 34 bottom). These are not physical iOS/Safari or assistive-technology results. No public deployment, screenshots or reference masters in this commit.
