# 06 · Assets

Project: Cardiac Platform.

## The approved images

Brandon, Dec 1, 2026, 10:27 PM MT: "Yes to all seven." Item 1 of the seven calls put to him that evening, with both pictures attached to the question: the target pictures are the real-tissue heart from Round 4 and the key screen from Round 5; every other drawing stays a draft that guides layout.
Pinned by SHA-256 hash in `references/approved/MANIFEST.sha256`.

| File or folder | Target for |
| --- | --- |
| `references/approved/Cardiac Platform - Round 4 R4-F - 1666x2182.png` | Key `R4-F`. The heart's tissue: color, wetness, fat, vessels and how light sits on it. Hash `076f5980a0ac13289148c25ab87590e65328e1ce4540010a31c8139ed94c1063` |
| `references/approved/Cardiac Platform - Round 5 K1 - 1672x941.png` | Key `K1`. The key screen `FI-4`: the room, the glass, the type, the layout and data in the muscle. Hash `fab1ba64cb6ca33b7d9161cf8b81ee0e768c6d2dd5120ef74c84a45a8f1a49c3` |

There is no contact sheet. The first status attaches the two keys themselves.

- Never regenerate, replace, or alter approved images. Verify hashes every task.
- Frame usage: reference only. Neither picture is ever drawn whole in the application, the site, the film or the loop, not even as a last resort. `R4-F` may be passed to the image model as the reference for tissue. `K1` is a target for the eye and for measurement only. There is no direct backdrop.
- `references/drafts/` holds earlier rounds (and any spike). Read only. It is the planning record: 292 files when this kit was written (285 drawings and 7 prompt files), more if a later round was added. Briefs and prompts in it were written for the reference chat; they are not instructions for the build.
- One draft shows the name in place: `Cardiac Platform - Round 7 N-2 - 1672x941.png` is `K1` with the wordmark redrawn as "Priorbeat". Every pixel outside the wordmark's corner is the same as `K1` (MEASURED, Dec 2, 2026). It is a draft, not a key.

### Heart facts

A factual check, not a taste check. Every picture made for the build and the model itself must hold to them:

- A human heart has four chambers, with the large vessels rising from the top.
- Arteries run over the surface in the grooves between chambers.
- Pale yellow fat lies along those arteries and grooves and covers a good part of the surface. A heart of plain red muscle is wrong.
- A thin, wet, glistening outer skin. Uneven color. Fine fibers and small branching vessels.
- In a front view the tip points down and toward the viewer's right.
- Not a valentine shape, not a cartoon, not a plastic teaching model, not a diagram with labels.

### Settled differences

- `settled` and `settledAll` in config list intentional differences from approved images; there the kit wins, elsewhere the image wins.
- Only Brandon adds a settled line. Log any unforeseen conflict in `kit/PROGRESS.md` and stay closest to the approved image.
- One line is settled, with his words in `kit/02-SUBJECT.md`: the wordmark in `K1` reads "Systava" and the build shows `brand.name`.

## Generated and working pictures

- Scope: working keys (`references/working/`), the heart's flat-lit views and close squares and every material map (`assets-src/<part>/`), captures of the build for statuses and scoring (`out/`).
- Pass approved images as references. Cap: `gen.maxTakesPerAsset` takes per asset.
- Not critic targets unless Brandon approves them. Attach kept images in delivered status messages (`kit/shared/HOUSE-RULES.md`, Seeing the work, rule 4).
- Forbidden content: no people, hands or tools; no blood, open chest or surgical scene; no real patient picture and no real scan; no real company, hospital, product, device or logo; no text that was not asked for.

## Terms of the tools

- In Phase 0, log output terms of each image/sound tool in `ASSETS.md` (tool, URL, date, video/web rights). Label claims per `kit/shared/HOUSE-RULES.md`, Reporting.
- Prefer models clearly allowing these outputs. Keep approved images; flag clear restrictions under "For Brandon to decide" in `kit/PROGRESS.md` without blocking work.

## Music and sounds (projects with audio)

- See `kit/shared/HOUSE-RULES.md`, Music and sound (log Brandon's supplied music in `ASSETS.md` as cleared; never raise licence questions).
- The supplied track stays out of the repo, as the `beat-sync` skill requires. Keep it in the workspace under `audio/supplied/`, which git ignores, and commit only its record: `audio/records/supplied-track.md` with its file name, length, sample rate, hash and the date it arrived.
- No sound is generated. If that ever changes by Brandon's word, each kept generated sound gets a row in `ASSETS.md` and a committed record in `audio/records/<cue-id>.md` (tool/model, prompt, settings/seed, credits, takes, measured length/loudness/peak, listening status `UNKNOWN`, date).
- The application's interface sounds are code, not files. Their recipe is the code and a table in `audio/records/app-sounds.md` with each sound's measured length and peak.

## Built assets

### Sizes and formats

- Geometry: compressed binary glTF, one file per level of detail, with the film-only level kept out of what visitors download.
- Textures: a GPU-compressed format with a plain image fallback, both proved to load under software rendering in Phase 0; colour sRGB, data linear; a web set per level in `perf.tiers` and a film set that visitors never download.
- Size cap: every committed file under `repo.maxFileMb` MB (`kit/shared/PERPLEXITY-FACTS.md`, Hosting limits).

### Recipes

Every loaded asset has a committed text recipe in `assets-src/<part>/RECIPE.md` (files, tool/version, inputs, prompt/command, takes, why kept, date) sufficient to rebuild it.

## Third-party files

### Where to look

- Public domain, CC0, or CC BY first. BodyParts3D, from the Database Center for Life Science, is the heart's base shape if the download in hand is the current CC BY 4.0 set. Its licence page says Creative Commons Attribution 4.0 International (last updated 2025-02-27). A notice of 2026-11-26 says that licence is the effective one even where an old file header still says CC BY-SA 2.1 Japan. Credit it as that page asks. If the file in hand is share-alike, do not use it. Do not use Z-Anatomy. Public-domain entries of NIH 3D are allowed. Fonts are SIL Open Font License, served from the app.

### Rules

- Log every external file in `ASSETS.md` (file, URL, licence, credit, date) before use.
- Only public domain, CC0, or commercial-use licences for these deliverables. No ripped assets, uncleared paid packs, or real brands/logos. Inspect before shipping.
- A licence that asks for credit is met on the site's foot and in `ASSETS.md`. A share-alike or non-commercial licence is not used; take the part's named fallback instead.
- No real scan and no real patient data, from any source, under any licence.

## What is committed

See `kit/shared/HOUSE-RULES.md`, Repos and Portfolio Live link.

| Committed | Not committed |
| --- | --- |
| Scripts, configs, recipes, prompts, sound records, scorecards, logs | Unkept takes, caches, checkpoints, render frames (`out/work/`) |
| Loaded assets (`public/assets/`, `public/fonts/`, `review/`) under cap | Large films and full clips (deliver via chat/review page) |
| Working keys/sheets with manifests, kept stills | Web study photos (`references/cache/`), files over cap, the supplied track (`audio/supplied/`), the film-only asset set |

Commit built binaries at unit/phase milestones, not while tuning.

The repo is public and stays public until the build is complete (`kit/shared/HOUSE-RULES.md`, Repos). It holds no key, token or password, ever.
