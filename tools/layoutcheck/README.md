# Layout check: the live judge

`npm run layoutcheck` measures the built application in a real browser and judges what it measured. It takes no stored result of any kind as input.

What it does, in order:

1. Refuses a checkout that is not clean (changed, staged, untracked, or hidden with assume-unchanged or skip-worktree). The subject is `HEAD`; its commit and tree are printed. The config, the kit and the judge's own files are compared byte for byte with the committed ones.
2. Fingerprints `dist/` before the pass and again after it. It does not build. A dist that changes during the pass is not green.
3. Creates its output directory, which must not exist (default `out/work/layoutcheck/run-<time>-<pid>`, or `--out`).
4. Judges its own fixture pages (`fixtures/`) in the same browser first. If any fixture is not judged as written, it stops with exit 2 and no verdict.
5. Visits every screen at every configured size at the plain address (38 x 4 = 152 visits today). Each visit saves the census of the page (`.census.json`), a picture (`.png`) and the digit probe (`.probe.json`), each with its SHA-256. Then it visits the same screen at its still address (`?studyFrame=0`) and saves a census with the box of every character (`.still.census.json`), two pictures a moment apart (`.still.a1.png`, `.still.a2.png`) and a third after a style of the judge's own has made the fill of all text transparent (`.still.b.png`). That is 304 visits today.
6. Reads those files back from disk, checks every digest, and judges from those bytes only. A visit that did not load, a page or console error, a missing or failed request, a request to an outside address, a missing picture: not green.
7. Writes `audit.json` with the address, result, reason and measured facts of every observation, and prints the counts. Every file the pass wrote is named there with its bytes and SHA-256: the files of the product's screens under `tuples[]` and the files of the judge's own fixture pages under `selfTest[]`, each as `.files` (plain visit), `.still.files` and `.reduced.files`. `written` counts the files listed and names any file in the output folder that is not listed, any listed that is not there, and any listed twice; such a mismatch is also printed, and the pass is then INCOMPLETE whatever its cells say (lead, 4 December 2026, 10:41 PM MT: "a verdict stands on its evidence, and there the evidence is not what the audit says it is"). The cells' counts are printed in full all the same.

```sh
npm run build
npm run layoutcheck                              # the whole pass; exit 0 only if every cell is settled and none failed
npm run layoutcheck -- --only FI-1/wide,PL-2/medium   # repair work: says PARTIAL RUN, NOT A VERDICT and exits 1
npm run layoutcheck -- --out /new/dir --jobs 2 --json
```

Exit 0: complete. Exit 1: incomplete, failed, or partial. Exit 2: refused (dirty tree, output exists, bad option, judge self-test failed).

The browser is `CARDIAC_CHROME`, or `/opt/pplx-chromium/chrome`. It is never downloaded.

## What is judged so far (slice 1: clauses that need only the page's layout)

Markers on the page (`data-layout-role`, `data-layout-opened`) are claims. The judge finds painted surfaces and text by its own measurement, fails any that lies outside every marked element, and checks each marked element against what its role must measure as (a chip under the right end of the top line, a sheet flat on the bottom edge, a wing panel wholly in one wing, a line of chrome flat at the top or bottom).

