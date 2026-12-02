# Spatial floor: two measured routes, no product layout gate

This source-only module proposes panel and leader geometry and independently audits geometry supplied by a caller. It neither mounts a page nor moves a control. **All eight actual starter poses fail integration.** The current renderer exposes a canvas and fixture/frame attributes, not the registered, post-beat anatomical anchor stream or painted panel measurements. A canvas extent is not the heart outline. The successful cases in the unit tests are synthetic geometry, not evidence about the heart or the UI.

## What is measured

`starter-traces.json` contains native CSS viewport rectangles, individual text-node Range rectangles, visible/hidden panel selectors, furniture rectangles, actual frame/fixture, scroll offsets, viewport/safe insets, rendered page address, browser version, full static distribution fingerprint, source and sampler hashes. The build was based on main `5a4eab9`, not the separate handoff-footer branch. Fresh direct entry, scroll zero, reduced motion, actual fixture at frame 19. FI-4 and PL-2 each have wide 1920×1080, medium 1280×800, phone 390×844, and short phone 375×667 samples. Phones emulate a 20px top and 34px bottom safe inset. These are browser measurements, not physical-device sign-off.

For example, the wide FI-4 findings box starts at x1447.75, y221.75 and is 399.30×620.48; the layer box starts at x72.95, y303.78 and is 325.66×456.42. The measured canvas is 928.41×716.95. None of those boxes locates a vessel. On short FI-4, the findings box starts at y483.81 and ends at y950.55, beyond the initial safe bottom of 633. The resulting entrance-pose failure is not a claim that the long page is unreachable. The raw traces retain the same distinction for PL-2.

K1 governs room composition, two wings and fine leaders. R4-F governs tissue; neither supplies pixel coordinates to the solver. The method is one layout with two prospective painters (kit/03-METHOD, 04-LOOK, 05-ARCHITECTURE). Budget, breakpoints, stroke, phone share and type/angle limits come from `config/showcase.json`, with no new global tokens or theme changes.

## Contract for the world and UI owners

1. For each paint, identify one frame key containing view, rotation/zoom, beat frame, viewport and any layer/selection state that changes the geometry. Supply CSS viewport coordinates after deformation and the actual camera projection, including the pane/scroll offsets. Supply the registered landmark inventory, front/visible decision and measured label size per landmark, and a conservative projected heart envelope. Do not send an anatomical rest pose, a canvas box, arbitrary pixels or a hand-drawn dot. A hidden/rear landmark remains in the inventory; an unknown landmark is not equivalent to a hidden one.
2. Record current panel intent (wing, list, document, or facing the visitor), measured panel boxes, reserved UI and external text, and opening order. `solve(frame)` returns a proposal, a typed unavailable result, or a blocked result. It never writes to the DOM or creates an anatomy anchor. The widest mode uses both wings; the single-panel and flat-sheet modes keep the main panel and identify parked panels. A future host must provide real restoring controls for those IDs. A measured item that cannot fit remains blocked, not shrunk. No scrollable-sheet implementation or chip affordance is claimed here.
3. Rank by role, recency and stable ID. Try a finite set of slots without resizing panels. For each front anchor, sorted by vertical position then ID, try near/far label lanes and deterministic vertical offsets; a straight hairline joins its own registered dot to its own label edge. The checks include full safe area, protected chrome, panel/heart and panel/panel overlap, text/line crossings, collisions at finite stroke width, and inventory/budget. A blocked search is a conservative refusal by this candidate set, not a proof that no geometric solution exists.
4. After the host paints, call `evaluate(frame, actualPlacement)` independently; never pass the solver proposal off as an observation. Then call `auditPaint` with same-frame measured corners, cap height and text slant. Wing edge ratio and inward direction are checked against the actual quad and projected heart; list/document/hover-facing panels must be square. An AABB or CSS rotateY value alone does not establish those properties. The current visitor (`src/core/visitor.ts`) publishes fixture/frame/triangle data but no registered camera-landmark bridge. The startup adapter explicitly records missing projections/corners; it does not search arbitrary canvas pixels or infer them from the displayed numbers.

## Reproduce

From the repository root with its regular dependencies and Chromium installed:

```sh
npm run build
node src/ui/layout/sample.mjs /tmp/spatial-starter.json
# Expected exit 2: data was collected; at least one integration requirement failed.
npx vitest run src/ui/layout
```

Set `CARDIAC_CHROME` to an installed Chromium executable if needed. The sampler uses one local production preview, one browser, sequential contexts, and no screenshots or external service. Exit 1 denotes a collection error, not a geometry result. For replay, the trace tests bind the checked-in source/config digests and recompute each recorded negative; the other tests deliberately inject faults into synthetic placements. Green tests mean the verifier behaved as expected, not that any real pose passed.

Whole-product `layoutcheck` remains **incomplete**: no app wiring or full route/viewport/pose matrix, no pulse/turn sequence, mesh-accurate silhouette, floor isolation, text weight/contrast, chip reachability, keyboard audit or physical phone verification. Nothing here changes the heart, claims a visual grade, or authorizes a merge or release.
