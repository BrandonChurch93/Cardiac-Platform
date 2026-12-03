# Cardiac Platform — Status 076: Four chart directions with the key closed

December 3, 2026 · 10:22 AM MT; picture reading corrected after the manager’s 10:35 AM review. On the [private phone-width screen](https://www.perplexity.ai/computer/a/00445d61-e77a-48ff-8ab2-8fc4bbdca89d), the four aligned fields say where to measure both ends of a line without opening the key. The first field’s focus outline is visible but incomplete: one of the two left-hand gold columns is clipped. Farther down, the scroller cuts through “Edit existing point.” The [earlier ordinary screen](https://www.perplexity.ai/computer/a/1d478379-8c29-41d5-9189-075fe3390e97) still says u and v. Neither original picture changed.

## What the picture shows

MEASURED · At 375 × 667, left to right, the labels read **Start from left (mm), Start from top (mm), End from left (mm), End from top (mm)**. All four wrap after “from.” A reader transcribed all four labels and units without opening the key or finding overlap. That establishes label legibility, not uniform focus-ring thickness. These are distances from the edges of an invented flat chart, not anatomical directions or clinical measurements.

The private visit used `842d68b`. The original PNG is 146,910 bytes; its SHA-256 is `2c2e9daf4bb8468214a8d9badb8625825f9796693355f5b218c4fdbc4d749462`, matching the response to the screenshot request. Thirteen Tabs and two Enters activated “Open wall chart” and “Make an editable sketch.” Measurements immediately before and after the capture agree: four empty 74.75 × 44 CSS-pixel inputs, with the same top and bottom. All measured word rectangles are inside the scrolling region. Compared with the older chart, 606, 585, 597 and 634 pixels changed in the four label bands. That comparison confirms where pixels changed; it is the reader, not the pixel count, that identified the words.

## Why the strict check did not pass

MEASURED · The address requested heart study frame 19, but the live frame marker was absent on both sides of the screenshot. The original automated reader stopped at that mismatch. The query string is not proof of the displayed heart frame; this picture does not establish anything new about the heart.

A separate check found **4 px of space at each outer edge**, but the focus style extends 5 px (2 px stroke plus 3 px offset). The first version of this report called the outline complete. That was wrong. The manager counted the original pixels and the lead reproduced his reading independently: at row 370 both pictures have exact gold only at x=25 on the left and x=107–108 on the right. Column 24 has no exact gold in rows 330–409. At x=60 the top and bottom each have two gold rows (343–344 and 395–396). Seeing part of each side was not the same as seeing a full two-pixel stroke. Neither picture shows focus on the last box.

The private first view also loses the bottom of “Edit existing point.” Its visible lettering spans rows 559–573, compared with 536–551 on the older picture, and there is no lower button border before the divider at row 578. This is separate from the four correctly legible direction labels. At the next 375-wide check, inspect the first and last focused fields for equal stroke thickness and the opening sketch for an unsplit control. The later private 1 px inset has code coverage only. No replacement capture or visual pass is claimed.

The original dispatcher rejected the job name during temporary-profile cleanup. Its first independent check stopped without acquiring the lock. Both failures were preserved. A separately authorized cleanup removed only that visit’s disposable profile. A fresh process then took and released the correct lock, saw the temporary directory empty, and found no remaining renderer or extra listener. The lead accepted physical closure at 10:18:12 AM MT. There was one screenshot, not a repeated visit.

## What changed in the working demo

MEASURED · On the ordinary and private builds, the lead independently ran [all 26 individual sites through the actual demo worker](https://www.perplexity.ai/computer/a/894e7431-1908-47cc-b1d3-c707f2c213f5). Each correctly showed its own site, one tested and three loops; no individual run established the full baseline. The real all-site no-cut run established **3 loops from 26 sites**. Switching to recorded v2 showed its historical zero but no new calculation. Only after running v2 did the computed table show **26 sites, 0 loops, 2 lines, 46 mm and 14 points**, with the original no-cut baseline intact. A late Site 7 result did not overwrite the new selection.

Both positive replays matched the engineer’s JSON byte for byte. On each build, two deliberately faulty test variants failed as intended: one would mistake an individual site for the full baseline; the other would display Site 0 for Site 1. This was the real worker in a JavaScript thread, plus the product’s handlers, state and rendered text. It was not a desktop browser visit. The next visit uses the ordinary build, not the private labels. A second host fell below the agreed free-space minimum and was not booked; its visitor procedure transferred to the eligible host instead.

## Build position and what comes next

| Phase | State | What you receive |
|---|---|---|
| 0 · Tools | Complete | Verified reference images, baseline stills and recorder calibration |
| 1 · Heart and rough cut | Active · 6 of 8 checks verified | Heart study, screen checks, two-beat preview and silent rough cut |
| 2 · Working demo | Under way privately | A case worked from scan to handoff, its guided walkthrough and the film blockout |
| 3 · Look sample | Pending | Key screen and moving heart compared with the approved pictures |
| 4 · Remaining units | Pending | Working app and site sections, film sections and loop previews |
| 5 · Whole product | Pending; public address held | End-to-end QA and the whole-film preview on Brandon’s track |
| 6 · Finish | Pending; final render not approved | Approved 4K cuts, loop, review page and portfolio package |

Both approved reference hashes matched. The Phase 1 gate reran: the wider set of visitor journeys and a native close-up matching R4-F remain open. No new K1 or heart-surface comparison is claimed. The [latest two-beat preview](https://www.perplexity.ai/computer/a/b8782b81-8583-4292-9b38-8d0fa445fb5c) is attached unchanged. No heart or final-film render, public deployment or ElevenLabs spend.

Quality: **not scored: comparison sets missing**. No lowest scene has been established; a stand-in caps a scored scene at 4 and a severe fault at 6, neither of which is a score. The quality clock is paused: 0 of 36 hours used, 36 left, 18 reserved for the finished film. The [manager’s existing question](https://www.perplexity.ai/computer/tasks/d2adc00e-9946-41b2-94c5-81eaf90e04bc) holds only the heart and widening its close-up. The screens and foundations continue. The film needs Brandon's track and exact opening-prompt text; if the track has not arrived when all independent work is done, the build waits for it.
