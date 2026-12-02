# UI-006: post-download Working copy row

The original Status 008 phone screenshot is a full native viewport PNG, not a crop. Its SHA-256 is `c0ed6b6fa5cdc6512fbac2eaa8e7ffe956ca14d3b6ad28a432a307cf44543dff`. The unmodified e296b86 production bundle reproduced those exact bytes when the “Local demo dock” span was centered as in the submitted receipt. That pose is a presentation failure: it neither proves the entire row is visible nor means the row is unreachable.

The original product e296b86764d9491a31f6548abb65cf432a8618ac is reproduced from its witness-only descendant cda197c; the complete bundle fingerprint is `34b5e7e5a34d82f4ca344766a4f8bd3e02e6a11acf0cfd0496fe674ff3207b5e`. The separately built 86c5a82bf440f4b1d8f11fc3a1e5e7892e8f6490 has fingerprint `bf9d0f588e63e5f2bccb99fa143a2dbe408090e0dfa86a8272e9331bda3d1996`. Both approved image hashes checked first. All four fresh histories began at the ordinary chooser, used the original manual path and changed the invented outlines, drew/tested the two original flat-chart lines, hit the custom-plan refusal, selected recorded v2 and signed in the sitting. After separate wrong-ID and surname refusals, one exact identity downloaded the original 2,335 bytes, SHA-256 `ffb6db8e42b8d92cff01c2dc577f3935774913c58a738030495e37329cb04442`. No app-state or form-submit injection, reload, fixture, guide, patient data or off-origin request.

| Both pinned products | 390×844, safe y=20–810 | 375×667, safe y=20–633 |
|---|---:|---:|
| Just before valid download, row y | 728.625–772.625 | 553.484–597.484 |
| Untouched success, row y | 991.484–1035.484 | 816.344–860.344 |
| Status 008 dock-centered pose, row y | 823.484–867.484 | 731.344–775.344 |
| Physical / safe bright text pixels in centered pose | 261 / 0 | 0 / 0 |
| Natural touch scroll limit, row y | 729.484–773.484 | 552.344–596.344 |
| Physical / safe bright text pixels at scroll limit | 633 / 633 | 633 / 633 |

The untouched post-download position and historical capture must remain red. At both touch-scroll limits all text ranges and all three hit-test samples of the 44px row fit the safe viewport. Its center touch opens/closes the disclosure; the visitor can open Notifications and return to the same actual receipt without a new file.

To reproduce, build the chosen product with `npm ci && npm run build` at its own root. From the witness checkout (with its dependencies installed), run `node src/scenes/manual-case-audit/footer-witness.mjs /absolute/product-checkout 390 844 /tmp/private-proof` and repeat for 375×667 in a separate directory. One Chromium at a time; original screens and downloads remain private. All “native ink” counts use actual native PNG pixels of each text-node range (luminance at least 100); bounds and unchanged full-armature hit-test samples are separately recorded. No screenshots were resized or annotated.
