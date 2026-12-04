# Phase 2 verification

Run `npm run gate -- --phase 2` (or `--phase=2`) from the top of a fresh, full-history clone after `npm ci`, on a machine with the kit browser, adequate disk and ffprobe. The gate returns nonzero unless every required line is VERIFIED. The deployed-address line must say WITHHELD: this is a logged exception, not evidence that the site plays.

One rule stands above the rest: a line is VERIFIED only when its own child process ran in this run and exited 0. Nothing stored stands in for a run. No line is VERIFIED on a child's printed words or exit code alone: each of the eight commands must also leave a result that only a real run of it produces (see Process receipts). Freshness is proved by content made in this run, never by a file time. There is no receipt enrollment, no replay switch and no environment input that can turn a line green.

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

For all eight commands the evidence in the table is required in addition to the process receipts below; neither is enough without the other.

## Process receipts

A program that runs nothing can print any words and exit 0. So the gate does not credit words and an exit code alone. Every node process that a script starts is made to load `tools/phase-two-witness.mjs` first, through npm's `--node-options` flag. When such a process exits it appends one line to `<run>/receipts/<check>-<nonce>.jsonl`: the nonce the gate drew for this check, its process id, its working directory, its arguments and its exit code. The file must not exist before the child and must be created during it. The gate then requires, for every command of the reviewed script text, a line from a process started in the checkout with exactly that script and those arguments, and exit code 0 on every such line:

| Check | Processes that must have reported exit 0 |
| --- | --- |
| build | `tools/validate.mjs`; `node_modules/.bin/vite build`; `tools/credits.mjs`; `tools/route-files.mjs --emit` |
| test | `node_modules/.bin/vitest run` |
| determinism | `tools/capture.mjs determinism --fixture=proof --out=<run>/determinism` |
| enginecheck | every `src/engine/*.node-test.mjs` of HEAD; `src/engine/cli.mjs check` |
| routes | `tools/route-files.mjs` |
| screens | `src/scenes/route-audit/screens.mjs --out=<run>/screens` |
| layoutcheck | `tools/layoutcheck/cli.mjs` |
| guided | `src/scenes/route-audit/guide-visitor.mjs` |

If a script is handed to something that runs none of these, there is no receipt and the line is a HOLD: `exit 0 and its printed lines are not credited`. A process writes a receipt only when all of these hold: the gate's variable `CARDIAC_GATE_RECEIPT` is set, this file was preloaded through `NODE_OPTIONS`, the process is the main thread, and the path is a receipts file under `out/work/gate-two-*`.

What a receipt is and is not. It is a line written by the node process itself as it exits, so it shows that node ran that script with those arguments in this run and how it ended. It is not written by the gate and it is not tamper-proof: a program built to imitate the format, started in place of the script, could write one, exactly as a program could write a false `audit.json`. The gate's defence against that is the fixed shell, the fixed npm settings and the comparison of every tracked file with HEAD, not the receipt.

Limit, as ruled on December 4, 2026: the gate guards against a step that silently did not run, not against a program written to imitate a receipt. For the four checks with no output file of their own (test, enginecheck, routes, layoutcheck) the receipt is the accepted evidence that the command ran. For build, determinism, screens and guided the output files are checked as well.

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

The gate adds one name of its own to each of the eight npm children: `CARDIAC_GATE_RECEIPT`, the receipts file of that check. npm adds its own `npm_*` variables on top, and sets `NODE_OPTIONS` for the script from the flag below. Every `npm` child is started as `<node> <npm-cli.js> --script-shell=/bin/sh --node-options=--import=<file URL of tools/phase-two-witness.mjs> --userconfig=<run>/no-npm-user-config --globalconfig=<run>/no-npm-global-config --ignore-scripts --no-update-notifier ...`. Command-line flags outrank npm's environment variables and every npmrc, so no user or global npm config and no variable can change which program runs a script. The two config names point inside the new run directory and the gate never creates them. A project `.npmrc` is refused. npm puts `node_modules/.bin` of the checkout and of every directory above it in front of PATH, so the gate refuses to start when any of them holds `node`, `npm`, `npx`, `git`, `sh`, `python3`, `ffmpeg` or `ffprobe`.

The gate's own git calls use the same environment, so git reads no user or system config, and every status call passes `--untracked-files=all`. The repository's own `.git/config` stays reachable and is not checked.

## Tracked files against HEAD

`git status` trusts the index, so the gate does not rely on it. Before the first child and after the last it:

1. refuses any assume-unchanged or skip-worktree bit, the way Phase 1 does;
2. requires an empty `git status --porcelain --untracked-files=all`, and no untracked file hidden only by `.git/info/exclude` or a per-user ignore file;
3. opens every tracked file without following links and hashes its working bytes against its blob in HEAD, and compares the executable bit.

