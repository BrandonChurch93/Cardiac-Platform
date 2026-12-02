# What PL-2 selects

The product selects **a plan or a sketch, not a vertex**. Consequently the answer to “where is the currently selected PL-2 point?” is normally `vertex-not-selected`, even when every vertex of the selected plan has a registered exterior counterpart. Traced on `1a10a7d830feca9eb4025ee4f554cd35b19f287f`; verified again on this branch's main parent `d30a2eb91765b2aa9a834b093d78f9f8041d9dc9`. Its incoming phone changes do not alter the route book, chart, registration, or PL-2 panel selection. This is a dormant CPU study; no product file imports it.

## Read the state before reading geometry

`src/app/entry.tsx` retains two independent pieces of state: the resolved route and the case-session book. A route change may leave the exact same book in place. `Session.startedAt` describes its original preset, not the current screen. On the featured demo's PL-2, `src/app/WallSketch.tsx` displays the corresponding `fixturePaths('v1'|'v2')`, the committed `session.sketch`, or an empty baseline. These are authored/edited chart paths, not point stamps from the treatment record. The editor's first pointer tap is a local unfinished line start; the second saves a stroke through the real `editSketch` action. Neither this nor a guide cue selects a vertex for a leader. The approved plan's four authored vertices are not fourteen registered treatment dots.

1. Call `observePL2(route, book, previous)` at actual committed route/book changes. Pass the immediately preceding observation, including refusals. An identical route/book plus identical validated vertices can preserve the observation. On a new book, case, route, version, path edit or fresh owner, old references are invalid. Unrelated new books conservatively invalidate too. Returning from a different observation cannot revive a previous choice, even when undo or guided restore reinstates the exact same session or book object. Null previous means new owner/epoch; discard previous at disposal/reset. The in-memory identity is deliberately not a serializable app revision.
2. The current view inventories only actual vertices from the selected paths. Each immutable reference carries its case, route, version, chart space, path/vertex address and a copied UV pair. Same coordinates on two strokes do not collapse into one vertex. There is no API taking a freely supplied path index, endpoint UV, label, or nearest-point request. Keep references local to this owner and observation. The resolver is not a gesture recognizer: indexing the inventory in a CPU control is not evidence that a visitor selected that entry.
3. Use `resolvePL2(current, explicitChoiceOrNull, registration)` at the point of consumption. **For current product state, pass null.** A separately supplied explicit member of the current inventory can produce one rest-exterior token, e.g. in a CPU control or a future genuine vertex chooser. No status produces a default location. A caller replaying both an old observation and its old member can replay an old answer: the study cannot observe transitions the owner fails to deliver, React batching, unmounts or a changed view. There is no current product subscription or guarantee of a fresh endpoint. Do not retain a resolved token as a live source.

`prepareExterior(construction, decodedGeometry)` initializes only the directly imported `registerExterior` from `src/engine/registration/surface.mjs`. It validates case chart, construction ID, mesh and advertised hashes; the engine snapshots and checks the actual ordered position/index array bytes. A lookalike registration cannot issue results. The GLB container is authenticated separately by the existing offline reader in the check; decoded arrays alone do not authenticate arbitrary other members of their container. The source replay checks that the construction ID is SHA-256 of exact `pin.json` bytes followed by exact `surface.mjs` bytes. A different construction for the same GLB, including the intrinsic experiment, is refused. No engine owner change.

## Exact scope of success and refusal

| Result | Meaning |
|---|---|
| `explicit-chart-vertex-on-rest-exterior` | One genuine chart vertex on the pinned invented resting exterior: its original face index, original vertex indices, barycentrics, chart UV and mesh-local rest XYZ. Not an interior or clinical target, physical line length, deformed/world point or screen coordinate. |
| `not-pl2`, `wrong-case`, `missing-session`, `no-plan-selected`, `unsupported-version`, `empty-sketch`, `invalid-chart-paths` | No supported current inventory. A valid chart selection and a mappable point are separate checks. |
| `missing-observation`, `vertex-not-selected`, `stale-or-foreign-vertex` | No current observation, no explicit choice, or the choice did not come from that exact observation. Equal-valued copies, invented addresses and restored older handles cannot authorize a target. |
| `registration-absent`, `registration-mismatch`, `geometry-refused` | Missing map/geometry; wrong mesh/chart/construction/handle; or required ordered arrays failed registration. No coordinates. |
| `unregistered-vertex` | Preserves the actual engine reason, e.g. ray miss, outside patch, grazing face or ambiguous sheet. No search of neighboring cells or substitute point. |

`measured.json` is one reproducible numerical receipt. The two recorded plan inventories contain six and four vertices. The sketch control uses the two literal inputs from the existing case-session / case-handoff test, applied through the actual reducer. Every independently queried result is checked against the untouched GLB's index and position buffers. The receipt includes refusals from actual measured registration holes, a same-GLB alternate chart and a stale choice after restoring the same book. A separate negative has two valid endpoints yet the existing stroke-coverage checker refuses the intervening segment. The sketch is a test control, not newly observed user input.

## Earlier evidence and remaining boundary

The four v2 faces match `agent/projection-study@ffdfd2eece7706e6e2f7c1fefa6ec3288ca03b5f`'s public numerical receipt (SHA-256 `8f11376c4284a7ff5b5d010b1d7bb1d93b88e368e2b7f04c64c9351287ecf748`). Its projection poses were reconstructed fixture controls, not this visitor's presentation. Read-only inspection of `4fc37ae41022a9e71f69aaf73d551a95e22275a2:src/ui/layout/starter-traces.json` (SHA-256 `2fab6b41b4a985c158086ff6534e44a767902840c61499ec1276ef014a9a772f`) still shows 8/8 ready canvases with unavailable projections. Neither that branch nor the separate presentation seam supplies a selected vertex, current layout epoch or visible label. This study imports neither.

A genuine chooser or an expressly defined product-level target is still needed before the product can name a single selected vertex. Projection would then separately need the actual same-presentation beat, transforms and occlusion evidence and an independently valid canvas/layout epoch. There is no need to change the frozen phone product to reproduce this study. No renderer, browser, image, layout solver, public page or quality-timer interval.

## Reproduce from the repository root

```sh
CI=1 ./node_modules/.bin/vitest run src/scenes/selection-study src/app/caseSession.test.ts src/app/guideActions.test.ts --maxWorkers=1
./node_modules/.bin/tsc --noEmit --target es2022 --module esnext --moduleResolution bundler \
  --resolveJsonModule --skipLibCheck --strict --allowJs --lib dom,es2023 --types node src/scenes/selection-study/*.ts
node src/engine/registration/check.mjs | diff -u src/engine/registration/measured.json -
node --test src/engine/surface.node-test.mjs
```

CI replays the committed JSON (SHA-256 `406ab4cb0c701e5f55da42e0cea5a0f376caca61e36ee6a11c912553e665e089`) without updating it. The separate registration check compares the engine's full public measurement record, not just these selected paths. No private inputs are required.
