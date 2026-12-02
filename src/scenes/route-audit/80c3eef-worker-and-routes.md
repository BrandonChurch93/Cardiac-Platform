# Production worker and route witness: 80c3eef

The standard gate on `80c3eef5da4abb5a8faff97bfe51c234c510602d` is **red: 184 native captures, 181 clean, 3 flagged**. The unchanged, separate two-size FI-4 check passed 2/2. Targeted production-worker behavior passed. Do not represent these as 184 automated passes.

The exact app and heart were built together; the source tree IDs are `1950b2aa5cf1bc83187972ab7309c4306c664817` (src/app) and `719d4e8e6811aa0a01a31d5f67e04c993f1d21b5` (src/world). The static build fingerprint was `875dea2a491a47fb7f9fa61b7e8a0923136f0d1d85c9c30b330664377e0fea83`. Both approved masters passed the original checksum manifest before building and again after testing; neither was delivered. Existing layout checker SHA-256: `efdec73578b559b4638bc50954aa857f9774ea2b7f8709fe12fc59347c854f36`; fold checker: `608067c5ad0e6b374e0b1b0cff0a06195d2de95d0c7d0d812f1eb70a5f337cd3`.

## Standard and focused runs

One 38-screen plus 8-site-view sweep was run on December 2, 2026, 09:05:55–09:07:24 MST. Each of four sizes kept its own persistent page and canvas. All captures showed the live 149,500-triangle atlas at frame 19. There were 16 private contact sheets, zero global errors and three flagged screen/size combinations:

1. **SY-2 wide, 1920×1080.** Four reported intersections: “Twin v3 signed” / “Return to cases”; “Plan v2: 2 lines, 46 mm. 0 loops” / each of “A. Lund”, “/”, “doctor”.
2. **SY-2 medium, 1280×800.** One: “Twin v3 signed” / “Return to cases”.
3. **SY-2 tablet, 834×1194.** Two: “Mon 14:30” / “Model limits”; “Twin v2, 4 slices corrected” / “Return to cases”.

Phone SY-2 was clean. The separate FI-4 regression passed on 390×844 and 375×667 touch devices with a 34px hardware inset. The full “Channel 1” / “34 × 9 mm” field cleared the initial safe bottom by 115.234px / 45.953px, respectively. Both native images had 141 term and 138 definition ink samples; genuine touch reached all ten findings and opened Model limits. All 184 standard and two focused native image hashes were independently verified against the files on disk.

## Disclosure diagnosis, not a gate override

A narrow SY-2 diagnosis reproduced every flagged initial pair at scroll zero using the original geometry predicate. All seven hidden text nodes belonged to the closed Recorded case clock body. Its Chromium ::details-content had content-visibility:hidden. Range rectangles remained nonzero, but checkVisibility was false for the hidden text and true for the other text and summary. In all seven cases elementsFromPoint at the intersection center hit the visible control or footer text, not the clock content. For example, on wide, the hidden “Twin v3 signed” Range spanned (1682.094,904)–(1816.047,931); the actual Return text spanned (1673.969,904.578)–(1794.047,926.578). The hit at (1738.070,915.578) was the Return anchor.

On all four viewports a real click/tap opened and reclosed the disclosure; its open body became visible and had zero intersections among the tested text pairs. Return then opened /app/cases/ on all four. Independently, initial phone had no raw pair, but one hidden-body pair appeared after reclose at scrollY=289; no visible intersection. In a separate positive-control document, deliberately overlapping painted text inside an open disclosure and a sibling was detected, and the closed summary remained visible. The private evidence includes exact selectors, computed element and Range rectangles, ancestry, open/closed state, visibility, pointer stack and native pictures. This supports a detector false-positive diagnosis for these three flags, not a global layout clearance. No checker predicate was changed and no whole sweep was rerun.

## Production worker and saved result

The independent wide production flow drew a custom line in the real wall chart, started the local study and activated its ordinary Cancel control before a result. The cancel notice appeared and neither PL-3 nor PL-4 exposed a saved result. HO-3 explicitly blocked signing/exporting the wall sketch and offered no download action; no file was downloaded. No worker result, fetch response or clock was mocked.

The first example returned 26 sites, 1 loop (“Loop 2 · 365 ms”), 3 lines, 61 mm, 19 points. The second returned 26 sites, 0 loops, 2 lines, 46 mm, 14 points. Both PL-4 results matched their PL-3 computed values, the previous result was absent when switching versions, and the atlas canvas persisted. Two completed runs used built module /assets/worker-naPIlAiX.js (SHA-256 `9a80baf37ef9243903aaf68f98a5dbdfd4df945b34cd34a8bc938eb73a3b17f3`). No outside request, runtime error, HTTP failure or download was reported. The native 1920×1080 stills show computed values using real document scroll with no overlays or resized screenshots. The 1 and 0 glyph runs were fully visible at 19.776 CSS px.

## Private evidence fingerprints

| Private artifact | SHA-256 |
|---|---|
| Standard raw JSON | `a2a1b8d8f9a5863edbd3188cd35b7cb2ebe2e60c0f7460cc73403a3dc6fc7554` |
| Focused raw JSON | `ea0c56a575b3300af085f0c327b5b4cb792249e393f661da32991e350907e661` |
| Worker raw JSON | `1aef0a2a9c47a8b9ad7181e3c1d5865476b7549ce037d45a82c47fa82708e110` |
| Disclosure diagnosis raw JSON | `c12a7f44015de8d4c21362b17da3745be5cd82ba79ff055d34b66660c75ca421` |
| Standard wide S-1 | `4baee90608633a5630c9dcf0974290a3d3368bac99f561ff50a680c775c80fdc` |
| Standard phone FI-4 | `5768478b750c1348cd8c912ad3bf414b1749ed2d741eed00f2921491cbf3b6c1` |
| Focused nominal FI-4 | `bb626bf74d4fdf3bb78fa66f7be812c58dddeac385ee6ed4752671e40b9ebc80` |
| Focused short FI-4 | `0fe92145fc3244e180cfc028b9280624278ebbe896c3e7b42a01972f157af184` |
| Standard wide SY-2 | `a5aa5d34d1d81c33a78a65a103cb0f85b40c4a1ffba75af0ce1ab12acac672bb` |
| Wide PL-3 computed first example | `3f6116fa9bc25bb05030e7d7d0bd1e8b4a1996abad11f7fd6f176f08cfbfd324` |
| Wide PL-4 retained second example | `e8fe80a5ce3acc4f0871514640b6bdfd0592433f5a85de1a0c5ba3dde0e696e7` |

This run does not repeat the separate two-size handoff check on 00b3b42, carry its result forward, or validate clinical performance, unrestricted accessibility or other worker cases. No reference master, media, machine JSON or download is included in this branch.
