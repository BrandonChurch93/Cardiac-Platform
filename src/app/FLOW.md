# Priorbeat screen-flow study

Phase 1 is a navigable blockout, not a medical simulator. Static output, the anatomical renderer, and the offline credits page are integrated by the lead. The interface uses the React and React DOM versions in the repository's licence ledger, system sans-serif fonts, original inline control glyphs, and no remotely loaded media. Approved pictures are not part of the application bundle.

## Mount and navigate

Call `mountProduct(container, {onHeartMount(element) { … }})` from `src/app/entry.tsx` once. The return value unmounts the React root. The optional callback receives one persistent `#priorbeat-heart` element. The interface moves it into the active scene slot; never create a second renderer on navigation. If loading the renderer asynchronously, initialize it from the element's current data attributes, then listen for updates.

- `data-heart-state`, `data-case`, `data-screen`, and `data-section` describe the active view. The optional identifiers are empty strings when not applicable; the case identifier is a config slug. `priorbeat:scene` bubbles from the element with detail `{state,case,screen,section}`.
- `priorbeat:controls` optionally reports layer switches (`{layer,enabled}`), trace transport (`{transport,positionMs,speed}`), scrub (`{positionMs}`) and playback-rate (`{speed}`) choices. The interface trace is schematic; a replay is not a computed clinical result.
- `src/app/routes.ts` derives canonical paths, case-specific paths and section anchors from the showcase config. Navigate using ordinary anchors. The application handles in-scope, unmodified same-origin clicks with history; browser back, forward, reload and modified link clicks retain normal browser semantics. `/app/` opens the cases screen. Unsupported case/screen combinations get a recovery link.
- `/#s-1` through `/#s-8` open the corresponding real sections of the same scroll document. An active section updates the live room without a reload. The planning section uses the application's own treatment-lines readout.
- The always-available “Demo data” disclosure includes the exact configured disclaimer and a local, on-demand `/credits/` link. No acknowledgement, account, patient data collection, or actual transfer occurs.

## Local checks

From the repository root, `npm test` exercises the route, guide-duration and record-projection contracts. `node src/app/verify-flow.mjs --axe` starts a loopback-only Vite fixture and Chromium, tests every allowed case/screen combination and every section at the four configured viewports, then checks interaction and accessibility samples. Set `CHROMIUM` to an installed executable if necessary. Nothing is published or attached.

The fixture intentionally substitutes a mount counter for the renderer: its screenshots, if enabled with `--local-looks`, show interface layout only. They are stored in a fresh temporary directory. These tests are not anatomical quality evidence, a full WCAG certification, proof of public hosting, or the two-painter judgment.
