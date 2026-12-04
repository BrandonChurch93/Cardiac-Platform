# The four hosting limits

`npm run hostcheck` measures the current distribution's total and largest file, then checks kept evidence for its first download and clean-build time. Each of the four rows prints its figure and strict limit. It exits 0 only if all four pass. The command is read-only: it does not run a server, rebuild, publish, change the installation, or launch a browser.

The limits come from `config/showcase.json`: `host.maxTotalMb`, `repo.maxFileMb`, `perf.firstPaintMb`, and `host.maxBuildMinutes`. Megabytes are decimal here. The repository's largest tracked file is printed separately for orientation; the largest-site-file row measures the actual build. A first-download upper bound at or above 5,000,000 B does not prove the actual transfer exceeded that value; a result in the 5,000,000–5,242,880 B range goes to the manager before it holds anything.

## What is measured

- **Build on disk:** the checker enumerates every ordinary file, rejects links in the distribution, measures its length and hashes the contents along with its relative name. A different distribution cannot inherit the enrolled result.
- **First download:** the selected ordinary homepage has one reachable level (`balanced`); it is established by the named source, not the browser reporting its level. For this build, a ceiling for a complete cold local visit is sufficient. The kept record contains each closed connection's actual byte counter, the request/response rows, and hashes of the original private logs. The main checker pins the exact receipt bytes separately. It does not derive a first download from file sizes, use the uncompressed simulation, or treat the missing worker finish as an exact browser count. A published-host figure will require actual evidence from that address; the present figure is local only.
- **Build time:** an independent, complete clean checkout runs locked `npm ci`, then the entire stock `npm run build` with no prior output or Vite cache. The recorded monotonic interval ends when the process exits. The dependency installation is timed separately. The checker verifies successful exit, source/tree/lock, durations, unedited logs and the entire rebuilt output manifest against the directory under test. No wall-clock estimate or Vite substage duration substitutes.

The source-scoped enrollment lives in `kit/evidence/host-size/enrollments.json`. It records the exact selected commit/tree, the full distribution, a fingerprint of the audited production inputs and a measurement for each reachable homepage level. A code/toolchain/asset change that alters these inputs or output requires review and new evidence; do not copy forward either the level list or the size number. Administrative commits and the size-check code itself do not change the named measured release. `--dist DIRECTORY` points the check at another distribution; `--source FULL_COMMIT` additionally requires that exact measured source. Missing evidence prints UNKNOWN and exits 1 even when the files on disk are small.

## Replay and refresh

Run `npm run hostcheck` after the ordinary build, or against the preserved installation. To reproduce tonight's first-download record from the original private packet without a visit, run `node tools/reduce-closed-server-size.mjs ORIGINAL.tgz DIST NEW-RECEIPT.json`. The resulting bytes must equal the kept receipt. `CLOSED_SERVER_ORIGINAL=ORIGINAL.tgz SELECTED_DIST=DIST node --test tools/closed-server-size.node-check.mjs` runs the release-specific controls; the time/size logic has separate Vitest tests.

For a later revision, a full clean clone on a machine with adequate space can run `node /path/to/tools/measure-clean-host-build.mjs FRESH_CLONE FULL_COMMIT NEW_EVIDENCE_DIR` from outside the clone. The checkout must have no `dist`, dependencies or Vite cache. Keep both subprocess logs, the complete output manifest, runner identity and measurement before enrolling it. New sources, ordinary levels, or input formats are deliberately not enrolled by a command-line scalar.

## Separate results

The [earlier visitor/publication diagnostic](legacy-visit-diagnostics.md) is available as `node tools/legacy-visit-diagnostics.mjs`. The original `readVisit`, `readSiteTrace`, publication and compositor checks have not been converted into a size pass. A public address, the opening's appearance, and the after-install workspace picture are not proved by a green size result; each retains its own evidence and status.
