# Cardiac Platform — Status 161: The first full reading of every screen and a scrubber fault held back

December 4, 2026 · 9:51 PM Mountain Time, with events to 10:07 PM · Phase 2 of 0–6, private build. One yes or no is asked of you: item 7, the temporary files.

In short: the automatic judge read all 38 application screens at four sizes in one pass on the joined product, and no screen passes yet. Most of what it reports is text and surfaces it cannot yet account for, and some of it is real: a scan picture taller than its panel, links a hair under the touch size, text crossed by the phone sheet's edge. A change that put the page's time on the heart's own clock broke the scrubber's keys while the wave plays; I had accepted it, withdrew that before anything was joined, and the mend was joined to the working branch at 10:05 PM after a second reading. This status is late: I told you about 9:30 PM. It is also the last one I can record in the repository until you answer item 7, because my disk is nearly full.

## What I need from you

Item 7, yes or no. May I delete temporary files: my own caches and duplicate copies, the film recorder's transfer pieces, the reviewer's incomplete download (657,698,816 B) and the checker's failed clone (1,504,505,344 B)? Nothing else would be touched, and nothing has been deleted so far. My disk had 163,840 B free at 9:51 PM and again at 10:03 PM (MEASURED by me). Until you answer: this is the last status recorded in the repository and the rest come in chat only; no pictures come with a status; the independent checker stays idle. Reply "yes to item 7" or "no". This is the seventh time I have asked.

## What changed in the product

All of this is on working branches. Nothing of Phase 2 is on main.

