# Phase 2 verification

Run `npm run gate -- --phase 2` (or `--phase=2`) from the top of a fresh, full-history clone after `npm ci`, on a machine with the kit browser, adequate disk and ffprobe. The gate returns nonzero unless every required line is VERIFIED. The deployed-address line must say WITHHELD: this is a logged exception, not evidence that the site plays.

One rule stands above the rest: a line is VERIFIED only when its own child process ran in this run and exited 0. Nothing stored stands in for a run. No line is VERIFIED on a child's printed words or exit code alone: each of the eight commands must also leave a result that only a real run of it produces (see Process receipts). Freshness is proved by content made in this run, never by a file time. There is no receipt enrollment, no replay switch and no environment input that can turn a line green.

## Lines

Fifteen lines are printed. Twelve are required, one is WITHHELD, two are information.

| Line | Command and required evidence |
| --- | --- |
| build | `npm run build`: exit 0, the validation and static-entry marks in its output, and every file of `dist` written in this run (rule below). Its fingerprint binds determinism, routes, screens, layoutcheck and guided. |
| test | `npm test -- --allowOnly=false`: the full suite, not a Phase 2 filter, with vitest told to fail on a test marked `only` (see The test command). Exit 0 and one `Tests` and one `Test Files` summary line whose counts add up, with zero failed and at least one passed. The skipped and todo counts are printed beside the passed count and are never reported as passed. Skipped plus todo above the recorded number (`skippedRecord` in `tools/phase-two-check.mjs`, 93 today) is a HOLD; so is fewer tests run than the least recorded there, a word on a summary line other than passed, failed, skipped or todo, and a test script or test configuration file that is not the recorded one (see The test command). |
| determinism | `npm run determinism -- --fixture=proof --out=<run>/determinism`: this is the kit's default form, with the proof fixture and a new output directory. Record and picture written in this run; frames 19/42/19/42; held clock. Scope: optical repeatability of the proof fixture, not the film or its judged shots. |
| enginecheck | `npm run enginecheck`: node tests and both the baseline and v2 fixtures. |
| routes | `npm run routes`: physical static entry verification against this run's build. |
| screens | `npm run screens -- --out=<run>/screens`: the standard full audit of every configured route and size, same distribution, every PNG. A geometry-only or focused recheck is not the standard workload. |
| layoutcheck | `npm run layoutcheck`, exactly as `package.json` defines it and with no added arguments. Exit 0; exactly one line `Layout evidence: complete \| source <id>` whose id is HEAD; exactly one result line, matched whole, with zero failed, zero unproven and zero unproven with partial observations. |
| guided | `npm run guided`: timed route, captions and both phone PNGs. The stock command writes to `out/work/guide-visitor-<HEAD7>-native`, which may already exist, so the written-in-this-run rule decides. |
| tracked files equal HEAD before and after | Every tracked file hashed against HEAD before the first child and again after the last (see below). |
| private whole-film blockout | The three private originals, opened read-only (see below). |
| every part registered | `node tools/parts.mjs --phase=2 --source-proof`, started the same way as the other children. |
| judged list written | The marked block in HEAD's `kit/PROGRESS.md` equals the generated list byte for byte, is the first table in the file and stands under `## Judged list` with empty lines only between. The line prints the block's SHA-256, its length in bytes and its number of rows. |
| blockout plays from the deployed address | WITHHELD (see below). |
| config-null judged values; whole-product fields not specified by kit | Information only. |

`<run>` is a new `out/work/gate-two-<unique suffix>` directory per invocation. The gate prints the full command of every child, including the determinism form above. One failed command does not stop the list: every command still runs.

For all eight commands the evidence in the table is required in addition to the process receipts below; neither is enough without the other.

## Process receipts

A program that runs nothing can print any words and exit 0. So the gate does not credit words and an exit code alone. Every node process that a script starts is made to load `tools/phase-two-witness.mjs` first, through npm's `--node-options` flag. When such a process exits it appends one line to `<run>/receipts/<check>-<nonce>.jsonl`: the nonce the gate drew for this check, its process id, its working directory, its arguments and its exit code. The file must not exist before the child and must be created during it. The gate then requires, for every command of the reviewed script text, a line from a process started in the checkout with exactly that script and those arguments, and exit code 0 on every such line:

| Check | Processes that must have reported exit 0 |
| --- | --- |
| build | `tools/validate.mjs`; `node_modules/.bin/vite build`; `tools/credits.mjs`; `tools/route-files.mjs --emit` |
| test | `node_modules/.bin/vitest run --allowOnly=false` |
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

