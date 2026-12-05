# The interface font

Recipe for `public/fonts/CardiacPlatformUI-Variable.woff2`.
Made Dec 4, 2026 (Mountain Time). Every number here is MEASURED on the build machine unless it says otherwise.

## What is here

| File | What it is |
| --- | --- |
| `source/InterVariable.woff2` | The pinned upstream file, unmodified. 352,240 bytes. |
| `source/LICENSE.txt` | Its SIL Open Font License 1.1, unmodified. 4,380 bytes. |
| `subset.py` | Makes the shipped font, the notice and `manifest.json`. |
| `manifest.json` | Written by `subset.py`: names, sizes and hashes. The test reads it. |
| `woff2.mjs` | Reads a WOFF2 file with Node alone. Used by the test and the measuring tools. |
| `fonts.test.ts` | Run by `npm test`. |
| `measure-caps.mjs`, `cap-measure.json` | Capital height: from the font's tables and from painted pixels. |
| `measure-download.mjs` | What the browser receives on a visit to a built `dist`. |

What ships, in `public/fonts/`:

| File | Bytes | SHA-256 |
| --- | --- | --- |
| `CardiacPlatformUI-Variable.woff2` | 55,632 | `82aea4277f6ed3f0c045008316d23cbb6fa65235168a20b03ff7753c7bafeac9` |
| `OFL.txt` (same bytes as `source/LICENSE.txt`) | 4,380 | `262481e844521b326f5ecd053e59b98c8b2da78c8ee1bdbb6e8174305e54935a` |
| `NOTICE.txt` | 1,151 | written by `subset.py` |

## The source

- Inter Variable 4.1, upright. Tag `v4.1` of `rsms/inter` is commit `e3a3d4c57d5ecc01453a575621882a384c1995a3`. The file's own name table says `Version 4.001;git-9221beed3`.
- Font: https://raw.githubusercontent.com/rsms/inter/e3a3d4c57d5ecc01453a575621882a384c1995a3/docs/font-files/InterVariable.woff2
  SHA-256 `693b77d4f32ee9b8bfc995589b5fad5e99adf2832738661f5402f9978429a8e3`. It matches the pin in `ASSETS.md`.
- Licence: https://raw.githubusercontent.com/rsms/inter/e3a3d4c57d5ecc01453a575621882a384c1995a3/LICENSE.txt
  SHA-256 `262481e844521b326f5ecd053e59b98c8b2da78c8ee1bdbb6e8174305e54935a`.
- Copyright (c) 2016 The Inter Project Authors. The licence names no Reserved Font Name. The font's name table says "Inter UI and Inter is a trademark of rsms."

## The commands

Tools: Python 3.14.8, fontTools 4.69.1 (MIT), brotli 1.2.1 (MIT). Build machine only; none of it ships.

```sh
# 1. Fetch the pinned files and check them. Stop if a hash differs.
curl -sSL -o pipeline/fonts/source/InterVariable.woff2 \
  https://raw.githubusercontent.com/rsms/inter/e3a3d4c57d5ecc01453a575621882a384c1995a3/docs/font-files/InterVariable.woff2
curl -sSL -o pipeline/fonts/source/LICENSE.txt \
  https://raw.githubusercontent.com/rsms/inter/e3a3d4c57d5ecc01453a575621882a384c1995a3/LICENSE.txt
sha256sum pipeline/fonts/source/InterVariable.woff2 pipeline/fonts/source/LICENSE.txt

# 2. Tools.
python3 -m pip install fonttools==4.69.1 brotli==1.2.1

# 3. Make public/fonts/ and pipeline/fonts/manifest.json.
python3 pipeline/fonts/subset.py

# 4. Prove the committed files are what a fresh run makes.
python3 pipeline/fonts/subset.py --check

# 5. Measure. Needs the workspace browser (CARDIAC_CHROME, else /opt/pplx-chromium/chrome).
node pipeline/fonts/measure-caps.mjs
npm run build && node pipeline/fonts/measure-download.mjs dist / 1920 1080

# 6. Test.
npx vitest run pipeline/fonts
```

Step 4 was run after step 3 and reported the same 55,632 bytes and the same hash.

## What the subset keeps

- Characters: 234, down from 2,852. Basic Latin, Latin-1, and the dashes, quotation marks, arrows, minus, primes, per mille, not-equal and the like listed in `subset.py`, plus every character found in `config/showcase.json` and `src/copy/`. The exact ranges are in `manifest.json`.
- Glyphs: 488, down from 2,937.
- Weights: 400 to 700, cut from 100 to 900. The interface declares 420 to 650.
- Optical size: kept whole, 14 to 32.
- Features: `calt`, `case`, `cpsp`, `dnom`, `frac`, `kern`, `locl`, `numr`, `subs`, `sups`, `tnum`, `zero`.
- Tabular figures: the ten figures share one width at every weight and optical size tried (400, 420, 500, 650, 700 at 14 and 32). `subset.py` stops if they do not.
- No outline was redrawn. See "Same letters as upstream" below.