`package.json`, `config/showcase.json`, `cut/DEFAULT-GRID.json`, `parts/PARTS.json` and the ledger are read by the gate from HEAD while children read the working bytes; step 3 is what makes the two the same text. Each `package.json` script must also equal the text reviewed in `tools/phase-two-check.mjs`, or its child is not started.

Ignored directories are outside what the gate can prove. `node_modules` in particular is run but never compared with anything: `vite`, `vitest` and every dependency come from it. The run of record therefore uses a fresh clone and `npm ci`.

## Files written in this run

A file a child is supposed to produce is credited only when it is provably written in this run, and the proof is content made in this run, never a file time. Before the child, the gate takes a snapshot of each expected path: if a regular file is there, it keeps a read-only descriptor open and takes its SHA-256, device and inode through that descriptor. After the child it reopens the path without following links, requires a regular file, and compares device and inode. The file is accepted when one of these holds:

- it did not exist before and exists now;
- it is a different file under the same name: a different device or inode (the old one is still held open, so the number cannot have been reused);
- its bytes changed.

No file time is evidence, in either direction and by any amount: not ctime, not mtime, not atime. A change of mode and back, `utimes` to the same or another time, an added hard link, a rename away and back and a metadata sync all move a time without one byte being made, and all are refused. A file time is never compared with the process clock either. The one place file times are read is while a file is being hashed: if its size or a time moves between the first and the last look of that single read, the read is refused as unstable. That can only refuse, never accept. The same file with the same bytes is refused with `Not provably written in this run: <file>`. That message does not say the file is from an earlier run. It says the gate cannot prove otherwise, and a fresh clone or a fresh output directory settles it.

A consequence to know about: a command that rewrites its own output in place with identical bytes cannot be told from one that did nothing. determinism and screens always get a new directory, so every file is created. `dist` is emptied and written again by the build, so its files are different files. The guided command writes to one directory per commit, and its two pictures are written in place: a second gate run on the same commit in the same clone therefore holds on guided when the pictures come out identical. The run of record uses a fresh clone, where all three files are created.

The rule applies to every producer file the gate reads:

| Check | Files |
| --- | --- |
| determinism | `determinism.json`, `independent-frame.png` |
| screens | `audit.json` and every configured `<size>/<code>.png`: 185 files with the current config |
| guided | `audit.json`, `phone-guided-chart.png`, `phone-guided-before-after.png` |
| build | every file under `dist`; a link or other non-regular entry is refused |

The fingerprint of `dist` (ordered names and content hashes) is taken from that build and must be identical immediately before and immediately after each of determinism, routes, screens, layoutcheck and guided. If the build line is not VERIFIED, none of those five is credited, although each still runs.

The private blockout files, the ledger and the source are inputs, not outputs; this rule does not apply to them.

The time-window check is kept beside this rule. Each browser record carries its own clock reading (`at` for determinism; `started` and `at` for screens; `started` and `finished` for guided), and each must fall between the start and finish of the child that wrote it. That is a time inside the JSON compared with the process clock, not a file time.

The rule proves a file was made during the run. It does not prove which process made it, or that the bytes were computed rather than copied; the process receipts and the comparison of the source with HEAD cover the first as far as they go.

## Time limits

The limit of each child is a table in `tools/phase-two-check.mjs` (`limitMinutes`), printed at the start of every run. Seven are 15 minutes. layoutcheck is 36 minutes, read from the one named constant `layoutLimitMinutes` in the same file: twice the layout judge's measured full pass of 17 min 42 s, rounded up to a whole minute (`work.overrunFactor` is 2). The judge is not complete, so that figure is expected to change, and the constant is the only place to change it. A timeout is a HOLD, never a pass.

## Layout

No stored audit can turn the layout line green: the environment input that used to name one has been removed. The gate runs the repository's `layoutcheck` script as it stands. Until that script itself runs a live judge and prints `complete` for HEAD with zero failed and zero unproven, the layout line is a HOLD on every real run. That is intended.

## Private blockout

Set `CARDIAC_PHASE2_BLOCKOUT_DIR` to an explicit absolute private directory containing these exact files. This is the only environment name the gate itself reads, and it names inputs. (Inside a child, the preloaded witness reads `CARDIAC_GATE_RECEIPT` and `NODE_OPTIONS`, both set by the gate and npm, not by the caller.) The gate opens them read-only and compares both their sizes and hashes with the identities recorded in the committed ledger.

| Filename | Bytes | SHA-256 |
| --- | ---: | --- |
| `canonical-175.jsonl` | 93,825 | `dc0f81aa11ac708ec08670d7b8f34a6a71607984870503c3fd0e53963b852969` |
| `take-map.json` | 1,105,822 | `59f2c407bcef0a0fddc60fb80bfd7f13a4bab7630d2320d97e0207acb21d352a` |
| `private-blockout-2700-review.mkv` | 9,820,401 | `552c0ab4afa60c3b416843841126af58f66bce3f79cb88cbac99115cfb900b96` |

