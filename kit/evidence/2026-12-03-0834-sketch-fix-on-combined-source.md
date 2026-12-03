# The repaired sketch on the combined private app

December 3, 2026 · 8:34 AM MT. The coordinate-ownership fix from [the saved-result finding](2026-12-03-0817-sketch-and-saved-result.md) is now also present on a private child of the combined app that previously passed the chapter-eight landing check. It has not been installed on the mounted app. These checks exercised code and state, not pixels.

## What stayed the same

MEASURED · The lead loaded the original and the fixed implementations separately. A distinguishing control changed a supplied coordinate from 22 to 26 after submission: the archived implementation read 26 back; the fixed one still held 22. This rules out accidentally testing one implementation twice. The original film adapter and recorded atlas were unchanged.

The lead then compared every byte of the complete serialized case state at each frame position. Both runs also had to match the independent hashes already in the archived film test.

| Case path | Frame positions checked | Bytes per transcript | Historical SHA-256, matched by both |
|---|---:|---:|---|
| Replay the recorded case | 2,700 | 4,675,771 | `f52a12e83958ebc77b299a48d44c141315c5f723c23c2cd236b6ef44e4a064e6` |
| Keep the visitor's sketch | 2,700 | 4,722,324 | `ad88f4b541cb457181d3702b39fc6433d20e5911297638645b02ac8f9ff951fe` |

This comparison used public source `744a58c` and the reconstructed repair from private child `4369d50`. The original case and timeline suites passed 18/18 on the archive and 17/18 on the repair. The one failing assertion requires the case reducer's exact historical file, not just identical behavior. All 21 archive digests matched on the original; only the reducer differed on the repair. Its historical source and expected digests were not changed.

## What the newer combined app actually passed

MEASURED · The same two changed files were applied to a separate checkout of the combined `0ca850a` product. The resulting private commit is `30ab5f6fcac7b787093a2931ee9cb99aab9b5e01`, tree `74ea7388c0c5a8ed5306e0b74f1865bad2ebc5ea`. Only `src/app/caseSession.ts` and `src/app/wallPoint.test.ts` changed. The 138 app/core tests passed, including both new ownership tests. The app and film TypeScript checks passed, and the static build produced 70 files totaling 7,907,423 bytes. Its fingerprint is `99c7ceaa9f993d4c9542776834d999d0043aa2a0a88b534d75c748748b3874d7`.

The complete suite did not pass: 229 passed, 2 failed, 86 optional tests skipped. The parent previously had 227 passed, the same two failing test names and 86 skipped. One failure detects a different product before it can certify the archived gallery evidence. The other is the strict film-source check. Comparing all its inputs individually, the combined parent already differed on `TwinIntake.tsx`; the candidate differs on that file and the case reducer (19/21 exact). The first failure location by itself would hide the second difference. Both case paths on the combined candidate still matched their frozen transcripts.

The first local full-suite attempt also lacked the private checkout's tracked `kit/evidence/` fixtures. The lead restored those exact files from the combined parent and reran the suite before recording the totals above. No expected value was regenerated or loosened. The private candidate stays separate from the ordinary mounted `3cfaebd` phone study; neither is evidence of how the other looks or behaves on screen.
