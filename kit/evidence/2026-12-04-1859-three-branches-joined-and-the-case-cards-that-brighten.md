# Cardiac Platform — Status 159: Three branches joined and the case cards that brighten

December 4, 2026 · 7:00 PM Mountain Time, with events to 7:30 PM · Phase 2 of 0–6, private build. One yes or no is asked of you: item 7, the temporary files.

In short: the working branch now holds the scene, phone and label work together and passes its tests. A fault on the Cases screen, where the case cards brightened each time the page redrew, was measured, cured and measured again at zero. The heart can be thrown and coasts to a stop. The gate's reviewer showed that the gate can still be passed wrongly in several ways, and the repairs are ordered. Nothing was rendered, no audio credit was spent, and nothing has been deleted on any machine.

Labels: MEASURED names who measured. STATED is an agent's report I have not repeated. ESTIMATE is a forecast. UNKNOWN is not known.

## What I need from you

1. Item 7, yes or no (asked 1:46 PM, asked again about 7:11 PM). May these temporary files be removed: (a) my caches and hash-identical duplicates, (b) the recorder's transfer pieces, (c) the reviewer's incomplete download, 657,698,816 bytes, (d) the checker's failed clone, 1,504,505,344 bytes, and its duplicates. My machine has 229,376 bytes free (MEASURED by me, 7:33 PM) and cannot receive a picture file. "Yes to item 7" is enough.

## What changed in the product

- The working branch (not main) is at `3acd364`. MEASURED by me on GitHub between 7:23 and 7:26 PM. Its tests: "109 passed (109)" files and "827 passed | 93 skipped (920)" tests; type check and build exit 0. STATED by the integrator.
- Joined into it for this status: two pushes from the scene builder (the second is throw and coast), the phone beat line, the hairline labels, and seven commits by the integrator. MEASURED by me: the throw push changed 4 files and the slow-machine push 7 files, all under src/core; and none of the 49 files changed between `48b6aa5` and `36160e1` is among the 42 paths the reviewer lists as reached by the film.
- The heart can be thrown. Let go while it is moving, it starts at the hand's speed (read over the last 100 ms), slows all the way and stops at exactly 900 ms. R brings it back at once; the reset control takes 500 ms. With reduced motion it does not coast. In the browser the coast matched the rule to four decimals in 12 rows, and a finger throw matched at tablet and phone size (2.3729 and 2.3705 radians) without the page scrolling; 640 tests passed in three runs. STATED by the scene builder, on a machine that draws 2 to 14 pictures a second. UNKNOWN: the coast at sixty pictures a second; a real phone; a throw that starts on a spot.
- The Wave screen keeps time (`80c7046`). After a speed change the heart and the page's line were 257 ms apart at wide and 82 ms at medium. Now they are within 0.5 ms and 0.8 ms. On screen IN-1 both already wrap at 833.33 ms, so nothing was changed there. STATED by the integrator.
- The phone beat line (`3f125a7`). Heart and page were up to 300.5 ms apart; now 17.0 ms at most, and 0 ms on Pause and scrub. STATED by the phone builder.
- Phone lists and the home-bar inset: built, not yet pushed. The first card is whole in view on arrival on both list screens (IN-2: 624.3 to 833.4 px, where it was 726.0 to 935.1; IN-3: 704.1 to 778.2 px). With a 34 px home-bar inset the sheet rests at 598.2 px where it rests at 632.2 without, and the "Channel 1" row reads at about 782 to 800 px, above the safe line at 810. STATED by the phone builder.
- Labels (`e157876`). A selected label whose site turns away leaves in 150 ms; 779 tests passed in three runs. STATED by the label builder. A real drag from a spot and a throw from a spot on the joined branch are ordered, back by 7:55 PM.
- Slow machines (`20dceee`): pushed and released, not yet joined. A step down in quality now needs two slow windows in a row, and the first step came at 7 to 13 s where it came at 17 to 45 s; 648 tests passed in three runs. STATED by the scene builder. UNKNOWN: that a fast machine takes no step.
- Smaller repairs by the integrator, all STATED: the wave transport plays from the moment the screen mounts (`2a0b75a`); the case board sits in front of the labels (`761aca0`); the top line stays inside the margin from 1,024 px wide (`fd2a46e`); eyebrows and captions are weight 500 in sentence case (`eb61357`); "Demo data" carries a notice marker the measuring tool can read (`d487545`).

## The case cards that brighten

