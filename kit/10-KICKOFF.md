# 10 · Kickoff

For Brandon. The Builder does not act on this file.

On Dec 1, 2026 you approved the idea, picked the two target pictures (the real-tissue heart from Round 4 and the key screen from Round 5) and answered the seven calls with "Yes to all seven." at 10:27 PM MT. The build makes the Cardiac Platform application and its one long site, live in a browser, then a showcase film on your track with its review page and portfolio files. It stops for you once: the whole film in low resolution on your track, before anything is rendered in 4K.

You do not need to paste anything to start. The manager sends the opener below for you, on your words of Dec 1, 2026, 10:10 PM MT: "Once the plan is made, you can prompt the cardiac platform chat and tell it to get started."

## Before you start

1. Check that GitHub is connected in Computer. Nothing else is needed to start.
2. Attach: nothing. Your track comes later; the build starts without it.

## Start the build

Paste this (the `BUILD MODE` opener from `kit/shared/openers.md`).

```
BUILD MODE
Project: Cardiac Platform
Mode: Multi-agent
Repo: https://github.com/BrandonChurch93/Cardiac-Platform (branch main)
Kit path: AGENTS.md and kit/
Final resolution: 4K only
Render host: Cloud
Music file: None
ElevenLabs budget: 0 (no calls)
Quality clock: 36 hours
Review stops: One. The whole film in low resolution on Brandon's track, before the 4K render
Notes: Read AGENTS.md, then kit/00-README.md, then the kit in its order.
```

Where each line comes from:

- Final resolution, ElevenLabs budget, quality clock and the review stop: your "Yes to all seven." of Dec 1, 2026, 10:27 PM MT, items 3, 5, 4 and 6.
- Render host: the manager's pick, because the cloud asks nothing of you. If the 4K render turns out too slow there, the Builder shows you both routes with their hours and asks.
- Music file: none yet. Dec 1, 2026, 10:10 PM MT: "I do want to provide an audio track with this one. For the showcase, but I’m gonna provide that at a later time."

When the manager sends it, your words and the link to the manager's chat are added under Notes, so the Builder can see the start came from you.

## What you will see, in order

1. A first status with your approved pictures attached.
2. The heart test. The first live heart beside your approved heart, a short clip, and a page to open on your MacBook Pro that shows how fast it runs. You are asked for a number from 1 to 10 and for the short code the page gives. The build keeps going while you look.
3. All 38 screens as plain stand-ins you can click through, and a rough cut of the film made from the drawings.
4. The whole product working end to end on stand-ins, at a preview address.
5. The look sample: the finished heart on the key screen, beside your two pictures, with a clip.
6. Each part of the application as it is finished, then the site, then the silent film and the portfolio loop.
7. The whole product live, and a low-resolution preview of the film on your track.
8. The review stop: the whole film on your track in low resolution, with a full-size 4K still from every shot.
9. `BUILD COMPLETE`, with every delivered file listed.

## Steering while it runs

- Write in this chat in plain words; the Builder applies it and carries on.
- For anything bigger, or to differ from an approved picture on purpose, ask the Cardiac platform manager, who wrote this plan, for an addendum.
- When you say the work looks good, the picture is final (`kit/shared/HOUSE-RULES.md`, rule 3c).

## The review stop

It shows the whole film, cut on your track, at low resolution, plus one full-size 4K still from every shot so you can judge detail. Check the opening, whether the cuts land on the music, whether the heart holds up close, and whether the story of the one case is clear with the sound off. Nothing is rendered in 4K until you say it is right. For changes, as often as you like:

```
BUILD MODE
Project: Cardiac Platform
Review notes.
Pull https://github.com/BrandonChurch93/Cardiac-Platform and continue from kit/PROGRESS.md.
What to change: <your notes>
```

When it is right:

```
BUILD MODE
Project: Cardiac Platform
Film approved.
Pull https://github.com/BrandonChurch93/Cardiac-Platform and continue from kit/PROGRESS.md.
Anything to change: <your notes, or Nothing>
```

Saying in your own words in the chat that the film looks good does the same.

## The limits you have

| What | Value | Config key |
| --- | --- | --- |
| Quality hours | 36 | `quality.hours` |
| Quality aim and minimum | 9 and 7 [HOUSE-RULES.md rule 3] | `quality.aim`, `quality.minimum` |
| ElevenLabs credits | 0 | `sound.elevenLabs.budget` |
| Film resolution. Dec 1, 2026, 10:27 PM MT: "Yes to all seven." Item 3 | 4K only | `formats.final.width`, `formats.final.height` |
| Review stops. Same words and date, item 6 | 1, before the 4K render | `review.stops` |
| The name on the screens. Same words and date, item 7 | Priorbeat | `brand.name` |

The build work has no hour cap [HOUSE-RULES.md rule 3].

## If you get a QUALITY CHECK

Reply `Keep working on quality` with hours (no number adds 12 [HOUSE-RULES.md rule 3]), or `Good, move on`. See `kit/shared/quality-bar.md`, rules 18 to 27.

## If a task ends early

After `BUILD COMPLETE`, send nothing. After a review or approval prompt, resend it word for word. Otherwise send:

```
BUILD MODE
Project: Cardiac Platform
Pull https://github.com/BrandonChurch93/Cardiac-Platform and continue from kit/PROGRESS.md. Read AGENTS.md and kit/addenda/ first. Same rules.
```

The manager watches the chat and sends this for you if a task ends early.

## To ask for a status at any time

```
Post a status now as kit/shared/status.md says, with the newest screenshots and preview attached. Do not stop working.
```

## After BUILD COMPLETE

- The final 4K render runs in the cloud before `BUILD COMPLETE`, so there is nothing left to render. The manager checks the delivered files and tells you it is ready for your review. The portfolio package goes to the chat that keeps the portfolio. The repo stays public until you say otherwise.
- Mac render prompt: only if the cloud render proved too slow and you chose your MacBook Pro. The two commands are then in the repo's `README.md`. (films only)
- Portfolio package: see `kit/shared/HOUSE-RULES.md`, Portfolio Live link.

## If you want more polish after it completes

```
BUILD MODE
Project: Cardiac Platform
Extension.
Pull https://github.com/BrandonChurch93/Cardiac-Platform. Run one extension as kit/shared/closing-blocks.md says.
What to change: <your notes>
```

## Things only you decide

- Your track. Dec 1, 2026, 10:10 PM MT: "I do want to provide an audio track with this one. For the showcase, but I’m gonna provide that at a later time." The film is cut to it the day it arrives. Everything else is built without it.
- The exact words typed in the prompt opening of the `With Prompt` cut. You have not been asked yet; the manager asks with the track. Until then only the `Without Prompt` cut is made.
- Connecting the repo to Vercel, a step only you can take. Until then the live address is a page published from the build chat.
- Whether the heart on the site's first section stays live or is drawn ahead of time, if the live heart misses the bar or runs too slowly on your machine. You are shown both side by side before that call.
- Whether the public review page carries a link to the live site.
- The demo case. Its patients, numbers and wording are the manager's proposal. You saw them on the drawings; you have not been asked to approve them line by line. An addendum can change them without redoing the look.
- The stage in the chat's title. Only you move it.
