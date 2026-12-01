# Cardiac Platform - Reference Brief

Written December 1, 2026, 3:43 PM MT by Web App Planner for the chat "Cardiac Platform (Planning)".

This brief is for reference pictures only. Load the `reference-derby` skill before generating. Do not build anything: no code, no 3D model, no site. Do not write the build plan or a kit. That comes later, in another step, on Brandon's word.

Read first: `planning/Cardiac Platform - Concept - Draft 1.md` in this repo, and `HOUSE-RULES.md` in BrandonChurch93/studio-workflow.

## Why these pictures exist

Brandon's words: "once we have the art style and everything fine tuned we can then generate all the different screens and views that way we're not guessing when building the actual application and we have a quality bar to measure against".

The locked pictures become the target the build is scored against. A picture that cannot be built is a bad reference, however good it looks.

## The product in short

- A planning tool for heart doctors. The doctor opens a 3D copy of one patient's heart, sees what is wrong, tries a treatment on the copy, and sees the result.
- A marketing site that is one long page. The same heart stays on screen the whole way down.
- The heart is the star of both.

## Locks

These are fixed. Treat them as locks, not suggestions.

1. A real human heart with real tissue, not a symbol and not a stylized or glass heart. Brandon's words: "I wasn't thinking like a metaphorical heart either I was thinking like actual tissue and like a real, super hyper realistic heart beating as like the hero for the marketing site".
2. The reaction to aim for. Brandon's words: "users should see this and be like oh my God I can't believe AI actually made this".
3. The feel. Brandon's words: "super premium and Modern".
4. The marketing site is "just one big long site".
5. The application has to make sense to doctors. It is a planning tool, not a monitoring dashboard. From the concept Brandon approved.
6. Clean, not gory: an isolated heart lit like a premium studio product shot. No blood, no open chest, no surgical scene, no hands, no tools. From the concept Brandon approved.
7. Everything is invented: patient names, numbers, brand names, logos. No real company, hospital or product name appears. No claim of medical approval.
8. No stock-photo people and no decorative gradient blobs.

## Heart facts every picture must respect

This is a factual check, not a taste check.

- A human heart: four chambers, with the large vessels (aorta and pulmonary trunk) rising from the top.
- Arteries run over the surface in the grooves between chambers.
- Pale yellow fat lies along those arteries and grooves and covers a good part of the surface. A heart of plain red muscle is wrong.
- A thin, wet, glistening outer skin. Uneven color. Fine fibers and small branching vessels.
- In a front view the tip points down and toward the viewer's right.
- Not a valentine shape, not a cartoon, not a plastic teaching model, not a diagram with labels.

## Buildability rule

Every picture is a target for a 3D heart that runs live in a web browser.

- One heart. Same shape, same vessels, same fat pattern in every picture once a look is locked.
- Light a real studio could produce. A plain background.
- Screens are drawn as real, usable screens at a real size, with text that can be read and spelled correctly.
- Where data shows on the heart, it sits in the tissue: an electrical wave moving through the muscle, arteries tinted by flow. Not stickers floating on top.

## Stage 1 - Quick look (run this now)

Timebox: 45 minutes from the start of generation. Deliver what exists at the deadline and say what is missing.

Fourteen pictures, one take each, generated in parallel. Each group shows the same subject in visibly different looks so Brandon can pick by code.

The heart, same pose in all six (front, turned slightly), heart only:

- H1: dark studio, black background, one soft main light.
- H2: dark studio, deep red-black background, strong edge light, faint haze.
- H3: bright clinical, pale seamless background, soft even light.
- H4: charcoal background, warm main light, cool fill.
- H5: very close, the heart fills the frame edge to edge.
- H6: wildcard. Your own distinct look, with one line on why.

The marketing site's first screen, desktop, with the heart, a headline, a small menu and one button:

- S1: dark, editorial, large serif headline. Brand name Atria.
- S2: dark, technical, fine sans type with thin data lines. Brand name Septa.
- S3: light, clinical, minimal. Brand name Myra.
- S4: wildcard, with one line on why. Pick your own invented brand name.

