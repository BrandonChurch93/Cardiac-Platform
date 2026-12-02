# Independent phone chrome retest — ca16c76

The eight previously red size/condition rows in phone-chrome-baseline.md passed on frozen product `ca16c76dc8fb4dc6974c7b51f0a0ccc69c93f7a5`, static asset fingerprint `cec183722d27b5bccce905d916db1b05b45d96ee03814ed4e098f31f77b4047d`. Both approved hashes checked before the fresh independent production build. The prior baseline and raw native evidence were not modified. The new checker `f50497a6dd41b1ef1607016a5f9c7df5ed296181`, file SHA-256 `98f4d3f657f379707e8efdcae109b202a2e40edc3d366972814f1a9fad8591be`, retains the original geometry/raster predicates and adds direct touch/focus/edit checks after the untouched natural screenshot.

## What changed in the measured experience

| At fourth point, before touching anything | 390×844 | 375×667 |
|---|---:|---:|
| Guided scrollTop, baseline → candidate | 671 → 671 | 769 → 769 |
| Content scrollport bottom / guide dock top | 736 / 740 | 559 / 563 |
| Candidate chart y-range | 388.859–591.406 | 223.594–383.672 |
| Candidate bottom of all four original inputs | 694 | 486.266 |
| Gap from input bottom to dock | 46px | 76.734px |
| Visible stroke samples | 42/42 | 42/42 |
| Four inputs focused and edited at unchanged scroll | 4/4 | 4/4 |

With top and bottom safe-inset overrides of 20px and 34px, the four original coordinate inputs remained accessible together in the natural composition. No wrapping/units or form fields were replaced for evidence. The witness tapped each native screen coordinate and typed 12, 13, 14 and 15 into Start u, Start v, End u and End v. Focus and values were read back, the scroll offset was unchanged after every edit, the guide offered Resume and Exit and both original drawn lines remained in their original screen positions. None of the typed fields was submitted.

PL-2 plan, HO-3 handoff and guided PL-2 each had **zero changed header pixels** between the original text-under-header pose and the same heading 37px lower, on both viewport sizes. All six identical-scroll A′ controls also had zero changed pixels. Compare this with the baseline's 3,016–3,391 changed pixels and shape-correlated glyph lifts. The Demo chip stayed hit-testable and opened by touch on both phones. Both targeted runs had zero errors or remaining red rows; their native files and report are kept outside the Git checkout.

| Private artifact | SHA-256 |
|---|---|
| Targeted machine report | `d015dfb3fafeaa9d05a0251abf07b79f7a9e1534cc714a2f47f83c8a5739590f` |
| 390×844 natural fourth point | `3e41d46a7db1f3dfdebbd1bba2ba60071d3ef8d188e1b3b5bbec8ae5d084c2fa` |
| 390×844 four actual edits | `66afc35bca366d5db8a8cfa5573c7b8f1e55c18533749239d59a965af57ffa29` |
| 375×667 natural fourth point | `2a2ccb6ab4bede38d7a8f5b143e3b03fd005366b9a22731cb47557ab69ef16c0` |
| 375×667 four actual edits | `98d2480630ba5dab3c6716a416a199399e3d88ad9764c2337d34bda99d7fd65b` |

## Changed-source layout and guide

Only after all eight targeted rows passed did the unchanged product receive the full sweep and guide. Production app tree `f6160f30698fdde833825dd2ae37066721f8a212`, world tree `719d4e8e6811aa0a01a31d5f67e04c993f1d21b5`. The expanded screen tester SHA-256 was `ade71f063b6879c4e744562031a42b10887d5714d1b01f6a2288c45cd7ad3040`; fold tester `608067c5ad0e6b374e0b1b0cff0a06195d2de95d0c7d0d812f1eb70a5f337cd3`; independent real-time guide tester `e44ddbd35e9ac02aa1fe73ec846d4aaeefbb21dbfac3452d6ecd719fcdba6c03`. Each ran serially on the same static build.

- **184/184 clean**, fresh captures from 09:50:46–09:52:20 MST, four native viewports, 16 private sheets, zero errors. All original file hashes independently matched the raw rows.
- **2/2 focused FI-4**, native 390×844 and 375×667, 34px hardware bottom inset. “Channel 1” / “34 × 9 mm” remained whole, with 141/138 native ink samples on both phones. Touch reached all ten findings and opened Model limits in one/two swipes.
- **90.1125 seconds active** (90.8495 seconds elapsed) across the 12 real routes and four captions, with a random FI-3 Tab takeover and Enter resume (737ms). Four pointer events produced both intended wall strokes. Two actual workers calculated 3 loops baseline and 0 loops on the 2-line, 46mm, 14-point sketch at 26 sites each; the latter persisted at PL-4. Pre-guide IN-2 address, v1 plan and same atlas canvas restored. No identity prefill, submit, download, write request, outside request or runtime error. The independently obtained guide chart PNG was byte-identical to the targeted candidate capture.

These are functional demo and native UI checks, not clinical or physical-device validation. Previous raw reports remain separate; no master or other production source was changed.

| Private layout, guide or transport artifact | SHA-256 |
|---|---|
| Current standard raw JSON | `6cb27e2595415b58ee18d3d8d044c9ffbd294466ad1c5bfa339595fc2e72e75c` |
| Current focused raw JSON | `9b8c311a069b7c0751931b5e4d08f75445b73ad8811bf31eade593fe26edb5eb` |
| Current guide raw JSON | `b91264407d6cd1668d48a8b303b1ff63aea476663aca95837e12013b6419d4b8` |
| Current guide PL-4 native still | `0867b782711a64c235b9c9048e598a5bedb368dad6185db904a2da23eb7ff5d6` |
| Standard wide S-1 | `4baee90608633a5630c9dcf0974290a3d3368bac99f561ff50a680c775c80fdc` |
| Standard phone FI-4 | `495b18012ce12cc6958bea8543db8dea57ef28a02b5c93c90ed06f6c906405a3` |
| Focused nominal FI-4 | `612a36a4006f9b4431401d172f0f4d2acc0a8e21b7441bae839363f696914b79` |
| Focused short FI-4 | `172412ed6776da6b7b2668158bbd890f363f39082143d76acc979eb28a10492c` |
| Targeted before/after ZIP, both reports and 46 original native files including 12 repeat controls | `8b28b6b2743cd27bb4dcb3fd580a4b03a458a90c5912a99f0064b67109affc18` |
| 184+2 layout originals, reports and sheets, complete archive | `99c53a569a1301928c3c2792aca3b3a1e714e899320392e6b2f968b0fc01e71f` |
| Transport ZIP: 18 sheets and both raw reports | `ffc4a7d39882e157d6486e247684b4569cb0774518c3104074e6d88073cd7f41` |
| Transport ZIP: wide/medium native originals | `be9d7171c30dbd1ef054bc846cd27d4629663f28bcacde39f28fcb018af177d5` |
| Transport ZIP: tablet/phone plus focused native originals | `a2a910ff42d4d75e84df3ac83f3bc848545903e2435f57fc3b1d8d09c5dbc0eb` |
