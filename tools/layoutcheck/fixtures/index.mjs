// The judge's own pages and what each must be judged as. cli.mjs runs every
// one of these in the same browser before it looks at the product; the tests
// run them too. A clause not named for a fixture is not asserted there.
import {fileURLToPath} from 'node:url';

export const fixtureDir = fileURLToPath(new URL('./', import.meta.url));
const S = 'satisfied', F = 'failed', U = 'unproven', N = 'not-applicable';
const count = 'open-main-and-supporting-caps-excluding-cards-and-chips', one = 'one-panel-at-a-time', sheets = 'bottom-flat-sheets-and-top-heart-share',
  chips = 'flat-chrome-chip-position-and-maximum', text = 'glass-weight-case-tabular-figures', runs = 'application-runs', touch = 'minimum-touch-targets', wings = 'wide-wings', cap = 'painted-cap-height', stage = 'center-and-focal-plane', hair = 'inventory-width-count-and-crossings', height = 'visible-heart-height-share', outside = 'panels-outside-heart-outline', occ = 'only-permitted-occluders';
// A fourth argument: words that the reason of a named clause must hold, so what the judge prints is itself held to a fixture.
const fx = (name, size, expect, says) => ({name: name + '-' + size, size, path: '/page.html?case=' + name, expect, ...(says ? {says} : {})});
// A page in a window of its own, not one of the config's four sizes: the name and the size say the window.
const fxAt = (name, width, height, expect, says) => ({name: name + '-' + width + 'x' + height, size: width + 'x' + height, window: {width, height}, path: '/page.html?case=' + name, expect, ...(says ? {says} : {})});
// The three clauses of the angles limit, which are not applicable below the medium breakpoint (lead's ruling 2, 5 December 2026, 1:16 AM MT:
// "APPROVED as you state it (every text node and painted surface inside a marked element, every panel measures flat, then not applicable)").
const edge = 'inward-edge-ratio-and-text-slant', hover = 'hover-panel-facing', square = 'square-list-or-document', angles = r => ({[edge]: r, [hover]: r, [square]: r});
const flatSheets = 'every text node and painted surface is inside a marked element, and every panel measures flat';
const stageNotBuilt = "the stage's conditions (S1 to S5, and the centre rules (i) and (ii)) are not built in this judge yet";
const zero = {[cap]: 'elements let off as following time: 0'}; // a screen with none says zero
export const unsaid = (f, observations) => Object.entries(f.says ?? {}).filter(([clause, words]) => !observations.some(o => o.clause === clause && o.reason.includes(words)))
  .map(([clause, words]) => ({clause, want: 'reason holding: ' + words, got: observations.filter(o => o.clause === clause).map(o => o.result + ': ' + o.reason)}));