Each child gets an environment built from a fixed list, which the gate prints in full. Nothing from the caller reaches a child: not the home directory, not an `XDG_*` variable, not `FONTCONFIG_FILE`, `FONTCONFIG_PATH`, `FONTCONFIG_SYSROOT` or any other font variable, and the gate's environment line says so.

| Name | Value |
| --- | --- |
| `PATH` | the directory of the resolved node, then `/usr/local/bin:/usr/bin:/bin` |
| `HOME` | `/dev/null` for the gate's own git and ffprobe calls, under which no file can be found. For every other child (the eight npm children, the parts child and the browser when it is asked for its version): `<run>/home/<check>`, a new directory the gate makes just before that child. The caller's `HOME` is never copied. |
| `XDG_CONFIG_HOME`, `XDG_CACHE_HOME`, `XDG_DATA_HOME` | For the same children: `<home>/.config`, `<home>/.cache`, `<home>/.local/share`, empty folders the gate makes with the home. Not set for git and ffprobe. |
| `GIT_CONFIG_GLOBAL`, `GIT_CONFIG_SYSTEM` | `/dev/null` |
| `GIT_CONFIG_NOSYSTEM`, `GIT_NO_REPLACE_OBJECTS`, `NO_COLOR` | `1` |

The gate adds one name of its own to each of the eight npm children: `CARDIAC_GATE_RECEIPT`, the receipts file of that check. npm adds its own `npm_*` variables on top, and sets `NODE_OPTIONS` for the script from the flag below. Every `npm` child is started as `<node> <npm-cli.js> --script-shell=/bin/sh --node-options=--import=<file URL of tools/phase-two-witness.mjs> --userconfig=<run>/no-npm-user-config --globalconfig=<run>/no-npm-global-config --workspaces=false --ignore-scripts --no-update-notifier ...`. Command-line flags outrank npm's environment variables and every npmrc, so no user or global npm config and no variable can change which program runs a script. A project-level file is a separate case, and the sentence before this one does not cover it. A `.npmrc` beside `package.json` is refused. Without `--workspaces=false`, a `package.json` with `workspaces` in a folder above the checkout makes that folder npm's project: its `.npmrc` is then read, and `workspace=<other>` there runs another package's scripts in place of the checkout's (measured by the reviewer on December 4 at `7665da6`). With the flag npm takes the checkout as its project (`npm_config_local_prefix` is the checkout) and a setting in the `.npmrc` of the folder above is not read; both are measured in the tests, together with the reviewer's two cases. The flag is in the one list that every npm call of the gate is started with. The two config names point inside the new run directory and the gate never creates them. npm puts `node_modules/.bin` of the checkout and of every directory above it in front of PATH, so the gate refuses to start when any of them holds `node`, `npm`, `npx`, `git`, `sh`, `python3`, `ffmpeg` or `ffprobe`.

The gate's own git calls use the same fixed environment with `HOME=/dev/null`, so git reads no user or system config and no per-user attributes or ignore file (`$HOME/.config/git/attributes` was still read while `HOME` was copied), and every status call passes `--untracked-files=all`. The repository's own `.git/config` stays reachable and is not checked.

Why the home directory is not the caller's: font settings and fonts live under it (`~/.config/fontconfig`, `~/.fonts`, `~/.local/share/fonts`), and the reviewer measured on December 4 that a font settings file there changed the geometry the screens check measures in 182 of 184 rows and turned a real overflow into "clear" on a trial commit. Every child that is or starts a browser now gets a home the gate made for it alone, holding only the empty `.config`, `.cache` and `.local/share` folders, with the three XDG variables pointing at them; the launcher refuses a home that is outside the run, was not made whole, or already holds anything else. Nothing the gate starts was found to need the caller's home. With that, only the machine's own fonts and font settings (`/etc/fonts`, `/usr/share/fonts`) are in play. Those, like the browser binary and `node_modules`, are machine state the gate cannot prove; the run of record names its machine.

## The caller's Node settings

The gate stops at the start, before it resolves a program or starts a child, when it finds the caller's `NODE_OPTIONS` set or its own node started with options (`process.execArgv` is not empty). Either one runs the caller's code or settings inside the gate's own process, where the fixed child environment cannot help. All eight commands are then a HOLD naming the setting. Start the gate as `npm run gate -- --phase 2` or `node tools/gate.mjs --phase 2` with `NODE_OPTIONS` unset.

What this does and does not do: it stops a setting left on by accident, not one set on purpose. The check runs inside the same process the setting reaches. A preload that runs first can clear `NODE_OPTIONS` and `process.execArgv` before the check reads them and then reword a child's line; the reviewer reported exactly that against commit `5db70e9` on December 4. No check inside that process can close this, and none is attempted. The verdict is only as good as the shell that starts the gate.

## The test command

