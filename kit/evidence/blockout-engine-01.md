# First reproducible demo-case engine check

December 2, 2026, 09:00 MT. The lead ran the checked-in worker and CLI from engine commit `162c530a38f27144af6f3524a3cfebe9baeabda3` on Linux, Node 20.20.2. This is a deterministic check of the built-in fictional `c-0417` case on its `80 × 64 × 3` chart (`wren-demo-wall-mm/v1`), not a measurement of a patient, a browser/device performance claim, or evidence that these coordinates are attached to a heart.

Run `npm run enginecheck` from a checkout. It runs the native tests (including actual worker-thread message delivery, cancellation, bad inputs and independent geometry checks), then the CLI's fixture check. `node src/engine/cli.mjs describe` returned the matching case ID, fictional-use disclaimer, chart size and 26 pacing sites.

| Input strokes | Loops at the 26 sites, deduplicated | Chart stroke length / points | Longest of 5 full solver runs | SHA-256 of canonical output, identical across all 5 |
|---|---|---|---:|---|
| None | 3; 410.000, 364.998 and 452.002 ms | 0 mm / 0 | 79.731 ms | `b9dc15a798b5a470ddc6c7131620afc5f6dfa006a598e7fd4cd57bb3d426a32c` |
| First example plan | 1; circuit 2, 364.998 ms | 61 mm / 19 | 65.014 ms | `070da4ee2c0db4962470ee18f5b3e04ecf19a7184c82a8c184cc229e43f840a1` |
| Second example plan | None at any site | 46 mm / 14 | 39.422 ms | `b8a001d599ebcba91f0181c6846f91ae58256c41ce9df7f67882373d37c130a3` |

MEASURED: 8/8 native tests, 14/14 existing product tests, project typecheck, production build and 51 static route-entry checks passed in the integration tree. The timings are in-process solver times only, excluding startup, serialization, rendering and user input. This check is one blockout foundation; it does not prove a clickable editor, a registered three-dimensional plan, a working product from scan to handoff, or any phase gate.
