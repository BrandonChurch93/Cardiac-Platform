# Local handoff: current twin and plan signoff provenance

The changed handoff on app `80c3eef5da4abb5a8faff97bfe51c234c510602d` passed on Chromium at 390×844 touch and 1920×1080 desktop, in series, December 2, 2026, 09:17:44–09:18:13 MST. This was an authentication-free local production-build check, not a layout sweep or a transmission to a room. Both reference masters passed the approved manifest before running. The checker used showcase config SHA-256 `d639340982e2dc94e14e180a532bb83331e4c3d7d5b0f3375f5969775e14bf94`; handoff.mjs SHA-256 `79947259c8f809b596e3e027d126aa78706a02de949a8373ff1e33962496318c`.

On each size, real inputs completed four flagged items, signed the twin in this sitting, selected and reversed plan changes, confirmed unsigned export was blocked, and signed the current plan in this sitting. Wrong name with correct ID and wrong ID with correct name each produced the rejection text, zero download events, zero new browser files, and no receipt in the export view or notifications. Correct identity then produced a real local browser download on the first attempt. The notification linked back to that receipt. The original document and atlas canvas remained mounted during this navigation. Cold entry restored the recorded signature without the previous receipt or notification; an explicit second valid action produced the recorded-provenance download.

Both downloads used schema `priorbeat.demo-handoff/1`. Every field and the exact serialized bytes were compared against independent expectations assembled from configuration and the actions performed, not from an application serializer or an accepted file. Checks covered identity, destination, showcase disclaimer, twin, plan and both targets, safety fields, signoffs and transfer. On both viewports:

| Download | Checked provenance | Bytes | SHA-256 |
|---|---|---:|---|
| Signed here | Twin and plan: A. Lund, this sitting, no recorded timestamp; transfer time null | 1,349 | `53e1b990ec1eccdefa27a571f73a5b22cadc86bf0a440fec8ebed350a0cf64e2` |
| Cold recorded | Twin: R. Castell, Mon 16:10; plan: M. Okafor, Tue 16:49; recorded transfer: Tue 16:52 | 1,401 | `a9cd6771f475077b03b956a975b3b0c744481c83ef366e7b234d153818d29fdd` |

Both contexts passed 17 real route steps, with no outside requests, runtime errors or HTTP failures. Two accepted files per context were expected; neither negative produced one. The prior 00b3b42 receipt was not edited; its original machine log still has SHA-256 `2ce0ace34f427bce5b3483904535d2359146a345c162034624c461ba4deac820`. These results do not validate clinical use or any external handoff.

- Current private machine report: `8a9151e6ad6674f7d05cf4c21858ae3c779470989b8ce5627f7e34bf3748c4aa`
- Native phone wrong-ID still: `f8bfd8012454d872d4934f82e4f4b6f69f0f821e92131565af68aa6f3db51677`
- Native phone accepted still: `aea274075480e7fc4dbbae9e9addc1ebc1d47a0e25410446b9a6ac17a9f28993`