vitest lets a test marked `only` silence every other test of its file and still exits 0. The gate therefore starts the suite as `npm test -- --allowOnly=false`, which makes vitest fail such a file ("Unexpected .only modifier"), and the receipt it requires is for `vitest run --allowOnly=false`. A HEAD holding `it.only` or `describe.only` is a HOLD on the test line. `skip` and `todo` are printed as counts, never as passes.

`--allowOnly=false` does not see a broken test put under `it.skip`, or a `testNamePattern` in the vitest config: vitest exits 0 with a clean summary and only the skipped count is higher (the reviewer reported both against commit `5db70e9`; both are repeated on toy packages in the tests). So the number of tests the suite may leave unrun, skipped plus todo, is recorded in one tracked place, `skippedRecord` in `tools/phase-two-check.mjs`, and a run with more than that is a HOLD on the test line that prints both numbers. Today the number is 93: measured on December 4 as `Tests  1 failed | 455 passed | 93 skipped (549)` on this branch and `Tests  578 passed | 93 skipped (671)` on `agent/phase-two-subject` at `2315588` and at `506f328`. The number changes only by adding a line to the record with the new number and the reason; the last line is in force, and a line without a reason is itself a HOLD. Limits: the rule counts, it does not name tests, so one test switched off while another skipped test is removed or starts to run leaves the count where it was; and the skipped tests here are witness tests that stand aside when their private evidence is absent, so a machine that holds that evidence skips fewer and has that much room.

Three more rules on the test line come from the reviewer's findings on commit `6caaa58` (December 4, 7:24 PM). They live in the same record, `skippedRecord`, whose last line is the one in force and must hold all of them with a reason.

