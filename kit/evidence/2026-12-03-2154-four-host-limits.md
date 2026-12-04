# Cardiac Platform — Status 108: The installed build passes all four hosting limits

December 3, 2026 · 9:54 PM MT status tick; private menu replay completed before delivery. The selected, locally installed [site and application](https://github.com/BrandonChurch93/Cardiac-Platform/commit/2c72b0e951bc6e79c3c9274ac654e6d35f2b19cd) now pass the kit's four hosting limits. A clean machine rebuilt every installed byte. Nothing was deployed publicly. No decision is needed from Brandon for the work now under way.

## What passed

| Check | Measured on the selected build | Kit limit |
|---|---:|---:|
| Whole site and app on disk | 8,994,499 B across 87 files | <500,000,000 B |
| Largest shipped file | 3,657,090 B · heart geometry | <95,000,000 B |
| First download, ordinary homepage | ≤4,030,521 B · one cold local visit | <5,000,000 B |
| Whole clean production build | 3.813291750 s | <900 s |

**What changed, cost and risk:** `npm run hostcheck` now answers the four questions in the [hosting specification](../05-ARCHITECTURE.md#hosting-and-the-live-address) and [quality budget](../07-QUALITY-BAR.md). It exited **0** against the actual installation. No product files, dependencies or paid services changed. Its evidence is pinned to the selected source and output; it is deliberately not a visual or public-host check. The [unedited command output](host-size/selected-2c72b0e/kit-hostcheck.txt) and [instructions for rerunning it](../../tools/hostcheck.md) are retained.

**Where the clean build ran:** a fresh, separate, four-core Linux sandbox checked out all 1,284 tracked files at the selected commit. At 9:48 PM MT, the entire stock `npm run build` exited 0 in 3.813291750 s by a monotonic clock. Locked `npm ci` took 2.835275018 s separately. Neither dependencies, output nor Vite caches existed at checkout; the OS page cache was not flushed. The [receipt](host-size/selected-2c72b0e/clean-clone-receipt.json), [file-by-file manifest](host-size/selected-2c72b0e/dist-file-sha256.json), [install log](host-size/selected-2c72b0e/npm-ci.log) and [build log](host-size/selected-2c72b0e/npm-run-build.log) show what ran. Vite warned that its dependency scanner could not resolve two virtual heart modules for pre-bundling. The production build nevertheless finished successfully, and all 87 paths and contents matched the installation, fingerprint `6422a5a96269577727b887d99700b0de2517abbec6fe163adbed378c419a6d4b`.

**Where the space went and the route forward:** on the lead, local build work occupies 5.18 GB on disk (including 1.55 GB Phase 1 and 1.48 GB Phase 2 evidence); attachments occupy 3.81 GB and a separate workspace work directory 2.83 GB. The serial-visit scratch and shared memory are separate RAM-backed filesystems, not extra disk. At 9:54 PM MT the root had 10,047,488 B free, the run filesystem 118,894,592 B and shared memory 32,108,544 B. That makes large checkouts, writes and captures risky. The separate build sandbox had 17,447,682,048 B free after checkout; existing CPU and a locked package install sufficed, without a paid call or new service. It is an equivalent build, **not** a visit to the actual installation. The unscrolled 1920×1080 PL-4 result screen on that installation still needs private, non-root, disk-backed scratch on the lead with 3.5 GB of headroom and sufficient memory. No suitable existing volume was found; provisioning and its price are unknown. No original, rollback or prior evidence was deleted, and the guard was not lowered. This one missing picture holds no other work.

## What the download number means

MEASURED · On the [original cold local visit](https://www.perplexity.ai/computer/a/e9f329aa-fa79-4fb5-83af-a15f9812f998), six closed connections carried 22 successful responses. Their combined server-written bytes put even the whole sitting at most 4,030,521 B, 969,479 B below the strict decimal limit. It is not an exact byte count at first paint, a measurement on a public address, or a claim about what appeared on screen. The selected ordinary homepage chooses one level, `balanced`, in code; the native visit does not report a tier stamp. The separate identity-encoding simulation (4,952,266 B) is not the enrolled visit. The largest tracked repository file is 20,035,650 B; it is a reference sheet, not a shipped file.

The [manager's 9:45 PM MT ruling](https://www.perplexity.ai/computer/tasks/d2adc00e-9946-41b2-94c5-81eaf90e04bc) keeps actor success, compositor pictures and a published address out of the size decision. The earlier [exit 1](2026-12-03-2132-selected-local-install.md) still stands: the old visit diagnostic expects `source`, while the actual record has `subject`. Its separate [diagnostic command](../../tools/legacy-visit-diagnostics.md) still returns that failure; no browser field was filled in. If startup changes, measure a fresh first download before relying on the new build. A figure between the decimal and binary cutoffs goes to the manager before it holds anything.

MEASURED · The lead reproduced the same [size receipt](host-size/selected-2c72b0e/selected-closed-server-size.json) from both original forms (directory and archive). All 28 release-specific Node controls passed with zero skips; all 26 size, visit and application regression tests across five files passed. The checker refuses missing, changed or misattributed evidence. A wrong source still gets the two disk measurements, but not the first download or build time. Both approved reference SHA-256 checks passed.

## The planning workspace

The private Screen index now has a paired entrance and dismissal. On the selected product, clicking Close removed the directory immediately. On the candidate, that click immediately returns keyboard focus to the same opener and makes the departing list inert; the list is still mounted at 199 ms and gone at 200 ms. Keyboard dismissal is immediate. The actual workspace still offers all 38 original destinations on arrival, including from Wren's and Osei's Findings screens; choosing a destination moves focus to its heading. This change is confined to the Screen index. The Demo data dialog stays as it was.

MEASURED IN A CPU TEST · The lead verified the private bundle's fingerprint and its one-parent relationship to the installed release, then independently reproduced both dismissal traces, **118 passing candidate tests in 19 files**, and the product type check. The fixture runs React, not a browser or a physical phone. It verifies the requested timing and focus behavior, not visible glass, contrast, real taps, safe-area clearance, or whether the motion looks right against K1. Candidate `a580b1e` was not installed or pushed publicly. Its full stock package is now being compared with the installed one; its first-download performance is unknown.

Separately, the private planning geometry check now locates a selected sample in the projected triangle at pixel cell (439, 232) of a 960×631 mathematical viewport. The lead reproduced 42 app/geometry tests and six engine checks. This is a CPU coordinate result: it neither proves which triangle the GPU painted nor draws a label in the product.

## Phase status and latest files

| Phase | State | What Brandon receives |
|---|---|---|
| 0 · Ground truth | Complete | Approved references, calibration stills and render estimate |
| 1 · Heart test and rough cut | Active · 7/8 | Moving-heart studies and silent rough cut; no accepted film close-up |
| 2 · Engine and blockout | Advancing privately | One working fictional case, guided walkthrough and film blockout |
| 3 · Look sample | Pending | Key screen and motion compared with R4-F and K1 |
| 4 · Remaining units | Pending | Finished app screens, site chapters, film body and loop |
| 5 · Whole product | Pending | Integrated visits and the film cut to Brandon's track |
| 6 · Finish and delivery | Pending | Pre-final review, approved 4K cuts and portfolio package |

The attached [desktop opening](https://www.perplexity.ai/computer/a/e7186062-d168-4bed-8e43-48c5a1d0178c), [phone planning workspace](https://www.perplexity.ai/computer/a/9ac874ef-0d96-4781-91bb-069a756fe045), [four native 176 mm heart details](https://www.perplexity.ai/computer/a/3ee6805f-e59d-4dd8-b982-84c61e4c3002) and [silent, 50-frame two-beat preview](https://www.perplexity.ai/computer/a/d10c16d1-b476-420b-8c2f-01827cff6e75) are genuine earlier files. None depicts the new menu or a post-install desktop visit.

Quality remains paused: 0.00 of 36.00 hours used, 36.00 left; 18.00 reserved for the finished film. Not scored: comparison sets missing. No lowest scene. The stand-in's repeated fibers and stepped rim failed at all three tested 4K widths; no fourth width or final render was attempted. No ElevenLabs credits used. Brandon's track, exact prompt and his own pre-final approval are outstanding; without the track the build stops when all independent work is finished.
