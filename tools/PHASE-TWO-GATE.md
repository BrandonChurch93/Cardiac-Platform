# Phase 2 verification

Run `npm run gate -- --phase 2` (or `--phase=2`) from the top of a fresh, full-history clone after `npm ci`, on a machine with the kit browser, adequate disk and ffprobe. The gate returns nonzero unless every required line is VERIFIED. The deployed-address line must say WITHHELD: this is a logged exception, not evidence that the site plays.

One rule stands above the rest: a line is VERIFIED only when its own child process ran in this run and exited 0. Nothing stored stands in for a run. There is no receipt enrollment, no replay switch and no environment input that can turn a line green.

## Lines

Fifteen lines are printed. Twelve are required, one is WITHHELD, two are information.

| Line | Command and required evidence |
| --- | --- |
| build | `npm run build`: exit 0, the validation and static-entry marks in its output, and every file of `dist` written in this run (rule below). Its fingerprint binds determinism, routes, screens, layoutcheck and guided. |
| test | `npm test`: the full suite, not a Phase 2 filter. Exit 0 and one `Tests` and one `Test Files` summary line whose counts add up, with zero failed and at least one passed. The skipped and todo counts are printed beside the passed count. They do not make the line red and are never reported as passed. |
| determinism | `npm run determinism -- --fixture=proof --out=<run>/determinism`: this is the kit's default form, with the proof fixture and a new output directory. Record and picture written in this run; frames 19/42/19/42; held clock. Scope: optical repeatability of the proof fixture, not the film or its judged shots. |
| enginecheck | `npm run enginecheck`: node tests and both the baseline and v2 fixtures. |
| routes | `npm run routes`: physical static entry verification against this run's build. |
| screens | `npm run screens -- --out=<run>/screens`: the standard full audit of every configured route and size, same distribution, every PNG. A geometry-only or focused recheck is not the standard workload. |
| layoutcheck | `npm run layoutcheck`, exactly as `package.json` defines it and with no added arguments. Exit 0; exactly one line `Layout evidence: complete \| source <id>` whose id is HEAD; exactly one result line, matched whole, with zero failed, zero unproven and zero unproven with partial observations. |
| guided | `npm run guided`: timed route, captions and both phone PNGs. The stock command writes to `out/work/guide-visitor-<HEAD7>-native`, which may already exist, so the written-in-this-run rule decides. |
| tracked files equal HEAD before and after | Every tracked file hashed against HEAD before the first child and again after the last (see below). |
| private whole-film blockout | The three private originals, opened read-only (see below). |
| every part registered | `node tools/parts.mjs --phase=2 --source-proof`, started the same way as the other children. |
| judged list written | The marked block in HEAD's `kit/PROGRESS.md` equals the generated list byte for byte. |
| blockout plays from the deployed address | WITHHELD (see below). |
| config-null judged values; whole-product fields not specified by kit | Information only. |

`<run>` is a new `out/work/gate-two-<unique suffix>` directory per invocation. The gate prints the full command of every child, including the determinism form above. One failed command does not stop the list: every command still runs.

## Programs and environment of every child

Before the first child the gate resolves and prints absolute paths, and stops with no check run if it cannot:

- node: the binary running the gate, with links resolved.
- npm: the `npm-cli.js` installed beside that node. PATH is not searched. An npm that carries its own built-in `npmrc` is refused, because no flag switches that file off.
- git and ffprobe: from `/usr/local/bin`, `/usr/bin`, `/bin` only. The script shell is `/bin/sh`.
- browser: the kit default `/opt/pplx-chromium/chrome`, with its version line printed. No environment variable can select another browser. The gate has no `--chrome` option: of the three browser scripts only `tools/capture.mjs` reads such an option, `screens.mjs` reads an environment variable the gate does not pass, and `guide-visitor.mjs` has the path fixed.

Each child gets an environment built from a fixed list, which the gate prints in full. Nothing else from the caller reaches a child.

