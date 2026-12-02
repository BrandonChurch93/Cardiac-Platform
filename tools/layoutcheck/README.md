# Layout evidence replay

`npm run layoutcheck` answers “which configured limits have native evidence for this exact committed source?” It reads a Git config blob, not a local edited config. It does not navigate, build, capture, install, generate assets, grade anatomy, or update any evidence or gate. Run from the checkout with Node 20+ and Git; no npm dependencies required.

## Commands

```sh
npm run layoutcheck
npm run --silent layoutcheck -- --json | jq '.counts'
node --test tools/layoutcheck/layoutcheck.node-test.mjs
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
