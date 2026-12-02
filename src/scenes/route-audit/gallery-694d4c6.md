# Independent IN-2 atlas-card witness

Eight real upcoming case links opened their configured destinations, including the correct patient and the four “listed only” notices, on both the 1280×720 desktop and the 390×844 emulated touch phone. The 192×192 image is a shared stage-derived raster, not a separate live heart in each card or individual patient anatomy. In a third, WebGL-disabled run all eight real taps still opened those same identities and destinations without an image or substitute organ.

The candidate was `694d4c6775ce21ac01bee89ca003338946f4cee1`, bundle `3406b53110123774eae03918b522c1017af4f3e427f26c37e6dcfba18e1c3af0`; its direct parent was `852b2f0d20cc6a540f9bf254e2a53554dde844f4`, bundle `a96e0b79a5748429816c21452b241b004950d6b376cde9ce15f034b89fd8f8a5`. No owner images/receipts reused. Both approved masters verified before/after; the product and parent have identical `src/world` tree `719d4e8e6811aa0a01a31d5f67e04c993f1d21b5`. Separate ordinary localhost profiles, DPR 1, no study-frame query, one native Chromium at a time on the isolated machine. The earlier e5cc656 35px negative receipt still checks intact: `f8fe05cba2ece82f611c907e70c5fffdb5c211ef638f3f1b2160e8c7e3bea870`.

## What actually appeared

Both primary samples were taken at zero horizontal/vertical window and rail scroll on `/app/cases/`. The new affirmative selector is `main[data-screen="IN-2"] [aria-label="Case gallery"] a[href="/app/case/c-0417/findings/"] img[data-case-atlas-image="C-0417"]`. The image and slot boxes coincide, but the card, painted annulus and warm tissue extent are different measurements.

| Actual rect (x, y, width, height) | 1280×720 | 390×844 |
| --- | --- | --- |
| 852b2f0 CSS-only emblem | 65.703125, 430.046875, 35, 35 | 31, 562.4375, 35, 35 |
| 852b2f0 full card | 50.625, 383.53125, 256.078125, 197.5625 | 18, 526.4375, 269.03125, 175.921875 |
| New gallery | 48.625, 394.375, 804.265625, 243.5625 | 16, 537.28125, 358, 223.921875 |
| New full card | 50.625, 402.375, 256.078125, 223.5625 | 18, 545.28125, 269.03125, 203.921875 |
| New image / ring frame | 65.703125, 441.390625, 76, 76 | 31, 580.78125, 64, 64 |
| Actual chromatic annulus pixel bounds | 66, 441, 76, 76 | 31, 581, 64, 64 |
| Actual warm pixels inside ring | 1,224 pixels; 84, 455, 39, 51 | 864 pixels; 46, 593, 33, 43 |
| Trusted activation x, y | mouse 103, 479 | touch 63, 613 |
| FI-1 measured slot and canvas | 48.625, 278.296875, 777.40625, 369.6875 | 16, 260.8125, 358, 287.21875 |
| Canvas backing width × height | 777 × 370 | 358 × 287 |

On both pins C-0417 displayed Tobias Vellquern and opened FI-1 with H1 focused. The old CSS-only icon had no image; the new card has no old emblem, and no card contains a canvas. Source rectangles have changed. The same FI-1 rectangular destination does not establish a projected cardiac silhouette or a transfer contact point.

### Why the clipping conclusion is bounded

The actual image had `border-radius:50%`, `object-fit:contain`, `mix-blend-mode:lighten`, and `clip-path:none`. The stage ring was a separate 1px generated border. In the untouched screen image, all 885 desktop and 586 phone samples outside the circular radius plus two pixels matched adjacent same-row card paint to at most 3 / 2 RGB codes, across all four corners. In the native source raster, 8,374 pixels differed by at least 20 levels in any channel from the corner [7,6,5]; bounds [46,36,99,128], with the nearest detected signal 23.48 source pixels inside the circular edge. The CSS aperture does not intersect this measured signal. The visible warm bounds above use the reader's stated red/green/blue threshold and exclude the outer two pixels of the ring; they are not a silhouette, a whole-image byte match to an unmasked page, or a mesh footprint. No CSS was disabled to make a comparison.