An absent original produces UNAVAILABLE ON THIS MACHINE and blocks the gate. A wrong hash produces HOLD. The gate does not search for or download private files. It pipes the verified MKV bytes into the resolved ffprobe for stream metadata, timestamps, packet count and 2,700 ordered packet hashes against the map. This line starts no recorder, renderer or encoder, regenerates no picture or media and makes no live-playback claim. An inventory archive, MP4 derivative, receipt or pasted hash cannot substitute. Never add private media or approved references to Git.

## Register, judged list and publication

The committed part register must contain each configured part exactly once in its correct unit. The source-proof check verifies original hashes and reads existing source files against the declared baseline; this proves registration, not that the stand-ins are complete.

`node tools/judged-list.mjs` prints the expected 42-row plan for the current commit. Its exact marked block belongs under `## Judged list` in the lead-owned `kit/PROGRESS.md`. The comparison is against HEAD's ledger, byte for byte: lines are split on `\n` only and nothing is trimmed, so a trailing space fails; a carriage return anywhere in the block fails.

The list is accepted only where it will display as the table. This is decided for GitHub's view of the file (GitHub Flavored Markdown, then GitHub's HTML filter). The gate does not try to understand Markdown in general: it accepts one plain shape and refuses whatever it cannot place, naming the ledger line.

1. Up to the end of the block, outside code fences, no line may hold `<` followed by a letter, `/`, `!` or `?`, except the two marker lines. That refuses every raw HTML element, comment, declaration and literal comment opener before the block, whether it would hide the table (`details`, a hidden `div`, `script`, `style`, `template`, `pre`, `textarea`) or only might.
2. A code fence counts only when it starts in the first column. An indented fence line outside a fence is refused, because whether it opens a block depends on the list around it. The heading and the block must be outside every fence. A line starting with `$$` is refused.
3. There is exactly one line `## Judged list`. Between it and the block every line is either empty or starts with a letter, so no heading of any form (indented, underlined, inside a quote or list), rule, list, quote, table or fence can come between. The line before the block is empty.
4. After the block, `<` followed by a letter, `/`, `!` or `?` is allowed only inside a one-line code span.
5. The block equals the generated block byte for byte, which fixes the header row, the delimiter row and all 42 rows.

This is stricter than Markdown needs. A harmless tag written in a code span above the block, or a bullet list between the heading and the block, is refused; write `&lt;` or move the text. Not examined: how a renderer other than GitHub's treats the file, and what the cell text itself (generated from the config) does inside a cell.

Three null heart poses and six unspecified whole-recording parameters are reported separately. Neither counts as a capture or a judgment.

The withheld-address line is a deliberate safeguard: it holds unless `kit/addenda` at HEAD is exactly the pinned list of names with the pinned blob ids (`addendaPins` in `tools/phase-two-check.mjs`), and the message names the file. Addenda are never edited; a new answer arrives as a new file, and the pin list is then updated in a commit of its own that says why. The private byte check and every other required line still block independently.

## What the gate writes

The gate writes only under ignored paths: its own `out/work/gate-two-*` directory (which it creates, with a `receipts` directory inside), and through its children `dist`, the guide directory `out/work/guide-visitor-<HEAD7>-native` and the receipt lines under `out/work/gate-two-*/receipts`. It checks that these paths are ignored before the first child. It never removes, renames or overwrites anything itself, and it leaves every run directory in place. The one write call in the gate's sources is the receipt line, and it can only append to a receipts file of a gate run.

## Tests

`node_modules/.bin/vitest run tools/phase-two-gate.test.mjs tools/phase-two-environment.test.mjs tools/phase-two-tripwire.test.mjs tools/phase-two-findings.test.mjs --maxWorkers=1`

- `phase-two-gate.test.mjs`: the rules above with stand-in children injected at the module boundary. File times are set with explicit `utimes` calls; there are no sleeps and no retries. Each test has a time limit of one minute, because a test that only writes small files was measured at 6.3 s on a busy machine. The CLI has no fake-runner mode.
- `phase-two-environment.test.mjs`: real npm on a toy package whose script exits 7, under a caller that sets every override this review found, a script shell that runs nothing and prints the success phrases, real process receipts, and real git in throwaway repositories, including a hostile user gitconfig under a temporary HOME.
- `phase-two-findings.test.mjs`: the three findings of December 4, 4:05 PM as the attacks that were measured (a child that prints the success phrases and runs nothing; file times moved on the three guided files; ledgers where the table no longer displays). It uses only what the gate files exported before the fix, so it can be run against commit `213e41b`, where it fails.
- `phase-two-tripwire.test.mjs`: source-text check of a standing Phase 1 rule about the native close-up guard.
