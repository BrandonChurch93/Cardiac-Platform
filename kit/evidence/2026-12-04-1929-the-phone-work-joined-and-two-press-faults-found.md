# Cardiac Platform — Status 160: The phone work joined and two press faults found

December 4, 2026 · 7:29 PM Mountain Time, with events to 8:08 PM · Phase 2 of 0–6, private build. One yes or no is asked of you: item 7, the temporary files.

In short: the working branch now holds the phone lists and the newest label work together with the scene work, and it passes its tests. Turning the heart by dragging from a marked spot, and throwing it so that it coasts to a stop, were shown working in a browser. That same test found two faults in how presses are read, and both repairs are ordered. A light that follows the pointer across the heart is built on its own branch and is not joined yet. The gate's repair was pushed, its reviewer found one more way to pass it wrongly, and that is ordered closed. The first full reading of every screen by the measuring tool is ordered for tonight. Nothing was rendered, no audio credit was spent, and nothing has been deleted on any machine.

Labels: MEASURED names who measured. STATED is an agent's report I have not repeated. ESTIMATE is a forecast. UNKNOWN is not known.

## What I need from you

1. Item 7, yes or no (asked 1:46 PM, about 7:11 PM and 7:47 PM). May these temporary files be removed: (a) my caches and hash-identical duplicates, (b) the recorder's transfer pieces, (c) the reviewer's incomplete download, 657,698,816 bytes, (d) the checker's failed clone, 1,504,505,344 bytes, and its duplicates. My machine has 212,992 bytes free (MEASURED by me, 8:07 PM) and cannot receive a picture file, which is why this status carries no picture. "Yes to item 7" is enough.

## What changed in the product

- The working branch (not main) is at `bfc082a`. MEASURED by me on GitHub at 8:07 PM: it joins the phone merge `877a5db` and the label work `f3fd31e`. Its tests, STATED by the integrator on the joined tree: "110 passed (110)" files and "844 passed | 93 skipped (937)" tests, with the typecheck and the build clean.
- Phone (STATED by the phone builder, commit `19290d5`): the lists in the phone rooms, the safe inset at the screen edges, and the notice box. Its five browser checks report no failures on the builder's machine, and again on the integrator's machine at `877a5db`. It reports 13 cases read with no failure.
- Desktop (STATED by the integrator, commit `2365cbf`): one rule now sets the smallest text size for the whole top line on 16:9 screens. The fourth Findings screen reads 0 px over its margin at 1280 by 1024, 1315 by 1080 and 1024 by 1366.
- Heart controls (STATED by the label builder, commit `0aac3e3`, software browser): a drag that starts on a marked spot turns the heart once it passes 6 px with a mouse or 12 px with a finger, and the heart picture changed in all four test drags. A thrown heart keeps turning after release and has stopped by 1.4 to 1.8 seconds. Whether the coast lasts the designed 900 ms is UNKNOWN in a software browser.

## Two press faults, both ordered fixed