### Encoder and decoder are different claims

Pass-through observations found exactly one successful unique WebGL2 context per enabled profile and one 192×192 PNG encode from the exact canvas mounted in the live Stage. The Blob passed to `URL.createObjectURL` was the same object returned by that encoder. Each of the eight completed image elements used that one tab-local URL. The identical 24,832-byte encoded raster in both sizes had SHA-256 `5b6920a87c9048f3c2293028e2cd3e7b4b60649ff880ee03d0b49a09a5908061`. Each full traversal requested the SceneCore, heart and unpack chunks once each; repeated visits did not create another encoder snapshot or context. Eight image-element load events occurred initially, 72 across initial render and eight returns to IN-2. There were zero explicit JavaScript `img.decode()` and `createImageBitmap()` calls. Those counts do **not** prove one internal PNG decompression, a particular browser cache policy, one GPU texture upload, or a measured mesh-unpack count.

## Interaction and fallback

Desktop real mouse drag moved rail 0→128; wheel moved 128→345 without activating a link. Tab to rail, actual ArrowRight at the terminal position: 1333→1333; ArrowLeft 1333→1065; ArrowRight 1065→1333. On the phone a coordinate touch swipe moved 0→792 without a click or navigation; a separate tap at the original image opened FI-1. All sixteen enabled card activations were trusted, their own destinations focused H1, with one overlay per ordinary desktop activation and none in the reduced-motion phone profile. Crossed controls on the same C-0417 link reversed those settings: desktop reduced had no overlay, phone ordinary had one. This tests product behavior, not the film.

With native WebGL disabled the real context call returned null. The stage explicitly reported it could not start; the rail reported its preview was unavailable. There were eight unavailable slots, no images, encodes or substitute organ, and all eight real touches led to the same case names, routes and listed-only policy as the enabled runs. The fallback has no canvas on either end, so raw equality of two absent canvas references must not be read as canvas continuity.

## Proof and replay

Public bind `gallery-694d4c6-bind.json` SHA-256 `bbb0a773bf1b6067b4e24973f81464f7dc89bb635b809630a54b1ebeaaefc7f5`; public exact offline receipt `gallery-694d4c6-receipt.json` `33f1902f2699dd535c6b5f93293244f2ce8b8bed087c30900e2d6d6aab3b11e6`; PNG filename/SHA ledger `gallery-694d4c6-native.sha256` `d0e2c39af188d3bfb4265712700d32a0ff23d1bdaece8d1a8f9e82f8587eb1a7`. The self-contained private ZIP SHA-256 is `69069200f79cec8f1a130ed4d7e2a9ed9ec09d80e03e60137ebb3ce68a62e92b` (34 exact logical files, 25 unique objects, 14 browser screenshots and six exact encoded-raster observations). All paths are relative to a single restore root. Both real baseline/current directory frames and settled FI-1 frames are retained. The PNGs are not in Git.

```sh
R=/absolute/path/to/this/branch/src/scenes/route-audit
python "$R/gallery-pack.py" verify gallery-694d4c6-exact.zip 69069200f79cec8f1a130ed4d7e2a9ed9ec09d80e03e60137ebb3ce68a62e92b NEW_PRIVATE_ROOT
(cd NEW_PRIVATE_ROOT && sha256sum -c native.sha256)
node "$R/gallery-reader.mjs" NEW_PRIVATE_ROOT | cmp - "$R/gallery-694d4c6-receipt.json"
node "$R/gallery-bind.mjs" /path/to/694d4c6 /path/to/852b2f0 | cmp - "$R/gallery-694d4c6-bind.json"
```

For fresh collection use an empty private root `E`; source-built candidate and parent checkouts with dependencies and checked approved SHA-256s. From the candidate run `node "$R/gallery-native.mjs" MODE "$E/MODE"` serially for `endpoints`, `interactions`, `cross`, `unavailable` and `fallback-all`; from the parent run it for `baseline`. New ordinary timestamps, tab-local URLs and live stage pixels are not expected to reproduce every archive byte. No 184-route sweep, timed guide, public deployment, media render, film registration or editorial clearance was performed.
