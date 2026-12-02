# First-copy successor: four guarded single-file returns

After the [12 independent natural fit and point-edit sessions](FIT-87.md), four separate serial visits ran on exact detached `87ae0ac3ce50e75eca877d72ab8233b4231ef5c2` and dist `4b6387e141fbdd422a793ee9d799e6cd41f83535638068751f4e7460ebb4fa90`. Cells: 375×667 touch (no preference and reduced motion), 390×844 reduced-motion touch, and 1920×1080 reduced-motion mouse. New browser, outline decisions, chart authoring, real worker, version selection, signature and local download in each sitting. No replayed result or reused browser file.

| Action observed independently in each cell | Dock and local files |
|---|---|
| Try to sign/export the visitor sketch | Explicit refusal, no download button, no dock; 0 files |
| Select recorded v2 and sign; correct fictional name, case C-0418 | Identifier-mismatch alert; no dock; 0 files |
| Wrong surname, case C-0417 | Identifier-mismatch alert; no dock; 0 files |
| Correct name and C-0417 | Dock, cleared fields, exactly 1 file; still 1 after returns |

All four original downloads match by byte equality both the earlier 6bb9 original and the corresponding ecb81c4 handoff in [1077733](SIGNED-ECB.md). Filename `priorbeat-c-0417-v2-demo-handoff.json`; size 2,335 bytes; SHA-256 `ffb6db8e42b8d92cff01c2dc577f3935774913c58a738030495e37329cb04442`. Recorded v2 retains two lines, 46 mm and 14 points; plan subobject SHA `ebf58490493a1c1f78033597ef60b991c8f74c966ce7f68b41ca8022207fa869`. A/B/C/D chosen synthetic contours and full history match; outline subobject SHA `cf1987d586cb7b32f382ed6a15b4a28b3eb39110650aa1afd1fe5f2dfe2689de`. The PB-00 / Room 2 receipt is local only; observed requests were same-origin GETs, with no page or policy errors.

Phone Working copy stayed one 44px safe row at y589–633 or 766–810, including all its native text ink after success, at natural bottom and after return. All cells opened/closed Working copy and returned from notifications with the original dock; the three phones also opened/closed the historical disclosure and physically visited the checklist then Back. Routes, touch, all four guard snapshots and return checks exactly match each corresponding ecb81 visit.

Thirty-one of 32 registered whole-frame pill states were RGB-identical to ecb81. The lone nonidentical 375 no-preference ordinary-next-paints frame had 9,450 changed pixels within the button rectangle, bounding x33–266/y303–346; it was not replaced with a later matching screenshot. No change outside button-plus-8 in any of the 32. Held native press: 8,327 interior pixels of the 375 and wide buttons and 8,328 on 390 changed relative to same-session settled state, with zero changes in respectively 272, 274 and 271 unpainted corner samples. Tab focus had a distinct high-contrast keyboard ring and Space-down was active. These are emulated native Chromium inputs, not physical-device claims.

Private delta `wren-87-signed-delta.tgz`: SHA-256 `428fc2eb69ff672cbb895d35c04970e50e88b94377b31de25584a6f14d123953`, 399,347 bytes. Nineteen new files plus the manifest; all 80 logical files were restored and checked by length, SHA and direct byte equality. Prior inputs: the completely restored 1077733 ecb81 signed archive. No native images or original downloaded files in git.

Each `signed-87-{cell}.json` stores guards, route/return observations, hashes, parsed output, independent pill pixels, and direct RGB comparisons with both pins. Run `FIRST_COPY=1 node check-signed.mjs` to validate the four committed receipts. Exact fresh download replay uses [the signed visitor procedure](SIGNED-ECB.md) with the 87ae0ac product/fingerprint. Additionally run the same pill comparison on separate output against each corresponding preserved ecb81 cell; place the result in `cross-ecb81.json`, retaining the 6bb9 comparison in `cross-receipt.json`. To restore a private packet run `node delta-87.mjs restore signed EXTRACTED_DELTA EXTRACTED_ECB_ROOT`. No phase or manager verdict.
