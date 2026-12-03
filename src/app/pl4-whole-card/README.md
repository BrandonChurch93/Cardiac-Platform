# Ordinary desktop PL-4: whole result card

The only shipped change is `padding-block:12px` on the unguided, computed PL-4 result panel inside the existing ≥1800 px comparison layout. Its inline padding stays 30 px at 1920, so the two columns, line wrapping, fonts, line heights, explanatory text, working-plan select and both lists keep their previous measures. No other panel, phone/tablet path, stage, worker or interaction changes.

## What the original establishes

Ordinary base `2d4a6100673bc9eea2d843571e21b9d093f80c26`, 1920×1080 at DPR 1 and scroll zero, Plan v2, all sites. The qualification, unadjusted opening and matching capture-before/after records bind the original to the production build. PNG SHA-256 `9fa0031a422964bcd878441d30da000f46bb5dfc6da547ea0016a65d1efe4739`; metadata SHA-256 `a8d0c00a5a57781b977eea3dad562bb7f60d9b022bfe79d9f4c4357d73220d3b`. Neither raw file is republished in this bundle.

The pictured card starts at y268, and the two side borders, at x1444 and x1846, still paint on y1079. There is no lower border below the closing sentence. The final calculated “14” paints on y979–992; its element ends at y998.421875, and its reported text range ends at y998.90625. The two closing-sentence ink bands are y1016–1031 and y1040–1051. None of those text edges is a card edge. The native metadata does not contain a card DOMRect.

## How the projection works

Start at the last value element bottom, 998.421875. Add its 5 px bottom cell padding, 8 px gap before the closing paragraph, two 23.1875 px line boxes (line count from original ink, line height cross-checked against the measured two-line Before paragraph), 30 px bottom card padding and the 1 px card border. Result: original projected outer edge **1088.796875**. That is consistent with the visibly missing bottom rim; the unobserved 8.796875 px are not reported as a native measurement.

Reducing only top and bottom padding from 30 to 12 reclaims 36 px: a **projected outer edge of 1052.796875 and clearance of 27.203125 px**. The card still determines this grid row's height: its projected 784.8 px exceeds both the row minimum (604.8) and the left rail's maximum (626.4). The card top therefore stays put. The measured 44 px-high selector outline shifts from y438–481 to projected y420–463; its size and behavior do not change. The final sentence's ink bands project to y998–1013 and y1022–1033, without shrinking a letter. The measured original stage figure was [489.59375,57.765625,1430.390625,917.4375]; the canvas was [489.59375,−93.421875,1430.390625,964.96875], backing 941×1058. The absolutely positioned stage is not resized or repositioned by the card's padding.

The margin is intentionally more than one measured prose line: one extra equivalent line would still leave about 4.02 px, whereas two extra lines would not fit. Different zoom, font metrics or longer result data may still require ordinary page scrolling. No native candidate picture, hardware claim, resource measurement, host booking, page mount or install is part of this proof. A fresh original is required to verify the predicted bottom rim and the pictured heart.

## File-only replay

Set `PNG` and `META` to the supplied original files. Use Python 3 with Pillow, Beautiful Soup / Soup Sieve and the repository's existing locked Node dependencies.

```sh
B=2d4a6100673bc9eea2d843571e21b9d093f80c26
P=src/app/pl4-whole-card/check.py
python -P "$P" "$PNG" "$META" --rev "$B"  # expected red: −8.796875
python -P "$P" "$PNG" "$META"             # expected green: +27.203125
node_modules/.bin/vitest run tools/pl4-opening-layout.test.ts --maxWorkers=1
npm run typecheck
npm run build
node --input-type=module -e "import {staticFingerprint} from './tools/static-fingerprint.mjs';console.log(staticFingerprint('dist'))"
```

The focused regression distinguishes an unchanged cropped bottom even when all text fits, tests loss from the final digit, the recorded label and closing line using source-image masks, and checks handset/tablet/other-panel/empty/guided exclusions. Independent static compilation reproduced the enrolled parent's exact fingerprint, `dc6e15e1850c8b2696c7b36fdb182a3f6ba15eb1350f0c907619529c9b86d46d`; the candidate fingerprint is `21de149831b5779780138b54000f90f960a2697f05ecfb8d76ecbda0e2ccdb5b`. Fingerprints cover all 70 output paths and their full contents. They identify a build, not a photographed result.
