# Cardiac Platform — Status 091: The room around the heart

December 3, 2026 · 3:38 PM MT. **No decision needed.** The black rectangle around the first heart is gone in this private 1280 × 800 opening. The [first tissue picture](https://www.perplexity.ai/computer/a/4af0675f-f162-451a-a4e0-fea2ffa8ecf4) reached the display at **3.529 seconds**. The wait from the [visible crest](https://www.perplexity.ai/computer/a/76f4b88e-4554-4b42-92bc-2d6eabd3ac32) was 2.129 seconds, versus 2.320 on 090. Most of it is still between drawing the frame and displaying it. The site has not been installed or published.

## What changed on the same host

Both visits used the same software-rendered browser, viewport, cold start, local serving policy and passive observer. Neither used input or a forced draw. These are individual visits, not an average or a prediction for a visitor with a graphics card.

| From navigation unless stated | [090 original visit](https://www.perplexity.ai/computer/a/e8f94c70-9075-4c1e-825a-9affe95df66c) | [091 original visit](https://www.perplexity.ai/computer/a/b3ccefbb-95f2-4d50-8eb2-f56110707367) |
|---|---:|---:|
| First displayed site picture, words and level line | 1.119 s | 1.131 s |
| First pictured complete crest, before tissue | 1.329 s | 1.399 s |
| Renderer draw event for the first tissue picture | 1.633 s | 1.595 s |
| First tissue displayed with the long Demo data notice | 3.649 s | 3.529 s |
| Crest → draw | 304 ms | 195 ms |
| Draw → display | 2,016 ms | 1,934 ms |
| Crest → tissue displayed | 2,320 ms | 2,129 ms |

First tissue appeared 121 ms earlier than 090, but 83 ms later than the 3.446 s site-and-heart presentation on [088](https://www.perplexity.ai/computer/a/8b1ac088-7de6-4f78-b24e-814c1cf21b8d). About 109 ms of the shorter crest interval was before the draw, and 82 ms was after it. This does not isolate a speed gain caused by the new worker. The 091 graphics-process buffer swap spanned 1,921 ms of elapsed time (1.680 ms on that thread); it does not separate what the page asked to be drawn from the cost of drawing it without a graphics card. **Whether crest and heart read as one motion on a real device remains unknown.** The [manager](https://www.perplexity.ai/computer/tasks/d2adc00e-9946-41b2-94c5-81eaf90e04bc) explicitly counts the remaining presentation wait on this host as neither a pass nor a miss on that question.

## What the visitor saw

The gold line develops a single crest in the empty room. The first tissue picture already shows the whole lighter heart and changes the chip from “Demo data” to “Demo data. Invented for this showcase.” In all five tissue pictures the sampled empty room stays the same as before the heart: all 4,800 pixels of a clear patch beside it are unchanged, as are patches across the former top, left and right edges. In 090 the same 4,800 room pixels had all gone dark. A separate reader saw no rectangular seam in the new pictures.

The line continues across a largely unchanged heart pose. At [4.417 s](https://www.perplexity.ai/computer/a/50c36592-1379-4f6f-9491-ddc45fbc663a), the line is gone and the folds and outline have changed. There is another different pose at 4.869 s. That establishes movement before five seconds; the displays are too far apart to follow one complete beat. We used the display clock, not the timestamps printed on the PNG records. Two PNGs were delivered out of display order; that is not evidence the line reversed.

## What was measured and what is open

The browser reported **4,021,538 encoded body bytes across 22 requests**, headers excluded, below the 5,000,000-byte limit for this local visit. The returned bytes of 21 page responses matched the independently built files. The dedicated worker was the 22nd: its own browser timing reports 2,573 compressed / 4,986 decoded bytes; the trace shows the worker ran, but the page observer did not retain the worker response body. There is **no claim of 22 verified response hashes**. The strict offline checker rejected the unmatched page-target response; the failed record is kept. The visual visit succeeded and was not repeated.

Correction, 3:46 PM MT: the original version described 20 downloads as finished by the first displayed site picture and all 22 as finished by the first tissue picture. The evidence supports **19 observed page-download finishes** carrying 2,814,983 encoded body bytes by the first site picture, and **21 observed finishes** carrying 4,018,965 encoded body bytes by first tissue. The remaining worker callback had already ended before the first site paint; it has no recorded page-target finish and its own timing gives a negative duration. Its exact network start, finish, received-body hash and full transfer size are unknown. This changes neither the whole-visit body total nor the displayed times.

The [native before-and-after comparison](https://www.perplexity.ai/computer/a/f994717e-ccf1-4b84-b97c-3a7b3ca61c4d) also qualifies the visual result. The pre-heart pictures are byte-identical. Two interior tissue patches on the first heart are slightly darker in 091: median RGB differences of −2/−3/−2 and −3/−3/−3 on a 0–255 scale. The visible room fix was not limited to background pixels. The heart geometry, maps and material are unchanged in source; the exact beat phase of each pictured frame was not recorded. No new visit or render was used for this comparison.

The combined private source is `6b086e8180d107d276e672012d7086480b27b923`. The lead, integration and test hosts built the same 87 files, ordered fingerprint `387a83d61397ff4d5f9a362103fdb4cdcd481c3e63ddf3db822ff7c3f6ac7103`. The [evidence packet](https://www.perplexity.ai/computer/a/b3ccefbb-95f2-4d50-8eb2-f56110707367) contains all 16 original PNGs, the full trace, observer, native resource record and two-store verification. The [latest finished two-beat clip](https://www.perplexity.ai/computer/a/f0b4de77-85d6-478e-860e-c960f7f7a04e) is attached unchanged. It is not footage of 091.

## Phase position

| Phase | State | What you receive |
|---|---|---|
| 0 · Calibration | Complete | Input checks and full-size calibration still |
| 1 · Heart and rough screens | Active; last gate 5/8 on selected source, 6/8 on the retained installation | Moving-heart comparison, hardware result when available, screen flow and silent rough cut |
| 2 · Working case | Private; not promoted | Scan-to-handoff case, guided walkthrough and film blockout |
| 3 · Look sample | Pending | Key screen beside R4-F and K1, with motion |
| 4 · Remaining units | Pending | Working screens, silent film and loop |
| 5 · Music and review | Pending | Picture on Brandon's track and the one pre-render review |
| 6 · Finish | Pending | Approved 4K film cuts, loop, still and portfolio package |

Quality time: 0.00 of 36.00 hours used; 18.00 reserved for the finished film. No numeric score or lowest scene: comparison sets remain unavailable. Other open items include the native tissue close-up, the protected screen journeys and actual hardware evidence. The [1920 result-card opening](https://www.perplexity.ai/computer/a/c6589e67-8daf-4206-94b0-f208db71a2d1) met the manager's look-for on its photographed build; no new 1440 photograph was requested or taken. One private visit, no retake, no final render, no public address, zero ElevenLabs credits. Brandon's track, exact prompt text and his final-render approval are outstanding. If everything else finishes before the music arrives, the build waits for his track.