The application's heart workspace in the Rhythm view, desktop. The heart in the center with an electrical wave moving through the muscle, layers on the left, findings and measurements on the right, a heartbeat trace and a time scrubber along the bottom:

- A1: dark reading-room look, dense and precise.
- A2: dark, very little chrome, floating panels, the heart takes most of the screen.
- A3: light clinical look.
- A4: wildcard, with one line on why.

Size: the largest the image model offers, 16:9.

Finish Stage 1 with one delivered message: decisions first, every picture attached with its code and a one-line caption, and a contact sheet of all fourteen. Then wait for Brandon's picks. Do not start Stage 2 without them.

## Stage 2 - Narrow the look (on Brandon's picks)

Brandon may mix: the heart from one, the type from another, the screen layout from a third. Work only on what he names.

- For a pick he wants pushed further: six coded variations, A to F, with his pick as the input and the baseline shown beside them. Say what each changes and what stays fixed.
- For one named change: two strengths of only that change, side by side.

Repeat until Brandon says the look is locked, in his own words. A picture being generated or pushed is not approval. Copy each locked picture, unchanged, into `references/approved/`.

## Stage 3 - Heart anchors (after the look is locked)

One heart, in the locked look, on a plain background, with the locked front view fed in as the input for every picture:

- Front, back, left side, right side, and from above showing the vessels.
- Cut open to show the four chambers and valves.
- A close view of the surface: fat, vessels, wet skin.
- Two moments of one beat, relaxed and squeezed. In the squeeze the heart wrings like a towel and the top pulls down toward the tip, while the tip stays almost still.
- Rhythm: the electrical wave in the muscle, with a scarred area where it stalls.
- Flow: the surface arteries tinted by how well blood gets through, with one narrowing.
- Scan: grey scan slices passing through the heart.

## Stage 4 - Every screen and view (only on Brandon's word)

Feed the locked anchors into every picture.

Marketing site, desktop, one picture per section:

1. Hero.
2. From scan to twin: scan slices sweep through and the heart assembles.
3. Look inside: the heart cut open.
4. See the rhythm: the wave, with a trace drawn across the page.
5. See the flow: close on the surface arteries and a narrowing.
6. Plan it first: the application shown live in the page.
7. Facts: invented figures, labeled as invented.
8. Close: the heart at rest, one button.

Also the hero and one middle section at phone width.

Application, desktop:

- Case list.
- Heart workspace: Rhythm view, Flow view, Structure view with a slice.
- Plan, Rhythm: before and after a treatment line.
- Plan, Flow: before and after a stent.
- Report.

Finish with a contact sheet of the full set. Then stop. The build plan is written elsewhere.

## Rules for every round

- One take per picture. No judging by taste in the quick look. Retake once, and only for a failed call or a picture that breaks the heart facts.
- Check every picture against the heart facts and check all visible text for spelling. Report each failure by code. Do not hide one.
- If the image model refuses realistic organ pictures, or keeps softening them into something stylized, say so plainly and show what it gave. Do not switch to a stylized heart on your own.
- File names: `Cardiac Platform - <Round and Code> - <Width>x<Height>.png`, for example `Cardiac Platform - Round 1 H3 - 2560x1440.png`. No two files share a name.
- After each round, push every picture to `references/drafts/` and add the round to `references/BOARD.md`: each code, what it was asked to show, and Brandon's picks once he gives them. Only the lead pushes; helpers send files to the lead as attachments. Report a failed push.
- Every round ends in a delivered chat message with the files attached. Decisions needed go first. Times in Mountain Time. Label claims MEASURED, STATED or UNKNOWN. Plain words, flat lists, no emojis.
- No ElevenLabs calls. No budget has been set.
- Brandon's pick is the gate between rounds. When a round is delivered, wait for him.
- Closing phrase for every round: "Pick by code, or tell me what to change."
