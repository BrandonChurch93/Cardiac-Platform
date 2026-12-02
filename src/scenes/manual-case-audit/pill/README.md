# HANDOFF / Status009: native touch and keyboard witness

The rectangular flash is present on original `eb60c141bbb09ff1c910f90e297d3c4ec5df2020` (bundle `d2a335c2fe7397cd1b6993fac8ec11e34a79dfebaafe88af9a0930c8b4393e6e`). On frozen `327bc26756fb76785f38867c2d385d8f27221d98` (bundle `2f2b18e1ba19e6b8e473aecbfe6514b2b3996f690e39701b585cac515ce664a8`), the same physical input visibly presses the pill without touching the actual panel outside its round boundary. This finding is for one control and the named environments. No product file, screenshot or download is included in this witness branch's changes.

The original supplied 375 PNG is SHA-256 `c7ced26d8db3288fcc7f4e5843d3571beb1e4f16a10c951c728a0cf9bcfc5199`. Its complete 375×667 RGB buffer exactly equals the fresh no-preference ordinary screenshot: `c328f05b724d8c80a2e53e8b37adb41d5c45fda6a672a3a417bb1e23bc42ba37`, zero different pixels. Do not expect constant native flash opacity: this capture has effective cyan alpha 0.32084, and the 375 reduced run had 0.40014. Same registered panel, RMS fit below 0.42 single-channel code values; computed default highlight rgba(51,181,229,.4), no outline at tap, measured radius 100px. Original settled tap stays focused, losing the rectangle without blur. Actual Tab focus instead has its own round external gold ring.

| Cell | Exterior at immediate: old→new, max channel difference >8 vs same sitting settled | Candidate foreground samples changed >8 | Worst same-panel interpolation error, candidate | Candidate immediate full RGB SHA-256 |
|---|---:|---:|---:|---|
| 375×667, no preference | 272/272→0/272 | 8,327 | 2.21 | `484b1f5cac4b236e34cfd69deb54eb202a283a769cb4842cb5e797dfc9a4f400` |
| 375×667, reduced | 272/272→0/272 | 8,327 | 2.21 | same as above |
| 390×844, reduced | 271/271→0/271 | 8,328 | 2.24 | `9cd3c3734c2cb9b284a0891f8a5124cae27bba443548041b5323afcf9966f0c1` |
| 1920×1080, reduced, mouse | 0/274→0/274 | 0 after ordinary release; 8,327 during held press | 1.09 | `6a5d1c57d231b14f574a467c2756e127cdd35f2331131a582e5ed5bfd391e27f` |

Candidate maximum RGB delta on the entire unpainted exterior and on the nearby panel was actually zero during the ordinary and held phone presses. The separate spatial check interpolates untouched panel colors at the left and right on each row; it does not depend on assuming that the settled screenshot looks good. Whole-screen old/new registered differences at ordinary phone tap were confined to the button bounding rectangle (10,296 changed pixels); settled/cancelled/keyboard-focus phone frames are pixel-identical across builds. Across all eight probe states in each of four cells there were zero changed pixels outside button plus 8px. The computed inset shadow persisted during the second physical contact after eight paints; touchcancel removed it. A delivered held touch in this Chromium often does not set CSS :active; the ordinary just-tapped state and true held Space do, and mouse-down does on the wide cell. No synthetic CSS forcing, blur, delayed substitute or different pose.

Independent checks: real Tab focus had at least two high-contrast pixels in every central column along both top and bottom (177 phone/176 wide); worst top/bottom were 11.76:1/11.61:1 at 375, 11.61:1/11.52:1 at 390 and 10.12:1/10.12:1 wide. A real Space-down retains the ring and adds the inward press; tabbing away before releasing prevents a second submission. Native working-copy summary opens and closes, notifications show Room 2 and return restores the local dock in all four cells. Separate 375 drill after return also opens and closes historical “Inspect recorded delivery” without creating a file. Every sitting makes one `priorbeat-c-0417-v2-demo-handoff.json`, 2,335 bytes, SHA-256 `ffb6db8e42b8d92cff01c2dc577f3935774913c58a738030495e37329cb04442`. Approved R4-F and K1 manifests were verified in old and new worktrees.

## Reproduce

Use separate detached clean checkouts of each product pin. Run `npm ci --no-audit --no-fund && npm run build` in each and install dependencies in the witness checkout. With one local browser at a time, run these from the witness checkout, setting ROOT, DIGEST, WIDTH, HEIGHT, MOTION and OUT for the selected cell. For the phone cells the harness sets CSS viewport DPR 1 and 20/34px top/bottom safe insets. It replays the prior uninterrupted visitor journal, not a fixture or route deep link, and records the bitmap immediately after the genuine successful submit. For the original 375 no-preference pixel run optionally add the original supplied screenshot as the second argument to pill-pixels.

```sh
A=src/scenes/manual-case-audit
PILL=1 EXPECT_BUNDLE="$DIGEST" MOTION="$MOTION" node "$A/footer-witness.mjs" "$ROOT" "$WIDTH" "$HEIGHT" "$OUT"
node "$A/pill-pixels.mjs" "$OUT"
# After both registered runs:
node "$A/pill-compare.mjs" "$OLD_OUT" "$CANDIDATE_OUT"
```

`candidate-*.json` contains measured/computed states, timestamped native events, extents, focus contrast, direct panel comparisons, both full RGB and file hashes, signed file, and cross-build results. `old-*.json` preserves the old red independently at witness revision `abac96c048709c87d013851b60bd737660ef2803`. Set `PILL_DISCLOSURE_DRILL=1` to additionally check the recorded-delivery control after the return. This is native Chromium/CDP emulation, not an actual handset, Safari, external assistive technology or a broad capture. Screenshot timing is observational; state was recorded immediately before each bitmap, not atomically inside the browser compositor.
