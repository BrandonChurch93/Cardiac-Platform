# Independent safe-inset successor visitor

Frozen product `852b2f0d20cc6a540f9bf254e2a53554dde844f4`, product tree `ee7b42d69f03718c39488867f26abaf1c5f65b2e`, app `0da218ccfee067cf1f65fcabab9e6a4bd18efa07`, UI `c2b824bebb1c7bb17d40c6469f9063041c9b510f`, world `719d4e8e6811aa0a01a31d5f67e04c993f1d21b5`. Fresh build fingerprint `a96e0b79a5748429816c21452b241b004950d6b376cde9ce15f034b89fd8f8a5`. Both approved master hashes verified. One serial native Chromium instance per visit in an isolated sandbox; these are emulated phone and desktop browser results, not physical Safari or device testing.

## First checkpoint: resting and scrolled shell, active chart, desktop

At ordinary PL-2 after a real wheel to Y=260 with a 20px top inset, the full Demo data control is y=20.5–64.5 on both 375×667 and 390×844. All five hit points reach the actual control, including near all four corners. The native text spans y=36–46: 236 bright label samples, zero above the safe cutoff in both touch-return and keyboard-return images. The keyboard-only accent cue has 432 exact-color changed pixels on y=24–61. The range around the label is y=32.34375–51.34375. Each dismissal restored the identical still-mounted opener without scrolling. Fourteen safe-inset/rest/active rows passed, including actual live changes 20→0→36→20 and active endpoint/point editor controls.

Fresh full focus/navigation visits also passed: 17 dismissal rows, including five at 1440×900, and destination-heading vs disconnected opener on all three viewports. At desktop, keyboard Escape, Close, reopen and next Tab (Start the fault), index dismissal, and story reopen passed. This independent run is not a signed-case or release signoff.

Native originals live only in the private `safe-852b2f0-smoke.delta.zip`. SHA-256 `501da146b2f0ef9b8320b81ab01fd39fc140bc36c67eeafc412458a02cbb8daa`, 68 exact logical files including 62 PNGs. The only base dictionary is the restored 87ae0ac archive, whose 421 native PNGs were checked against `all-native.sha256` (ledger SHA `d82ae6f3bb7e00c5bd2e448a4e3470a9136894716e63beadaa48b7fa02d4a733`). No earlier visit was substituted. The machine-readable `safe-smoke-raw.json` contains lossless copy/literal encodings of both genuine native JSONs and the native-pixel reader result.

## Replay

Let `R` be the absolute path to this branch's `src/scenes/route-audit`, and `B` the private restored 87ae0ac directory.

```sh
python "$R/dialog-raw-delta.py" verify "$B" "$R/safe-smoke-raw.json"
python "$R/native-delta.py" verify "$B" safe-852b2f0-smoke.delta.zip --restore NEW_PRIVATE_SMOKE
node "$R/safe-chip-reader.mjs" NEW_PRIVATE_SMOKE
```

For original acquisition, use the detached product checkout and a fresh private output `E`. Run the two product fixtures unchanged: `node src/app/verify-demo-safe-inset.mjs fixed dist` and `node src/app/verify-dialog-return.mjs fixed dist` after checking both masters and building once. Copy each reported private output tree unmodified under `$E/sticky` and `$E/dialog`. The reader needs the corresponding original PNGs as well as their raw receipts.

## Manual chart and native phone fit

All four first-Make sittings (375/390 × touch/Enter) produced 12 sampled native frames from first available through ten seconds each. All 73 helper glyphs retained exactly 1,375/1,375 (375) or 1,374/1,374 (390) bright native samples, with zero warning-orange samples and zero registered changes above 8. Distinct Make/Add nodes, one trusted Make click, no invalid or submit event. Touch did not send focus to an empty input; Enter focused Start u. This is discrete observation, not a claim about every instant.

Each of two independent manual controls generated the expected four missing-value events on a genuine empty Add and one overflow on an out-of-range Add without changing lines. Valid Add produced `12,13 14,15`; editing and applying the chosen point retained the original lines and yielded `17,18 14,15`. Continue touch and true Enter retained it after selecting the recorded version; exactly one legitimate submit in the full session. All 12 new no-scroll fit poses passed the full native scope/Test glyph check, header clearance, lower safe area, field alignment/hit checks and the committed-versus-uncommitted worker result (51 vs 46 mm). The old manual exact-Y assertion still **fails**, not green: an unedited return restores 722/615; after editing, 722→514 or 615→407 reaches the shorter document's observed maximum with opener focused. Both actual trips reached PL-3 and no other manual assertion failed.

The private `safe-852b2f0-targets.delta.zip` has SHA-256 `9723cf67c388670a738e57e1bbd7246fd40da4388393686f3ae9eba2f5585da3`; it restores 111 logical files including 100 native PNG paths (73 dictionary-identical, 27 new). Use the same verify command with a fresh output path; run `node "$R/dialog-first-reader.mjs" NEW_PRIVATE_TARGETS` and `node "$R/dialog-fit-reader.mjs" NEW_PRIVATE_TARGETS/fit-poses`. The seven genuine raw records also reconstruct via `python "$R/dialog-raw-delta.py" verify "$B" "$R/safe-targets-raw.json"`.

The product and four unchanged historical visitor checkouts are bound by `safe-inputs.mjs PRODUCT W_ROOT S_ROOT P_ROOT A_ROOT`. It compares 23 actual input files to their named Git blobs. The witness ledger SHA-256 is `c8aecd430041ec784f130dc64e968401a723fd9f53db512a55c41a0dfaa76fbf`. For fresh visits set the route-audit directories from `4af8bad5e707705f8d7100836289d8f6eefae85a` (`W`), `3e2d34d4209e512765504c7d20269d3fef5f6fb5` (`S`) and `91e1b2d4692fd3a52e0926c67ce414d741f2ab39` (`P`), and the manual-case-audit directory from `df1c384900a8931bab4bd7813a3084253a905008` (`A`). Export these absolute paths along with `R` and `E`. From the detached product checkout run `bash "$R/dialog-visits.sh" entry` then `targeted`, `protected`, and `broad`, one visitor at a time. The targeted script checks the exact old manual failure rather than recoding its result.