| Name | Value |
| --- | --- |
| `PATH` | the directory of the resolved node, then `/usr/local/bin:/usr/bin:/bin` |
| `HOME` | copied from the caller by name (the browser and font lookup need a home directory); the only name copied |
| `GIT_CONFIG_GLOBAL`, `GIT_CONFIG_SYSTEM` | `/dev/null` |
| `GIT_CONFIG_NOSYSTEM`, `GIT_NO_REPLACE_OBJECTS`, `NO_COLOR` | `1` |

npm adds its own `npm_*` variables on top. Every `npm` child is started as `<node> <npm-cli.js> --script-shell=/bin/sh --node-options= --userconfig=<run>/no-npm-user-config --globalconfig=<run>/no-npm-global-config --ignore-scripts --no-update-notifier ...`. Command-line flags outrank npm's environment variables and every npmrc, so no user or global npm config and no variable can change which program runs a script. The two config names point inside the new run directory and the gate never creates them. A project `.npmrc` is refused. npm puts `node_modules/.bin` of the checkout and of every directory above it in front of PATH, so the gate refuses to start when any of them holds `node`, `npm`, `npx`, `git`, `sh`, `python3`, `ffmpeg` or `ffprobe`.

The gate's own git calls use the same environment, so git reads no user or system config, and every status call passes `--untracked-files=all`. The repository's own `.git/config` stays reachable and is not checked.

## Tracked files against HEAD

`git status` trusts the index, so the gate does not rely on it. Before the first child and after the last it:

1. refuses any assume-unchanged or skip-worktree bit, the way Phase 1 does;
2. requires an empty `git status --porcelain --untracked-files=all`, and no untracked file hidden only by `.git/info/exclude` or a per-user ignore file;
3. opens every tracked file without following links and hashes its working bytes against its blob in HEAD, and compares the executable bit.

`package.json`, `config/showcase.json`, `cut/DEFAULT-GRID.json`, `parts/PARTS.json` and the ledger are read by the gate from HEAD while children read the working bytes; step 3 is what makes the two the same text. Each `package.json` script must also equal the text reviewed in `tools/phase-two-check.mjs`, or its child is not started.

Ignored directories are outside what the gate can prove. `node_modules` in particular is run but never compared with anything: `vite`, `vitest` and every dependency come from it. The run of record therefore uses a fresh clone and `npm ci`.

## Files written in this run

A file a child is supposed to produce is credited only when it is provably written in this run. Before the child, the gate takes a snapshot of each expected path: if a regular file is there, it keeps a read-only descriptor open and takes its SHA-256, device, inode and modification time through that descriptor. After the child it reopens the path without following links, requires a regular file, and compares device and inode. The file is accepted when one of these holds:

- it did not exist before and exists now;
- it has a different device or inode (the old one is still held open, so the number cannot have been reused);
- its bytes changed;
- same inode and identical bytes, and the file's own modification time in nanoseconds is strictly greater than in the snapshot.

ctime alone is never accepted: a change of mode, a rename, a hard link or a metadata sync moves it without one byte being written. A file time is never compared with the process clock. Anything else is refused with `Not provably written in this run: <file>`. That message does not say the file is from an earlier run. It says the gate cannot prove otherwise, and a fresh clone or a fresh output directory settles it.

The rule applies to every producer file the gate reads:

| Check | Files |
| --- | --- |
| determinism | `determinism.json`, `independent-frame.png` |
| screens | `audit.json` and every configured `<size>/<code>.png`: 185 files with the current config |
| guided | `audit.json`, `phone-guided-chart.png`, `phone-guided-before-after.png` |
| build | every file under `dist`; a link or other non-regular entry is refused |

The fingerprint of `dist` (ordered names and content hashes) is taken from that build and must be identical immediately before and immediately after each of determinism, routes, screens, layoutcheck and guided. If the build line is not VERIFIED, none of those five is credited, although each still runs.

The private blockout files, the ledger and the source are inputs, not outputs; this rule does not apply to them.

The time-window check is kept beside the new rule. Each browser record carries its own clock reading (`at` for determinism; `started` and `at` for screens; `started` and `finished` for guided), and each must fall between the start and finish of the child that wrote it. That is a time inside the JSON compared with the process clock, not a file time.