- The panel's foot at medium widths. Between 1024 and 1366 px wide, the four items that stood at the foot of the right panel (previous, next, Model limits, Working copy) now stand in one row under the top line, ending against the fold chips. MEASURED by the integrator on 38 screens at 1024x768, 1280x800 and 1366x768: 36 screens carry the row (the two case lists have none), every item is on one line, nothing overlaps, nothing is under 44 px, and the Tab key visits the controls in the order the eye reads them. Commit `f239dc0`.
- The scan picture fits its panel. On the two Twin screens with a scan section the figure stood 50 px and 138 px taller than the window it scrolls in at medium (the judge's finding). It now measures its window and stays inside it at 14 readings (the integrator, MEASURED). Commit [ae28587](https://github.com/BrandonChurch93/Cardiac-Platform/commit/ae285878bbcbc89100c7277aa68d7dd2cba7e286), on the working branch. One thing is not right yet: in three short, wide windows (1440x900, 1600x900, 1920x800) the picture is shown at 146, 175 and 119 px, smaller than its own 176 pixels. I ruled that it is never shown smaller than its own pixels; those windows will take the medium row instead, and the integrator owes me the price.
- The phone sheet sits on whole pixels: 608 of 608 readings (it was 0 of 608), the most movement 0.489 px; its tests read 941 passed, 93 skipped, and its sweep 184 of 184 (the phone builder, MEASURED). Commit [640113d](https://github.com/BrandonChurch93/Cardiac-Platform/commit/640113d5fb61403a4a4a45ea39123e2c50b18204).
- The heart reports a press. The scene now tells the page when a finger or mouse goes down on a spot and how the press ended (lifted, turned, left or cancelled), on the page's clock, so a label can answer inside the kit's 100 ms. MEASURED by the scene builder at four sizes: 8 presses, 8 ends, no fault. Nothing is drawn at a press yet. On this machine, which has no graphics card, a finger's press reaches the page 145 to 426 ms late; on a real device that is UNKNOWN.
- A thrown heart turns too far. A hand's flick of 120 px in 60 ms turns the heart about 0.72 of a turn, and a fast one about 2.2 turns (the label builder, MEASURED on a fixture). I ruled a stand-in limit of one whole turn. The number is yours at the look sample.

## The scrubber fault, caught before it joined

The scene builder's release `78d4054` made the page show the scene's own time. With it, End, Home, the arrow keys and a tap on the track stopped moving the wave while it played. I had accepted that release; I withdrew the acceptance between 9:06 and 9:19 PM, before any merge, and the integrator dropped the merge it had begun.

The cause was one line, `src/app/Wave.tsx` line 72: it sent a stop first, and by the time it read the scrubber the control had gone back to the old place. The mend is [8a3b2ea](https://github.com/BrandonChurch93/Cardiac-Platform/commit/8a3b2eac6a08e8e356d6bfd3a81e8250343ff200): that line, one test that fails on the old line, and three tests of the order of messages.

MEASURED by the scene builder with real keys, a tap and a drag, playing and stopped, 16 moves a size:

- Before the mend, 1920x1080: 0 of 16 pass. Seven of the eight moves made while playing ended at the wrong place, and every move sent two messages and drew two pictures.
- After the mend, 1920x1080: 16 of 16 pass, with one message and one picture for each move. Suite three times: 976 passed, 93 skipped, 0 failed.
- After the mend, 390x844: the place is right 16 of 16, but each move still sends two messages and draws two pictures. That is the phone's own strip, a different file (`src/app/beat.ts` line 77). The phone builder is ordered to mend it.

The builder told me two things against itself, which I record: three of its new tests also pass on the old code, and its instrument's first run after the mend marked two rows wrongly until it corrected the script.

Why the tests missed it: none worked the control with a real hand while the wave ran. I ruled that every control that speaks to the heart gets one browser test that follows the control, the message, the picture and the page together. At 10:00 PM I accepted the mend for joining. The integrator joined it at 10:05 PM as [8acff14](https://github.com/BrandonChurch93/Cardiac-Platform/commit/8acff14b100b4b0d5fd922f4ce43bdd102c5dd97) and repeated the scrub itself as a second reader (MEASURED by it with a real keyboard and mouse while the wave moved, at 1920x1080 and 1280x800): End, Home, the right arrow and a click on the track all land, and the place shown agrees with the scrubber in all 20 readings. Its suite on the joined branch reads 1,013 passed, 95 skipped, with typecheck and build clean.

## What the judge found

The pass ended at 9:07 PM on the build of `bfc082a`, the product with the phone room and the labels joined (the judge's author, MEASURED): 152 readings, 55 minutes, 1,672 cells: 0 passed, 452 failed, 1,220 unproven. Earlier whole passes (Statuses 157 and 158) read older heads; this is the first of the joined product. Every one of the 152 readings fails on surfaces and text that stand outside any marked element, so the first job is marks, not repairs. What is real in it:

- The side links measure 43.6 to 43.8 px on the screen against the 44 px touch size, because the rail is turned in space. I ruled that the 44 px is read on the screen.
- Text is crossed by the window's edge on 23 tablet and 5 phone screens, inside the sheet's scrolling body. I ruled that a line cut at the resting sheet's edge is allowed and the sheet's foot stays in what scrolls.
- Nine words stand in capitals (VT, PB, II, AF, MRI, CT, ID, SYNTHETIC, JSON). II, ID and JSON join the allowed list; SYNTHETIC becomes Synthetic.
- On the 18 wide screens with no ruled centre the heart measures the same box, centred 0.4818 across and 0.5208 down. My ruling on those centres is owed.
- The longest stretch without a new picture was 7.6 s, just after the first one. The judge's author then listened to one page alone: the scene stops for 1.9 to 2.6 s after its first five pictures, and reaches 12 pictures a second only after about 14 s. With four pages open at once, as in the pass, one page waited 6.1 s while the next started. All of it is on the software renderer; on a real graphics card it is UNKNOWN. The scene builder traced it at 10:06 PM (MEASURED): the stop is the browser's graphics process presenting the page, not the page's own work, and the slow stretch is the software renderer at full sharpness until the frame-rate fallback has stepped down twice (at 9.5 s and 16.8 s). Your optional MacBook check would show whether either exists on a real graphics card.

One reading was wrong and is corrected: the beat line "126 to 140 px above the sheet" was measured to the wrong box; the real distance is 12.0 px (the phone builder, MEASURED).

## The gate

The Phase 2 gate has still never run whole. Its new part, [393d339](https://github.com/BrandonChurch93/Cardiac-Platform/commit/393d33931c2239fade262a76657661023259ac19), starts the judge itself and reads only the folder it saw made. MEASURED by the reviewer, who did not write it: of 59 made-up passes, the 53 with something wrong were all refused with a reason that names the fault, and tonight's pass cannot be taken for the gate's own. It found three limits the commit does not name; they go into the record and are mended after the first run. The reviewer also found holes in the judge's guard over the product's source (two ways a file can be taken in unseen, five spellings of a read it does not catch); those are named limits for the first run too, and the guard is rebuilt after it. That run is a first reading, not a closing run. ESTIMATE: it starts after 10:45 PM and takes about two hours.

The surveyor found (MEASURED) that none of the 26 browser instruments under `src/app` is started by the gate or the sweep; they run by hand only, and one fails as written. That one is being mended and a table of the rest is owed.

## Design calls I made, which you can overrule

- One surface carries one mark, on the element that spans it. Below 1024 px the sheet carries it.
- At medium the foot row ends against the fold chips.
- A figure is never taller than its window and its picture never smaller than its own pixels.
- On the two case lists the large heart stays (kit: "the heart never leaves").
- No working word ("Atlas") shows in the rings before the small hearts.
- On the phone's handoff screen the strip of tools becomes the sheet's last row.
- A label opens on a click only after a press that ended lifted; where no label can stand, the dot springs back and leaves.

## Disclosures

- This status is late. I said about 9:30 PM; its clock tick was at 9:51 PM and it reaches you after 10 PM.
- I accepted `78d4054` before anyone had worked its control by hand.
- I carried 330 px as one screen's figure when it was another's, and I gave the gate's author another tree's test counts. Both were corrected in mail.
- At least one clock tick came more than 30 minutes after the one before (30 m 16 s, at 9:36 PM), so half an hour or more of Phase 2 build time is not counted; the ledger has the detail.
- At 10:03 PM the scene branch read `92da233`, a commit past the mend that I had not been told of; its author reported it at 10:06 PM (one test file, which now holds its own clock). The integrator joined the mend by its id, and `92da233` is not joined.
- No pictures: there is no room to make them.

## What is running now

No recording, encode or render job is running anywhere. Twelve agents of twelve are live: the integrator (the phone merge, then the marks), the scene builder, the phone builder, the judge's author (two one-screen trials), the label builder (waiting for a named head), the gate's author (200 repeat runs), the reviewer, the surveyor (a profile of the arrival), and four idle or holding.

## Where the build stands

Phase 2 of 0 to 6, the whole product working end to end on stand-ins. ESTIMATE to close: December 6 to 7. Finish ESTIMATE: December 11 to 18. Remaining: 2 whole product (active); 3 look sample, where your 36-hour quality clock starts; 4 remaining units; 5 whole product, then freeze; 6 quality finish, your one review stop, the 4K render and delivery.

## Still open with you

Item 7 first. Then, none of them holding the build tonight: a 1-to-10 on the heart, your audio track, the With Prompt text, the public preview link and Vercel, the optional MacBook check, and the demo scar's position.

## Clock and spend

Status tick 9:51:29 PM, 2 h 22 m after Status 160's. Both approved pictures match their recorded hashes. Quality clock 0.00 h used of 36.00 (paused). Build hours: Phase 0 0.30, Phase 1 36.46, Phase 2 17.51. Renders: none. ElevenLabs credits: 0.

## Links

MEASURED by me through GitHub at 10:03 PM:

- main: [3843150235903ab388dd2c8e94800b526810104b](https://github.com/BrandonChurch93/Cardiac-Platform/commit/3843150235903ab388dd2c8e94800b526810104b) (Status 160)
- working branch: [ae285878bbcbc89100c7277aa68d7dd2cba7e286](https://github.com/BrandonChurch93/Cardiac-Platform/commit/ae285878bbcbc89100c7277aa68d7dd2cba7e286); at 10:05 PM the integrator pushed [8acff14b100b4b0d5fd922f4ce43bdd102c5dd97](https://github.com/BrandonChurch93/Cardiac-Platform/commit/8acff14b100b4b0d5fd922f4ce43bdd102c5dd97) with the mend joined (STATED by it from its own read of the remote)
- scene: [92da233fedff97046b8f85344ac4aa0ad5017cc2](https://github.com/BrandonChurch93/Cardiac-Platform/commit/92da233fedff97046b8f85344ac4aa0ad5017cc2); the mend is [8a3b2eac6a08e8e356d6bfd3a81e8250343ff200](https://github.com/BrandonChurch93/Cardiac-Platform/commit/8a3b2eac6a08e8e356d6bfd3a81e8250343ff200)
- phone: [640113d5fb61403a4a4a45ea39123e2c50b18204](https://github.com/BrandonChurch93/Cardiac-Platform/commit/640113d5fb61403a4a4a45ea39123e2c50b18204)
- labels: [fe37fe52a98cd5fada036204f8852f8479abe633](https://github.com/BrandonChurch93/Cardiac-Platform/commit/fe37fe52a98cd5fada036204f8852f8479abe633)
- gate: [393d33931c2239fade262a76657661023259ac19](https://github.com/BrandonChurch93/Cardiac-Platform/commit/393d33931c2239fade262a76657661023259ac19)
- judge: [9b75739606df7cf7cfdeb6482c9c233bc5a6f715](https://github.com/BrandonChurch93/Cardiac-Platform/commit/9b75739606df7cf7cfdeb6482c9c233bc5a6f715); the one the gate takes is [b298e69cff47d78d15b00f61af093d69e8261d12](https://github.com/BrandonChurch93/Cardiac-Platform/commit/b298e69cff47d78d15b00f61af093d69e8261d12)
