# What “Before and after” shows before and after a plan change

December 3, 2026 · 8:51 AM MT. This is a code check, not another phone visit. The [comparison regression](../../tools/plan-compare-selection.test.tsx) starts on the ordinary fictional case's comparison screen, makes a copy of the recorded drawing, removes the last line from that copy and calculates once. It then changes to recorded plan v1. The test reads the actual workspace's static markup and keeps recorded rows separate from the local calculation.

| Selected version | Recorded part of the panel | Local calculation | No-cut “Before” |
|---|---|---|---|
| Cold entry: recorded v2 | 2 lines, 46 mm, 14 points; recorded result “0 loops” | “No calculation saved for this selection.” | Absent; not run |
| Visitor's sketch with the second line removed | “No recorded plan values apply.” | All sites; 26 sites tested; **1 loop, 1 line, 28 mm, 8 points** | Absent; not run |
| After choosing recorded v1 | 3 lines, 61 mm, points “Not in record”; recorded result “Loop 2 still starts” | “No calculation saved for this selection.” The old sketch result was not shown as v1's calculation. | Absent; not run |

MEASURED · In a separate positive control, an actual no-cut calculation in the source solver gave 3 loops at 26 sites. After the version change the “Before” sentence remained, but the selected version still had no saved after-result. The full public test invocation passed 183 tests; 86 optional tests were skipped. The new comparison tests passed on the ordinary `3cfaebd` and private `30ab5f6` sources as well as `main`, and their TypeScript check passed.

Two deliberately altered, disposable controls verified what the tests detect. When a version change incorrectly retained the previous result, both comparison tests failed. When only the separately calculated “Before” sentence was removed, only its positive control failed. Neither change touched a product source tree or the native visit.

MEASURED · A separate static-markup check exposed a copy defect: with exactly one line, both Run (PL-3) and Before and after (PL-4) say “User sketch · 1 lines. No recorded plan values apply.” The zero- and two-line controls used the correct plural. The same singular failures occurred on the ordinary source and the private combined source. The wall editor contains a similar default string; immediately after using Remove it can display “Last line removed.” No screenshot of the singular defect is claimed.

The proposed native visit would use actual controls in one phone-size sitting to read recorded v2, remove exactly the second line, run the visitor's sketch once, and switch to recorded v1. This is a different question from the completed two-line Test/Run visit. Only preparation is authorized here; the proposal is unsigned and there is no booking.
