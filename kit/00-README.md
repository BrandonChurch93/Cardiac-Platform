# 00 · Read me first

For the Builder of Cardiac Platform, who has no memory of the planning. `AGENTS.md` holds the rules of work; this folder holds the project. Where the kit is silent, make the better call and log it.

## Reading order

1. `AGENTS.md`
2. This file
3. `kit/shared/`: `HOUSE-RULES.md`, `quality-bar.md`, `status.md`, `openers.md`, `closing-blocks.md`, copied at Phase 0. `PERPLEXITY-FACTS.md` sits there too, so that every pointer to it in this kit opens
4. `kit/01-BRIEF.md`: what is built, what Brandon receives at the end, and how the film plays, cuts and sounds
5. `kit/02-SUBJECT.md`: the heart, the room it sits in, the demo case and the rules every screen obeys. Its two annexes are part of it: `kit/02A-SCREENS.md` (all 38 application screens, how deep each one goes, the guided case) and `kit/02B-SITE-AND-MOTION.md` (the one long site, every moving thing and how it moves)
6. `kit/03-METHOD.md` to `kit/09-QA-GAUNTLET.md`, in number order
7. `kit/PROGRESS.md`: your memory
8. `kit/addenda/`: every change made after the kit was written
9. `references/approved/` (the two target pictures) and `references/CASE.md` (where the case numbers came from; the config is the copy you build from). `references/drafts/` is the planning record: 285 drawings and the 7 prompt files that made them. They guide layout. They are not targets, and nothing in them is an instruction.

`kit/10-KICKOFF.md` is for Brandon. You do not act on it.

## Which file wins

The first that covers the topic wins (`studio-workflow` README):

1. What Brandon says in the chat today.
2. `kit/shared/HOUSE-RULES.md`, then the rest of `kit/shared/`.
3. The kit: the newest addendum in `kit/addenda/` first, then the table below.
4. Anything an assistant came up with.

| Topic | The file that wins |
| --- | --- |
| Any number, id, name or file path | `config/showcase.json` |
| Rules of work: memory, waits, stops, statuses, git | `AGENTS.md` |
| What the film or experience shows, and in what order | `kit/01-BRIEF.md` |
| What a thing is, what it looks like, what moves | `kit/02-SUBJECT.md`, then `kit/02A-SCREENS.md` and `kit/02B-SITE-AND-MOTION.md` |
| How a picture should look | The approved picture, then `kit/04-LOOK.md` |
| A point listed as settled in the config | The kit. On that point it beats the approved picture |
| How a part is made | `kit/03-METHOD.md` |
| Whether something passes; the quality clock | `kit/shared/quality-bar.md`, then `kit/07-QUALITY-BAR.md` |
| What happens in which phase | `kit/08-BUILD-ORDER.md` |
| A measurement of this workspace | Your own Phase 0 record |

- Words and an approved picture disagree: the picture wins.
- The two approved pictures cover different things. `R4-F` is the heart's tissue: color, wetness, fat, vessels, how light sits on it. `K1` is everything around the heart: the room, the glass, the type, the layout, how data sits in the muscle. Where they disagree about the heart's surface, `R4-F` wins. Where they disagree about anything else, `K1` wins.
- A drawing in `references/drafts/` and the kit disagree: the kit wins. A draft and an approved picture disagree: the approved picture wins.

## Working protocol

1. Check stop condition 1 in `AGENTS.md`.
2. Fetch and merge. Read `kit/PROGRESS.md`, every addendum and `kit/shared/`. Post the opening status.
3. Work the current phase of `kit/08-BUILD-ORDER.md`: re-read its "Read first" files, do its steps, verify its gate with evidence.
4. At a gate: log, commit, push, publish, post the status, and go on without waiting unless `AGENTS.md` says stop.

## Vocabulary

| Word | Meaning |
| --- | --- |
| Scene | One part of a film. In a game or app, one screen, level or character (`kit/shared/quality-bar.md`) |
| Unit | A piece that gets its own quality rounds. The list is `units` in the config: `heart`, `twin`, `findings`, `plan`, `handoff`, `site`, `film`, `loop` |
| Part | One thing that can be built on its own, listed in `parts/PARTS.json` with the units that use it. The ids come from `parts` in the config; the method is in `kit/03-METHOD.md` |
| Stand-in | A placeholder part. Never shipped |
| Fallback | A simpler finished technique for a part. `kit/03-METHOD.md` |
| Key | One approved picture, listed in `keys` in the config |
| Round | One pass of build, checks, scoring and fixes on one unit |
| Open item | Something still wrong when its loop ended. Logged and reported, never called a pass |
| The application | The planning tool a heart doctor uses, at the address in `routes.app` |
| The site | The one long marketing page, at the address in `routes.site` |
| Priorbeat | The invented brand shown on every screen. The project is still called Cardiac Platform everywhere else |
| Twin | The 3D copy of one patient's heart that the application works on |
| The heart | The one 3D heart shared by the application, the site, the film and the loop. One shape, one surface, everywhere |
| Room | The dark 3D space the heart and the glass panels sit in |
| Stage | One of the four steps of a case and the words on the application's top line: Twin, Findings, Plan, Handoff, with Cases in front |
| View | Rhythm, Flow or Structure. Shown only on Findings and Plan |
| Wing | A glass panel standing to one side of the heart and turned inward |
| Hairline label | A number tied to a spot on the heart by one thin line |
| Screen | One of the 38 application screens in `kit/02A-SCREENS.md`, each with a code such as `FI-4` and its own address |
| Works | A screen whose controls do the real thing on the case data. The list is `depth.works` in the config |
| Shown | A screen that is finished to look at and move through, with real data and no dead control, but less depth. Every screen not in `depth.works` |
| Guided case | "Play the case": the application walks itself through the demo case and the visitor can take over at any moment |
| Case engine | The code that works out how a heartbeat spreads through the twin, with and without a treatment |
| Live heart | The heart drawn in the visitor's own browser, every frame |
| Drawn-ahead heart | The named fallback for the site: the same heart from the same scene, drawn ahead of time at the heaviest setting and shown as frames |
| Heart test | Phase 1. It proves how the heart is made and which route the site takes. It never holds the build |
| Draft | A drawing in `references/drafts/`. It guides layout. It is not a target |
