# Ordinary visitor resource measurement tools

These are QA tools, not application code. They neither change the visitor payload nor enroll a capture, approve a release, schedule a visit, or establish an independent witness. An ordinary recorded booking is always reported as **not independently witnessed**.

## Subjects and workloads

The default integrated profile pins the entire commit, Git tree, both parents, all monitored working source blobs/modes, and the 87-path distribution inventory. The historical profile pins the prior commit and distribution and is limited to preflight/replay. Exact subject and distribution pins are in `platform.mjs`; identical production bytes on a sibling commit are not enough. Original receipts, pictures, identity documents, keys, bookings, browser logs and datasets are not included.

- Probe: four real visitor tiers, 832×840 CSS at DPR 2, one setup and 90 moving frames per tier. Actual displayed UI provides sample counts; indexed geometry, ordered framebuffer targets and image high-water come from native observations rather than the UI. Raw recorded fields and terminal history are written before validation; passing is set only after checking observed samples. A failed or killed trial can leave partial output, not proof.
- Floor: the actual wide Findings waveform at 1920×1080, a sibling Findings route, site section, width and height boundary transitions, then wide return. The observer retains all intermediate presentations. A single ready mark or screenshot is not the workload.
- Gallery: a cold Find entry, keyboard turn, Cases gallery, actual shared thumbnail encode, initial card and return. Replay compares the capture's own image and pixel observations. Nothing here measures hardware FPS, root light-to-full draw cost or cold transfer size.

## Portable source versus exact acquisitions

The 17 original probe, floor, gallery, history, trust and replay module names are retained; the integrated version adds a stricter identity module. The native telemetry, delegated atlas inputs, six-stage floor sequence, gallery observer, ordered target-table extension and budget arithmetic derive from the historical operator sources. These portable source files are **not byte-identical** to the frozen private actors used by an operator. They do not authenticate the provenance of any private run.

The portable version selects a fixed historical or integrated profile; resolves an externally provisioned browser binary only after validating its separately supplied digest; uses a common supervisor-designated lane directory; serves on localhost; and accepts localhost or numeric IPv4 loopback in offline receipt joins. The signed branch checks an explicitly designated approver label in addition to the original detached-key check. The ordinary branch compares the booking bytes to a supervisor-provided expected SHA-256 instead of embedding any real schedule. Every acquisition still checks exact source/dist and the Chromium build; no path tries to bypass app authentication.

## CPU-only use

Keep the tools outside the clean measured checkout. Use the exact source profile at its own commit with its independently verified distribution and locked dependencies. The release tree containing this directory is not automatically a valid measured subject. Run these commands from the disposable subject checkout, with `K` set to the absolute path of this tools directory:

    node "$K/probe/run.mjs" --preflight
    node "$K/acq/floor.mjs" --preflight
    node "$K/acq/gallery.mjs" --preflight
    node --test "$K/booking.test.mjs"
    node src/scenes/visitor-budget/ledger-selftest.mjs

For historical CPU-only checks, set `CARDIAC_QA_PROFILE=historical` and use the exact corresponding checkout/dist. The ordinary preflights do not launch a server, browser or renderer. For authorized offline validation with already-available private originals, `controls.mjs` takes the original measurement directory and a separate protected B4 directory; it cannot fetch or create either.

## Acquisition interface

Only a separate operator instruction can authorize native acquisition. For an authorized ordinary run, the selected actor accepts `--booked OUTPUT BOOKING.json`; the signed historical interface is `--authorized OUTPUT SIGNED_TOKEN`. Neither is a public example permit. The portable interface does not accept a missing or expired booking, unknown target, substituted booking bytes, overlapping windows, an unpinned browser or reused scope ID.

For a native run the supervisor provisions an absolute `CARDIAC_QA_BROWSER` and `CARDIAC_QA_BROWSER_SHA256`, the shared `CARDIAC_QA_LANE_DIR` used by every operator on that host, and, for logged bookings, an independently communicated `CARDIAC_QA_BOOKING_SHA256`. These settings are setup, not an external attestation; do not let an operator nominate their own expected digest. Signed modes instead need the operator organization's own approver/key provisioning. Nothing in this repository grants either mode. A signed raw roster is likewise a separate replay interface, not a requirement for describing ordinary data as un-witnessed.

The lane lock and per-ID consumed file are created exclusively. The close sidecar reports actor termination, never independently verified teardown. An abnormal or late exit leaves the lock for supervisory review. Always verify that all owned processes, listeners and browser contexts are closed before any next approved window. Never reuse a spent scope, infer missing rows or normalize a failed run to passing.