The same browser test found these (STATED by the label builder; the code is the scene builder's, in `src/core/spot-press.ts`):

- A tap on another control is lost if it comes within about half a second after a finger turn of the heart.
- A flick made in a single move neither turns nor throws the heart.

A third finding, a tap highlight that stayed lit, is already fixed. I ordered the lost tap first, with tests, then the flick. The scene builder returns at 8:45 PM.

## A light that follows the pointer

Built on its own branch at `ae5da9e`, not joined (STATED by the scene builder): moving the pointer over the heart lights the tissue beneath it like a small lamp, and the picture returns bit for bit when the pointer leaves. The glass panels are marked as lit or dimmed as the pointer moves, read at 1920 wide only. A finger tap gives no light. Not built yet: the rim around a heart region. It has no automated test of its wiring, so I have not released it. It joins after the two press fixes and that test.

## The measuring tool and the gate

- Measuring tool (the judge), commit `24dbdff` (head MEASURED by me; the rest STATED by its author): a test that failed now and then is cured, 40 of 40 runs, and the text-caret check reads 10 of 10. Its own test pass now takes 417 seconds where it took about 200, so the earlier figures for a full reading (1,347.8 seconds, 391,558,637 bytes) are too low. New figures come from the real run.
- The first full reading of every screen is ordered on `bfc082a`. It starts when the judge's running checks end, about 8:20 PM. How long it takes is UNKNOWN until its author sends an estimate.
- The phone probe now waits until a rising sheet has stopped (two readings within 0.1 px) before it taps. Before, its tap on Model limits missed at 390 by 844; now the sheet opens (STATED by the phone builder, not pushed yet). A screen the probe cannot prove is marked "unproven" and no longer counts as passed.
- Gate, commit `6f84442` (head MEASURED by me; the rest STATED by its author): the repair I ordered is pushed. Its own tests read "151 passed (151)" three times, and 200 of 200 repeat runs agree. The whole suite on the gate branch has one failing test, the known stale reference in `src/film/case-state.test.ts`.
- The gate's reviewer rechecked it at 7:59 PM: the repair holds against every earlier case and 23 new ones. One new finding: the gate did not watch three setup files that the build configuration loads, and changing one gave a wrong pass. Ordered: the gate works out for itself every local file the configuration loads, and stops if any is unwatched or changed.
- The gate refused our real progress file because the judged list sat below a table. This status moves that list above the first table, unchanged byte for byte. The gate author and the reviewer each read the moved layout as accepted (STATED by both).

## Design calls I made, which you can overrule

1. One full reading tonight, on the branch with the labels in it, rather than a reading now and another after.
2. The pointer light waits for the press fixes and a wiring test before it joins.
3. Two-finger zoom in the application is owed, because the kit says "one finger turns the heart, two fingers zoom". It is next after the press fixes unless it is already on the scene builder's list.
4. One frame must not show a time on the Wave screen and a heart from a different instant. Today the number can run ahead of the heart by one drawn frame (STATED by the scene builder). Ordered fixed: the page shows the time the heart was drawn with.
5. The gate counts a screen as passed only when its state is exactly "clear". A row marked "unproven", or a row with that field missing, is not passed.
6. The gate's smallest allowed test count rises to the count on the commit it reads, and only when two agents read the same count.
7. An extra hook on the glass panels, so that the pointer glow sits on the glass edge and not about 22 px inside it, is accepted. It changes no look by itself.

## Disclosures

- Status 159 went out 17 minutes late and this one about 25 minutes late. The cause both times was answering agents before writing to you.
- My record lost the wording of three items: two rulings for the judge (numbered 7 and 17) and one scene item (B3). I voided all three rather than guess. The judge's author will restate the first two from its code.
- A Phase 1 check tool is tied to older versions of two tool files (`screens.mjs` and `phone-fold.mjs`) that Phase 2 work has changed or is about to change. It will refuse until I rule on it. The Phase 2 gate reads no Phase 1 file (STATED by the gate author), so nothing waits on this today.
- Text at its smallest allowed size: 948 of 1,700 pieces of text at 1920 by 1080 (STATED by the integrator). The top line's smallest text is 10.91 px at 1280 by 800, and the existing text-size test does not see that rule. Both are for the look sample to judge.
- On a phone the page does not yet ask the browser to draw under the notch (STATED by the phone builder). That choice is mine and still owed.
- The integrator set its unfinished layout work aside to do the two merges. Nothing was reset or removed.
- Every browser result above comes from software rendering on an agent's machine. None is a reading on a real graphics card.

## What is running now

- Integrator: two more phone checks at `bfc082a`, then the layout work that lands the heart canvas on whole pixels.
- Scene builder: the two press fixes, then the Wave time fix. Returns 8:45 PM.
- Label builder: a spot looks pressed from the first frame of the press. Returns 8:35 PM.
- Phone builder: the probe's "unproven" state. Returns 8:25 PM.
- Judge's author: finishing single checks, then the full reading.
- Gate author: the unproven-row reading, the setup-file rule and the record of time and disk. Returns 8:40 PM.
- Reviewer: one count of the test suite on `bfc082a`.
- Five other agents are idle or standing by. Twelve of twelve are alive.

## Where the build stands

- Phase 1 (Subject): the heart test is still in progress. You receive the live heart to score 1 to 10.
- Phase 2 (Whole product on stand-ins): active. ESTIMATE close December 6 to 7. You receive pictures of every screen at four sizes and the gate's reading.
- Phase 3 (Look sample): not started. The 36-hour quality clock starts here.
- Phase 4 (Remaining units), Phase 5 (Whole product, then freeze) and Phase 6 (Quality finish, your one review, 4K render, delivery): not started.
- Finish: ESTIMATE December 11 to 18.

## Still open with you

- Item 7 above.
- Later, none blocking today: the heart's 1 to 10 score, the music track, the With Prompt text, a public preview link, Vercel, the optional MacBook check, and the demo scar position at the look sample.

## Clock and spend

- Build hours (MEASURED by the clock tool, 8:07 PM): Phase 0 0.30, Phase 1 36.46, Phase 2 16.28. About 1.1 hours of Phase 2 were not counted earlier today (ESTIMATE).
- Quality clock: 0.00 of 36.00 hours used, paused. 18.00 hours remain before the build freeze.
- Renders: none. ElevenLabs credits: 0.
- Both approved pictures still match their recorded hashes (MEASURED by me, 8:08 PM).

## Links

- [Working branch head](https://github.com/BrandonChurch93/Cardiac-Platform/commit/bfc082adcd4e76f67b378ab036f76461e7aea675)
- [Phone merge](https://github.com/BrandonChurch93/Cardiac-Platform/commit/877a5dbd379570f985449cc396dea6af0afcda83)
- [Phone work](https://github.com/BrandonChurch93/Cardiac-Platform/commit/19290d50710d8bc976afc2fe0653edab8687c121)
- [Labels](https://github.com/BrandonChurch93/Cardiac-Platform/commit/f3fd31e21fcdbd3536cdab0bdbf84c4e29e0c7b3)
- [Desktop text rule and scene merge](https://github.com/BrandonChurch93/Cardiac-Platform/commit/2365cbf7458592fcfe07b981efbfc266dadf6dda)
- [Pointer light, not joined](https://github.com/BrandonChurch93/Cardiac-Platform/commit/ae5da9e99eeacc5fca9b49b46a6fc7daf2f7f7d8)
- [Judge](https://github.com/BrandonChurch93/Cardiac-Platform/commit/24dbdffd8884b6d2aaceddb62a6e4a3a826440b1)
- [Gate](https://github.com/BrandonChurch93/Cardiac-Platform/commit/6f844426ff8fa53d350415eeb0715d9130aa7725)
- [Status 159 on main](https://github.com/BrandonChurch93/Cardiac-Platform/commit/925cf356dd44f4919c7b5a95a52e2cfe92c88f91)