- `application-runs`: plain address, loads with no error, one screen, heart ready, picture saved, and on arrival every measured surface and every marked element whole inside the window. The page itself must be no longer and no wider than the window. Cut by the window, or by a box that cannot scroll: failed. Cut by a box that can scroll: the judge scrolls that box itself and measures there (see the scrolling visit below). Before the census the judge waits, up to 5 s, until no animation with an end is running; a page that does not come to rest is unproven. The facts list each outermost box, so one screen's card can be read from the audit.
- capital height (`painted-cap-height`), from the still address. Two heights, and either one under the limit fails: the font's own capital height (the browser's `cap` unit), and the ink really painted. Ink is read from pictures by difference: inside the box of each character, a pixel is ink where the page as shown differs from the page with its text hidden by at least a quarter of the difference between the text's declared colour and what is behind it. A character that paints no ink fails its node: this is what catches a cover, transparent or faded text, a blur. A node's painted capital height is the smallest ink height among its capitals without a descender and its digits. Nodes with no capital or digit are judged by the font's capital height and by ink in every character; their painted x-height is recorded and not judged. Text cut by the window or by a box that cannot scroll fails; text cut by a scrolling box, and text inside an element whose animation never ends, leave the clause unproven. The still address must lay out exactly as the plain one. Text inside a subtree the browser does not render (a closed `<details>`) is not text on the page. Text clipped to nothing (kept for screen readers) is not on the page either, and every such node is listed by name and counted in the audit. Text hidden by opacity at rest is on the page, and fails. The result holds for the font this machine used, which the audit names.
- roles: `popover` (a surface opened from a chip or the top line) does not count toward the panel caps, must be flat and clear of the centre of the stage, and is unproven while the judge has only seen it open on arrival. `chrome` is a line at the top or bottom, or a small textless mark the pointer passes through (64 px, proposed). Hairline parts (`data-hairline-part` line, dot, label inside `data-hairline-layer`) are claims too: a label that paints a fill, border, blur or shadow of its own is a surface and fails; more lines than the configured maximum fails; the painted width, crossings and dots are slice 2.
- a marked element that does not measure as its role fails the clauses of its own kind. A surface or text with no marker fails the panel count and leaves the other clauses unproven.
- panel counts (main 1, supporting 2) and, at medium only, one panel at a time.
- below the medium breakpoint: every panel a flat sheet on the bottom edge. The heart share is passed when the whole canvas is inside the top share; when the canvas runs lower, the heart measured in the pictures decides: inside the top share passes, below it fails.
- where the heart stands (`center-and-focal-plane`), from the still address and the judge's own pictures, with no word from the page. A fourth picture is taken after every canvas is hidden. A fifth, taken last with the judge's two styles removed again, must equal the first: a text node over pixels that differ between the first, second and last pictures is unproven on its ink, never passed or failed. A pixel is part of a drawn body when the picture changes there by 8 levels or more once the canvases are gone and its three channels add up to more than 80; the heart is the largest body joined by sides and corners. Its box must have its centre within 0.05 of the window's width of the middle; at wide the centre stands at 0.411 of the height, give or take 0.05; at medium between 0.361 and 0.55 (provisional); below medium the box ends inside the top share. No body at all, or a body touching the window's edge, fails. The focal plane is not in a picture, so until the scene readout is cross-checked this clause can fail and cannot be satisfied. `IN-2` and `IN-3` have no stage heart by the lead's ruling; the judge prints the kit sentence, with its file and line found at run time, and what it measured.
- text with no part in view is never dropped: the census lists it with what hides it. Wholly outside the window, or wholly hidden by a box that cannot scroll: failed. Scrolled out of view in a scrolling box: judged from the scrolling visit. Inside a clipping box with no width or no height: clipped to nothing, listed by name.
- top and bottom line flat, chips flat under the right end of the top line, at most the configured number.
- text on glass: computed weight exactly as configured, sentence case, equal digit widths. Digit widths are laid-out widths (a turn of the panel does not change them) in the font the browser really used, which the audit names. The result holds for that font only.
- touch targets: fails on any control under the configured size as it appears on screen; a pass waits for the event clauses.
- the beating check, part of `application-runs` (lead's ruling 14): on a page nobody has touched the heart beats, in a page as it comes and in a third load that asks for reduced motion. The judge listens for the scene's own `priorbeat:drawn` event from before the page's first script, sends no pointer, key or scroll, takes a picture of the heart's host, waits (10 s, the lead's bound, provisional until a real graphics card) for two more events of which the last carries a later `frame.timeMs`, and takes a second picture; a third and fourth follow once the scene's time has run on 600 and 1,500 ms. Passed: at least 16 pixels changed by 8 levels or more inside the heart's box (the readout's `heart.outline`, else the heart measured in the still pictures) in any later picture. Failed: two or more events whose time does not move; `frame.frozen` true at the plain address; 1,500 ms of scene time with no such change; any load fault in the reduced-motion page. Unproven: fewer than two events inside the bound, or less than 1,500 ms of scene time seen with no change. The 16 pixels and the 1,500 ms are provisional, with no kit source. The audit prints the longest gap between drawn events.
- a figure, picture, chart or control (figure, img, picture, svg, canvas, video, or a touch target) that is taller or wider than the scrolling box it stands in fails `application-runs`: it cannot be seen whole in its box. Both sizes are read as laid out, not as on screen, so a turned panel is read true (lead's ruling a, 7:02 PM MT on 4 December 2026).
- the "Demo data" notice (`data-layout-role="notice"`, agreed with the integrator): exactly one on each screen at each size, whole in the first view, flat, nothing over it at its centre and four inset corners, and from 1024 px inside the top line. It is not a chip. A missing or faulty notice fails the flat-chrome clause. A cover the pointer passes through is not seen by this probe; the ink reading of the capital-height clause sees it.
- no chip may stand over the heart's measured box (lead's ruling 4).
- below 1024 px the bottom line stands above the sheet: its bottom edge 8 to 20 px above the sheet's resting top (provisional, the lead's numbers). A bottom line on the window's bottom edge there fails.
- across the screens of one size (`acrossScreens`, run after every tuple is judged): the left and right content edges of the top and of the bottom line are the same within 1 px. The edge more than half the screens share is the size's edge; a screen away from it fails the flat-chrome clause; with no shared edge every screen of that size fails. In a partial run only the chosen tuples are compared.
- what an element's `::before` and `::after` layers paint is counted as that element's own paint, so a surface whose whole fill is such a layer is still found as a surface. The layer's own box is not read; it is taken to be its element's.
- stillness is proven for the three still pictures the judge took, no more: text that flips between two looks can fall on the same look in all three.
- the scrolling visit (lead's rulings (b) and (c), about 4:45 PM MT, and a, 7:02 PM MT, on 4 December 2026): last of all on the still page, each scrolling box the census found is set to stops half its own height (or width) apart from its start to its end, by its scroll position; no pointer, key or wheel is sent. At each stop the page is read again and two pictures of the box are taken, as it is and with the text hidden. Then the box is put back. Text cut or hidden by the box on arrival passes when every character came whole into view and painted ink at some stop, and its capital height holds there; it fails when a character never came into view or painted no ink. A cut surface passes when every part of it came into view; a figure, picture, chart or control only when it was whole at one stop. A scrolling box that cuts something must stand in a panel, sheet or popover; on arrival that panel's heading (its first text in h1 to h6 or role heading) and the box's first row must be whole; a panel with no heading found is unproven. Unproven as well: more than 8 scrolling boxes or more than 40 stops in one box, a box that scrolls both ways, a box inside a scrolling box, text that changed while the box was scrolled, and any page whose still address does not lay out as the plain one. Stillness is not proven again at the stops.
- the edge of a scrolling box (lead, 4 December 2026, 9:43 PM MT, point 5, and 10:41 PM MT): "the ink decides, not the font's box. A row whose character box stands over the scrolling box's edge by no more than the font box exceeds the line, and whose ink lies whole inside, is whole; the judge prints both numbers. A row whose ink is cut, even by 1 px, still fails. If the judge cannot read the ink of that row it says unproven, not failed." Read at each stop of the scrolling visit, for a character cut by the box's own top or bottom edge (inside its border) and by nothing else, and not cut sideways. The font's box exceeds its line by its height less the line height of the text's own element; one side is allowed half of that, rounded up to a whole pixel because the browser sets the box on whole pixels (a 27 px box on a 20 px line stands 4 px above it and 3 px below); a line height of `normal` allows nothing. The law there: the last pixel row inside the edge is clear of ink, over the width of the character's box. The text-hidden picture is taken twice at every stop; where the two differ at all in that row the reading is unproven ("the page changes without the text"); where they agree and the picture as shown differs at all, it fails ("ink reaches the edge row; the picture cannot tell cut from touching"). A character outside U+0021 to U+007E standing over the edge is unproven: a mark of its own could lie wholly beyond the edge. The rule of the heading and the first row on arrival reads the same, from the stop that stands where the box stood on arrival. A satisfied or failed `painted-cap-height` says how many nodes were held whole this way, with how far the box stood over, how far the font's box exceeds its line, and how clear the ink lay. Limits: on the side the browser gives the smaller share, the allowance is 1 px more than the box truly stands over; the line is taken as the line height of the text's own element, so a taller line made by a neighbour is not read; the bottom edge is built and unit-tested but no page was found where a browser leaves a row's box below the reach of scrolling (the box's scrolling takes in the font's box there), so it has no fixture page; plain letters with a detached part (i, j) could hide that part wholly beyond the edge only under a line less than about half the font's size, which is not checked.
- a scrolling box on the window's edge (lead, 5 December 2026, 1:16 AM MT): "Where a scrolling box's edge lies on the window's edge (within half a pixel), the scrolling box is the cutter; what it holds is judged at the stops; a row out of view inside it is not cut by the window. A box that cannot scroll, and anything cut by the window outside every scrolling box, fail as before." Read per side: the box must scroll along that axis (overflow auto or scroll, and content more than 1 px longer than the box), its edge on that side must lie within 0.5 px of the window's, and it must take more than 0.5 px off the element there. A scrolling box whose own edge lies further past the window than that is cut by the window, and so is what it holds. What the box holds is then held to every rule of the scrolling visit above (reached at a stop; a figure, picture, chart or control whole at one stop; the box a panel's, sheet's or popover's own; heading and first row whole on arrival).
- the angles below the medium breakpoint (lead's ruling 2, 5 December 2026, 1:16 AM MT): the three clauses of the angles limit are not applicable there when every text node and painted surface is inside a marked element and every panel measures flat, with the config's sentence quoted by file and line. A panel that is not flat fails all three; anything outside every marked element leaves them unproven.
- elements that follow time (lead, 8:45 PM MT, 4 December 2026): the still address must lay out as the plain one, item for item, with two exceptions the page may claim by a mark. `data-follows-time="place"`: no text in it or in any child, equal width and height at both addresses; its place may differ. `data-follows-time="words"`: its words may differ; its box (left, top, width, height) may not. The mark is a claim and is measured: only the element that carries it is let off (a child that moves or changes is compared as ever), and only while it keeps its condition at both addresses. A marked element that breaks its condition, carries another value, or carries the mark at one address only is named with the condition, and the clause reads unproven as it does for any difference between the two addresses. `painted-cap-height` says for every screen how many elements were let off and names them; a screen with none says 0. Limits: the marks are read only where the two addresses hold the same elements in the same order; of a `words` element the ink is measured for the words shown at the still address, not for those at the plain one (their weight, case and figures are read at the plain address like any text).
- provisional numbers (lead, 8:18 PM MT, 4 December 2026): the every-word case rule counts from 3 words of 4 letters or more, and the scene's readout and the judge's pictures may differ by 2 px. Neither has a kit source. A failure that rests on them prints the word provisional: the text clause says how many of its case findings fail only by that rule, and the stage clause says "2 px (provisional)".
- report only, at wide and medium: the top line's and the panels' outer edges beside the shares the lead gave for the approved picture K1. It judges nothing.

Everything else is reported unproven. Nothing is passed by default. "Not applicable" is given only from a census taken in the same run plus a sentence quoted from the kit or config with file and line found by code (`basis.mjs`); rules not yet approved report unproven.

## Tests

`ink.test.mjs` checks the ink reading on pictures made in the test. `source.test.mjs` reads the product source as text and fails if anything but the place that installs it mentions `priorbeatReadout` in code or imports the readout's module; a name assembled at run time would not be found, so this proves less than "nothing reads it". `live.test.mjs` runs every fixture through a real browser and checks that an altered saved file is refused. It runs under `npm test` and under `node --test tools/layoutcheck/live.test.mjs`; without the browser it is skipped and says so.

## Readings beside the judge (the seam)

A reading that is not written inside `judge.mjs` is a file of its own, registered by one line in `readings.mjs` and nowhere else (lead, 5 December 2026, 1:33 AM MT). `cli.mjs`, `disk.mjs` and the live test call `readings.mjs`; they name no reading. With no reading registered the judge visits, judges and writes what it did before, and the audit has the shape it had.

A reading's file exports `reading`:

- `name`: lower-case letters and digits. Its files are `<tuple>.<name>.<suffix>`.
- `clauses`: the clauses it owns, each `limit/clause` as `inventory.mjs` names them. A clause has one owner: `judge.mjs` or one reading. On a tuple where `judge.mjs` speaks for a clause, a reading that speaks for it too stops the run (exit 2).
- `bands` (optional): the bands it judges (`wide`, `medium`, `sheets`).
- `visit` (optional): one visit of its own kind, made after the judge's three, through `opened` in `reading-kit.mjs`: the same refusal of outside addresses, the same record of errors, the same wait, every file written once and named with its bytes and SHA-256. The audit lists those files (`selfTest[].readings`, `tuples[].readings`) and a file that is in the folder and not listed makes the pass INCOMPLETE, as for the judge's own.
- `judge`: takes the tuple, the config, the census and the still record the judge itself read back from disk, `saved(which, suffix)`, which gives the bytes of a file the judge's own visits wrote for the tuple (`plain`, `still` or `reduced`; the whole of the name after the tuple's, for example `saved('still', '.still.b.png')`), its own visit's record, and `read(suffix)` for its own files. Every file is checked against its digest as it is read, and a file altered after the visit stops the run. It returns observations `{limit, clause, result, reason, facts, basis?}`. `satisfied` and `not-applicable` speak for the whole clause; a part of a clause can only fail it or leave it unproven. `not-applicable` needs a basis found by `basis.mjs`. A reading that throws, or whose visit had a fault, leaves its clauses unproven.
- `fixtures`: its own pages under `fixtures/`, written as `fixtures/index.mjs` writes them. For every clause it owns there must be one page that must be judged satisfied or not applicable and one that must be judged failed; a reading without both is refused before the pass starts. Its pages are judged in the self-test of every pass, after the judge's own.

A reading imports from `reading-kit.mjs`, `visit.mjs`, `census.mjs`, `ink.mjs`, `outline.mjs` and `basis.mjs`. It does not import `readings.mjs`, and it changes no file but its own and its one line in the list. Markers on the page are claims for a reading as for the judge: no reading passes a clause on a mark alone. A number with no kit source prints the word provisional. `readings.test.mjs` holds these rules with no browser; `live.test.mjs` runs a reading made in the test through a real page.

## Records command (older stored evidence; not a verdict)

Everything below this heading describes `node tools/layoutcheck/records.mjs`, which reads stored receipts. `npm run layoutcheck` does not import it and no record can change a cell of the live judgement.

`node tools/layoutcheck/records.mjs` answers “which configured limits have native evidence for this exact committed source?” It reads a Git config blob, not a local edited config. It does not navigate, build, capture, install, generate assets, grade anatomy, or update any evidence or gate. Run from the checkout with Node 20+ and Git. The default and the two earlier receipt readers require no npm dependencies; the opt-in native stage decoder uses the project's locked `sharp` dependency.

### Commands

```sh
node tools/layoutcheck/records.mjs
npm run --silent layoutcheck -- --json | jq '.counts'
node --test tools/layoutcheck/*.node-test.mjs
```

Default subject is committed HEAD. Use `--source FULL_COMMIT` for a historical subject without checking it out. Use `--json` for the precise screen/size/limit keys, paths, viewports, rules, per-clause applicability and observations. For example, append `| jq -r '.cells[] | select(.status=="unproven") | .id'` to the silent JSON invocation. In a shell pipeline use `set -o pipefail` to retain the checker’s nonzero exit.

- Exit 0: every configured cell resolved, none failed, no invalid input. No current reader can establish this.
- Exit 1: valid inventory and replay, but unresolved or failed cells. With no receipt, this is expected.
- Exit 2: invalid arguments, missing references, rejected input or unverifiable native tuple. A rejected tuple gets no credit. Results for other independently verified tuples remain visible.

### Replaying the originals

These are separate products. Do not combine their counts. Set the environment paths to the restored private inputs; do not stage them. `LAYOUT_ROUTE_RECEIPT` is the original `fit-standard/audit.json` with its original size/PNG directories next to it. `LAYOUT_ROUTE_DIST` and `LAYOUT_STARTER_DIST` refer to their respective full static directories, not an index file or a source checkout.

```sh
node tools/layoutcheck/records.mjs \
  --source 3a82540702d48a56da9f19ab3f376d6b2c341589 \
  --receipt "$LAYOUT_ROUTE_RECEIPT" --dist "$LAYOUT_ROUTE_DIST"

# Optional older geometry study: requires the archived study Git object locally.
git show 4fc37ae41022a9e71f69aaf73d551a95e22275a2:src/ui/layout/starter-traces.json |
  npm run --silent layoutcheck -- \
    --source 5a4eab95d929e62b11229e75678a2994f954ee40 \
    --receipt - --dist "$LAYOUT_STARTER_DIST"

# Set/export all three variables for both original-backed integration tests.
node --test tools/layoutcheck/layoutcheck.node-test.mjs
```

| Subject | Accepted tuples | Failed cells | Unproven cells |
|---|---:|---:|---:|
| Assigned main `198d1b0`, no matching input | 0 | 0 | 1,672 without observations |
| Route witness `3a825407` | 152, plus 32 site tuples excluded | 17 | 1,655: 153 partial and 1,502 without observations |
| Native starter `5a4eab9`, stored later on `4fc37ae` | 6, plus two 375×667 poses excluded | 1 | 1,671: 6 partial and 1,665 without observations |

All three have zero whole-limit passes and zero whole-limit N/A. A confirmed rule on one pin is not evidence about another pin, even with the same config or static bytes.

The route collector sampled the visible, ancestor- and viewport-clipped box of the actual heart canvas. Its height is an upper bound on the height of the heart painted inside it, not a silhouette. For the 18 wide Findings/Plan screens the lower acceptable bound is `(share − tolerance) × 1080 = 679.390…` CSS px. On FI-1–3, FI-5–11 and PL-1–7 the visible canvas is 565.75 or 576.671875 px high. The stage cells fail on that one clause; this does not establish a defect in any other stage clause. FI-4 has enough canvas height: its heart share remains unknown. Evidence for the other 152 partial responsive cells is a loaded native route and one chip rectangle, not a target census or responsive sign-off. The collector’s overall success flag is not used.

The starter’s FI-4/medium/smallerScreens failure comes from two independent named panel sections (Findings and Layers) with in-safe text ranges at the same entrance pose, against the medium one-panel rule. For all six configured tuples we preserve the starter’s scoped issues in JSON. Safe-area overflow in a scrolled layout, a missing projection, or a proposed solver placement is not itself a violation of a configured limit. No reader treats absent callouts as verified absence, CSS text boxes as painted caps, a synthetic fixture as a product, or an offline atlas projection as a same-frame product integration.

### Applicability and trust boundary

The 38 actual configured screen codes, four fixed CSS sizes and eleven limit IDs yield 1,672 cells. Screen group and numeric width exclude only explicitly scoped clauses. For example, tablet and phone are both below medium. Clauses depending on panels, labels, warnings, pointer states, or degradation under load need native inventory/trigger evidence. Empty data does not establish N/A. A cell can fail on one applicable, disproved clause; it can pass only if every applicable clause has complete positive evidence. An event that was never exercised stays unproven. The light limit’s raw token path names `interactions[3]`: the `othersDim` value is on ordinal `n:3`, not zero-based array index 3. No dim threshold is inferred and the light cells stay unproven.

Readers accept only exact SHA-256 originals registered in `readers.mjs`, tied to a full source commit, config digest and recalculated static fingerprint. This is a narrow reviewed allowlist, not a general JSON-verdict importer. Route observations also require matching route, loaded screen/state, CSS viewport, original file digest and PNG dimensions. The starter reader consumes the original DOM measurements, not its proposal or fixture test outcomes. The registry changes only through reviewed code: inspect the collector, verify its original receipt and source/dist bindings independently, specify which clause it actually proves or falsifies, and add positive, negative and mismatch tests. Until then a new receipt is unproven, not a green result.

### Pinned native stage replay

This separate reader accepts the original raw acquisition for one historical Findings/Plan subject. Restore the private full native packet outside version control. The selected subset, report, frame index, static manifest alone, derived results, and image masks are not substitutes. Set `LAYOUT_STAGE_AUDIT` to the extracted `native/audit.json`, with all sibling PNGs present, and `LAYOUT_STAGE_DIST` to a complete existing static directory with the matching bytes. Do not start a build, capture, browser or server for replay.

```sh
subject=$(git rev-parse --verify 'c6f9fde^{commit}')
node tools/layoutcheck/cli.mjs --source "$subject" \
  --native-stage "$LAYOUT_STAGE_AUDIT" --dist "$LAYOUT_STAGE_DIST"

# Optional private JSON and compact per-visit diagnostics; valid negatives exit 1.
node tools/layoutcheck/cli.mjs --json --source "$subject" \
  --native-stage "$LAYOUT_STAGE_AUDIT" --dist "$LAYOUT_STAGE_DIST" > /private/output.json
jq '{source,tree,readerCheckout,historicalSubject,counts}' /private/output.json
jq '.evidence.visits[] | {tuple,applicable,caps:[.samples[].pixelUpperBoundCssPx]}' /private/output.json

# Export both stage variables and the three older variables above to include
# every private integration regression. Otherwise those integrations skip.
node --test --test-concurrency=1 tools/layoutcheck/*.node-test.mjs
```

The Git commit and tree under `source` and `tree` are the subject, not the checker. `readerCheckout` identifies the checkout's committed HEAD, not working-copy changes. The raw audit must match its reviewed digest in `native-stage.mjs`, the selected commit and tree, the source's actual Git config blob and digest, and the recalculated complete static fingerprint. Identical artifacts or an unchanged config on a newer product do not transfer these observations. Omit the option and no stage receipt is read, even if an acquisition is stored nearby.

This acquisition has 21 visits: the wide Findings/Plan routes and FI-4 at the three other configured sizes. It binds the requested path, main and atlas codes, case/state, response, requested/layout/visual viewports, DPR 1 and motion mode, and both equal canvas clips around each of three screenshots. Every original is read, hashed by its own visit/sample slot, and decoded at native size, one at a time; repeated bytes are not additional independent poses. No reported pixel count is imported. A missing, altered or substituted required input rejects this entire adapter (exit 2, no credit), including when the error is in the last sample. The older readers retain their original per-tuple behavior.

For each raster the reader rounds the clipped edges, counts contiguous leading rows equal to the exact sampled background in every RGB channel across the full width, and checks that the background run ends at the canvas edges or viewport boundaries. When that check succeeds and the canvas is not entirely flat, its height minus the band height plus two rounding pixels bounds visible paint. The actual CSS canvas height is a second upper bound. Only a strictly subminimum upper bound on a required wide screen can falsify the visible-height clause. This is a witness at an observed pose, not a silhouette measurement, an aesthetic judgment, a positive pass, or a full-cycle bound.

On the captured subject, all 18 wide stage cells fail; zero cells pass and 1,654 remain unproven (exit 1). The three nonwide FI-4 visits have diagnostics but no applicable height clause; no other layout obligation gains credit. The no-receipt run on that subject or a later checker checkout still has 1,672 unproven and exit 1. Do not combine counts from different products.

To time the whole read (including the static fingerprint, all decodes, inventory and JSON serialization), run the command below outside a shell configured to abort on exit 1. A three-process local check took 1.864 / 2.149 / 1.909 seconds wall time, with 151,128 KiB maximum child RSS on this Linux reader. These are replay costs, not application performance measurements or a timing gate. The tests cover the last pixel in a row, rounding, edge continuation, an entirely blank canvas, threshold equality, null bounds, bad viewport or DPR, clipping drift and rejection of an invalid last sample without partial credit.

```sh
for n in 1 2 3; do
  time node tools/layoutcheck/cli.mjs --json --source "$subject" \
    --native-stage "$LAYOUT_STAGE_AUDIT" --dist "$LAYOUT_STAGE_DIST" > /dev/null
  test "$?" -eq 1 || break
done
```