- The fault. On screen IN-3 the case cards changed brightness on every real redraw of the page: about 212,000 px changed at wide, about 133,000 at medium, 41,894 at phone, 0 at tablet. MEASURED by the reviewer in the kit's browser (Chromium 156) at `f8e9f63`.
- The cause inside the browser is UNKNOWN.
- My first cure failed. I ordered a solid base under the fill; the reviewer's trial still changed 176,061 px, so a different form was built.
- The cure that is built (`3deced4`, the reviewer's form C). The card keeps its own border and has no fill of its own; the same see-through fill sits on a layer of its own behind the text. The rail beside the cards is untouched. MEASURED by the reviewer at `36160e1`: 0 px changed on every series at 1920x1080, 1280x800, 390x844 and 834x1194, by pointer and by the Tab key; the rail on IN-2 also 0.
- The price. The card's hairline border reads 67,64,57 where the uncured card read 75,71,64, and 5,849 of 89,244 px differ by more than 4 steps, at the edges of letters. MEASURED by the reviewer. The integrator read 70,67,58 for the same border on software drawing.
- A variant that puts the border on the layer too brought the fault back (212,038 px). MEASURED by the reviewer. I refused it.
- UNKNOWN: a real graphics card, other browsers, and whether the early film's Cases frames show the fault.

## The measuring tool and the gate

- The gate branch is at `ba5a997`. MEASURED by me. New in it: the gate holds before the layout judge when the disk has under 783,117,274 bytes free, twice the 391,558,637 bytes one full pass wrote; the reading is taken just before the judge runs. Its own tests: 145 passed in three runs, and 200 of 200 repeats. STATED by the gate author. The gate has still not been run whole.
- The reviewer attacked the previous gate push (`6caaa58`). MEASURED by the reviewer: three of six forged ledgers are now refused. Still accepted: three ledgers that use math marks; seven look-alike headings, three of which gave a wrong VERIFIED on a toy; one exclude line in the test settings, which gave a wrong pass; and a summary reading "3 passed (3)".
- Repairs ordered (the gate author's Job 6, back by 8:05 PM). The judged list is found by position, not spelling: it must be the first table in the ledger, and the gate prints its hash, bytes and rows. The gate records the least number of tests that must run, pins the test settings and the test script, and holds on any word it does not know on the summary line.
- The Phase 1 gate at `36160e1`: exit 1, "HOLD: screen sweep: Visitor workload changed; measure every moving frame before any different mount". MEASURED by the gate author. This is the gate doing its job: the visitor's workload has changed since its readings were taken. Phase 1's instruments and receipts stay untouched.
- The screens probe can tap a link that is still moving. Ruled: wait until the link's box is the same within 0.1 px over two pictures, for at most 5 s, then tap its centre; if it never settles the row reads "unproven", a third state, and the sweep does not pass. The phone builder builds it next.
- The layout judge at medium size on an earlier head (`5f8f38c`): 25 passed, 13 unproven, 0 failed; 247 surfaces and 1,668 text nodes carry no marker yet. STATED by its author. Its next full pass is on the joined branch.
- Tall windows. The floor for text size is tied to the window's height, and on windows taller than 16:9 the layout runs over: 51.9 px at 1280x1024, 58.6 px at 1315x1080, 210.2 px at 1024x1366. STATED by the integrator. The cure is ordered; the integrator is first counting the 38 screens at 1920x1080, 1280x800 and 1024x768.

## Design calls I made, which you can overrule

1. The duller card border above is accepted as built, and looked at again at the look sample.
2. The coast is accepted as built. The speed above a small floor halves every 200 ms, so it reaches zero at exactly 900 ms and is never more than 4.4% of the starting speed below plain halving. The kit's wording for the coast is to be corrected to match; that is owed by me. The heart turns all the way round, with no limit.
3. "Demo data" is a notice. The pointer light, approved to build, never dims the notice, the top line or the bottom line. The pointer's shape is not assigned yet.
4. On phones, content stays above the safe line, and every sheet screen uses the same lift.
5. Labels are drawn only at true sites on the heart, and only while the site faces the viewer. Three findings in the demo case have no true site on this model and get no label on the heart: the thinnest wall (the case says 2.1 mm; the model's own thinnest place is 5.571 mm), the artery nearest the planned lines (the case says 11 mm; on the model the lines pass 0.075 mm from an artery), and the nerve (the model has none). MEASURED by the surveyor.
6. The scar is not moved and the opening view is not turned in Phase 2. The cost: today 0 of the 5 speed sites face the opening view at any moment of the beat, so the heart opens with no speed label showing. MEASURED by the surveyor. See "Still open with you".
7. The gate must find the judged list as the first table in the ledger. I move that section in the next status commit.

## Disclosures

- The status tick for this report was 37 minutes late (6:59:54 PM). The clock did not bill the 66 minutes 55 seconds before it, because the kit bills no gap over 30 minutes; the gap is MEASURED by me from the clock's log. Phase 2's build time is therefore about 1.1 hours more than the clock reads (ESTIMATE).
- Tick 160 was made at 7:29:21 PM, 29 minutes 27 seconds after tick 159: 33 seconds short of the half hour. The evidence had changed, so no status was repeated.
- Some of my mails to agents were stamped 7:33 PM, about 3 minutes ahead of the machine's clock.
- My 99,024 px figure for the card fault was not reproduced by the reviewer. Its figures stand.
- The reviewer corrected one label of its own: its list of the film's 42 paths was read at `8488f6e` and holds at `48b6aa5` by reasoning, not by a second reading. Five more film files sit outside that list. It also reported two slips of its own, a phone reading taken while the cards were below the screen, which it ran again, and one about the ledgers n03, n04 and n06. The figures in this report are the corrected ones. It lost its copy of my rulings 5a to 5d.
- The integrator sent one mail at the wrong time, overwrote one probe.json, and changed two strings in the phone builder's test on my order.
- The phone builder merged the working branch on its own machine before I had released one commit in it. Nothing was pushed, and I then released it.
- Rulings 7 and 17 for the judge still have no kit sentence behind them; the wording is owed by me.

## Where the build stands

| Phase | Work | You receive | State |
|---|---|---|---|
| 0 | Prove the ground: tools, clock, recorder, hosting | Both approved pictures, a test still, a full-size still, the render-time estimate | Done |
| 1 | The heart test, every screen and the film as a rough cut | The first live heart beside the approved one, for your 1-to-10 | In progress |
| 2 | The whole product working end to end on stand-ins | Pictures of every screen at four sizes and the gate's reading | Active. ESTIMATE to close December 6–7 |
| 3 | The look sample | The key screen beside both approved pictures, with a clip; the 36-hour quality clock starts | Pending |
| 4 | The remaining units | Each part's pictures as it lands, the silent film, the loop | Pending |
| 5 | One whole product, then the freeze | A preview of the film on your track | Pending |
| 6 | Quality finish, the review stop, the 4K render, delivery | The one review before the final, then the final files | Pending |

Finish: ESTIMATE December 11–18. Not priced in: the layer switches, the label sites, the gate's Job 6, the probe's wait and the tall-window count.

## Still open with you

- Item 7, above.
- Where the demo scar sits. Three ways: (1) move the synthetic scar about 110 degrees round the heart's long axis, so all five speed sites face on arrival, one of them edge-on, one weak, and all within 71 px of the heart's right edge; (2) open on a view turned about 120 degrees instead; (3) leave both, and let selecting a finding turn the heart to it. My lean is (1). It is decided on the final heart at the look sample; no answer is needed now. MEASURED by the surveyor: moving the scar changes one file the film does not read, plus recomputed figures and tests.
- The heart's 1-to-10, the music track, the With Prompt text, the public preview link, Vercel, and the optional MacBook check.

## Clock and spend

- Quality clock: 0.00 h used of 36.00 h, paused; it starts at the look sample. MEASURED by me, 7:29 PM.
- Build hours by the clock: Phase 0 0.30, Phase 1 36.46, Phase 2 15.64. MEASURED by me, 7:29 PM, with the under-count above.
- Renders: none. ElevenLabs credits: 0.
- Both approved pictures match their recorded hashes. MEASURED by me, 7:30 PM.

## Links

- [Working branch, joined](https://github.com/BrandonChurch93/Cardiac-Platform/commit/3acd36400590ba7ab12ffa8add5efe64f55925cb)
- [The card cure](https://github.com/BrandonChurch93/Cardiac-Platform/commit/3deced4c1352)
- [The Wave repair](https://github.com/BrandonChurch93/Cardiac-Platform/commit/80c70464ea22)
- [Throw and coast](https://github.com/BrandonChurch93/Cardiac-Platform/commit/14765b69e34ab51dd54e2eb1cd731c28ea2f7901)
- [Slow-machine repair](https://github.com/BrandonChurch93/Cardiac-Platform/commit/20dceeed27b2b2dbd97e11279b2cb960ae6297f1)
- [Phone beat line](https://github.com/BrandonChurch93/Cardiac-Platform/commit/3f125a738f38c4638cd65a78372832eda2a5e8f4)
- [Labels](https://github.com/BrandonChurch93/Cardiac-Platform/commit/e1578763b0a719dd634924757cba870a34c1306e)
- [Gate push](https://github.com/BrandonChurch93/Cardiac-Platform/commit/ba5a997d0e2a2f4d487671e2e5cdd92f75d742c9)
- [Status 158 on main](https://github.com/BrandonChurch93/Cardiac-Platform/commit/3188c590aaee6354b20ddcdee6ca9e14c202c5a3)
