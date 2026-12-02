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

The featured case has one memory-only working copy per document. Internal links and browser history keep the copy; a reload or separately opened address starts its recorded preset. “Working copy” explains this and offers reset, undo and redo. Cold team review starts unsigned; the direct export address starts with the recorded team signature. A manual sign-off identifies the current invented operator rather than borrowing a historical timestamp. Confirming both demo identifiers on the export screen writes a JSON file using a Blob URL. There is no transfer to a hospital, analytics collector, local storage or backend.

On PL-2, the optional wall diagram uses the solver’s local chart in millimetres. A visitor can copy an authored plan or start with no lines, tap two endpoints or type their coordinates. The chart is not registered to the 3D heart. PL-1 and PL-3 use the public typed engine worker; only a completed, current run updates the session and PL-4. Leaving the run screen or changing its inputs aborts the request. Switching plans clears the result and plan signature. Custom sketches remain editable and cannot be signed or exported. The handoff file contains the approved invented record, not measured clinical data.

`node src/app/verify-case-handoff.mjs` walks a few actual integrated routes in phone-sized Chromium, with the native atlas, real worker, keyboard/touch, Back, recoverable presets and independently checked name/ID. It saves and reads the actual browser downloads in a private temporary directory. It does not collect a screenshot or deploy the site.

From the repository root, `npm test` exercises the route, guide-duration and record-projection contracts. `node src/app/verify-flow.mjs --axe` starts a loopback-only Vite fixture and Chromium, tests every allowed case/screen combination and every section at the four configured viewports, then checks interaction and accessibility samples. Set `CHROMIUM` to an installed executable if necessary. Nothing is published or attached.

The fixture intentionally substitutes a mount counter for the renderer: its screenshots, if enabled with `--local-looks`, show interface layout only. They are stored in a fresh temporary directory. These tests are not anatomical quality evidence, a full WCAG certification, proof of public hosting, or the two-painter judgment.

## Guided case

“Play the case” on the case directory or planning chapter takes one snapshot of the prior tab session and opens the first recorded scan. It follows `guidedCase.steps` in order, dividing each configured step duration among its real screens. The pointer aims at the live control; there are no per-route state resets. Review clicks must clear the flagged count before the original twin signature can be loaded. On the flat wall chart the pointer adds the two authored strokes by using the same two-endpoint input as a visitor. The worker tests that resulting sketch and keeps its no-cut baseline for comparison. At safety review the guide explicitly selects the separate recorded plan: sketch results are not medical or safety measurements, and no sketch receives a signature. In handoff the guide opens the original team record and recorded delivery history. It never fills identity fields, saves a file, or raises a new room receipt.

Pause, or press a key, touch, click or wheel outside a playback button to take over. Resume continues with the remaining time and unperformed cues; completed clicks do not replay. If an edited working copy or an unfinished calculation makes the next cue impossible, playback stops and offers to restore that step. Exit keeps the case as shown. Under “Working copy”, “Restore the session from before playback” returns to the original address and restores its previous selections and undo history.

Replay locally with `node src/app/verify-guided-case.mjs`, optionally setting `CARDIAC_CHROME`. It builds the production static entries, exercises both entry controls, then measures a real-time phone journey with the actual atlas and production workers. Evidence is a private text receipt, never a film or public capture.
