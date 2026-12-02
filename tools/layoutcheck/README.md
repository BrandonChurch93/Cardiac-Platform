# Layout evidence replay

`npm run layoutcheck` answers “which configured limits have native evidence for this exact committed source?” It reads a Git config blob, not a local edited config. It does not navigate, build, capture, install, generate assets, grade anatomy, or update any evidence or gate. Run from the checkout with Node 20+ and Git. The default and the two earlier receipt readers require no npm dependencies; the opt-in native stage decoder uses the project's locked `sharp` dependency.

## Commands

```sh
npm run layoutcheck
npm run --silent layoutcheck -- --json | jq '.counts'
node --test tools/layoutcheck/*.node-test.mjs
```

Default subject is committed HEAD. Use `--source FULL_COMMIT` for a historical subject without checking it out. Use `--json` for the precise screen/size/limit keys, paths, viewports, rules, per-clause applicability and observations. For example, append `| jq -r '.cells[] | select(.status=="unproven") | .id'` to the silent JSON invocation. In a shell pipeline use `set -o pipefail` to retain the checker’s nonzero exit.

- Exit 0: every configured cell resolved, none failed, no invalid input. No current reader can establish this.
- Exit 1: valid inventory and replay, but unresolved or failed cells. With no receipt, this is expected.
- Exit 2: invalid arguments, missing references, rejected input or unverifiable native tuple. A rejected tuple gets no credit. Results for other independently verified tuples remain visible.

## Replaying the originals

These are separate products. Do not combine their counts. Set the environment paths to the restored private inputs; do not stage them. `LAYOUT_ROUTE_RECEIPT` is the original `fit-standard/audit.json` with its original size/PNG directories next to it. `LAYOUT_ROUTE_DIST` and `LAYOUT_STARTER_DIST` refer to their respective full static directories, not an index file or a source checkout.

```sh
npm run layoutcheck -- \
  --source 3a82540702d48a56da9f19ab3f376d6b2c341589 \
  --receipt "$LAYOUT_ROUTE_RECEIPT" --dist "$LAYOUT_ROUTE_DIST"

# Optional older geometry study: requires the archived study Git object locally.
git show 4fc37ae41022a9e71f69aaf73d551a95e22275a2:src/ui/layout/starter-traces.json |
  npm run --silent layoutcheck -- \
    --source 5a4eab95d929e62b11229e75678a2994f954ee40 \
    --receipt - --dist "$LAYOUT_STARTER_DIST"

# Set/export all three variables for both original-backed integration tests.
node --test tools/layoutcheck/layoutcheck.node-test.mjs
```

| Subject | Accepted tuples | Failed cells | Unproven cells |
|---|---:|---:|---:|
| Assigned main `198d1b0`, no matching input | 0 | 0 | 1,672 without observations |
| Route witness `3a825407` | 152, plus 32 site tuples excluded | 17 | 1,655: 153 partial and 1,502 without observations |
| Native starter `5a4eab9`, stored later on `4fc37ae` | 6, plus two 375×667 poses excluded | 1 | 1,671: 6 partial and 1,665 without observations |

All three have zero whole-limit passes and zero whole-limit N/A. A confirmed rule on one pin is not evidence about another pin, even with the same config or static bytes.

The route collector sampled the visible, ancestor- and viewport-clipped box of the actual heart canvas. Its height is an upper bound on the height of the heart painted inside it, not a silhouette. For the 18 wide Findings/Plan screens the lower acceptable bound is `(share − tolerance) × 1080 = 679.390…` CSS px. On FI-1–3, FI-5–11 and PL-1–7 the visible canvas is 565.75 or 576.671875 px high. The stage cells fail on that one clause; this does not establish a defect in any other stage clause. FI-4 has enough canvas height: its heart share remains unknown. Evidence for the other 152 partial responsive cells is a loaded native route and one chip rectangle, not a target census or responsive sign-off. The collector’s overall success flag is not used.

The starter’s FI-4/medium/smallerScreens failure comes from two independent named panel sections (Findings and Layers) with in-safe text ranges at the same entrance pose, against the medium one-panel rule. For all six configured tuples we preserve the starter’s scoped issues in JSON. Safe-area overflow in a scrolled layout, a missing projection, or a proposed solver placement is not itself a violation of a configured limit. No reader treats absent callouts as verified absence, CSS text boxes as painted caps, a synthetic fixture as a product, or an offline atlas projection as a same-frame product integration.

## Applicability and trust boundary

The 38 actual configured screen codes, four fixed CSS sizes and eleven limit IDs yield 1,672 cells. Screen group and numeric width exclude only explicitly scoped clauses. For example, tablet and phone are both below medium. Clauses depending on panels, labels, warnings, pointer states, or degradation under load need native inventory/trigger evidence. Empty data does not establish N/A. A cell can fail on one applicable, disproved clause; it can pass only if every applicable clause has complete positive evidence. An event that was never exercised stays unproven. The light limit’s raw token path names `interactions[3]`: the `othersDim` value is on ordinal `n:3`, not zero-based array index 3. No dim threshold is inferred and the light cells stay unproven.

