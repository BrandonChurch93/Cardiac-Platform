// The judge's own pages and what each must be judged as. cli.mjs runs every
// one of these in the same browser before it looks at the product; the tests
// run them too. A clause not named for a fixture is not asserted there.
import {fileURLToPath} from 'node:url';

export const fixtureDir = fileURLToPath(new URL('./', import.meta.url));
const S = 'satisfied', F = 'failed', U = 'unproven';
const count = 'open-main-and-supporting-caps-excluding-cards-and-chips', one = 'one-panel-at-a-time', sheets = 'bottom-flat-sheets-and-top-heart-share',
  chips = 'flat-chrome-chip-position-and-maximum', text = 'glass-weight-case-tabular-figures', runs = 'application-runs', touch = 'minimum-touch-targets', wings = 'wide-wings', cap = 'painted-cap-height';
const fx = (name, size, expect) => ({name: name + '-' + size, size, path: '/page.html?case=' + name, expect});

export const fixtures = [
  fx('ok', 'wide', {[cap]: S, [runs]: S, [count]: S, [chips]: S, [text]: S, [touch]: U, [wings]: U}),
  fx('ok', 'medium', {[cap]: S, [runs]: S, [count]: S, [one]: S, [chips]: S, [text]: S}),
  fx('ok', 'phone', {[cap]: S, [runs]: S, [count]: S, [sheets]: S, [text]: S}),
  fx('ok', 'tablet', {[cap]: S, [runs]: S, [count]: S, [sheets]: S, [text]: S}),
  fx('unmarked-panel', 'wide', {[count]: F, [chips]: F, [wings]: F}),
  fx('unmarked-text', 'wide', {[count]: F}),
  fx('too-many-supporting', 'wide', {[count]: F}),
  fx('two-main', 'wide', {[count]: F}),
  fx('two-panels-medium', 'medium', {[one]: F, [count]: S}),
  fx('weight-400', 'wide', {[text]: F, [count]: S}),
  fx('uppercase', 'medium', {[text]: F}),
  fx('shouting', 'phone', {[text]: F}),
  fx('title-case', 'wide', {[text]: F}),
  fx('unequal-figures', 'wide', {[text]: F}),
  fx('unequal-figures', 'phone', {[text]: F}),
  fx('small-target', 'phone', {[touch]: F}),
  fx('small-target', 'wide', {[touch]: F}),
  fx('four-chips', 'wide', {[chips]: F}),
  fx('chip-left', 'wide', {[chips]: F, [count]: F}),
  fx('chrome-wrapper', 'wide', {[count]: F, [chips]: F}),
  fx('turned-sheet', 'phone', {[sheets]: F, [count]: F}),
  fx('floating-sheet', 'phone', {[sheets]: F}),
  fx('sheet-role-above-medium', 'wide', {[count]: F}),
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
  fx('card-cut-by-window', 'wide', {[runs]: F}),
  fx('card-cut-by-window', 'medium', {[runs]: F}),
  fx('line-below-window', 'wide', {[runs]: F}),
  fx('rows-cut-by-scroller', 'wide', {[runs]: U}),
  fx('cut-by-window', 'medium', {[cap]: U}),
  fx('span-rule', 'wide', {[cap]: S, [text]: S}),
  fx('closed-details', 'medium', {[cap]: S}),
  fx('heart-low', 'phone', {[sheets]: U}),
  fx('page-error', 'wide', {[runs]: F}),
  fx('console-error', 'medium', {[runs]: F}),
  fx('missing-file', 'phone', {[runs]: F}),
  fx('outside-request', 'tablet', {[runs]: F})
];
