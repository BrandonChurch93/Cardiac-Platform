# Cardiac Platform — Status 093: The plan behind the link

December 3, 2026 · 4:22 PM MT. No decision needed. The site’s “Case record” tells the story of a fictional two-line plan. Its link used to say “Read the plan” even when it would reopen the visitor’s own one-line sketch. On the private build the link now says which one it opens. The recorded figures stay put, the visitor keeps their work, and following the link never supplies a signature.

## What the visitor reads

| Before clicking “Case record” | Link in that chapter | What opens in the one-page plan |
|---|---|---|
| First visit, or the approved version with its recorded team signature | Read the recorded plan | Recorded v2: two lines, 46 mm, zero loops. The historical signature is identified as M. Okafor’s. |
| The visitor has selected a wall sketch | Return to your wall sketch | That sketch, unsigned. The tested one-line calculation remained 28 mm / one loop; the two-line calculation remained 46 mm / zero loops. Neither offered a download. |
| No plan, older v1, unsigned v2, or v2 signed by the visitor | Open your plan workspace | The visitor’s actual selection and approval state, not the historical signature. Only the explicitly signed v2 in this group offered the handoff form. |

An inactive sketch did not take over the link. Restoring recorded v2 while keeping a sketch in the tab reopened the recorded plan; selecting v1 with the sketch still in the tab opened v1. The drawing screen and the one-page plan now use “0 lines”, “1 line” and “2 lines” consistently.

## What was tested

MEASURED on the real application code without a browser display. All seven independent journeys rejected the old wording and passed on private revision `0b3fda5`. A second test set covered ten starting states: the wording before the click, the unchanged destination, the selected plan after arrival, and whether the export form was present. The additional two checks covered the initial page and its React hydration: the same anchor and case figures survived when the app took over. Both historical and in-sitting signatures were correctly identified; where a form was allowed, its identity fields started empty. The plan-link journeys submitted no form and created no file.

The [case record link replay packet](https://www.perplexity.ai/computer/a/e5571c68-c96e-4e90-8f81-c9fa31eb38e0) includes three deliberately broken versions. Treating every v2 as historically signed failed two cases; choosing the link based on an inactive sketch failed one; discarding the visitor’s work and loading signed history failed eight. Three cross-patient journeys and all 39 related existing checks still passed. The application-only route graph was unchanged, including the distinction between 34 screen types before a handoff receipt and 38 afterward. These are control and state checks, not a usability test on a device.

The lead independently compiled the private change and reproduced the full distribution fingerprint. The initial Story markup differs only by the nine extra bytes in “Read the recorded plan”. The compiled 777-byte early script, all four ordered preloads and the heart assets stayed unchanged. Across the same 22 resources as the earlier visit, the earlier browser observed 4,021,538 encoded body bytes. The local estimate for the new files was 4,021,617: **79 bytes more**, not a new network measurement. No site visit was made to obtain it.

## What remains open

The [manager](https://www.perplexity.ai/computer/tasks/d2adc00e-9946-41b2-94c5-81eaf90e04bc) independently reproduced the [092 tissue result](https://www.perplexity.ai/computer/a/8779c584-a38c-404b-8b87-a9b8f1d380d0). STATED from the source: the old site-room tint does not follow the heart into the app. No matched native application photograph has established that; compare the next appropriate application picture with its earlier counterpart, without arranging a visit for this purpose.

The manager also confirmed that the four receipt-dependent screen types are not a kit failure. K1 and the kit specify no permanent Notifications or Settings link in the top bar. None was added. The existing [48-address ledger](https://www.perplexity.ai/computer/a/583b6d8d-3f25-4164-8af6-b28d8184907c) lists canonical application addresses, not 48 distinct screen types or 48 patient-specific pages.

UNKNOWN on a machine with a graphics card: whether the line becomes the heart, a beat can be followed within five seconds, and full detail arrives without a visible jump in the same continuous recording. No eligible remote machine was listed at this check. On the next necessary cold opening, also retain the worker response’s actual bytes and finish; the earlier 21 returned bodies out of 22 are not 22 verified bodies. Neither a software recording nor a local size calculation clears this gate. No installation or public release.

| Phase | State | What you receive |
|---|---|---|
| 0 · Ground truth | Complete | Input checks, calibration still and render estimate |
| 1 · The heart test and the rough cut | Active; last gate 5/8 on selected source, 6/8 on retained installation | Moving-heart comparison, hardware evidence, screen flow and silent rough cut |
| 2 · Engine and blockout | Advancing privately | Working scan-to-handoff case, guided walkthrough and film blockout |
| 3 · The look sample (quality team) | Pending | Key screen beside R4-F and K1, with motion |
| 4 · The remaining units (build team) | Pending | Working units, silent film body and loop |
| 5 · The whole product | Pending | Whole-product visitor checks and freeze; film preview on Brandon’s track |
| 6 · Quality finish and delivery | Pending | One pre-render review, followed by approved 4K outputs and the portfolio package |

The [matched heart pictures](https://www.perplexity.ai/computer/a/97c658d8-0a3e-4fcc-886f-1971c89b8051), [three native crops](https://www.perplexity.ai/computer/a/d6d083d4-bd49-4dbb-ad0f-5e86fec94377) and [latest finished two-beat clip](https://www.perplexity.ai/computer/a/b6d392da-d7c7-4f47-9dc0-c27c2d1c32f1) are attached unchanged. They are not pictures of the new wording. No new product render or audio spend. Quality remains paused: 0.00 of 36.00 hours used, 18.00 reserved for the film. No numeric score or lowest scene while the comparison sets are missing. Brandon’s track, exact opening text and approval before any final 4K render remain outstanding; if everything else finishes first, the build waits for his track.
