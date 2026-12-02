# Private film dispatch: independent no-draw check

December 2, 2026, 12:57–12:59 PM MT. The lead checked the [two-commit private film module](https://github.com/BrandonChurch93/Cardiac-Platform/commit/2465087d32599e777d1f4f001e0499d6b13f6c81) separately from the point-editor integration. This is a source and dispatch result. There is no new picture, video, approved shot or launch address.

On the frozen branch, the lead compiled `src/film/private-build.config.ts` with the installed Vite and imported the resulting ES module under Node, without a DOM, WebGL or renderer. The supplied canvas was a proxy that counted and rejected every property read or write. The lead sought `(i * 701) % 2700` for every integer `i` from 0 to 2699, checking uniqueness and all 13 shot IDs. Each metadata request returned the exact requested frame and reported no draw. Before asking for the same frame's picture, the lead cleared the returned metadata's missing-items list: this did not change the next request's decision.

| What the compiled module actually did | Measured result |
|---|---:|
| Unique frames supplied with valid metadata | 2,700 |
| Picture requests refused with a nonempty reason | 2,700 |
| F-01 frames explicitly refused for the uncleared native field | 135 |
| Canvas reads or writes | 0 |

The local record is `out/work/phase-2-evidence/film-guard-2465087/lead-dispatch.json`, SHA-256 `bff73b1a81af590fc57f106c3eedeede2e246e81a01bfbdcff915513b43a0f0d`. Disposal prevented any subsequent seek. Refusals include missing product layers, tissue states and the uncleared macro. A caller cannot request a final or attach a clearance override. A simulated cleared frame reaches a recording double only in the unit test; no actual frame is eligible or visually verified.

The film typecheck and 35 isolated tests passed. The ordinary visitor build had the exact same 70 names and file contents as the independently tested point-editor build: canonical SHA-256 `4b6387e141fbdd422a793ee9d799e6cd41f83535638068751f4e7460ebb4fa90`. After local integration the lead rebuilt and compared that directory again, passed the application typecheck, 70 whole-project tests and 13 engine tests, and reran the Phase 1 gate. The gate returned seven verified checks and exactly the existing native 80 mm hold. No public page, protected input, hero surface, source clip or ordinary visitor fixture changed.
