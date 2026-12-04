# Phase 2 verification

Run `npm run gate -- --phase 2` (or `--phase=2`) in a clean, full-history checkout with the locked dependencies, local browser, adequate disk and ffprobe. The eight checks run as child processes on that machine. The gate returns nonzero if any mandatory line is not verified. The deployed-address line must say WITHHELD: this is a logged exception, not evidence that the site plays.

## Live kit checks

| Line | Command and required evidence |
| --- | --- |
| Build | `npm run build`: successful config/hash validation, physical static-entry emission and per-file change checks across the full distribution. The resulting fingerprint binds determinism, routes, screens, layoutcheck and guided. |
| Tests | `npm test`: the full suite, not a Phase 2 filter. Requires successful, nonempty test and file counts. |
| Determinism | `npm run determinism -- --fixture=proof --out=<run>/determinism`: current receipt, frames 19/42/19/42, held clock, independent PNG bytes. Scope: optical repeatability of the proof fixture, not the film or its judged shots. |
| Engine | `npm run enginecheck`: node tests and both baseline and v2 fixtures. |
| Routes | `npm run routes`: current build and physical static entry verification. |
| Screens | `npm run screens -- --out=<run>/screens`: current-source standard full audit, same distribution, all configured routes/sizes and every original PNG. Never accepts geometry-only or focused rechecks as the standard workload. |
| Layout | `npm run layoutcheck`: current build and existing checker's complete result, zero failed/unproven. Optionally set `CARDIAC_PHASE2_LAYOUT_AUDIT` for that checker's existing `--native-stage <audit> --dist dist` input. No layout policy changes. |
| Guided | `npm run guided`: current-source timed route, caption and PNG audit. The stock command uses `out/work/guide-visitor-<HEAD7>-native`; the gate checks that the audit and each screenshot changed even when this destination already exists. |

`<run>` is a new, private `out/work/gate-two-<unique suffix>` per invocation. Browser checks bracket the command with a distribution fingerprint and validate record timestamps against the child execution window. Missing browser, disk admission failure, no child, signal, timeout, nonzero exit, missing record or stale output is not green. One command failure does not short-circuit the list. No receipt enrollment, replay switch or historical graphics result substitutes for running any command.

Use a fresh clone for the run of record. For determinism, the per-file rule covers `determinism.json` and `independent-frame.png`; for screens, `audit.json` and every configured `<size>/<code>.png`; for guided, `audit.json`, `phone-guided-chart.png` and `phone-guided-before-after.png`. Before each live command, snapshot each expected path separately. If a regular file exists, keep its read-only descriptor open and take its SHA-256, device, inode, mtime and ctime through that descriptor. After the child, reopen without following symlinks and require a regular file. Accept only if the path was absent and now exists, the device/inode changed while the old descriptor was held, the digest changed, or that file's own nanosecond mtime or ctime strictly advanced. An unchanged file with ambiguous timestamps is refused even after exit zero. Filesystem times are compared only to the same file's prior times, not to the process clock. The stamp proves a change during the run, not which process made it or whether the bytes were computed rather than copied. A changed audit cannot establish change in another file.

## Private blockout

Set `CARDIAC_PHASE2_BLOCKOUT_DIR` to an explicit absolute private directory containing these exact files. The gate opens them read-only and compares both their sizes and hashes with the identities recorded in the committed ledger.

| Filename | Bytes | SHA-256 |
| --- | ---: | --- |
| `canonical-175.jsonl` | 93,825 | `dc0f81aa11ac708ec08670d7b8f34a6a71607984870503c3fd0e53963b852969` |
| `take-map.json` | 1,105,822 | `59f2c407bcef0a0fddc60fb80bfd7f13a4bab7630d2320d97e0207acb21d352a` |
| `private-blockout-2700-review.mkv` | 9,820,401 | `552c0ab4afa60c3b416843841126af58f66bce3f79cb88cbac99115cfb900b96` |

An absent original produces UNAVAILABLE ON THIS MACHINE and blocks the gate. A wrong hash produces HOLD. The gate does not search for or download private files. It pipes the verified MKV bytes into ffprobe for stream metadata, timestamps, packet count and 2,700 ordered packet hashes against the map. This line starts no recorder, renderer or encoder, regenerates no picture or media and makes no live-playback claim. An inventory archive, MP4 derivative, receipt or pasted hash cannot substitute. Never add private media or approved references to Git.

## Register, judged list and publication

The committed part register must contain each configured part exactly once in its correct unit. The source-proof check verifies original hashes and reads existing source files against the declared baseline; this proves registration, not that the stand-ins are complete.

`node tools/judged-list.mjs` prints the expected 42-row plan for the current commit. Its exact marked block belongs under `## Judged list` in the lead-owned `kit/PROGRESS.md`. Three null heart poses and six unspecified whole-recording parameters are reported separately. Neither counts as a capture or a judgment.

The publication exception is checked against addendum 002 and its recorded disposition; a later numbered addendum requires review. The private byte check and every other required line still block independently.

For offline regression tests, run `node_modules/.bin/vitest run tools/phase-two-gate.test.mjs --maxWorkers=1`. The tests inject fake children at the module boundary; the CLI has no fake-runner mode.