It is a modified font, so it has a new name: family "Cardiac Platform UI", file `CardiacPlatformUI-Variable.woff2`. Its name table keeps the authors' copyright, licence and trademark lines and adds a description that says it is a modified copy of Inter Variable 4.1.

## Two ways of shipping, measured

Local server on the build machine, no compression, empty cache, Chromium 156.0.8078.48, 1920x1080, counted until the network was quiet for three seconds. The interface style sheet was pointed at the font in a scratch copy of the repo; the repo's own `src/ui` was not changed.

| | Font file | Font on the wire | Site `/` total | App `/app/` total |
| --- | --- | --- | --- | --- |
| No interface font (today) | 0 | 0 | 4,954,458 | 4,931,091 |
| (a) upstream, unmodified | 352,240 | 352,418 | 5,307,044 | 5,283,676 |
| (b) this subset | 55,632 | 55,809 | 5,010,458 | 4,987,090 |

- The font is asked for once per visit and arrives before the first contentful paint in every run.
- Each way also adds about 170 to 190 bytes of style sheet (the `@font-face` rule).
- `perf.firstPaintMb` is 5, read as 5,000,000 bytes by `tools/first-download.mjs`. (a) is 7.0% of it; (b) is 1.1%.
- These totals are not the judged first download. They include what loads in the background after first paint, and a host that compresses text sends less for scripts and styles. The size on such a host is UNKNOWN here. A WOFF2 font is already compressed, so the font's own bytes are the same on any host.

## Capital height

- From the font's tables: capital height 1490, units per em 2048. Ratio 1490 / 2048 = 0.7275390625. The outlines of H and E run from 0 to 1490 at every weight and optical size tried.
- From painted pixels, H and E at 100 px, weight 500:
  - 8 device pixels per CSS px: 72.75 px. Ratio 0.7275.
  - 1 device pixel per CSS px, hinting off: 72.73 px over 73 rows. Ratio 0.727.
  - 1 device pixel per CSS px, as this Linux machine paints (hinting on): 73 rows at least half covered, 73.25 px by coverage. Ratio 0.73.
- 0 and 8 are round and overshoot: 1530 units by the outlines (ratio 0.747); painted about 75.1 to 75.2 px at 100 px.
- The whole record is `cap-measure.json`.

Smallest font size that meets `layout.text.minCapShare` (0.01) at each judged size, from the table ratio:

| Screen | Capital needed | Smallest font size | Next whole px | For whole rows of ink |
| --- | --- | --- | --- | --- |
| 1920x1080 | 10.80 px | 14.85 px (14.8446) | 15 px | 15.12 px (11 rows) |
| 1280x800 | 8.00 px | 11.00 px (10.9960) | 11 px | 11.00 px (8 rows) |
| 834x1194 | 11.94 px | 16.42 px (16.4115) | 17 px | 16.50 px (12 rows) |
| 390x844 | 8.44 px | 11.61 px (11.6008) | 12 px | 12.38 px (9 rows) |

"For whole rows of ink" is the size at which the capital, by the tables, is as tall as the next whole number of pixel rows, the count `src/ui/text-floor.test.tsx` asks for. With hinting off, an H at 11.61 px painted 8.49 px: nine rows with ink, but only eight at least half covered. At 12.38 px it painted nine full rows.

## Same letters as upstream

The subset and the upstream file were each fixed at weights 400, 420, 500, 580, 650 and 700 and optical sizes 14, 23 and 32, and every kept character's outline was compared point by point: 4,212 comparisons.

- Same number and kind of points in every one.
- Largest difference in a point: 1.42 font units, which is 0.0007 of the font size (0.011 px at 16 px).
- Largest difference in an advance width: 1 font unit.

The differences are rounding from cutting the weight range. The tops of H and E stay at exactly 1490 in all 18 settings.

## The test

`fonts.test.ts` fails when:

- the source file or its licence is not the pinned one;
- the shipped font is missing or its hash is not the one in `manifest.json`;
- `public/fonts/OFL.txt` is missing or changed;
- `public/fonts/NOTICE.txt` is missing or does not name both hashes;
- a file in `public/fonts/` is called Inter but is not the upstream file;
- the `tnum` feature is gone, or the ten tabular figures do not share one width;
- the weight for text on glass, or a weight declared in `src/ui` or `src/app` style sheets, is outside the font's range;
- a character in `config/showcase.json` or `src/copy/` is not in the font. The cure is step 3.

The second, third and sixth were each made to fail in a scratch copy of the repo: one byte of the font flipped, the licence taken away and then altered, and a font built without `tnum`.