- The least that must run. An `exclude` line in the vitest config that leaves a broken test file out exits 0 with a clean summary and no more skipped tests (the reviewer's toy: `Tests  3 passed | 93 skipped (96)`, VERIFIED at `6caaa58`). So the record also holds `ran`, the least number of tests that must run (passed plus failed), and fewer is a HOLD: `tests run: 3, below the N recorded ... as the least that must run`. A stand-in output `Tests  3 passed (3)` holds the same way. The number today is 467, from `Tests  1 failed | 466 passed | 93 skipped (560)`, measured through the gate's launcher on the tree of the commit that added the rule. Limit: it is a floor. Tests added later raise the real count above it, and the room between the two is that many tests that could be left out unseen until a new record line raises the floor; raise it when a branch with more tests is merged.
- The script and the configuration. The record holds the package's test script (`vitest run`) and the SHA-256, at HEAD, of every file that chooses which tests run: `vitest.config.ts`, `vite.config.ts`, which the first merges in, and every local file those two load, directly or through another local file (the lead's ruling of December 4, 8:05 PM, on the reviewer's finding: one of the files `vite.config.ts` imports from `tools/` was changed and the test line still read VERIFIED). The gate computes that list itself before every run, from the files of HEAD (`importClosure` in `tools/phase-two-check.mjs`); no list is kept by hand. Today it is six files: the two configuration files, `tools/hosted-heart.mjs`, `tools/first-heart-assets.mjs`, `tools/first-site-document.mjs`, and `tools/pack-heart-fields.mjs`, which two of those import. Before the suite is started the gate compares the list and each hash with the record. Each of these is `HOLD: test — npm test -- --allowOnly=false — not started: ...` and names the file, until a new record line gives the new value and the reason: a changed hash (`tools/hosted-heart.mjs at HEAD has SHA-256 ..., not the ... recorded`); a file of the list that the record does not hold (`... is loaded by the test configuration ... and has no SHA-256 recorded`); a recorded file that is no longer loaded.
  - What is followed: `import` and `export ... from` statements that begin a line, and calls of `import` or `require` with one quoted name, where the name starts with `./` or `../`. A name without its ending, a folder with an index file, and a `.js` name that stands for a `.ts` file are resolved against the files of HEAD.
  - Refused, because the gate cannot tell which file is meant: a call whose argument is not one quoted name; a name starting with `#`; an absolute name; a name that leaves the repository; a name that is no file of HEAD or could be more than one.
  - Setup files. Neither configuration file names a setup file or a global setup today (both read December 4, 8:04 PM). A setup file is named in a string and is not imported, so the list above would not hold it; if the word `setupFiles` or `globalSetup` appears in any file of the list, the test line is a HOLD that says so, until the gate is taught to pin the files named.
  - Named limits, known to the reviewer. Installed packages are out of scope by the lead's ruling: any name that does not start with `./` or `../` is taken for one, so a bare name that an alias or a `paths` entry maps to a local file is not followed. A file loaded other than by import is not seen: read with `readFileSync`, built with `new URL(...)`, or loaded through vite's own module loader. Conditions inside a test file, such as `describe.skipIf`, are not pinned. The skipped and least counts are what stand against these.
- The commit the counts belong to. By the lead's ruling of December 4, 8:18 PM, a record line may name the commit its two counts were measured on, and a count is not carried to another commit. The record lives in a file of the commit the gate runs on, so it cannot name that commit itself: the gate holds the test line, unstarted, unless the commit named is HEAD or an ancestor of HEAD (`git merge-base` of the two is the commit itself). Once any line names a commit, the line in force must name one. Limit: the rule proves the counted commit is inside HEAD, not that HEAD holds no more tests; commits made on top of the counted one can add tests the floor does not cover, until a new line gives the counts of the new commit.
- Known words only. A `Tests` or `Test Files` summary line may hold four words: passed, failed, skipped, todo. Any other word is a HOLD by rule that names the word and quotes the line. vitest 4.1.12 prints `Tests  3 passed | 1 expected fail (4)` and exits 0 for a broken test marked `it.fails` (measured with real vitest in the tests); at `6caaa58` that held only because the line's shape was not recognised.

## Tracked files against HEAD

`git status` trusts the index, so the gate does not rely on it. Before the first child and after the last it:

1. refuses any assume-unchanged or skip-worktree bit, the way Phase 1 does;
2. requires an empty `git status --porcelain --untracked-files=all`, and no untracked file hidden only by `.git/info/exclude` (a per-user ignore file under the caller's home is not read at all, so a file it names shows as untracked);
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

## Screens rows: nothing unproven

The screens probe waits for a moving panel to come to rest before it reads or taps it. A reading that never came to rest is neither a pass nor a fault. The probe writes it into the row's `unproven` list, sets the row's `state` to `unproven` and leaves `faults` as it was, so a reader of `faults` alone would take the row for clear. Shape as the phone builder gave it on December 4, 2026: every row carries `unproven` (a list, empty when nothing is unproven) and `state` (`clear`, `fault` or `unproven`); the record carries `unproven`, the count of such rows.

The gate reads the rows of this run's `audit.json` itself, before it reads the record's own `passed` (the lead's ruling of December 4, 2026, 7:57 PM MT):

- A row passes only when its `state` is exactly `clear` and its `unproven` and `faults` are both empty lists. A row without a `state` or without an `unproven` list is not passed, and the line says that the receipt does not say whether the row is proven. A field of the wrong kind, or a state other than the three words, is not passed either.
- Any row with an entry in `unproven`, or with state `unproven`, is a HOLD that names the row and each entry: its check, which reading did not settle, and the reason. On a row with a `firstFold` reading the same holds for `firstFold.unproven`, `firstFold.touch.unproven` and any wait in `firstFold.touch.settles` whose `settled` is not `true`. Up to five rows are named and the rest counted.
- The state must be the one the row's own lists give: `fault` if `faults` has an entry, else `unproven` if `unproven` has an entry, else `clear`. A disagreement is a HOLD.
- The gate counts the unproven rows (rows whose `unproven` list is not empty) and the clean rows (state `clear` and a picture) itself. The record's own `unproven` and `clean` must equal that count, and `unproven` must be the number 0.
- `"passed": true` is never enough by itself: the rows are read first, and the record's word is read after them.

When the probe itself exits non-zero the record is not read; the HOLD then quotes, as the child's own words, up to three printed lines that hold the word `UNPROVEN` in capitals. Text taken from the child is cut to length and stripped of control characters, so it cannot add a line to the gate's output.

Limit: a source tree whose probe does not yet write the two fields is a HOLD on the screens line, by the first rule.

## Time limits

The limit of each child is a table in `tools/phase-two-check.mjs` (`limitMinutes`), printed at the start of every run. Seven are 15 minutes. layoutcheck is 45 minutes, read from the one named constant `layoutLimitMinutes` in the same file: twice the layout judge's measured full pass of 1,347.8 s (2,695.6 s), rounded up to a whole minute (`work.overrunFactor` is 2). The judge is not complete, so that figure is expected to change, and the constant is the only place to change it. A timeout is a HOLD, never a pass.

Free disk is treated the same way. The same full pass wrote 391,558,637 bytes in 2,421 files (the layout scoper's measurement of December 4 on judge `a9e1273`; the gate author did not repeat it). Just before the gate would start layoutcheck, after the other checks have written their files, it reads the bytes an ordinary user may still write on the file system that holds the run directory (`statfs`, available blocks times block size). With fewer than twice the measured pass, 783,117,274 bytes, the judge is not started and the line is `HOLD: layoutcheck — npm run layoutcheck — not started: <free> bytes free under <run directory>, 783117274 needed (...)`. A reading that fails or is not a whole number of bytes holds the line in the same way. The measured figure is the constant `layoutPassBytes` and the requirement is `layoutDiskBytes`, twice that, both in `tools/phase-two-check.mjs`; the requirement is printed at the start of every run on the time-limit line. It is provisional like the time (see The layout record, next). Limits: it is one reading, so another process can fill the disk after it; and the layoutcheck script on this branch is still the stored-evidence one and writes nothing of that size, so today the check guards a judge that is not merged yet.

Every child is started as the leader of a process group of its own. When the time limit cuts a child off, the gate sends SIGKILL to that whole group, waits until the group has no member left (up to 10 seconds), and puts the outcome in the HOLD line: `process group <pid> ended; no member of the group left`, or that a member is still there. This stops processes; it removes no file. Two limits. A process that leaves the group on purpose (a new session of its own) is not reached. Chromium's two crash handlers do that; in a stand-in measured on December 4 (a script that starts the kit browser and waits, cut off after 8 seconds) they were the only two of fourteen processes outside the group, and both were gone once the group had been ended. And because the child is in a group of its own, an interrupt sent to the gate (Ctrl-C) no longer reaches the child: the gate ends and the child it was waiting for runs on. Let the gate finish, or expect the next run in that clone to find the earlier child still working.

After an interrupt the caller must end what the gate left behind, before anything else is run in that clone. The group to end is the one led by the `npm` process the gate was waiting for (for the parts check, the `node` process); its group number is that process's own number. The gate gives every child `HOME=<checkout>/out/work/gate-two-<run>/home/<check>`, so from the top of the checkout this lists what is left, with the process group in the first column:

```
ps eww -eo pgid=,pid=,args= | grep -F "HOME=$PWD/out/work/gate-two" | grep -v 'grep -F'
```

For each different number in the first column run `kill -KILL -- -<number>`, then give the first command again and go on until it prints nothing. These two commands stop processes; they remove no file, and the run directory stays. Measured on December 4 with a stand-in (the gate's own `startChild` waiting for a script that starts the kit browser, then SIGINT to the gate's group): the gate was gone, sixteen processes were still alive, and the list showed five lines in three groups, the child's own and one for each of Chromium's two crash handlers. The browser's other processes do not show the variable in that list, but they were in the child's group. After the three groups had been ended the list was empty and no process of the stand-in was left. This is for Linux (`ps` with `e`). `ps` shows the environment only of the caller's own processes, and the gate's children are the caller's.

### The layout record

Both layout figures above, 45 minutes and 783,117,274 bytes, come from an earlier judge. By the lead's rulings of December 4 (7:46 PM and 7:57 PM) they are floors, and provisional. `layoutRecord` in `tools/phase-two-check.mjs` is the record of finished full passes of the judge; the last line is the one in force. A line gives the judge's commit, the head it judged, the SHA-256 and length of `audit.json`, the sum of the per-file byte counts `audit.json` gives, `window.seconds`, the seconds the whole command took, the cores, platform and node of the machine, and a reason that says who measured it and when. A line that lacks any of these is a HOLD on the layoutcheck line, and the judge is not started.

- No line (today): the floors. The run prints `Layout judge figures: a time limit of 45 minutes and 783117274 bytes of free disk are the provisional floors; no finished full pass of the judge is recorded ...`, and a HOLD that comes from the time limit or from the free-disk figure says that the figure used was the provisional floor.
- A line from this machine (same cores, same platform): the larger of the floor and twice the record. Twice the bytes is twice (per-file bytes + the length of `audit.json`); twice the time is twice the longer of `window.seconds` and the whole command, rounded up to a whole minute. Where the floor is the larger it is still printed as the provisional floor.
- A line from a machine with other cores or another platform: the same two figures, never the bare floor, printed provisional with the words `record from another machine`.

The gate keeps nothing between runs, so its own measurement cannot replace the record by itself. Every layoutcheck line that completes already prints the seconds its child took; that figure, and from G7 on the bytes under the judge's `--out` directory, replace the record when they are entered as a new line.

### The records as the gate loaded them

Straight after the `Layout judge figures` line, and before the first check line, the gate prints one line for each line of `layoutRecord` and of `skippedRecord` as it loaded them, in that order (the lead's orders of December 5, 2026, 4:40 AM and 4:50 AM MT, on the reader's reading of `e4b0331`):

```
Record line loaded: layoutRecord line 4 of 4, SHA-256 <64 hex> over its own keys, names and values
```

The hash is `recordLineHash` in `tools/phase-two-check.mjs`. It is over the line's own keys and not over JSON, which leaves out a key that is not enumerable: for every own key, in the line's own order, the name, the kind of the value and the value, each written after its count of characters, and the table inside a line (`config`) the same way.

How a reader holds the print against the test. The last block of `tools/phase-two-gate.test.mjs` has a table, `held`, with one pair of hashes for each line of each record: `source`, of the line as it is written in the file, and `value`, this hash, made there by a second writing of the same rule (`ownHash`). Take the lines the run printed. Each record must have as many printed lines as the table has pairs for it, and the hash on printed line n must be the `value` of pair n, character for character. A hash that differs, a line too many or too few, or the words `no hash` means that what the gate loaded is not what the test holds, whatever the tests say.

To read the lines without the whole run, from the root of the repository:

```
node -e "import('./tools/phase-two-check.mjs').then(m=>{for(const [n,r] of [['layoutRecord',m.layoutRecord],['skippedRecord',m.skippedRecord]])for(const l of m.recordLinesLoaded(n,r).lines)console.log(l)})"
```

It loads the file under plain node, prints the same lines by the same function and starts no check. The lines that count are the ones the whole run prints; the short line is for reading, and code that asks how it was started can tell the two apart.

A loaded line that is not plain data has no hash. That is a line that is a Proxy, whose parent is not the plain object's, or that holds a key that is not enumerable, a key that is a symbol, a getter or a setter, or a value that is neither words, a finite number nor the one table; and any line, when the parent of every plain object has been given a key beside the language's own, since a line would give that key when read. The gate prints the fault in the hash's place (`Record line loaded: layoutRecord line 4 of 4, no hash: ...`), still prints the hashes of the other lines, and does not use the record: for `layoutRecord` the layoutcheck line is a HOLD and the judge is not started, for `skippedRecord` the test line is a HOLD and the suite is not started.

What this does not hold is limit 16 above the records in `tools/phase-two-check.mjs`. No test holds code that asks where it runs: the tests run under the test runner, and code in the check file can ask whether the runner is there and give the tests one record and the gate another. Two things hold that, in this order. First, the code of `tools/phase-two-check.mjs` outside whole-line comments and the two record blocks is pinned in the same test block, by its count of pieces and its SHA-256, under a rule written there in words; a commit that changes that code changes the pin in the same commit and says so in its message, and the reader reads every changed line. Second, the printed lines above, held against the table. Code in the check file could give the gate's own tools another meaning too, so the print and the refusal are a second hold and no more.

## Layout

No stored audit can turn the layout line green: the environment input that used to name one has been removed. The gate runs the repository's `layoutcheck` script as it stands. Until that script itself runs a live judge and prints `complete` for HEAD with zero failed and zero unproven, the layout line is a HOLD on every real run. That is intended.

## Private blockout

Set `CARDIAC_PHASE2_BLOCKOUT_DIR` to an explicit absolute private directory containing these exact files. This is the only environment name the gate reads as an input, and it names inputs. The gate also looks at `NODE_OPTIONS` once, at the start, only to refuse a caller that set it. (Inside a child, the preloaded witness reads `CARDIAC_GATE_RECEIPT` and `NODE_OPTIONS`, both set by the gate and npm, not by the caller.) The gate opens them read-only and compares both their sizes and hashes with the identities recorded in the committed ledger.

| Filename | Bytes | SHA-256 |
| --- | ---: | --- |
| `canonical-175.jsonl` | 93,825 | `dc0f81aa11ac708ec08670d7b8f34a6a71607984870503c3fd0e53963b852969` |
| `take-map.json` | 1,105,822 | `59f2c407bcef0a0fddc60fb80bfd7f13a4bab7630d2320d97e0207acb21d352a` |
| `private-blockout-2700-review.mkv` | 9,820,401 | `552c0ab4afa60c3b416843841126af58f66bce3f79cb88cbac99115cfb900b96` |

An absent original produces UNAVAILABLE ON THIS MACHINE and blocks the gate. A wrong hash produces HOLD. The gate does not search for or download private files. It pipes the verified MKV bytes into the resolved ffprobe for stream metadata, timestamps, packet count and 2,700 ordered packet hashes against the map. This line starts no recorder, renderer or encoder, regenerates no picture or media and makes no live-playback claim. An inventory archive, MP4 derivative, receipt or pasted hash cannot substitute. Never add private media or approved references to Git.

## Register, judged list and publication

The committed part register must contain each configured part exactly once in its correct unit. The source-proof check verifies original hashes and reads existing source files against the declared baseline; this proves registration, not that the stand-ins are complete.

`node tools/judged-list.mjs` prints the expected 42-row plan for the current commit. Its exact marked block belongs under `## Judged list` in the lead-owned `kit/PROGRESS.md`. The comparison is against HEAD's ledger, byte for byte: lines are split on `\n` only and nothing is trimmed, so a trailing space fails; a carriage return anywhere in the ledger fails. The printed line gives the block's SHA-256, its length in bytes and its number of rows, all three read from the ledger's own bytes between the markers, which equal the generated block byte for byte. None of them describes the ledger file as a whole.

The list is accepted only where it will display as the table. This is decided for GitHub's view of the file (GitHub Flavored Markdown, then GitHub's HTML filter). The gate does not try to understand Markdown in general: it accepts one plain shape and refuses whatever it cannot place, naming the ledger line, or for rule 0 the byte and its offset in the file.

0. The ledger is UTF-8 with LF line ends only. A carriage-return byte anywhere in the file, a byte-order mark anywhere, any other control character except TAB, or a Unicode line or paragraph separator is a HOLD that names the byte and its offset from the start of the file, for example `ledger byte offset 4 is a carriage return (0x0D)`. Bytes that are not valid UTF-8 are a HOLD too. This is checked on the bytes, before any line is read. GitHub ends a line at a carriage return and skips a leading byte-order mark, while the gate splits on LF only; with either in the file the two would not be reading the same lines, and a fence, a heading or an HTML line after a bare carriage return went unseen (eight such ledgers were accepted at `7665da6`: five that GitHub does not show as an open table, and three that rules 1 and 3 below already forbade).
1. Up to the end of the block, outside code fences, no line may hold `<` followed by a letter, `/`, `!` or `?`, except the two marker lines. That refuses every raw HTML element, comment, declaration and literal comment opener before the block, whether it would hide the table (`details`, a hidden `div`, `script`, `style`, `template`, `pre`, `textarea`) or only might.
2. A code fence counts only when it starts in the first column. An indented fence line outside a fence is refused, because whether it opens a block depends on the list around it. The heading and the block must be outside every fence. A line starting with `$$` is refused (and see rule 7).
3. There is exactly one line `## Judged list`, directly above the block, and no other heading line anywhere in the file holds the word `judged` in any letter case, whatever the rest of it says (the lead's ruling of December 4, 2026, 8:05 PM MT). A heading line is the `#` form at any level, read with indentation, quote marks and list marks taken off its front, or any line underlined with `=` or `-`. Above the block a line inside a code fence that starts in the first column is not a heading; below the block every line is read. The word in running text or in a list is not refused. A second heading with its own table above the real one would be the table a reader finds. The first line of the file is not `---`: GitHub's file page reads a file that starts so as a header block, and the real ledger has none. Between the heading and the block there are empty lines only, and at least one. Nothing at all may stand between them, so nothing between can be read as a heading, a table, a quote or math; notes about the list belong below the block.
4. After the block, `<` followed by a letter, `/`, `!` or `?` is allowed only inside a one-line code span.
5. The block equals the generated block byte for byte, which fixes the header row, the delimiter row and all 42 rows.
6. By position, not by spelling: the block is the first table in the file. Above the begin marker no line, inside a code fence or not, may be a table delimiter row once quote marks, list marks and indentation are stripped from its front (a row of cells holding only hyphens and optional colons, with a `|` or a `:` somewhere), and none may hold a raw HTML table or heading tag (`table`, `thead`, `tbody`, `tfoot`, `caption`, `colgroup`, `col`, `tr`, `td`, `th`, `h1` to `h6`). The refusal names the line. This replaces guessing at every way a heading over a decoy table can be spelled: at `6caaa58` seven ledgers were accepted whose decoy table stood under `## Judged  list`, `## **Judged list**`, `## Judged&#32;list`, the heading in a quote, in a list, with a colon, or underlined in a quote. Tables after the block are not looked at.
7. Above the block and inside it, inside a code fence or not: no dollar sign and no backslash before `(` or `[`, the three ways the page starts math. Inside the block also no `<` followed by a letter, `/`, `!` or `?`. Whether math opened above the block can swallow the table on GitHub's file page is not known (the rendering service the reviewer used does not apply the file page's math step), so it is refused rather than judged. The lead's ruling named the inside of the block; the lines above it are included because the reviewer's ledgers n03 and n06 put their `$$` and `\[` above the heading and would otherwise pass.

This is stricter than Markdown needs. A harmless tag written in a code span above the block, a price in dollars above the block, any table above the block, or a note between the heading and the block, is refused; write `&lt;`, or move the text below the block. On December 4 at `ba5a997` the committed ledger held two tables above the block (delimiter rows on lines 1151 and 1163) and four paragraphs between the heading and the block, so with rules 3 and 6 it is a HOLD on this line until the lead's ledger carries the section above `## Phases` with its notes below the block; the tests accept a stand-in made from the committed ledger with that layout. Not examined: how a renderer other than GitHub's treats the file, and what the cell text itself (generated from the config) does inside a cell.

Three null heart poses and six unspecified whole-recording parameters are reported separately. Neither counts as a capture or a judgment.

The withheld-address line is a deliberate safeguard: it holds unless `kit/addenda` at HEAD is exactly the pinned list of names with the pinned blob ids (`addendaPins` in `tools/phase-two-check.mjs`), and the message names the file. Addenda are never edited; a new answer arrives as a new file, and the pin list is then updated in a commit of its own that says why. The private byte check and every other required line still block independently.

## What the gate writes

The gate writes only under ignored paths: its own `out/work/gate-two-*` directory (which it creates before it asks the browser for its version, with a `receipts` directory and a `home` directory inside; in `home` it makes one home per child, each with empty `.config`, `.cache` and `.local/share` folders; npm and the browser then write their logs, caches and settings into that home), and through its children `dist`, the guide directory `out/work/guide-visitor-<HEAD7>-native` and the receipt lines under `out/work/gate-two-*/receipts`. It checks that these paths are ignored before the first child. It never removes, renames or overwrites anything itself, and it leaves every run directory, with its homes, in place. The one signal it sends is SIGKILL to the process group of a child the time limit cut off. The one write call in the gate's sources is the receipt line, and it can only append to a receipts file of a gate run.

## Tests

`node_modules/.bin/vitest run tools/phase-two-gate.test.mjs tools/phase-two-environment.test.mjs tools/phase-two-tripwire.test.mjs tools/phase-two-findings.test.mjs --maxWorkers=1`

- `phase-two-gate.test.mjs`: the rules above with stand-in children injected at the module boundary. File times are set with explicit `utimes` calls; there are no sleeps and no retries. Each test has a time limit of one minute, because a test that only writes small files was measured at 6.3 s on a busy machine. The CLI has no fake-runner mode.
- `phase-two-environment.test.mjs`: real npm on a toy package whose script exits 7, under a caller that sets every override this review found, a script shell that runs nothing and prints the success phrases, real process receipts, and real git in throwaway repositories, including a hostile user gitconfig, ignore file and attributes file under a temporary HOME. Also the reviewer's cases of December 4, each first as the hole it was and then failing closed: a font settings file and font variables of the caller (the child's home is the run's own directory with empty folders); a workspace root with its own `.npmrc` above the checkout, without and with a forged receipt line (p02 and p03: the checkout's own script runs and the other package is never started); a toy package whose test file holds `it.only`, with real vitest (exit 1, and `HOLD: test` through the gate); and a script that starts background processes and is cut off by the time limit (none of its five processes exists when the gate returns). The last one waits out a five-second limit twice; that wait is the thing under test.
- `phase-two-findings.test.mjs`: the three findings of December 4, 4:05 PM as the attacks that were measured (a child that prints the success phrases and runs nothing; file times moved on the three guided files; ledgers where the table no longer displays). It uses only what the gate files exported before the fix, so it can be run against commit `213e41b`, where it fails.
- The reviewer's ledgers of December 4 (k02, k03, k04, k07, k24, k06, k08, k29: a bare carriage return or a byte-order mark in front of a fence, a heading or an HTML line) are in `phase-two-gate.test.mjs`, each refused with the byte and its offset, and each shown as `HOLD: judged list written` through the gate. The ledgers with line feeds only that were accepted at `5db70e9` (a `---` header block on top; a second `## Judged list` heading with a trailing space and its own table) are there too, each refused with its line number and shown as a HOLD through the gate. The reviewer's cases on `6caaa58` are there as well, built by its own generator on the committed ledger in the lead's new layout: the seven decoys m01 to m08 and a bare table, the math ledgers n03, n04 and n06 as run and as meant, an `h2` tag with a `table` tag, a `table` tag alone, tables in quotes, lists, indentation and fences, 41 ledgers in all, each refused with its line number, five of them shown as a HOLD through the gate.
- The skipped-test rule is tested twice: in `phase-two-gate.test.mjs` on stand-in output and through the gate (one more than the recorded number is `HOLD: test`; a record line without a reason is refused), and in `phase-two-environment.test.mjs` with real vitest on two toy packages (a broken test under `it.skip`; a `testNamePattern` in the config), each first as the hole it is (exit 0, a good receipt) and then as the gate's reading of that same output. The least-that-must-run rule and the known-words rule are tested the same two ways: on stand-in output and through the gate (the reviewer's exclude line and its seven-line stand-in `3 passed (3)`), and with real vitest on toy packages (an `exclude` line that leaves a broken test out; a broken test marked `it.fails`). The pins of the script and the two configuration files are compared in a test with what HEAD holds, and a changed hash is shown as `HOLD: test ... not started` through the gate with the suite never started.
- `phase-two-tripwire.test.mjs`: source-text check of a standing Phase 1 rule about the native close-up guard.