Readers accept only exact SHA-256 originals registered in `readers.mjs`, tied to a full source commit, config digest and recalculated static fingerprint. This is a narrow reviewed allowlist, not a general JSON-verdict importer. Route observations also require matching route, loaded screen/state, CSS viewport, original file digest and PNG dimensions. The starter reader consumes the original DOM measurements, not its proposal or fixture test outcomes. The registry changes only through reviewed code: inspect the collector, verify its original receipt and source/dist bindings independently, specify which clause it actually proves or falsifies, and add positive, negative and mismatch tests. Until then a new receipt is unproven, not a green result.

## Pinned native stage replay

This separate reader accepts the original raw acquisition for one historical Findings/Plan subject. Restore the private full native packet outside version control. The selected subset, report, frame index, static manifest alone, derived results, and image masks are not substitutes. Set `LAYOUT_STAGE_AUDIT` to the extracted `native/audit.json`, with all sibling PNGs present, and `LAYOUT_STAGE_DIST` to a complete existing static directory with the matching bytes. Do not start a build, capture, browser or server for replay.

```sh
subject=$(git rev-parse --verify 'c6f9fde^{commit}')
node tools/layoutcheck/cli.mjs --source "$subject" \
  --native-stage "$LAYOUT_STAGE_AUDIT" --dist "$LAYOUT_STAGE_DIST"

# Optional private JSON and compact per-visit diagnostics; valid negatives exit 1.
node tools/layoutcheck/cli.mjs --json --source "$subject" \
  --native-stage "$LAYOUT_STAGE_AUDIT" --dist "$LAYOUT_STAGE_DIST" > /private/output.json
jq '{source,tree,readerCheckout,historicalSubject,counts}' /private/output.json
jq '.evidence.visits[] | {tuple,applicable,caps:[.samples[].pixelUpperBoundCssPx]}' /private/output.json

# Export both stage variables and the three older variables above to include
# every private integration regression. Otherwise those integrations skip.
node --test --test-concurrency=1 tools/layoutcheck/*.node-test.mjs
```

The Git commit and tree under `source` and `tree` are the subject, not the checker. `readerCheckout` identifies the checkout's committed HEAD, not working-copy changes. The raw audit must match its reviewed digest in `native-stage.mjs`, the selected commit and tree, the source's actual Git config blob and digest, and the recalculated complete static fingerprint. Identical artifacts or an unchanged config on a newer product do not transfer these observations. Omit the option and no stage receipt is read, even if an acquisition is stored nearby.

This acquisition has 21 visits: the wide Findings/Plan routes and FI-4 at the three other configured sizes. It binds the requested path, main and atlas codes, case/state, response, requested/layout/visual viewports, DPR 1 and motion mode, and both equal canvas clips around each of three screenshots. Every original is read, hashed by its own visit/sample slot, and decoded at native size, one at a time; repeated bytes are not additional independent poses. No reported pixel count is imported. A missing, altered or substituted required input rejects this entire adapter (exit 2, no credit), including when the error is in the last sample. The older readers retain their original per-tuple behavior.

For each raster the reader rounds the clipped edges, counts contiguous leading rows equal to the exact sampled background in every RGB channel across the full width, and checks that the background run ends at the canvas edges or viewport boundaries. When that check succeeds and the canvas is not entirely flat, its height minus the band height plus two rounding pixels bounds visible paint. The actual CSS canvas height is a second upper bound. Only a strictly subminimum upper bound on a required wide screen can falsify the visible-height clause. This is a witness at an observed pose, not a silhouette measurement, an aesthetic judgment, a positive pass, or a full-cycle bound.

On the captured subject, all 18 wide stage cells fail; zero cells pass and 1,654 remain unproven (exit 1). The three nonwide FI-4 visits have diagnostics but no applicable height clause; no other layout obligation gains credit. The no-receipt run on that subject or a later checker checkout still has 1,672 unproven and exit 1. Do not combine counts from different products.

To time the whole read (including the static fingerprint, all decodes, inventory and JSON serialization), run the command below outside a shell configured to abort on exit 1. A three-process local check took 1.864 / 2.149 / 1.909 seconds wall time, with 151,128 KiB maximum child RSS on this Linux reader. These are replay costs, not application performance measurements or a timing gate. The tests cover the last pixel in a row, rounding, edge continuation, an entirely blank canvas, threshold equality, null bounds, bad viewport or DPR, clipping drift and rejection of an invalid last sample without partial credit.

```sh
for n in 1 2 3; do
  time node tools/layoutcheck/cli.mjs --json --source "$subject" \
    --native-stage "$LAYOUT_STAGE_AUDIT" --dist "$LAYOUT_STAGE_DIST" > /dev/null
  test "$?" -eq 1 || break
done
```