export const fixtures = [
  {...fx('ok', 'wide', {[stage]: U, [cap]: S, [runs]: S, [count]: S, [chips]: S, [text]: S, [touch]: U, [wings]: U}, {...zero, [runs]: 'changed twice: '}),
    listed: ['frame.settled: no readout, the quiet alone', '"quietAlone":["ok-wide"]', /plain: [^|]*; level named, no readout \|/, /held: [^|]*; level not named, no readout \|/]}, // the wait on frame.settled (tree.mjs): a page with no readout says so
  fx('ok', 'medium', {[stage]: U, [cap]: S, [runs]: S, [count]: S, [one]: S, [chips]: S, [text]: S}, zero),
  fx('ok', 'phone', {[stage]: U, [cap]: S, [runs]: S, [count]: S, [sheets]: S, [chips]: S, [text]: S, ...angles(N)}, {...zero, [edge]: flatSheets, [hover]: flatSheets, [square]: flatSheets}),
  fx('ok', 'tablet', {[stage]: U, [cap]: S, [runs]: S, [count]: S, [sheets]: S, [chips]: S, [text]: S, ...angles(N)}, {...zero, [edge]: flatSheets}),
  fx('unmarked-panel', 'wide', {[count]: F, [chips]: U, [wings]: U}),
  fx('unmarked-text', 'wide', {[count]: F}),
  fx('too-many-supporting', 'wide', {[count]: F}),
  fx('two-main', 'wide', {[count]: F}),
  fx('two-panels-medium', 'medium', {[one]: F, [count]: S}),
  fx('weight-400', 'wide', {[text]: F, [count]: S}),
  fx('uppercase', 'medium', {[text]: F}),
  fx('shouting', 'phone', {[text]: F}),
  fx('title-case', 'wide', {[text]: F}, {[text]: 'only by the rule "every word capitalised", whose numbers 3 words and 4 letters are provisional'}),
  fx('unequal-figures', 'wide', {[text]: F}),
  fx('unequal-figures', 'phone', {[text]: F}),
  fx('small-target', 'phone', {[touch]: F}),
  fx('small-target', 'wide', {[touch]: F}),
  fx('no-notice', 'wide', {[chips]: F}),
  fx('no-notice', 'phone', {[chips]: F}),
  fx('notice-is-a-chip', 'wide', {[chips]: F}),
  fx('two-notices', 'medium', {[chips]: F}),
  fx('notice-under-top-line', 'wide', {[chips]: F}),
  fx('notice-under-top-line', 'medium', {[chips]: F}),
  fx('notice-under-top-line', 'phone', {[chips]: S}),
  fx('notice-turned', 'wide', {[chips]: F}),
  fx('notice-covered', 'wide', {[chips]: F}),
  fx('notice-cut-by-window', 'phone', {[chips]: F}),
  fx('bottom-line-on-window-edge', 'phone', {[chips]: F}),
  fx('bottom-line-on-window-edge', 'wide', {[chips]: S}),
  fx('bottom-line-far-above-sheet', 'phone', {[chips]: F}),
  fx('bottom-line-far-above-sheet', 'tablet', {[chips]: F}),
  fx('bottom-line-on-sheet', 'phone', {[chips]: F}),
  fx('bottom-line-20-above-sheet', 'phone', {[chips]: S}),
  fx('chip-over-heart', 'wide', {[chips]: F, [count]: S}),
  fx('chip-over-heart', 'medium', {[chips]: F}),
  fx('four-chips', 'wide', {[chips]: F}),
  fx('chip-left', 'wide', {[chips]: F, [count]: S}),
  fx('chrome-wrapper', 'wide', {[count]: F, [chips]: F}),
  fx('turned-sheet', 'phone', {[sheets]: F, [count]: F, ...angles(F)}),
  // Below the medium breakpoint the angles are not applicable only from a whole census: words outside every marked element leave them unproven.
  fx('unmarked-text', 'phone', angles(U)),
  fx('floating-sheet', 'phone', {[sheets]: F}),
  fx('sheet-role-above-medium', 'wide', {[count]: F}),
  fx('sheet-role-above-medium', 'medium', {[count]: F}),
  fx('sheet-is-main', 'phone', {[count]: S, [sheets]: S}),
  fx('sheet-is-main', 'tablet', {[count]: S, [sheets]: S}),
  fx('two-sheets', 'phone', {[count]: F}),
  fx('sheet-and-main', 'phone', {[count]: F}),
  fx('panel-across-centre', 'wide', {[count]: F, [wings]: F}),
  fx('cover-all', 'wide', {[cap]: F}),
  fx('text-transparent', 'wide', {[cap]: F}),
  fx('text-transparent', 'phone', {[cap]: F}),
  fx('text-1px', 'medium', {[cap]: F}),
  fx('cover-left-45', 'wide', {[cap]: F}),
  fx('cover-left-45', 'phone', {[cap]: F}),
  fx('blur-20', 'wide', {[cap]: F}),
  fx('blur-20', 'tablet', {[cap]: F}),
  fx('small-capitals', 'wide', {[cap]: F}),
  fx('faded-out', 'wide', {[cap]: F}),
  fx('screen-reader-text', 'wide', {[cap]: S, [count]: S, [text]: S}),
  fx('text-in-short-box', 'wide', {[cap]: F}),
  fx('popover-on-arrival', 'wide', {[count]: U, [runs]: S}),
  fx('popover-on-arrival', 'phone', {[count]: U}),
  fx('popover-over-heart', 'wide', {[count]: F}),
  fx('pointer-mark', 'wide', {[chips]: U, [count]: S}),
  fx('big-mark', 'wide', {[chips]: F}),
  fx('mark-takes-pointer', 'medium', {[chips]: F}),
  fx('hairline', 'wide', {[hair]: U, [count]: S, [chips]: S, [cap]: S, [runs]: S}),
  fx('six-hairlines', 'wide', {[hair]: F}),
  fx('hairline-boxed-label', 'wide', {[hair]: F, [count]: F}),
  fx('hairline-outside-layer', 'medium', {[hair]: F}),
  fx('card-cut-by-window', 'wide', {[runs]: F}),
  fx('card-cut-by-window', 'medium', {[runs]: F}),
  fx('line-below-window', 'wide', {[runs]: F}),
  fx('rows-cut-by-scroller', 'wide', {[runs]: S, [cap]: S}),
  fx('rows-cut-by-scroller', 'medium', {[runs]: S, [cap]: S}),
  fx('rows-cut-by-scroller', 'phone', {[runs]: S, [cap]: S}),
  // The window-edge ruling: a scrolling box whose edge lies on the window's edge is the cutter, and what it holds is judged at the stops.
  fx('sheet-body-on-window-edge', 'phone', {[runs]: S, [cap]: S}),
  fx('sheet-body-on-window-edge', 'tablet', {[runs]: S, [cap]: S}),
  fx('sheet-body-0.4-above-window-edge', 'phone', {[runs]: S, [cap]: S}),
  fx('fixed-body-on-window-edge', 'phone', {[runs]: F, [cap]: F}, {[runs]: 'cut by the window, lie outside it, or are cut by a box that cannot scroll'}),
  fx('sheet-body-past-window-edge', 'phone', {[runs]: F, [cap]: F}, {[runs]: 'cut by the window, lie outside it, or are cut by a box that cannot scroll'}),
  fx('whole-kinds-in-sheet-body-on-window-edge', 'phone', {[runs]: S, [cap]: S}),
  fx('cut-beside-sheet-body-on-window-edge', 'phone', {[runs]: F}, {[runs]: 'cut by the window, lie outside it, or are cut by a box that cannot scroll'}),
  fx('wide-row-in-sheet-body-on-window-edge', 'phone', {[runs]: F, [cap]: F}),
  fx('rail-on-window-edge', 'phone', {[runs]: S, [cap]: S}),
  fx('fixed-rail-on-window-edge', 'phone', {[runs]: F, [cap]: F}),
  fx('scroller-in-top-line', 'medium', {[runs]: F}),
  fx('scroller-starts-part-way', 'medium', {[runs]: F}),
  fx('scroller-in-panel-with-no-heading', 'medium', {[runs]: U}),
  fx('unseen-text-in-scroller', 'medium', {[cap]: F}),
  fx('scroller-in-scroller', 'medium', {[cap]: U}),
  fx('scroller-too-long', 'medium', {[cap]: U}),
  fx('figure-out-of-view-in-scroller', 'wide', {[runs]: S}),
  fx('figure-out-of-view-in-scroller', 'medium', {[runs]: S}),
  fx('figure-taller-than-scroller', 'wide', {[runs]: F}),
  fx('figure-taller-than-scroller', 'medium', {[runs]: F}),
  fx('cut-by-fixed-box', 'wide', {[runs]: F, [cap]: F}),
  fx('block-hidden-by-fixed-box', 'medium', {[runs]: F}),
  fx('layer-hidden-by-fixed-box', 'medium', {[runs]: F}),
  fx('text-below-window', 'wide', {[cap]: F}),
  fx('text-below-window', 'phone', {[cap]: F}),
  fx('line-wider-than-window', 'phone', {[runs]: F, [cap]: F}),
  fx('line-wider-than-window-clipped', 'phone', {[runs]: F, [cap]: F}),
  fx('fill-keeps-changing', 'wide', {[cap]: U}),
  fx('fill-changes-under-judge', 'wide', {[cap]: U}),
  {...fx('readout-agrees', 'wide', {[stage]: U}), listed: ['frame.settled: the readout (version 1) has no such key, the quiet alone', '"quietAlone":["readout-agrees-wide"]']},
  fx('readout-agrees', 'phone', {[stage]: U}),
  // The version guard (readout.mjs). The first page's readout says version 2 and carries the keys version 2 adds; it is judged
  // as the page of version 1 above is. The second says version 3, which the judge has not read the keys of: the judge must
  // refuse that page with these words, and judges nothing on it. A pass in which either goes otherwise stops at the self-test.
  {...fx('readout-version-2', 'wide', {[stage]: U}), listed: [/plain: [^|]*frame\.settled: true after \d+ ms of waiting, \d+ ms after the mark \(asked 1 time\(s\)\); at the reading: frame\.settled true, frame\.atRest true/,
    /held: [^|]*at the reading: frame\.settled true, frame\.atRest true/, /reduced: [^|]*at the reading: frame\.settled true, frame\.atRest true/, '"quietAlone":[]', '"unsettled":[]', '"settledNotAtRest":[]', '"notSettledAtReading":[]']},
  // FRAME.ATREST (lead, 5 December 2026, 9:01 AM MT: "A page is AT REST for a reader when one reading finds frame.settled true,
  // frame.atRest true, and the layer's word `held` or `none`. A reading begins only then"). This page's readout says settled true
  // and atRest false for good: the wait for rest runs out in each visit, the view is void and the sentence names frame.atRest;
  // the line says both words in each visit, and the view is listed. WHAT CHANGED HERE AND WHY: until 9:51 AM MT this page was
  // judged as the page above and its `voided` list was empty, by the 6:04 AM ruling ("it decides nothing"), which the lead
  // superseded for this page at 9:51 AM MT. A tightening: the page asks more of the judge than it did, and nothing less.
  {...fx('readout-version-2-not-at-rest', 'wide', {[stage]: U, [runs]: U}, {[runs]: 'the page was not at rest inside the 15000 ms it is waited for after the ready mark (provisional figure; plain visit): frame.atRest was false'}), listed: [/plain: [^|]*at the reading: frame\.settled true, frame\.atRest false/, /held: [^|]*at the reading: frame\.settled true, frame\.atRest false/,
    /reduced: [^|]*at the reading: frame\.settled true, frame\.atRest false/, '"settledNotAtRest":[{"id":"readout-version-2-not-at-rest-wide","visit":"plain"},{"id":"readout-version-2-not-at-rest-wide","visit":"held"},{"id":"readout-version-2-not-at-rest-wide","visit":"reduced"}]', '"voided":[{"id":"readout-version-2-not-at-rest-wide","sentence":"the page was not at rest inside the 15000 ms', '"unsettled":[]',
    '"notAtRest":[{"id":"readout-version-2-not-at-rest-wide","visit":"plain","missing":["frame.atRest"]},{"id":"readout-version-2-not-at-rest-wide","visit":"held","missing":["frame.atRest"]},{"id":"readout-version-2-not-at-rest-wide","visit":"reduced","missing":["frame.atRest"]}]',
    /plain: [^|]*frame\.settled: true, and the page not at rest in 15000 ms \(asked \d+ time\(s\); missing frame\.atRest\)/]},
  // THE REST READER (rest.mjs; lead, 5 December 2026, 9:16 AM MT, point 4, and 9:51 AM MT). Every other page of this table says
  // the label layer's word `none` (fixtures/page.html). Seven pages, all at the medium size, so in the second part of the live
  // fixture test (readings.mjs, fixtureParts):
  //   pending then held: the wait is seen to ask four times in each visit, and the page is then judged;
  //   pending for ever, on a page with no readout: void when the bound runs out, naming data-hairlines;
  //   no word, ever: waited for the whole bound in each visit (lead, 10:30 AM MT: "an absent element waits under the same bound and
  //   is `unstated` only when the bound ends with none"), then unstated, every clause read from the page unproven with the
  //   sentence, listed, not void. Its wanted line changed with that ruling: it wanted one asking, it wants the bound;
  //   no word until the third asking of the readout, then held: the wait is seen to ask four times, and the page is then judged;
  //   held when the reading begins and pending before it ends: void, by the look after the reading;
  //   held at both looks and pending for a moment between them: void, by the change of the word alone;
  //   two elements with the word: unstated, with the count said.
  // A word that is none of the three ("unstated, with the word it said") has no page: the rest tests and the rest-judge tests hold it, with no browser.
  {...fx('readout-version-2-layer-pending-then-held', 'medium', {[runs]: S}), listed: [/plain: [^|]*frame\.settled: true after [1-9]\d{2,} ms of waiting, \d+ ms after the mark \(asked 4 time\(s\)\); at the reading: frame\.settled true, frame\.atRest true; label layer: held to held \(rest asked 4 time\(s\) in \d+ ms\); level named/,
    /held: [^|]*\(asked 4 time\(s\)\); at the reading: frame\.settled true, frame\.atRest true; label layer: held to held /, /reduced: [^|]*\(asked 4 time\(s\)\); at the reading: frame\.settled true, frame\.atRest true; label layer: held to held /, '"voided":[]', '"notAtRest":[]', '"lostRest":[]', '"unstated":[]']},
  {...fx('rest-layer-pending-for-ever', 'medium', {[runs]: U}, {[runs]: 'the page was not at rest inside the 15000 ms it is waited for after the ready mark (provisional figure; plain visit): data-hairlines was "pending"'}),
    listed: [/plain: [^|]*; frame\.settled: no readout, the quiet alone; label layer: pending to pending \(rest asked \d\d+ time\(s\) in 15\d{3} ms\); level named, no readout \|/, '"quietAlone":["rest-layer-pending-for-ever-medium"]', '"unstated":[]',
      '"notAtRest":[{"id":"rest-layer-pending-for-ever-medium","visit":"plain","missing":["data-hairlines"]},{"id":"rest-layer-pending-for-ever-medium","visit":"held","missing":["data-hairlines"]},{"id":"rest-layer-pending-for-ever-medium","visit":"reduced","missing":["data-hairlines"]}]']},
  {...fx('rest-layer-no-word', 'medium', {[runs]: U}, {[runs]: 'the label layer\'s word is unstated (plain visit): the page has no data-hairlines'}),
    listed: [/plain: [^|]*; label layer: unstated \(the page has no data-hairlines\) to unstated \(the page has no data-hairlines\) \(rest asked \d\d+ time\(s\) in 15\d{3} ms\); level named, no readout \|/,
      '"unstated":[{"id":"rest-layer-no-word-medium","sentence":"the label layer\'s word is unstated (plain visit): the page has no data-hairlines"}]', '"voided":[]', '"notAtRest":[]']},
  {...fx('readout-version-2-layer-word-comes-late', 'medium', {[runs]: S}), listed: [/plain: [^|]*\(asked 4 time\(s\)\); at the reading: frame\.settled true, frame\.atRest true; label layer: held to held \(rest asked 4 time\(s\) in \d+ ms\); level named/,
    /held: [^|]*; label layer: held to held \(rest asked 4 time\(s\)/, /reduced: [^|]*; label layer: held to held \(rest asked 4 time\(s\)/, '"voided":[]', '"notAtRest":[]', '"lostRest":[]', '"unstated":[]']},
  {...fx('readout-version-2-layer-held-then-pending', 'medium', {[runs]: U, [stage]: U}, {[runs]: 'the page was at rest when the reading began and not when it ended (plain visit): data-hairlines was "pending"'}),
    listed: [/plain: [^|]*; label layer: held to pending \(rest asked 1 time\(s\) in \d+ ms\), its word changed 1 time\(s\) after the reading began; level named/, /held: [^|]*; label layer: held to pending /, /reduced: [^|]*; label layer: held to pending /, '"notAtRest":[]', '"unstated":[]', '"noLookAfter":[]',
      '"wordChanged":[{"id":"readout-version-2-layer-held-then-pending-medium","visit":"plain","changes":1},{"id":"readout-version-2-layer-held-then-pending-medium","visit":"held","changes":1},{"id":"readout-version-2-layer-held-then-pending-medium","visit":"reduced","changes":1}]',
      '"lostRest":[{"id":"readout-version-2-layer-held-then-pending-medium","visit":"plain","lost":["data-hairlines"]},{"id":"readout-version-2-layer-held-then-pending-medium","visit":"held","lost":["data-hairlines"]},{"id":"readout-version-2-layer-held-then-pending-medium","visit":"reduced","lost":["data-hairlines"]}]',
      '"voided":[{"id":"readout-version-2-layer-held-then-pending-medium","sentence":"the page was at rest when the reading began and not when it ended (plain visit): data-hairlines was \\"pending\\""}]']},
  // held at both looks, and pending for a moment between them (lead, 11:05 AM MT: a change of the word after a reading began
  // voids it): void by the change alone, on each of the three visits; the looks lose nothing, and nothing is unstated.
  {...fx('readout-version-2-layer-held-pending-held', 'medium', {[runs]: U, [stage]: U}, {[runs]: 'the label layer\'s word changed after the reading began (plain visit): 2 change(s) of data-hairlines, the first from "held" to "pending" on '}),
    listed: [/plain: [^|]*; label layer: held to held \(rest asked 1 time\(s\) in \d+ ms\), its word changed 2 time\(s\) after the reading began; level named/, /held: [^|]*; label layer: held to held \(rest asked 1 time\(s\) in \d+ ms\), its word changed 2 time\(s\) after the reading began; /,
      /reduced: [^|]*; label layer: held to held \(rest asked 1 time\(s\) in \d+ ms\), its word changed 2 time\(s\) after the reading began; /, '"notAtRest":[]', '"lostRest":[]', '"noLookAfter":[]', '"unstated":[]',
      '"wordChanged":[{"id":"readout-version-2-layer-held-pending-held-medium","visit":"plain","changes":2},{"id":"readout-version-2-layer-held-pending-held-medium","visit":"held","changes":2},{"id":"readout-version-2-layer-held-pending-held-medium","visit":"reduced","changes":2}]',
      /"voided":\[\{"id":"readout-version-2-layer-held-pending-held-medium","sentence":"the label layer's word changed after the reading began \(plain visit\): 2 change\(s\) of data-hairlines, the first from \\"held\\" to \\"pending\\" on [^"]+ \d+ ms after the ready mark"\}\]/]},
  {...fx('rest-layer-two-elements', 'medium', {[runs]: U}, {[runs]: 'the label layer\'s word is unstated (plain visit): 2 elements of the page have data-hairlines'}),
    listed: ['label layer: unstated (2 elements of the page have data-hairlines) to unstated (2 elements of the page have data-hairlines)', '"unstated":[{"id":"rest-layer-two-elements-medium","sentence":"the label layer\'s word is unstated (plain visit): 2 elements of the page have data-hairlines"}]', '"voided":[]']},
  {...fx('readout-version-3', 'wide', {}), refuses: 'says version 3; this judge knows 1, 2'},
  // THE LEVEL NAMED IN THE ADDRESS (readout.mjs, THE LEVEL; lead, 5 December 2026, 8:11 AM MT: "The plain and reduced addresses
  // carry tier=balanced. The judge refuses a visit whose readout does not state quality.held true, as the version guard
  // refuses ... a reading with a step inside it is void and named so ... Two fixture pages (stated, not stated)"). The first
  // page states it: judged as the page of version 2 is, and each visit's part of the line says whether the level was named,
  // what quality.held said and what quality.log and canvas.pixelRatio did between the reading's two looks. The second does not
  // state it at an address that names the level: refused with these words, and nothing judged on it. The third (one page more
  // than the order's two) states it and lets quality.log grow all the same: the reading is void and the sentence names the step.
  {...fx('readout-version-2-level-held', 'wide', {[stage]: U}), listed: [/plain: [^|]*; level named, quality\.held true; quality\.log 0 to 0, canvas\.pixelRatio 1 to 1 \|/,
    /held: [^|]*; level not named, quality\.held false; quality\.log 0 to 0, canvas\.pixelRatio 1 to 1 \|/, /reduced: [^|]*; level named, quality\.held true; quality\.log 0 to 0, canvas\.pixelRatio 1 to 1$/m, '"voided":[]']},
  {...fx('readout-version-2-level-not-held', 'wide', {}), refuses: 'does not say quality.held true at an address that names the level (tier=balanced), plain visit at /page.html?case=readout-version-2-level-not-held&tier=balanced, when the reading began: it says false'},
  {...fx('readout-version-2-level-steps', 'wide', {[stage]: U, [runs]: U}, {[runs]: 'the scene\'s frame-rate fallback took a step during the reading (plain visit): quality.log grew from '}),
    listed: [/plain: [^|]*; level named, quality\.held true; quality\.log \d+ to \d+, canvas\.pixelRatio 1 to 1 \|/, /held: [^|]*; level not named, quality\.held false; quality\.log 0 to 0, canvas\.pixelRatio 1 to 1 \|/,
      /"voided":\[\{"id":"readout-version-2-level-steps-wide","sentence":"the scene's frame-rate fallback took a step during the reading \(plain visit\): quality\.log grew from \d+ to \d+ entries, canvas\.pixelRatio stayed 1"\}\]/]},
  // THE WAIT ON frame.settled (now the rest reader's wait, rest.mjs; lead, 5 December 2026, 4:38 AM MT: "the judge waits for the mark, then for
  // frame.settled true, then for the quiet"). The first page's readout says false until 2,500 ms after its script ran: the
  // judge must be seen to have asked more than once and waited, in each of its three visits, and then judges the page as the
  // page of version 2 above. The second never says true, with tissue.reason "worker-failed": every clause the reading spoke for
  // is unproven with that word in the sentence, and the view is listed. A page with no readout (ok-wide) says so.
  {...fx('readout-version-2-settles-late', 'wide', {[stage]: U}), listed: [/plain: [^|]*frame\.settled: true after [1-9]\d{2,} ms of waiting, \d+ ms after the mark \(asked ([2-9]|\d\d) time\(s\)\)/,
    /held: [^|]*frame\.settled: true after [1-9]\d{2,} ms of waiting/, /reduced: [^|]*frame\.settled: true after [1-9]\d{2,} ms of waiting/, '"unsettled":[]', '"quietAlone":[]', '"voided":[]', /plain: [^|]*at the reading: frame\.settled true, frame\.atRest true/]},
  // ANIMATIONS WITH AN END, IN THE QUIET (lead, 5 December 2026, 6:34 AM MT). Both pages begin an animation with an end, by script,
  // at the judge's first asking of the readout: after the older rest wait, which found nothing running, and so in the wait on
  // frame.settled, on any machine. It changes nothing in the tree. On the first it lasts 1,200 ms: the quiet must be seen to wait
  // for it in all three visits, and the page is judged as it stands afterwards. On the second it lasts 60 s: the quiet's bound
  // runs out, the view is voided with the count and the name, and it is listed.
  // (On the judge before this wait the first page's painted cap height read unproven, "1 moving ... inside a running animation": the reading was begun in it.)
  {...fx('readout-version-2-animation-after-the-rest-wait', 'wide', {[stage]: U, [runs]: S, [cap]: S}), listed: [/plain: the quiet waited for 1 animation\(s\) with an end \(fx-late on p\); mark up/,
    /held: the quiet waited for 1 animation\(s\) with an end \(fx-late on p\); mark up/, /reduced: the quiet waited for 1 animation\(s\) with an end \(fx-late on p\); mark up/, '"voided":[]', '"animationsOutlastedTheQuiet":[]']},
  {...fx('readout-version-2-animation-outlasts-the-quiet', 'medium', {[runs]: U, [stage]: U}, {[runs]: '1 animation(s) with an end still ran when the 5000 ms the judge waits before a reading ran out (provisional figure; plain visit): fx-too-long on p'}),
    listed: [/plain: 1 animation\(s\) with an end still ran at the quiet's bound of 5000 ms \(fx-too-long on p\); mark up/,
      '"animationsOutlastedTheQuiet":[{"id":"readout-version-2-animation-outlasts-the-quiet-medium","visit":"plain","count":1,"names":["fx-too-long on p"]},{"id":"readout-version-2-animation-outlasts-the-quiet-medium","visit":"held","count":1,"names":["fx-too-long on p"]},{"id":"readout-version-2-animation-outlasts-the-quiet-medium","visit":"reduced","count":1,"names":["fx-too-long on p"]}]',
      '"voided":[{"id":"readout-version-2-animation-outlasts-the-quiet-medium","sentence":"1 animation(s) with an end still ran when']},
  {...fx('readout-version-2-never-settles', 'medium', {[runs]: U, [stage]: U}, {[runs]: 'the scene\'s readout did not say frame.settled true inside the 15000 ms the judge waits for it after the ready mark (provisional figure; plain visit): its tissue.reason was "worker-failed"',
    [stage]: 'No reading is taken again yet, so the clause is unproven. The voided reading said '}),
    listed: [/plain: [^|]*frame\.settled: not true in 15000 ms \(asked \d+ time\(s\); tissue\.reason "worker-failed"\)/, '"unsettled":[{"id":"readout-version-2-never-settles-medium","visit":"plain","reason":"worker-failed"},{"id":"readout-version-2-never-settles-medium","visit":"held","reason":"worker-failed"},{"id":"readout-version-2-never-settles-medium","visit":"reduced","reason":"worker-failed"}]',
      '"voided":[{"id":"readout-version-2-never-settles-medium","sentence":"the scene\'s readout did not say frame.settled true']},
  fx('readout-off-by-ten', 'wide', {[stage]: F}, {[stage]: 'disagree by more than 2 px (provisional)'}),
  fx('readout-on-dark-canvas', 'wide', {[stage]: F}),
  fx('readout-heart-joined-to-reflection', 'wide', {[stage]: F}),
  fx('readout-changes', 'wide', {[stage]: U}),
  fx('readout-not-frozen', 'wide', {[stage]: U}),
  fx('text-hidden-in-fixed-box', 'wide', {[cap]: F}),
  fx('text-scrolled-out', 'wide', {[cap]: S}),
  fx('text-scrolled-out', 'medium', {[cap]: S}),
  // The edge ruling: the ink decides, not the font's box. Both truths, and what the judge must say of each.
  fx('row-box-above-scroller-top', 'medium', {[runs]: S, [cap]: S}, {[cap]: 'held whole though a character box stood over a scrolling box\'s edge'}),
  fx('row-ink-at-scroller-top', 'medium', {[runs]: F, [cap]: F}, {[cap]: 'ink reaches the edge row; the picture cannot tell cut from touching'}),
  fx('row-pulled-above-scroller-top', 'medium', {[runs]: F, [cap]: F}, {[cap]: 'never came whole into view'}),
  fx('marked-capital-at-scroller-top', 'medium', {[runs]: U, [cap]: U}, {[cap]: 'not plain letters, digits or signs'}),
  fx('page-changes-at-scroller-top', 'medium', {[runs]: U, [cap]: U}, {[cap]: 'the page changes without the text'}),
  fx('text-in-closed-box', 'wide', {[cap]: S}),
  fx('small-text-in-inline-overflow', 'wide', {[cap]: F}),
  fx('page-longer', 'wide', {[runs]: F}),
  fx('page-longer', 'phone', {[runs]: F}),
  fx('no-capitals', 'wide', {[cap]: S}),
  fx('no-capitals-small', 'wide', {[cap]: F}),
  fx('slow-opening', 'wide', {[cap]: S, [runs]: S}),
  fx('never-rests', 'medium', {[cap]: U, [runs]: S}),
  // An animation with an end that runs from load for 60 s outlasts the older rest wait and the quiet's bound alike: the view is voided, and what the voided reading said is kept.
  {...fx('opening-too-long', 'medium', {[cap]: U, [runs]: U}, {[runs]: 'The voided reading said unproven: the page did not come to rest within 5000 ms'}), listed: ['"voided":[{"id":"opening-too-long-medium","sentence":"1 animation(s) with an end still ran when the 5000 ms the judge waits before a reading ran out (provisional figure; plain visit): fx-in on p']},
  fx('cut-by-window', 'medium', {[cap]: F}),
  fx('span-rule', 'wide', {[cap]: S, [text]: S}),
  fx('closed-details', 'medium', {[cap]: S}),
  fx('heart-low', 'phone', {[sheets]: F, [stage]: F}),
  fx('heart-small-in-tall-canvas', 'phone', {[sheets]: S, [stage]: U}),
  fx('heart-too-high', 'wide', {[stage]: F}),
  fx('heart-too-high', 'medium', {[stage]: F}),
  fx('heart-off-middle', 'wide', {[stage]: F}),
  fx('heart-off-middle', 'phone', {[stage]: F}),
  fx('no-heart', 'wide', {[stage]: F}),
  fx('no-heart', 'tablet', {[stage]: F}),
  // The beating check at the plain address, untouched (lead's ruling 14).
  fx('beat-time-stands', 'wide', {[runs]: F}),
  fx('beat-no-events', 'wide', {[runs]: U}),
  fx('beat-picture-stands', 'wide', {[runs]: F}),
  fx('beat-picture-stands', 'phone', {[runs]: F}),
  fx('beat-outside-heart-only', 'wide', {[runs]: F}),
  fx('beat-held-at-plain', 'medium', {[runs]: F}),
  fx('beat-stops-under-reduced-motion', 'wide', {[runs]: F}),
  fx('beat-stops-under-reduced-motion', 'tablet', {[runs]: F}),
  // The change is to be seen twice (lead, 5 December 2026, 3:37 AM MT). One arrival inside the heart after the first picture, then
  // nothing: read as a beat before that ruling. The beating page is `ok`, whose reason must name two pairs.
  fx('readout-one-arrival', 'wide', {[runs]: F}, {[runs]: 'changed once (a to b1 by '}),
  fx('readout-one-arrival', 'phone', {[runs]: F}, {[runs]: 'and then stood for '}),
  fx('page-error-under-reduced-motion', 'medium', {[runs]: F}),
  fx('page-error', 'wide', {[runs]: F}),
  fx('console-error', 'medium', {[runs]: F}),
  // THE TREE WATCH, the quiet wait and the img rule (tree.mjs). `listed`: words or patterns that the view's own line and lists
  // at the end of a pass must hold (tree.mjs, unlisted).
  // A page that changes while it is read: the reading is void and every clause of the view is unproven, with what changed.
  fx('tree-changes-during', 'wide', {[runs]: U, [count]: U, [chips]: U, [text]: U, [cap]: U}, {[runs]: 'the page changed during the reading', [count]: 'No reading is taken again yet, so the clause is unproven. The voided reading said '}),
  {...fx('tree-changes-during', 'phone', {[runs]: U, ...angles(N)}, {[runs]: 'element put in (span in body)'}), listed: ['"voided":[{"id":"tree-changes-during-phone","sentence":"the page changed during the reading']},
  // The watch keeps 400 rows. A change that comes after they are full is in its count and not among them: the view is voided by the count.
  {...fx('tree-rows-full-then-changes', 'medium', {[runs]: U}, {[runs]: 'none of them among the 400 rows the watch kept'}), listed: ['"voided":[{"id":"tree-rows-full-then-changes-medium","sentence":"the page changed after the reading began (plain visit): ', '"changedAfterReady":["tree-rows-full-then-changes-medium"]', /plain: mark up \d+; \d+ counted change\(s\) after the mark, the last /]},
  // A page that never stays still for the quiet count: the wait is bounded, says that it was not reached, and the reading is void.
  {...fx('tree-never-still', 'medium', {[runs]: U}, {[runs]: 'the page was not quiet for 200 ms inside the 5000 ms the judge waits before a reading (provisional figures; plain visit)'}), listed: ['quiet not reached in 5000 ms', '"voided":[{"id":"tree-never-still-medium","sentence":"the page was not quiet for 200 ms']},
  // The ready mark taken down under the reading: a change by name, with what the page said it waited for.
  {...fx('tree-mark-withdrawn', 'wide', {[runs]: U}, {[runs]: 'ready mark withdrawn (data-heart-waits: "things")'}), listed: [/mark up \d+, down \d+ \(data-heart-waits: "things"\), up \d+/, '"markNotOnceUp":["tree-mark-withdrawn-wide"]']},
  // The same fall, timed by the judge's own asking of the readout and by no clock (lead, 5 December 2026, 4:28 PM MT: "the same
  // page gets the same word whenever the census lands ... A mark that was seen up and is later found down is the changed-page
  // case"): the first page's census is read inside the fall, the second's before it. One word for both, and the same sentence.
  fx('readout-mark-down-under-the-census', 'wide', {[runs]: U, [stage]: U}, {[runs]: 'ready mark withdrawn (data-heart-waits: "things")'}),
  fx('readout-mark-down-after-the-census', 'wide', {[runs]: U, [stage]: U}, {[runs]: 'ready mark withdrawn (data-heart-waits: "things")'}),
  // The mark taken down before the reading and standing again later: the judge waits for it again, reads then, and nothing is
  // void. The fall is still a counted change after the mark, and the view is listed for it.
  {...fx('tree-mark-down-before-reading', 'medium', {[runs]: S, [count]: S}), listed: [/waited for the mark again 1 time\(s\); mark up \d+, down \d+ \(data-heart-waits: "things"\), up \d+; 1 counted change\(s\) after the mark/, '"voided":[]', '"changedAfterReady":["tree-mark-down-before-reading-medium"]']},
  // A canvas given another width under the reading.
  fx('tree-canvas-resized', 'wide', {[runs]: U}, {[runs]: 'canvas width changed (canvas from '}),
  // Attributes, characters and hidden text nodes change all the time, as on a beating page of the product: nothing is counted,
  // nothing is void, and the totals are in the record.
  {...fx('tree-not-counted', 'wide', {[runs]: S, [count]: S}), listed: [/plain: mark up \d+; no counted change after the mark; not counted after the mark: [1-9]\d* attribute\(s\), [1-9]\d* character change\(s\), [1-9]\d* hidden text node\(s\)/, '"changedAfterReady":[]', '"voided":[]']},
  {...fx('tree-not-counted', 'phone', {[runs]: S}), listed: [/held: mark up \d+; no counted change after the mark; not counted after the mark: [1-9]\d* attribute\(s\)/]},
  // An img not complete at the mark is waited for: the reading is of the page with the img in it.
  {...fx('tree-img-late', 'wide', {[runs]: F}), listed: ['"imgs":[]', '"voided":[]']},
  {...fx('tree-img-late', 'phone', {[runs]: F}), listed: ['"imgs":[]', '"voided":[]']},
  // An img that never loads: the wait ends at its bound, the reading is taken, and the img is printed by its address.
  {...fx('tree-img-never', 'medium', {[runs]: S}), listed: [/"visit":"plain","address":"http:\/\/127\.0\.0\.1:\d+\/tall\.svg","state":"not loaded when the wait ended"/, /"visit":"held","address":"http:\/\/127\.0\.0\.1:\d+\/tall\.svg","state":"not loaded when the wait ended"/]},
  fx('missing-file', 'phone', {[runs]: F}),
  fx('outside-request', 'tablet', {[runs]: F}),
  // Elements that follow time (data-follows-time), measured at the plain address and the still one. Each screen says how many were let off.
  fx('follows-place', 'wide', {[cap]: S}, {[cap]: 'elements let off as following time: 1 (1 marked place: div.follower)'}),
  fx('follows-place', 'phone', {[cap]: S}, {[cap]: 'elements let off as following time: 1 (1 marked place: div.follower)'}),
  fx('follows-words', 'wide', {[cap]: S}, {[cap]: 'elements let off as following time: 1 (1 marked words: div.follower)'}),
  fx('follows-words', 'medium', {[cap]: S}, {[cap]: 'elements let off as following time: 1 (1 marked words: div.follower)'}),
  fx('follows-place-with-text', 'wide', {[cap]: U}, {[cap]: 'breaks its own condition: an element marked "place" holds no text'}),
  fx('follows-place-size-differs', 'wide', {[cap]: U}, {[cap]: 'breaks its own condition: an element marked "place" keeps its width and height'}),
  fx('follows-place-child-moves', 'wide', {[cap]: U}, {[cap]: 'elements let off as following time: 1 (1 marked place: div.follower)'}),
  fx('mover-unmarked', 'wide', {[cap]: U}, zero),
  fx('follows-words-box-differs', 'wide', {[cap]: U}, {[cap]: 'breaks its own condition: an element marked "words" keeps its box'}),
  fx('follows-unknown-value', 'wide', {[cap]: U}, {[cap]: 'is not one of "place" and "words"'}),
  fx('follows-marked-at-one-address', 'wide', {[cap]: U}, {[cap]: 'carries the mark at one address only'}),
  // The stage mark (lead, 5 December 2026, 2:57 AM MT): a role of its own kind that covers nothing. Until its conditions S1 to S5 are
  // built, a view with a marked stage reads unproven on the stage clause with that sentence, and is never satisfied there. The window
  // and a clipping box above it may cut the stage's box: it is no cut surface, and both of its boxes are printed. An empty visible box fails.
  fx('stage-marked', 'wide', {[stage]: U, [cap]: S, [runs]: S, [count]: S, [chips]: S, [text]: S, [touch]: U, [wings]: U}, {[stage]: stageNotBuilt}),
  fx('stage-marked', 'medium', {[stage]: U, [cap]: S, [runs]: S, [count]: S, [one]: S, [chips]: S, [text]: S}, {[stage]: stageNotBuilt}),
  fx('stage-marked', 'phone', {[stage]: U, [cap]: S, [runs]: S, [count]: S, [sheets]: S, [chips]: S, [text]: S, ...angles(N)}, {[stage]: stageNotBuilt}),
  fx('stage-holds-words', 'wide', {[stage]: U, [count]: F}, {[stage]: stageNotBuilt, [count]: '1 text node(s) lie outside every marked element'}),
  fx('stage-holds-words', 'phone', {[stage]: U, [count]: F, ...angles(U)}, {[count]: '1 text node(s) lie outside every marked element'}),
  // The room's own paint (lead, 5 December 2026, 3:14 PM MT, after IN-1/wide failed the count on the stage slot of the product): "An
  // element whose nearest mark is the stage, which holds no text node and no control other than a canvas whose nearest mark is the
  // stage, is the room's own paint: not a panel, not counted under count." "It is not dropped silently. The audit names each such
  // element". With a text node in it, or a button in it, it is unmarked as before and the count fails as before.
  fx('stage-room-paint', 'wide', {[stage]: U, [cap]: S, [runs]: S, [count]: S, [chips]: S, [text]: S, [wings]: U},
    {[stage]: stageNotBuilt, [count]: '1 element(s) in the stage are the room\'s own paint, no panel, and are not counted: div.room at 576,64,768,522 px (no paint of its own; ::before image, its own box 584,104,752,482 px; ::after border, shadow, its own box 720,524,480,42 px)'}),
  fx('stage-room-paint-holds-words', 'wide', {[stage]: U, [count]: F}, {[count]: '1 painted surface(s) and 1 text node(s) lie outside every marked element'}),
  fx('stage-room-paint-holds-button', 'wide', {[stage]: U, [count]: F}, {[count]: '1 painted surface(s) and 0 text node(s) lie outside every marked element'}),
  fx('stage-cut-by-window', 'wide', {[stage]: U, [runs]: S, [count]: S, [cap]: S}, {[stage]: 'box -192,64,2304,522 px, visible box 0,64,1920,522 px'}),
  fx('stage-cut-by-window', 'medium', {[stage]: U, [runs]: S, [count]: S, [cap]: S}, {[stage]: 'box -128,64,1536,368 px, visible box 0,64,1280,368 px'}),
  fx('stage-cut-by-fixed-box', 'wide', {[stage]: U, [runs]: S, [count]: S, [cap]: S}, {[stage]: 'box 526,14,868,622 px, visible box 576,64,768,522 px'}),
  fx('stage-out-of-view', 'wide', {[stage]: F, [runs]: S, [count]: S}, {[stage]: 'has an empty visible box'}),
  fx('stage-out-of-view', 'phone', {[stage]: F, [runs]: S, [count]: S}, {[stage]: 'has an empty visible box'}),
  // The wide band (lead, 5 December 2026, 3:13 AM MT): "The judge reads it from the config by name, the width and
  // layout.breakpoints.wideMinHeight together. A window 1440 wide and under 940 high is medium." 940 was the number of that hour.
  // Lead, 6 December 2026, 7:43 AM MT: "The number is 840, as you measured it." A window 1440 wide and under 840 high is medium. The same page in three windows:
  // 1440 x 800 is judged as medium (one panel at a time is asked, the wide wings are not); 1440 x 840 and 1440 x 839 stand either side of the line.
  fxAt('ok', 1440, 800, {[stage]: U, [cap]: S, [runs]: S, [count]: S, [one]: S, [chips]: S, [text]: S}, zero),
  fxAt('ok', 1440, 839, {[stage]: U, [cap]: S, [runs]: S, [count]: S, [one]: S, [chips]: S, [text]: S}, zero),
  fxAt('ok', 1440, 840, {[stage]: U, [cap]: S, [runs]: S, [count]: S, [chips]: S, [text]: S, [touch]: U, [wings]: U}, zero),
  // THE HEART'S HEIGHT (lead's order, 5 December 2026, 4:50 PM MT; judge.mjs, heartHeight; the height tests). kit/02-SUBJECT.md line 119:
  // the heart's height on screen as a share of the window's, against the config's checks.heartFill.share and checks.heartFill.tolerance.
  // Asked on the wide Findings and Plan views, and on these pages at the wide size. A heart inside the range; one under it; one over
  // it; a readout whose box the pictures do not bear out (the claim is inside the range, the drawn body is under it: neither is
  // taken); and no readout at all, where heart and reflection are split by brightness alone.
  fx('readout-heart-height-inside', 'wide', {[height]: S}, {[height]: 'within 0.6291 to 0.7291 (checks.heartFill.share 0.6790648246546227, checks.heartFill.tolerance 0.05)'}),
  fx('readout-heart-height-short', 'wide', {[height]: F}, {[height]: 'under the least allowed 0.6291 (checks.heartFill.share 0.6790648246546227 less checks.heartFill.tolerance 0.05)'}),
  fx('readout-heart-height-tall', 'wide', {[height]: F}, {[height]: 'over the most allowed 0.7291 (checks.heartFill.share 0.6790648246546227 and checks.heartFill.tolerance 0.05)'}),
  fx('readout-heart-height-disagrees', 'wide', {[height]: U}, {[height]: 'disagree by more than 2 px (provisional), so which drawn body is the heart is not shown and its height is not read'}),
  fx('heart-height-no-readout', 'wide', {[height]: U}, {[height]: 'no scene readout on this page'}),
  // THE PANELS AND THE HEART'S SHAPE (lead's order, 5 December 2026, 4:50 PM and 5:34 PM MT; judge.mjs, panelsOutside; the cover tests).
  // "Panels stand in two wings outside the heart's outline." The heart's shape and each panel's paint are read from the judge's own
  // pictures, the marked elements hidden. The panels where they stand on every other page: none on the heart. An opaque panel over
  // the heart's side, and one of glass. A panel inside the heart's box in the corner its shape leaves bare: satisfied, which a box
  // could not say. An opaque panel over the heart with no readout, and with a readout whose box the pictures do not bear out: the
  // heart is not witnessed, so nothing is held to it. Below medium, a sheet that rises over the heart's lower part.
  // THE WHOLE HEART (lead, 5 December 2026, 7:08 PM and 7:13 PM MT; the whole tests): on the two pages with an opaque panel over the
  // heart's side the centre and the height read the heart with the marked elements hidden, so they read it whole and as the readout
  // gives it. Read from the pictures with the marks shown, the body ends short of the readout's box and the two disagree.
  fx('readout-panels-clear-of-heart', 'wide', {[outside]: S, [occ]: S}, {[outside]: 'none of the 2 panel(s) on this view paints a pixel on the heart\'s shape', [occ]: 'none of the 2 panel(s), 4 other marked element(s) and 11 line(s) of text on this view paints a pixel on the heart\'s shape'}),
  fx('readout-panels-clear-of-heart', 'medium', {[outside]: S, [occ]: S}, {[outside]: 'none of the 1 panel(s) on this view paints a pixel on the heart\'s shape', [occ]: 'none of the 1 panel(s), 4 other marked element(s) and 8 line(s) of text on this view paints a pixel on the heart\'s shape'}),
  fx('readout-panels-clear-of-heart', 'phone', {[outside]: S, [occ]: S}, {[outside]: 'none of the 1 panel(s) on this view paints a pixel on the heart\'s shape', [occ]: 'none of the 1 panel(s), 4 other marked element(s) and 8 line(s) of text on this view paints a pixel on the heart\'s shape'}),
  fx('readout-panel-over-heart', 'wide', {[outside]: F, [occ]: F, [stage]: U, [height]: F}, {[stage]: 'and is the readout\'s heart box within 2 px (sides differ by ', [height]: 'under the least allowed', [outside]: '1 of the 2 panel(s) on this view paints on the heart\'s shape: section.panel (supporting) on ', [occ]: 'paint on the heart\'s shape: section.panel (supporting) on '}),
  fx('readout-panel-over-heart', 'medium', {[outside]: F, [occ]: F, [stage]: U}, {[stage]: 'and is the readout\'s heart box within 2 px (sides differ by ', [outside]: '1 of the 1 panel(s) on this view paints on the heart\'s shape: section.panel (main) on ', [occ]: 'paint on the heart\'s shape: section.panel (main) on '}),
  fx('readout-glass-panel-over-heart', 'wide', {[outside]: F, [occ]: F}, {[outside]: '1 of the 2 panel(s) on this view paints on the heart\'s shape: section.panel (supporting) on ', [occ]: 'paint on the heart\'s shape: section.panel (supporting) on '}),
  fx('readout-panel-in-heart-box-corner', 'wide', {[outside]: S, [occ]: S}, {[outside]: 'the shape is read from the judge\'s pictures because the page states the heart\'s outline only as a box', [occ]: 'none of the 2 panel(s), 4 other marked element(s) and 11 line(s) of text on this view paints a pixel on the heart\'s shape'}),
  fx('panel-over-heart-no-readout', 'wide', {[outside]: U, [occ]: U}, {[outside]: 'no scene readout on this page, so which drawn body is the heart is not shown and no panel is held to it', [occ]: 'no scene readout on this page, so which drawn body is the heart is not shown and nothing is held to it'}),
  fx('readout-panel-over-heart-box-disagrees', 'wide', {[outside]: U, [occ]: U}, {[outside]: 'disagree by more than 2 px (provisional), so which drawn body is the heart is not shown and no panel is held to it', [occ]: 'disagree by more than 2 px (provisional), so which drawn body is the heart is not shown and nothing is held to it'}),
  fx('readout-sheet-over-heart', 'phone', {[outside]: F, [occ]: F}, {[outside]: '1 of the 1 panel(s) on this view paints on the heart\'s shape: section.panel (main) on ', [occ]: 'paint on the heart\'s shape: section.panel (main) on '}),
  // A panel whose box lies over the heart's side and which paints nothing in that part of it: what is read is the panel's paint.
  fx('readout-panel-box-over-heart-paints-nothing-there', 'wide', {[outside]: S, [occ]: S}, {[outside]: 'none of the 2 panel(s) on this view paints a pixel on the heart\'s shape', [occ]: 'none of the 2 panel(s), 4 other marked element(s) and 11 line(s) of text on this view paints a pixel on the heart\'s shape'}),
  // Panels with a 2 s fade of their own: hidden and shown again by the judge with no fade, so the last picture equals the first and
  // the capital height is read from every word as on any other page.
  fx('readout-panels-fade-by-transition', 'wide', {[outside]: S, [cap]: S}, {[outside]: 'none of the 2 panel(s) on this view paints a pixel on the heart\'s shape'}),
  // NOTHING COVERS THE HEART (lead's order, 5 December 2026, 4:50 PM MT, ruled 5:34 PM, 7:08 PM and 7:13 PM MT; judge.mjs, occluders;
  // the occlude tests). Every marked element, whatever its role, and every line of text is read against the heart's shape. The rows
  // above carry the clause where panels stand; these are its own pages. A chip, a card, a line of chrome and the notice over the
  // heart's middle: each fails it by its own paint and is named with its role; no panel paints there, so the panels' clause is
  // satisfied on the same page. A hairline's label on the heart: a line of text, named with its element and its words. A hairline's
  // line and dot on the heart, the label clear: not read. A panel that paints nothing over the heart and whose words lie on it:
  // satisfied for the panels, failed here by the words. A control with no text that is a panel's own and stands outside that
  // panel's box, over the heart: not read, since a marked element is read inside its own box.
  fx('readout-chip-over-heart-shape', 'wide', {[outside]: S, [occ]: F}, {[occ]: 'paint on the heart\'s shape: div.chip (chip) on '}),
  fx('readout-card-over-heart', 'wide', {[outside]: S, [occ]: F}, {[occ]: 'paint on the heart\'s shape: a.card (card) on '}),
  fx('readout-chrome-over-heart', 'wide', {[outside]: S, [occ]: F}, {[occ]: 'paint on the heart\'s shape: p.over (chrome) on '}),
  fx('readout-notice-over-heart', 'wide', {[outside]: S, [occ]: F}, {[occ]: 'paint on the heart\'s shape: span.notice (notice) on '}),
  fx('readout-hairline-label-over-heart', 'wide', {[outside]: S, [occ]: F}, {[occ]: 'paints on the heart\'s shape: span "Wall 11 mm" (line of text) on '}),
  fx('readout-hairline-label-fill-over-heart', 'wide', {[outside]: S, [occ]: F}, {[occ]: 'span (hairline label) on '}),
  fx('readout-hairline-line-and-dot-on-heart', 'wide', {[outside]: S, [occ]: S}, {[occ]: 'not read here: hairlines and their dots, controls with no text'}),
  fx('readout-panel-words-over-heart', 'wide', {[outside]: S, [occ]: F}, {[occ]: 'paint on the heart\'s shape: h2 "Findings" (line of text) on '}),
  fx('readout-bare-control-over-heart', 'wide', {[outside]: S, [occ]: S}, {[occ]: 'not read here: hairlines and their dots, controls with no text'}),
  // WHAT A CARD IS (lead, 5 December 2026, 5:05 PM MT; judge.mjs, cardOf; the card tests). All four conditions hold: the card no longer
  // waits, and the count is satisfied. Condition 1, 2 (two cases), 3 or 4 fails: a role fault of the panel kind, in the words of the
  // condition. No case named: unproven. Each sentence says what is not read of a card.
  fx('card-is-a-card', 'wide', {[count]: S}, {[count]: 'measures as its role; 1 element(s) marked card measure as cards (a.card for c-0417); not read of a card: its own line, its small heart, the stage ring, its glass, the arc, or any size'}),
  fx('card-is-a-card', 'medium', {[count]: S, [one]: S}),
  fx('card-is-a-card', 'phone', {[count]: S}),
  fx('card-address-written-short', 'wide', {[count]: S}, {[count]: '1 element(s) marked card measure as cards (a.card for c-0417)'}),
  fx('card-not-a-link', 'wide', {[count]: F}, {[count]: 'a card is itself one link, an `a` with an address: this is a `div`; not read of a card: its own line, its small heart, the stage ring, its glass, the arc, or any size'}),
  fx('card-names-two-cases', 'wide', {[count]: F}, {[count]: 'hold the patient of exactly one entry of config cases.list: these hold 2 (Tobias Vellquern, Lucia Fenquell); not read of a card'}),
  fx('card-address-of-another-case', 'wide', {[count]: F}, {[count]: 'the path is /app/case/c-0415/findings/ and the entry\'s (Tobias Vellquern, c-0417, opens on FI-1) is /app/case/c-0417/findings/; not read of a card'}),
  fx('card-holds-a-button', 'wide', {[count]: F}, {[count]: 'a card is one press and no panel: it holds a control or something that takes keyboard focus (button); not read of a card'}),
  fx('card-holds-a-heading', 'wide', {[count]: F}, {[count]: 'a card is one press and no panel: it holds a heading (h3); not read of a card'}),
  fx('card-heading-not-rendered', 'wide', {[count]: S}, {[count]: '1 element(s) marked card measure as cards (a.card for c-0417)'}),
  fx('card-scrolls-inside', 'wide', {[count]: F}, {[count]: 'a card is one press and no panel: something inside it scrolls (span.list); not read of a card'}),
  fx('card-names-no-case', 'wide', {[count]: U}, {[count]: 'claims card and names no case; not read of a card: its own line, its small heart, the stage ring, its glass, the arc, or any size'}),
  fx('card-names-no-case', 'medium', {[count]: U, [one]: U}, {[one]: 'cards or popovers are claimed and not yet verified'})
];
