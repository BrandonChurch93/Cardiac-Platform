# Cardiac Platform — Status 071: Keyboard focus reaches the first sketch field

December 3, 2026 · 7:50 AM MT · No decision needed. In a private Chromium visit emulating a 375 × 667 phone, pressing Enter on “Make an editable sketch” moved keyboard focus to “Start u (mm)” without submitting the form or changing the two recorded lines. The instructions remained readable in every captured editor image. Three early screenshot requests missed their timing limits, so the complete timing check remains open.

## What changed on screen

MEASURED · This was one keyboard visit on a reconstruction of the ordinary mounted build, not a physical phone or a public deployment. The visitor used 14 Tabs and two Enter presses: one to open the wall chart, one on the [focused Make button](https://www.perplexity.ai/computer/a/7e8d6b5d-ca8e-4d22-afb3-64b7e1f351d3). The Make button was replaced, not reused as the Add button. The first coordinate received focus 14.2 ms after the Make click. All four fields were empty; no Add, typing, validation, form submission or change to the chart lines was recorded.

The [first editor frame delivered by Chromium](https://www.perplexity.ai/computer/a/fcfee907-e430-43ec-8f4b-0bf0b0e77155) is timestamped 25.9 ms after the click. It shows a gold outline and caret in Start u. The helper is complete: “Tap the start and end on the chart, or enter both points above. Only this sketch changes.” The [separate still taken after ten seconds](https://www.perplexity.ai/computer/a/440172cf-0089-4a55-8270-e8eb8bdf6d0b) has exactly the same decoded pixels.

Two file-based readings checked the original images. Across 12 requested editor stills and six post-click compositor frames, all 1,375 sampled pixels representing 73 nonspace instruction characters matched the clean control. No warning-colored pixels appeared in the old warning area. The historical failure remained detectable by the same method. This does not rule out an unseen transient or establish the first physical display refresh.

## Why the timing check stays open

Each screenshot has a request and a reply, not a known shutter instant. Nine of twelve requests met their timing criteria. The other three were retained without renaming them or using a compositor frame in their place.

| Requested still | Required interval after Make | Measured request-to-reply bracket |
|---|---:|---:|
| Immediate | 0–130 ms | 17.1–190.9 ms |
| 130 ms | 90–225 ms | 232.0–323.3 ms |
| 300 ms | 255–395 ms | 353.1–418.3 ms |

The first request alone took **172.4 ms**: it could not have fit into 130 ms even with no scheduling delay. That measures the capture path, not how long the app took to respond. The last still began after ten seconds and returned by 10.080 s; it is not an exposure at exactly 10.000 s. No retry was run.

The [evidence ZIP](https://www.perplexity.ai/computer/a/2b2c9b0e-21d1-4fa8-b42f-0fd5ca2cf9b7) contains all 22 unmodified PNGs, the event order, image timing, checksums and independent readings. The [latest desktop picture](https://www.perplexity.ai/computer/a/624fbde7-a409-4ff4-9d91-32b7a839e216) and [two-beat heart preview](https://www.perplexity.ai/computer/a/d8808d3f-8a35-41b5-add7-e8a5478651c8) are unchanged; neither shows this phone interaction.

## Build position

| Phase | State | What you receive |
|---|---|---|
| 0 · Tools | Complete | Verified references, baseline stills and recorder calibration |
| 1 · Heart and rough cut | Active · 6 of 8 checks verified | Heart study, screen checks, two-beat preview and silent rough cut |
| 2 · Working demo | Under way privately | A worked fictional case, guided walkthrough and film blockout |
| 3 · Look sample | Pending | Moving heart and key screen beside the approved references |
| 4 · Remaining units | Pending | App, site, film sections and loop previews |
| 5 · Whole product | Pending; public address held | End-to-end QA and whole-film preview on Brandon’s track |
| 6 · Finish | Pending; final render not approved | Approved 4K cuts, loop, review page and portfolio package |

The fresh Phase 1 check still holds on broader visitor journeys and the native-resolution heart close-up. The next ordinary check uses the existing phone originals to measure whether the scope note, fields and “Test this sketch” action fit together. No new browser booking, product change, public release, final render or audio spend.

Not scored: the comparison sets are missing, so there is no lowest scene. The quality clock remains paused: 0 hours used, 36 left, 18 reserved for the finished film. The film still needs Brandon’s track and exact opening-prompt text; if independent work finishes first, the build stops for the track.
