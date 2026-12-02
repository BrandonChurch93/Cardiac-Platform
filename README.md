# Cardiac Platform

A showcase product built around a hyper-realistic beating human heart: a one-page marketing site and a planning application for heart doctors. All patients and data are invented. It makes no claim of medical accuracy or approval.

Stage: Building. Phase 0 established a frame-exact WebGL2 recorder, a two-machine pixel match and measured calibration timings. The diagnostic organ is a stand-in, not the finished heart. The working review is local and previews are attached in the planning chat only; there is no authorized public site address yet.

- `npm ci && npm run build` makes the static build in `dist`. `npm test` and `npm run determinism` check the sampler and rendered frame repeatability. `CARDIAC_CHROME` may specify a local Chromium executable.
- `npm run still -- --out=out/work/first-study && npm run review` prepares the private working review. `npm run budget` times the full diagnostic workload. `kit/PROGRESS.md` and `kit/evidence/PHASE-0.md` distinguish measured results from open items.
- `ASSETS.md` names source assets and tool licences. No paid generation, patient upload or supplied music in Git.

- `planning/` holds the concept draft Brandon approved on December 1, 2026.
- `references/BRIEF.md` is the brief for the reference picture rounds.
- `references/drafts/` holds every generated picture, by round and code.
- `references/approved/` holds the pictures Brandon has locked, unchanged.
- `references/BOARD.md` logs each round: codes, what each picture was asked to show, and Brandon's picks.

House rules: `HOUSE-RULES.md` in BrandonChurch93/studio-workflow.
