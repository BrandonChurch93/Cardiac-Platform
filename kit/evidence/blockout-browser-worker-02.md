# Case calculations in the production browser worker

December 2, 2026, 09:06 MT. `node src/app/verify-case-handoff.mjs` built Vite production output, emitted the actual static entries, and exercised it on loopback in a 390 × 844 Chromium 156.0.8078.48 viewport. Lead integration parent `727b141` plus app source `80c3eef5da4abb5a8faff97bfe51c234c510602d`: app tree `1950b2aa5cf1bc83187972ab7309c4306c664817`, UI tree `4e3ebea68450020645b972310e607abec1f521cc`. This is invented case C-0417 on a flat editable wall chart, not drawing on the 3D heart or a medical calculation.

| What the visitor did | What the actual interface returned |
|---|---|
| Drew a line by tapping chart coordinates (42,42) and (42,47), then ran the test | Loops 1 and 3 remained (410 and 452 ms). Export of this custom sketch was refused. |
| Cancelled a calculation | The pending run did not save its result. The UI returned control to the visitor. |
| Tested the first recorded plan across all 26 sites | One loop remained (loop 2, 365 ms); three chart lines, 61 mm, 19 points. |
| Tested the second recorded plan across all 26 sites | No loops in the demo; two chart lines, 46 mm, 14 points. PL-4 retained the matching result. Changing plan cleared superseded results and approval. |
| Submitted wrong identity, then the correct name and ID | Independent wrong-name and wrong-ID attempts produced no file. The signed demo and the cold recorded preset produced real local JSON files with distinct provenance. The local room view and notification matched the accepted plan. |

MEASURED: three browser workers were observed, all loading the production asset `/assets/worker-naPIlAiX.js`. Native navigation and undo, retained atlas, cold preset, no page errors, and zero off-origin requests were checked. The local product also passed typecheck, 20 Vitest tests, build, 51 static-route files and local hosting preflight. There is no new external connection or live address.

The resulting manual-signature file SHA-256 was `e4a8ec07080a84e3b55ed3a05ff345e0e6d35b1f459e338494ebda1779e2d544`; the recorded-signature file was `a9cd6771f475077b03b956a975b3b0c744481c83ef366e7b234d153818d29fdd`. Both keep the earlier `priorbeat.demo-handoff/1` schema. A byte diff against the `00b3b42` manual file shows one added `"source": "recorded"` field on the twin signoff: 1,373 bytes instead of 1,345. Private lead machine receipt: SHA-256 `00987a3e59e93a705217962564c7b626f0348bfde7435b8d3de492eca881c2a3`. The full visual-screen check and a clean native heart close-up are separate gates.
