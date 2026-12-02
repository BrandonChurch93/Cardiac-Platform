# F-05: ordinary visitor endpoints, not a picture or a shape

The C-0417 card is already fully visible at both desktop sizes. On this pin the displayed name is **Tobias Vellquern**; `wren` is the fixture data key, not the displayed surname. The actual clickable card is an anchor to `/app/case/c-0417/findings/`; following it opens FI-1. Its emblem is a 35-pixel circular CSS glyph, not an atlas thumbnail. There is no heart-shaped clip polygon on this link.

Input: `origin/main@e5cc656b554c5466933d2f0bf7bb491d867d1153`, clean build visitor fingerprint `4b6387e141fbdd422a793ee9d799e6cd41f83535638068751f4e7460ebb4fa90`. Both approved masters matched the SHA-256 manifest before the run. This audit distributed neither master, took no screenshots and made no product changes.

## Coordinates

All tuples are viewport CSS pixels, top-left origin, in the order x, y, width, height. Both fresh desktop contexts used DPR 1, visual scale 1, no motion emulation or frame pin. The window and rail began unscrolled, the entire card and emblem remained inside their clip ancestors, and no scroll was needed to activate the link.

| Actual DOM object | 1920 × 1080 | 1280 × 720 |
| --- | --- | --- |
| IN-2 Case gallery | 72.953125, 433.578125, 1206.375, 241.4375 | 48.625, 375.53125, 804.265625, 217.5625 |
| C-0417 full link | 74.953125, 441.578125, 325, 221.4375 | 50.625, 383.53125, 256.078125, 197.5625 |
| Decorative row including “rhythm” | 97.0625, 479.625, 280.78125, 66 | 65.703125, 414.546875, 225.921875, 66 |
| CSS emblem `i` border box | 97.0625, 495.125, 35, 35 | 65.703125, 430.046875, 35, 35 |
| Inner client box, not a polygon | 98.0625, 496.125, 33, 33 | 66.703125, 431.046875, 33, 33 |
| Separate IN-2 right-stage canvas | 1344.015625, 176, 499.1875, 576.546875 | 896.015625, 176, 332.796875, 376.890625 |
| IN-2 backing width × height | 499 × 577 | 333 × 377 |
| Trusted click on visible card (client x,y) | 237, 552 | 178, 482 |
| FI-1 Stage figure including caption | 432.265625, 319.78125, 986.96875, 604.796875 | 48.625, 278.296875, 777.40625, 403.1875 |
| FI-1 Stage slot | 432.265625, 319.78125, 986.96875, 565.75 | 48.625, 278.296875, 777.40625, 369.6875 |
| FI-1 canvas element | 432.265625, 319.78125, 986.96875, 565.75 | 48.625, 278.296875, 777.40625, 369.6875 |
| FI-1 canvas backing width × height | 987 × 566 | 777 × 370 |

## Identity, clip and limits

On `/app/cases/`, the unique link selector is `main[data-screen="IN-2"] [role="region"][aria-label="Case gallery"] a[href="/app/case/c-0417/findings/"]`. Append ` > div[aria-hidden="true"] > i` to select the actual decorative glyph. Chromium enumerated all 17 element/generated nodes in the card, including the hidden second `i` in the name row. All 17 have computed `clip-path: none` and `mask-image: none`. The emblem has a circular border, inset rings, a 13×13 bordered square rotated 45° (`::before`), and a 29×1 line rotated −30° (`::after`). The exact native border/padding/content/margin quads are in each run's `generated[].model`. These are CSS box coordinates, not extracted artwork.

The receipt saves complete link outerHTML, the footer SVG arrow path, zero descendant canvas/atlas/image/model/embed counts, and the single document canvas rooted in the separate Stage. The genuine click handler records `isTrusted`, client position, href and scroll. The same existing canvas node subsequently resides in FI-1. The unique FI-1 slot selector is `main[data-screen="FI-1"] figure > div:has(> #priorbeat-heart)`; the unique canvas selector is `main[data-screen="FI-1"] figure #priorbeat-heart canvas`. The slot is a relative flex child with no padding or border. The three boxes (slot, atlas host, canvas) were measured independently; they coincide here. Neither the cardiac silhouette, contact point, mesh envelope, nor a candidate trajectory was measured.

## Verification

Run `node src/scenes/route-audit/check-flight-endpoints.mjs` offline against the unaltered `flight-endpoints-native.json`. This first authenticates the original bytes, then checks both routes, native geometry and backing sizes, subtree styling, link identity, scroll, hit, readiness and original canvas continuity. Browser capture waited for `document.fonts.ready`, atlas `data-heart-ready="true"`, and six successive unchanged geometry intervals. The page reported no registered web font faces; the CSS uses system fonts, and the exact OS fallback face was not identified. Atlas animation was not frozen; frame IDs are observations, not replay pins.

To make a fresh measurement, use a separate checkout of the exact input pin with project dependencies, a clean `npm run build`, the expected Chromium binary and the audit collector available under the same relative source path. Run `node src/scenes/route-audit/flight-endpoints.mjs /private/path/new.json` from the pin, using a new output file. Do not replace the original for frame-ID or cosmetic differences. No camera alignment or editorial approval is asserted.
