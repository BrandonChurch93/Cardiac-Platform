#!/usr/bin/env bash
# Run from a clean product checkout of the candidate. Keep the audit scripts in R.
# W=4af8bad route-audit, S=3e2d34d route-audit, P=91e1b2d route-audit,
# A=df1c384 manual-case-audit. E is an empty/partly finished private output directory.
set -eu
: "${E:?}" "${R:?}" "${W:?}" "${S:?}" "${P:?}" "${A:?}"
H=8393d63408d84561dfcdfacccf9e4587c34d8b0f58ef6d1373f2477793ffee5e
test "$(git rev-parse HEAD)" = 23e1077640b962b3f460c86d54514971fe33b4f8
test "$(node --input-type=module -e "import {staticFingerprint} from './tools/static-fingerprint.mjs';console.log(staticFingerprint())")" = "$H"
case "$1" in
 entry)
 node "$W/workspace-entry-trace.mjs" "$E/entry-trace" > "$E/entry-trace.log" 2>&1
 node "$S/first-copy-controls-retry.mjs" "$E/control-retry" > "$E/control-retry.log" 2>&1;;
 targeted)
 node "$R/phone-workspace-visitor.mjs" "$E/workspace" > "$E/workspace.log" 2>&1 || node -e 'const a=require(process.argv[1]);require("node:assert/strict").deepEqual(a.runs.map(r=>[r.errors,r.faults,r.returned,r.reached]),[[[],["Close focus/scroll"],{initial:722,scroll:514,focused:true},"PL-3"],[[],["Close focus/scroll"],{initial:615,scroll:407,focused:true},"PL-3"]]);' "$E/workspace/audit.json"
 node "$W/workspace-entry-pixels.mjs" "$E" > "$E/entry-pixels.json"
 node "$R/dialog-first-reader.mjs" "$E" > "$E/first-reader.json"
 node src/app/verify-wall-fit.mjs fit dist > "$E/fit.log" 2>&1 || { cp -a "$(head -1 "$E/fit.log")" "$E/fit-poses"; exit 1; }
 cp -a "$(head -1 "$E/fit.log")" "$E/fit-poses"
 node "$R/dialog-fit-reader.mjs" "$E/fit-poses" > "$E/fit-reader.json";;
 protected)
 node src/scenes/route-audit/phone-action-zone.mjs --mode=chart --sizes=375,390 --out="$E/chart-legacy" > "$E/chart-legacy.log" 2>&1
 node src/scenes/route-audit/phone-chrome-witness.mjs --interact=true --bundle="$H" --out="$E/headers-legacy" > "$E/headers-legacy.log" 2>&1
 node "$P/phone-action-zone.mjs" --mode=intake --sizes=375,390 --notes=true --chrome-ax=true --sentinel=717 --collision=650 --alternatives=true --cold=true --focus-trials=4 --reset-decisions=true --proof-tap=true --out="$E/intake" > "$E/intake.log" 2>&1
 node "$P/phone-note-summary.mjs" "$E/intake/audit.json" --positive > "$E/grouped-intake.json"
 node "$P/outline-region-from-originals.mjs" "$E/intake/audit.json" > "$E/region-derived.json"
 node "$P/close-return-from-originals.mjs" "$E/intake/audit.json" > "$E/immediate-return.json"
 for cell in 375:667:reduce 390:844:reduce 375:667:no-preference; do
  IFS=: read -r w h m <<< "$cell"; X="$E/pill-$w-$m"
  PILL=1 MOTION="$m" EXPECT_BUNDLE="$H" node "$A/footer-witness.mjs" "$PWD" "$w" "$h" "$X" > "$X.log" 2>&1
  node "$A/pill-pixels.mjs" "$X" >> "$X.log" 2>&1
 done
 node "$R/rounded-return-check.mjs" "$E" "$A/pill" > "$E/rounded-return.json"
 node "$R/copy-signed-bind.mjs" "$E" dist > "$E/signed-bind.json";;
 broad)
 node src/scenes/route-audit/screens.mjs --out=out/work/fit-standard > "$E/standard.log" 2>&1
 cp -a out/work/fit-standard "$E/"
 node src/scenes/route-audit/screens.mjs --phone-fold=both --out=out/work/fit-fold > "$E/fold.log" 2>&1
 cp -a out/work/fit-fold "$E/"
 node "$W/guide-visitor.mjs" > "$E/guide.log" 2>&1
 cp -a out/work/guide-visitor-23e1077-native "$E/";;
 *) exit 2;;
esac
