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
