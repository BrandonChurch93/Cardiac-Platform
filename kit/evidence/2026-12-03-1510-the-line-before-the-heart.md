# Cardiac Platform — Status 090: The line before the heart

December 3, 2026 · 3:10 PM MT clock. **Decision needed: none.** In one fresh, signed-out 1280 × 800 visit, the site showed its gold line developing a single crest before the heart appeared with the Demo data notice. The crest and tissue were **2.320 seconds apart** on the display. The screen changed from a warm continuous room to a hard-edged black rectangle around the heart. Those are two reasons not to call the opening finished.

## What actually reached the display

| From navigation | Original picture | What the visitor could see |
|---|---|---|
| 0.463 s | 0000 / sequence 4 | An earlier white browser surface. Its renderer submission began before the new navigation. An even earlier 0.352 s display has no separate photograph; its exact pixels are unknown. |
| 1.119 s | [First page](https://www.perplexity.ai/computer/a/2a6c0fcc-9377-42e5-ad4e-df598b12aed3) · 0001 / 32 | “The heart, before the procedure.” A short “Demo data” pill, a level gold line and an empty stage. This is the first displayed site picture, not the earlier time attached to the image file. |
| 1.222–1.366 s | [Four native strips](https://www.perplexity.ai/computer/a/eea932d7-6f85-4557-95bc-92bae8120dd0) · 0004 / 80 through 0008 / 88 | First a downward turn, then a tall crest. The first photograph with the apex is 0007 at 1.329399 s. At the same screen point the pixel changes from room color to gold. No tissue yet. |
| 3.649 s | [First heart](https://www.perplexity.ai/computer/a/7694d794-f045-4ad2-80d1-3c30dc495372) · 0009 / 107 | The whole light-detail heart is visible behind the same trace; the pill now reads “Demo data. Invented for this showcase.” This frame was drawn before the full-detail file started to download, even though its actual display happened after that download. |
| 4.648–4.942 s | [First line-free frame](https://www.perplexity.ai/computer/a/f7553600-2798-49f8-97ec-f621c114fad5) · 0011–0013 | At 4.648 s the line still crosses the earlier heart pose. At 4.691 s the line is gone and the contours have changed; this frame was drawn after the full-detail state. At 4.942 s the heart has changed pose again. The frames establish visible motion before five seconds, not a smooth full beat or an imperceptible detail change. |

MEASURED: the interval from the first photographed crest to the first tissue is 2.319826 s. There is no intervening display between the last pre-heart picture at 1.366467 s and the first heart at 3.649225 s. The line develops in the correct order, but the hold separates the two events. No interaction was performed on this visit, so this is not a pass for the opening controls or scrolling.

A separate reader identified the hard stage edge without being told its coordinates. In the native pictures, background changes across columns 513–1164 at the sampled rows. At x540, y175, the room goes from RGB (26,24,21) to (7,6,5); at x512, y160 it stays unchanged. The rectangle persists after the line is gone. That is a defect at the first heart, not proof that the full-detail upgrade darkened the tissue. Code work is limited to the opening room; the selected heart, cameras and lighting are unchanged.

## What was measured and what was not

The [complete evidence packet](https://www.perplexity.ai/computer/a/e8f94c70-9075-4c1e-825a-9affe95df66c) contains all 14 original PNGs, the full Chromium trace, the passive observer, before/after host checks, both timing readings, and the original response records. The lead matched all 14 PNG digests and their separate trace JPEG payloads, and joined every sequence to its actual display. Chromium acknowledged three separate animation callbacks for the first page, but all three name the same source, sequence 32 and 1.119255 s display. Two earlier new-page submissions were dropped. The comparison tool still returns a failure for the white navigation sample; it does not report it as a new-page blank or conclude no other unsampled blank was possible.

All 21 response bodies matched the independently built files. At the first page and through the photographed crest, 19 completed responses accounted for 2,814,480 encoded body bytes. At first tissue and at the 5.100 s check, 21 completed responses accounted for **4,018,462 encoded body bytes**, or 4,025,923 including the bytes Chromium counted as transfer. No request was in flight at those picture boundaries. Both figures are below this visit’s 5,000,000-byte limit. This was one private software-rendered browser, not a public-site, installed-product or physical-device performance result.

On the earlier build, the [088 trace](https://www.perplexity.ai/computer/a/5c6c17ce-bc7f-4951-bf5d-2587f8d560d6) showed the heart already behind a straight line at first display, **3.446 s**, not the image timestamp of 0.853 s. That visit used **4,016,531 encoded body bytes** and did not show a drawn beat. The two visits have different source builds and are not a benchmark. The current [opening direction](https://www.perplexity.ai/computer/a/2be1aced-2e11-4356-b042-c6f7a429a380) does not require the heart in the first frame and does not authorize an independently delayed fade.

The 3:00 PM MT [desktop report](https://www.perplexity.ai/computer/a/98bee980-4818-429a-9803-b9dc6509a9ef) showed the complete plan name on the shared right edge at 1440 × 900; the whole heart at 1280 × 800; the final sentence and focused Safety check after scrolling at both. Neither opening showed the whole card. The 1920 × 1080 visit produced no picture and had not been retaken for that report; its failed record stays in the [four-picture desktop packet](https://www.perplexity.ai/computer/a/e5f5cddd-c3b4-4aef-862f-f6c44943555e). No new phone press picture.

At 3:12 PM MT the [Cardiac platform manager](https://www.perplexity.ai/computer/tasks/d2adc00e-9946-41b2-94c5-81eaf90e04bc) confirmed the photographed 1440 alignment and authorized a new 1920 visit on the identical build: the failure was in our observer, not the screen. The new visit must stand separately. He also found the 1440 card text only 7 and 5 columns inside its borders, versus 21 and 20 at 1280. Keeping the aligned card and full plan name while giving the text comparable room is a separate private correction; he requested no extra 1440 photograph or hold.

## Phase position

| Phase | State | What you receive |
|---|---|---|
| 0 · Calibration | Complete | Input checks and full-size calibration still |
| 1 · Heart and rough screens | Active; 5/8 on selected source, 6/8 on the retained installation | Moving-heart comparison, hardware result when available, screen flow and silent rough cut |
| 2 · Working case | Private; not promoted | Working case from scan to handoff, guided walkthrough and film blockout |
| 3 · Look sample | Pending | Key screen beside R4-F and K1, with motion |
| 4 · Remaining units | Pending | Working screens, silent film and loop |
| 5 · Whole product | Pending | Whole-product preview and film preview on Brandon’s track |
| 6 · Review and finish | Pending; final render not approved | Approved 4K cuts and portfolio package |

**Quality clock: 0.00 h used / 36.00 h left; 18.00 h reserved for the finished film.** Not scored: comparison sets missing. No lowest scene can be named. Stand-ins cap an affected unit at 4 and a severe fault at 6; caps are not scores. The native tissue close-up, protected journeys, 1920 spacing and seamless site opening remain open.

The [latest finished two-beat clip](https://www.perplexity.ai/computer/a/c1891a04-1dc7-4b1c-ab5b-958380b49adc) is unchanged and is not footage of this visit. One private browser visit, no retake, no lead-side or final render, no installation or public address, and zero ElevenLabs credits. Brandon’s track, exact prompt text and his own final-render approval are outstanding. If every other build step finishes before the track arrives, the build waits for his track.
