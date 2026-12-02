# Guided visitor and native layout evidence: 49e8afa

Product pin `49e8afa321c84beb40be894160ff8492b7d0a77c`, app tree `ac071c015a82451b4ae19c0e0cc99a159db4ba16`, world tree `719d4e8e6811aa0a01a31d5f67e04c993f1d21b5`. The two approved references passed their original SHA manifest. The local sparse checkout initially lacked the tracked cut/DEFAULT-GRID.json build dependency; including it completed the production build without a product patch. Vite emitted 51 verified physical HTML entries. Full static bundle fingerprint: `7def3680f21c2abb9ee93722b8d7f1f2d6d5cff18f4ffd63b428acde1ee69f83`.

## Changed-input screenshot evidence

One full native sweep, December 2, 2026, 09:23:13–09:24:47 MST: **184 captured, 184 clean**, no global errors, 16 private sheets. One separate focused sweep at 09:24:48–09:24:59: **2/2 clean**, no errors. Both used the corrected screen checker from `97755411856948980c87f41150a87f206396d925`: screens.mjs SHA-256 `ade71f063b6879c4e744562031a42b10887d5714d1b01f6a2288c45cd7ad3040`, phone-fold.mjs `608067c5ad0e6b374e0b1b0cff0a06195d2de95d0c7d0d812f1eb70a5f337cd3`. These are newly acquired screenshots, not the geometry-only replay from the previous product pin. All 186 files were verified via their row hashes, including an independent copy outside Git.

| Private evidence | SHA-256 |
|---|---|
| Standard machine report | `a5dc5bf2973a768f06715bce9219b286f989ee206dd502c7d3836d0ace368dcb` |
| Focused phone report | `41afc6278cf8f17abb97b635e9305a184b44a6b78ee0f5c480c497bebbaecb76` |
| Standard wide S-1 | `4baee90608633a5630c9dcf0974290a3d3368bac99f561ff50a680c775c80fdc` |
| Standard phone FI-4 | `5768478b750c1348cd8c912ad3bf414b1749ed2d741eed00f2921491cbf3b6c1` |
| Focused 390×844 FI-4 | `bb626bf74d4fdf3bb78fa66f7be812c58dddeac385ee6ed4752671e40b9ebc80` |
| Focused 375×667 FI-4 | `0fe92145fc3244e180cfc028b9280624278ebbe896c3e7b42a01972f157af184` |

With 34px hardware bottom insets, the full “Channel 1” / “34 × 9 mm” field cleared the initial safe bottoms by 115.234px and 45.953px, respectively. Both native images contained 141 term and 138 value ink samples. Genuine touch reached all ten findings and opened Model limits on both phones. No material or atlas was replaced for these tests.

## Harness failures kept separate

The first guide attempt observed TW-3 and TW-4, then hit an 18-second witness wait for a randomly chosen later FI-3. It did not complete and is not an app failure. The second guide attempt observed 12 routes, four captions, actual pointer events, both stroke polylines, the two real worker results and keyboard takeover/resume, but its still trigger waited for a nonzero-width bounding rectangle on a vertical SVG polyline. It produced no still and did not verify post-play restoration; it is not counted as a pass. These are separate private raw logs. The completed witness uses the actual endpoint coordinates rather than a path bounding-box test.

The first partial log SHA-256 is `e9fa232e345ad4a1b25a8eec0edd3dd3a12fe26b0877216e6a39fd9542a7ad1e` and the second is `4aebb12943bf4d51957b4a4717b6f9f15020947eb3272b816a226547d1efc6cf`. Execution was serial: first short attempt, one standard 184 sweep, one focused fold pair, second attempt, then complete corrected guide. No layout sweep was repeated.

## Completed independent visitor

The final guide-visitor.mjs SHA-256 was `e44ddbd35e9ac02aa1fe73ec846d4aaeefbb21dbfac3452d6ecd719fcdba6c03`. A separate visitor opened the production build on Chromium 156.0.8078.48 at native 390×844, DPR 1 and 34px bottom inset. The witness read real DOM mutations, chart event coordinates, selection and computed output. It imported neither the app's tape nor its verifier, and did not accelerate time or set result state. It observed **90.232s active**, 90.967s wall-clock guide time, against the 90s ±5s requirement.

The observed addresses followed TW-3 → TW-4 → FI-2 → FI-3 → FI-4 → PL-1 → PL-2 → PL-3 → PL-4 → PL-5 → HO-2 → HO-3, and matched the four configured captions in order. At randomly selected FI-4, Tab handed control to the visitor; the screen and action count stayed fixed and the active target disappeared during the 735ms interruption. Enter on the accessible Resume control continued the guide.

The guide delivered four pointerup events to the real chart, measured in wall coordinates via the SVG inverse transform: (34,22) → (34,50), then (64,17) → (64,35). Both rendered polylines exactly matched those event coordinates. These automatic events correctly reported isTrusted=false: the guide used the real input handler, not a human physically drawing. There were 28 observed cursor-position transitions. Two separately launched production workers computed 26 sites / 3 loops on zero lines and 26 sites / 0 loops on the drawn 2-line, 46mm, 14-point sketch. The latter counts persisted at PL-4, alongside the computed 3-loop baseline.

Four review actions reduced the flagged count 4→3→2→1→0. The guide displayed the recorded twin and plan signers and times, not a freshly-created signature. Recorded delivery was opened for inspection. Both demo identity fields stayed blank and the form had zero submits; there was no local room receipt, download event, downloaded file, non-read request, outside request or runtime/HTTP error. Restoring the session returned the exact IN-2 address, and visiting PL-2 again recovered the visitor's pre-guide v1 selection and same mounted atlas canvas.

| Private completed guide evidence | SHA-256 |
|---|---|
| Real-time machine report | `372f29297152c771e564e70915564626f4944ef49b33c3ca367634bac4c0e1d4` |
| Native in-guide chart after the four actual pointer events | `52d1beab7eec4a36e38c4eb28d0cf787c8296bc3c3504731fb19b9054e83cbaf` |
| Native in-guide PL-4 pointing at the computed baseline | `01efd267589c4271da9848a87ff415d8ae5a8f3a2671b3ec73ea08e79c4d4807` |

This is a demo interaction and native layout witness, not a clinical validation, real hospital transmission, or final film. No image, chart capture, JSON or download is published on the audit branch.