The rule proves a file was written during the run. It does not prove which process wrote it, or that the bytes were computed rather than copied.

## Time limits

The limit of each child is a table in `tools/phase-two-check.mjs` (`limitMinutes`), printed at the start of every run. All eight are 15 minutes at present. A timeout is a HOLD, never a pass.

## Layout

No stored audit can turn the layout line green: the environment input that used to name one has been removed. The gate runs the repository's `layoutcheck` script as it stands. Until that script itself runs a live judge and prints `complete` for HEAD with zero failed and zero unproven, the layout line is a HOLD on every real run. That is intended.

## Private blockout

Set `CARDIAC_PHASE2_BLOCKOUT_DIR` to an explicit absolute private directory containing these exact files. This is the only environment name the gate itself reads, and it names inputs. The gate opens them read-only and compares both their sizes and hashes with the identities recorded in the committed ledger.

| Filename | Bytes | SHA-256 |
| --- | ---: | --- |
| `canonical-175.jsonl` | 93,825 | `dc0f81aa11ac708ec08670d7b8f34a6a71607984870503c3fd0e53963b852969` |
| `take-map.json` | 1,105,822 | `59f2c407bcef0a0fddc60fb80bfd7f13a4bab7630d2320d97e0207acb21d352a` |
| `private-blockout-2700-review.mkv` | 9,820,401 | `552c0ab4afa60c3b416843841126af58f66bce3f79cb88cbac99115cfb900b96` |

An absent original produces UNAVAILABLE ON THIS MACHINE and blocks the gate. A wrong hash produces HOLD. The gate does not search for or download private files. It pipes the verified MKV bytes into the resolved ffprobe for stream metadata, timestamps, packet count and 2,700 ordered packet hashes against the map. This line starts no recorder, renderer or encoder, regenerates no picture or media and makes no live-playback claim. An inventory archive, MP4 derivative, receipt or pasted hash cannot substitute. Never add private media or approved references to Git.

## Register, judged list and publication

The committed part register must contain each configured part exactly once in its correct unit. The source-proof check verifies original hashes and reads existing source files against the declared baseline; this proves registration, not that the stand-ins are complete.

`node tools/judged-list.mjs` prints the expected 42-row plan for the current commit. Its exact marked block belongs under `## Judged list` in the lead-owned `kit/PROGRESS.md`. The comparison is against HEAD's ledger, byte for byte: lines are split on `\n` only and nothing is trimmed, so a trailing space fails; a carriage return anywhere in the block fails; a block inside a code fence or an HTML comment fails. Three null heart poses and six unspecified whole-recording parameters are reported separately. Neither counts as a capture or a judgment.

The withheld-address line is a deliberate safeguard: it holds unless `kit/addenda` at HEAD is exactly the pinned list of names with the pinned blob ids (`addendaPins` in `tools/phase-two-check.mjs`), and the message names the file. Addenda are never edited; a new answer arrives as a new file, and the pin list is then updated in a commit of its own that says why. The private byte check and every other required line still block independently.

## What the gate writes

The gate writes only under ignored paths: its own `out/work/gate-two-*` directory, and through its children `dist` and the guide directory `out/work/guide-visitor-<HEAD7>-native`. It checks that these paths are ignored before the first child. It never removes, renames or overwrites anything itself, and it leaves every run directory in place.

## Tests

`node_modules/.bin/vitest run tools/phase-two-gate.test.mjs tools/phase-two-environment.test.mjs tools/phase-two-tripwire.test.mjs --maxWorkers=1`

- `phase-two-gate.test.mjs`: the rules above with stand-in children injected at the module boundary. File times are set with explicit `utimes` calls; there are no sleeps and no retries. The CLI has no fake-runner mode.
- `phase-two-environment.test.mjs`: real npm on a toy package whose script exits 7, under a caller that sets every override this review found, and real git in throwaway repositories, including a hostile user gitconfig under a temporary HOME.
- `phase-two-tripwire.test.mjs`: source-text check of a standing Phase 1 rule about the native close-up guard.
