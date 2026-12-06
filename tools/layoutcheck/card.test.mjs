// Runs under `npm test` (Vitest) and under `node --test`. No browser.
// WHAT A CARD IS (lead, 5 December 2026, 5:05 PM MT). An element that claims the role card is a card when all four hold at the size
// visited: (1) "It is itself one link: an `a` with an address"; (2) "Its painted words hold the patient of exactly one entry of
// config `cases.list`"; (3) "Its address is that entry's own: the path equals `routes.app` + the `pattern` of the screen whose
// `code` is the entry's `opensOn`, with the entry's `slug` where the pattern says `{case}`"; (4) "It is one press and no panel:
// nothing inside it is a control or takes keyboard focus (your census's own list of controls, the element itself left out); no
// heading inside it; nothing inside it scrolls; it carries no `data-layout-opened`; no other marked element stands inside it."
// All four: the card no longer waits. 1, 3 or 4 fails, or the words hold the patients of two or more entries: "a role fault of the
// panel kind in the words of the condition that failed". No entry's patient: unproven, "claims card and names no case". Not read,
// and each sentence says so: the card's own line, small heart, stage ring, glass, arc, any size.
// The census rows here are written by hand, as census.mjs writes them (a card's row carries `card`: its address as written, the
// path it resolves to, and the headings inside it). What a real browser puts there is held by the card pages (fixtures/index.mjs).
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {measure, CARD_NOT_READ} from './judge.mjs';

const config = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const none = {background: false, image: false, backdrop: false, border: false, shadow: false};
const row = (i, desc, over = {}) => ({i, desc, tag: desc.split(/[.#]/)[0], rect: [40, 200, 300, 120], laid: [300, 120], visible: [40, 200, 300, 120], role: null, opened: null, markedBy: -1, parent: -1,
  paint: none, transforms: [], opacity: 1, pointerEvents: 'auto', position: 'static', inTarget: false, ancestors: [], ...over});
const control = name => ({disabled: false, pointerEvents: 'auto', name, inline: false, reached: true});
const main = row(1, 'main', {rect: [0, 0, 1920, 1080], visible: [0, 0, 1920, 1080], role: 'main', markedBy: 1, paint: {...none, background: true}});
const PATH = '/app/case/c-0417/findings/';
const card = (over = {}) => row(2, 'a.card', {role: 'card', markedBy: 2, parent: 1, ancestors: [1], paint: {...none, background: true}, target: control('Tobias Vellquern'), card: {href: PATH, path: PATH, headings: []}, ...over});
const words = (text, over = {}) => ({text, rect: [52, 212, 160, 20], visible: [52, 212, 160, 20], parent: 2, parentDesc: 'a.card', markedBy: 2, inTarget: true, transforms: 0, ancestors: [2, 1], order: 4, heading: false,
  style: {fontFamily: 'x', fontSize: 16, fontWeight: 500, fontStyle: 'normal', textTransform: 'none', fontVariantNumeric: 'tabular-nums', fontFeatureSettings: 'normal', letterSpacing: 'normal', color: 'rgb(230, 230, 230)'}, lineHeightPx: 20, digits: {}, ...over});
const page = (elements, over = {}) => ({viewport: [1920, 1080], devicePixelRatio: 1, scroll: [0, 0], document: [1920, 1080], host: null, elements, runs: [words('Tobias Vellquern')], clippedToNothing: [], outOfView: [], scrollers: [], ...over});
const wide = {screen: 'FX-1', size: 'wide', width: 1920, height: 1080, band: 'wide'};
const read = (census, cfg = config) => { const m = measure(census, wide, cfg);
  return {faults: m.roleFaults.filter(f => f.role === 'card'), waits: m.unverified.filter(u => u.role === 'card'), cards: m.cards}; };
const ENDS = '; ' + CARD_NOT_READ;

test('the words that say what is not read', () => {
  assert.equal(CARD_NOT_READ, 'not read of a card: its own line, its small heart, the stage ring, its glass, the arc, or any size');
});

test('all four hold: the card no longer waits, and is named with its case', () => {
  const r = read(page([main, card()]));
  assert.deepEqual([r.faults, r.waits], [[], []]);
  assert.deepEqual(r.cards, [{element: 'a.card', i: 2, case: 'c-0417', patient: 'Tobias Vellquern', opensOn: 'FI-1', path: PATH}]);
  // the patient's name among other words, and in two text nodes
  const split = read(page([main, card()], {runs: [words('Thu 07:30', {order: 3}), words('Tobias', {order: 4}), words('Vellquern', {order: 5}), words('VT ablation', {order: 6})]}));
  assert.deepEqual([split.faults, split.waits, split.cards.length], [[], [], 1]);
  // the words are read in the order of their `order` figure, not in the order the record hands them (lead, 5 December 2026, 10:45 PM MT)
  const handedBackwards = read(page([main, card()], {runs: [words('VT ablation', {order: 6}), words('Vellquern', {order: 5}), words('Tobias', {order: 4}), words('Thu 07:30', {order: 3})]}));
  assert.deepEqual([handedBackwards.faults, handedBackwards.waits, handedBackwards.cards.map(c => c.case)], [[], [], ['c-0417']]);
  // another entry, whose screen is another: Lucia Fenquell opens on HO-3
  const other = read(page([main, card({card: {href: '/app/case/c-0415/handoff/export/', path: '/app/case/c-0415/handoff/export/', headings: []}})], {runs: [words('Lucia Fenquell')]}));
  assert.deepEqual([other.faults, other.waits, other.cards[0].case], [[], [], 'c-0415']);
});

test('condition 1: it is itself one link, an a with an address', () => {
  const div = read(page([main, card({desc: 'div.card', tag: 'div', target: undefined, card: {href: null, path: null, headings: []}})]));
  assert.deepEqual(div.waits, []); assert.equal(div.faults.length, 1);
  assert.deepEqual([div.faults[0].kind, div.faults[0].why], ['panel', 'a card is itself one link, an `a` with an address: this is a `div`' + ENDS]);
  const bare = read(page([main, card({target: undefined, card: {href: null, path: null, headings: []}})]));
  assert.equal(bare.faults[0].why, 'a card is itself one link, an `a` with an address: this `a` has no address' + ENDS);
  const empty = read(page([main, card({card: {href: '', path: '/fixtures/page.html', headings: []}})]));
  assert.equal(empty.faults[0].why, 'a card is itself one link, an `a` with an address: this `a` has no address' + ENDS);
  assert.deepEqual([div.cards, bare.cards, empty.cards], [[], [], []]);
  // an address on an element that is no `a` is no link: the address is the right one, and it is still a fault
  const dressed = read(page([main, card({desc: 'div.card', tag: 'div', target: undefined, card: {href: PATH, path: null, headings: []}})]));
  assert.deepEqual(dressed.faults.map(f => f.why), ['a card is itself one link, an `a` with an address: this is a `div`' + ENDS]); assert.deepEqual(dressed.cards, []);
});

test('condition 2: the painted words hold the patient of exactly one entry', () => {
  const two = read(page([main, card()], {runs: [words('Tobias Vellquern'), words('Lucia Fenquell', {order: 5})]}));
  assert.deepEqual(two.waits, []); assert.equal(two.faults.length, 1);
  assert.deepEqual([two.faults[0].kind, two.faults[0].why], ['panel', 'a card\'s painted words hold the patient of exactly one entry of config cases.list: these hold 2 (Tobias Vellquern, Lucia Fenquell)' + ENDS]);
  // no entry's patient: unproven, and no fault
  for (const runs of [[words('Wren 0417')], [], [words('Tobias'), words('ablation', {order: 5}), words('Vellquern', {order: 6})]]) {
    const no = read(page([main, card()], {runs}));
    assert.deepEqual(no.faults, []); assert.deepEqual(no.waits.map(u => u.why), ['claims card and names no case' + ENDS]); assert.deepEqual(no.cards, []);
  }
  // words outside the card are not the card's; words with no part in view are not painted
  const outside = read(page([main, card()], {runs: [words('Tobias Vellquern', {parent: 1, parentDesc: 'main', ancestors: [1], markedBy: 1})]}));
  assert.deepEqual(outside.waits.map(u => u.why), ['claims card and names no case' + ENDS]);
  const hidden = read(page([main, card()], {runs: [], outOfView: [words('Tobias Vellquern', {by: 'window'})]}));
  assert.deepEqual(hidden.waits.map(u => u.why), ['claims card and names no case' + ENDS]);
});

test('condition 3: its address is that entry\'s own', () => {
  for (const [path, why] of [['/app/case/c-0415/findings/', 'another case'], ['/app/case/c-0417/twin/scan/', 'another screen'], ['/app/case/c-0417/findings', 'no closing stroke'], ['/case/c-0417/findings/', 'not under routes.app'],
    ['/old/app/case/c-0417/findings/', 'the entry\'s own with more written before it']]) {
    const r = read(page([main, card({card: {href: path, path, headings: []}})]));
    assert.deepEqual(r.waits, [], why); assert.equal(r.faults.length, 1, why);
    assert.deepEqual([r.faults[0].kind, r.faults[0].why], ['panel', 'a card\'s address is its entry\'s own: the path is ' + path + ' and the entry\'s (Tobias Vellquern, c-0417, opens on FI-1) is ' + PATH + ENDS], why);
  }
  // the path is read, not the address as written: a query or a mark after it does not change the path
  const q = read(page([main, card({card: {href: PATH + '?tier=balanced#top', path: PATH, headings: []}})]));
  assert.deepEqual([q.faults, q.waits], [[], []]);
});

test('condition 4: one press and no panel', () => {
  const inside = (i, desc, over = {}) => row(i, desc, {parent: 2, ancestors: [2, 1], markedBy: 2, rect: [60, 260, 80, 48], visible: [60, 260, 80, 48], ...over});
  const one = (census, why) => { const r = read(census); assert.deepEqual(r.waits, [], why); assert.deepEqual(r.cards, [], why); assert.equal(r.faults.length, 1, why);
    assert.equal(r.faults[0].kind, 'panel'); assert.equal(r.faults[0].why, 'a card is one press and no panel: ' + why + ENDS); };
  one(page([main, card(), inside(3, 'button.more', {target: control('More')})]), 'it holds a control or something that takes keyboard focus (button.more)');
  one(page([main, card(), inside(3, 'span.t', {target: control('')})]), 'it holds a control or something that takes keyboard focus (span.t)');
  one(page([main, card({card: {href: PATH, path: PATH, headings: ['h3.name']}})]), 'it holds a heading (h3.name)');
  one(page([main, card()], {scrollers: [{i: 3, desc: 'div.list', role: null, markedBy: 2, ancestors: [2, 1]}]}), 'something inside it scrolls (div.list)');
  one(page([main, card()], {scrollers: [{i: 2, desc: 'a.card', role: 'card', markedBy: 2, ancestors: [1]}]}), 'it scrolls itself');
  one(page([main, card({opened: ''})]), 'it carries data-layout-opened');
  one(page([main, card(), inside(3, 'span.chip', {role: 'chip', markedBy: 3})]), 'another marked element stands inside it (span.chip, marked chip)');
  // several at once: one fault, each named
  one(page([main, card({opened: 'by-press', card: {href: PATH, path: PATH, headings: ['h3.name']}}), inside(3, 'button.more', {target: control('More')})]),
    'it holds a control or something that takes keyboard focus (button.more); it holds a heading (h3.name); it carries data-layout-opened');
  // an element inside that is no control, no heading, no scroller and not marked takes nothing from it
  const plain = read(page([main, card(), inside(3, 'span.dot', {paint: {...none, background: true}})]));
  assert.deepEqual([plain.faults, plain.waits, plain.cards.length], [[], [], 1]);
  // a control beside the card, not in it
  const beside = read(page([main, card(), row(3, 'button.more', {parent: 1, ancestors: [1], markedBy: 1, target: control('More')})]));
  assert.deepEqual([beside.faults, beside.waits], [[], []]);
});

test('more than one condition fails: each is its own fault; a fault and no name stand together', () => {
  const r = read(page([main, card({desc: 'div.card', tag: 'div', target: undefined, opened: '', card: {href: null, path: null, headings: []}})]));
  assert.deepEqual(r.faults.map(f => f.why), ['a card is itself one link, an `a` with an address: this is a `div`' + ENDS, 'a card is one press and no panel: it carries data-layout-opened' + ENDS]);
  const n = read(page([main, card({opened: ''})], {runs: [words('Wren 0417')]}));
  assert.deepEqual(n.faults.map(f => f.why), ['a card is one press and no panel: it carries data-layout-opened' + ENDS]);
  assert.deepEqual(n.waits.map(u => u.why), ['claims card and names no case' + ENDS]);
});

test('what cannot be read is unproven and says why: a record with no address, and no config', () => {
  const old = read(page([main, card({card: undefined})]));
  assert.deepEqual(old.faults, []);
  assert.deepEqual(old.waits.map(u => u.why), ['this record does not hold the card\'s address and the headings inside it, so the card is not measured' + ENDS]);
  const bare = read(page([main, card()]), null);
  assert.deepEqual(bare.faults, []);
  assert.deepEqual(bare.waits.map(u => u.why), ['no config was given, so the card is not measured' + ENDS]);
  // a config whose entry opens on a screen it does not hold
  const cfg = {...config, cases: {...config.cases, list: [{...config.cases.list[0], opensOn: 'ZZ-9'}]}};
  const lost = read(page([main, card()]), cfg);
  assert.deepEqual(lost.faults, []);
  assert.deepEqual(lost.waits.map(u => u.why), ['the config holds no screen ZZ-9 for the entry c-0417 to open on, so the card\'s address is not measured' + ENDS]);
});

test('two cards on a page are read each by itself', () => {
  const second = row(5, 'a.card', {role: 'card', markedBy: 5, parent: 1, ancestors: [1], rect: [40, 340, 300, 120], visible: [40, 340, 300, 120], paint: {...none, background: true}, target: control('Lucia Fenquell'),
    card: {href: PATH, path: PATH, headings: []}});
  const r = read(page([main, card(), second], {runs: [words('Tobias Vellquern'), words('Lucia Fenquell', {parent: 5, ancestors: [5, 1], markedBy: 5, order: 9})]}));
  assert.deepEqual(r.cards.map(c => c.case), ['c-0417']);
  assert.deepEqual(r.faults.map(f => [f.i, f.why]), [[5, 'a card\'s address is its entry\'s own: the path is ' + PATH + ' and the entry\'s (Lucia Fenquell, c-0415, opens on HO-3) is /app/case/c-0415/handoff/export/' + ENDS]]);
});

// The count's sentence names the cards that measure as cards and says what is not read of them, whatever the count reads.
import * as J from './judge.mjs';
const visit = {files: [], faults: [], load: {address: 'a', http: 200, finalPath: null, pageErrors: [], consoleErrors: [], failedRequests: [], badResponses: [], outsideRequests: []}};
const counted = census => { const got = J.judgeTuple({tuple: {...wide, path: '/x', id: 'FX-1/wide'}, config, configText: '', visit, census, probe: {fonts: [], styles: []}, picture: {width: 1920, height: 1080}, basis: (file, sentence) => ({file, line: 1, quote: sentence}), still: null})
  .observations.filter(o => o.clause === 'open-main-and-supporting-caps-excluding-cards-and-chips'); assert.equal(got.length, 1); return got[0]; };
// The judge reads nothing on a page whose heart is not ready: the host and its canvas, as the census writes them.
const HEART = [576, 64, 768, 522], heart = [row(6, 'div#priorbeat-heart', {parent: 1, ancestors: [1], rect: HEART, visible: HEART}), row(7, 'canvas', {parent: 6, ancestors: [6, 1], rect: HEART, visible: HEART, canvas: {backing: [768, 522]}})];
// The page's `main` with no mark, one panel marked main in the left wing with words of its own, then what the test adds, then the heart.
const bareMain = row(1, 'main', {rect: [0, 0, 1920, 1080], visible: [0, 0, 1920, 1080], screen: 'FX-1'});
const panel = row(3, 'section.panel', {role: 'main', markedBy: 3, parent: 1, ancestors: [1], rect: [38, 420, 461, 240], visible: [38, 420, 461, 240], paint: {...none, background: true}});
const panelWords = words('Findings', {parent: 3, parentDesc: 'section.panel', ancestors: [3, 1], markedBy: 3, inTarget: false, rect: [50, 432, 90, 20], visible: [50, 432, 90, 20], order: 1});
const ready = (elements, runs = []) => page([bareMain, panel, ...elements, ...heart], {host: {i: 6, rect: HEART, data: {heartReady: 'true'}}, runs: [panelWords, ...runs]});
test('the count says which elements measure as cards, and what is not read of a card', () => {
  const ok = counted(ready([card()], [words('Tobias Vellquern')]));
  assert.deepEqual([ok.result, ok.reason], ['satisfied', '1 main and 0 supporting; every surface and text node is inside a marked element that measures as its role; 1 element(s) marked card measure as cards (a.card for c-0417); ' + CARD_NOT_READ]);
  assert.deepEqual(ok.facts.cards, {measuredAsCards: [{element: 'a.card', i: 2, case: 'c-0417', patient: 'Tobias Vellquern', opensOn: 'FI-1', path: PATH}], notRead: CARD_NOT_READ});
  // one card that is a card and one that names no case: the words that say what is not read are said once
  const second = row(5, 'a.card', {role: 'card', markedBy: 5, parent: 1, ancestors: [1], rect: [40, 340, 300, 120], visible: [40, 340, 300, 120], paint: {...none, background: true}, target: control('Wren'), card: {href: PATH, path: PATH, headings: []}});
  const mixed = counted(ready([card(), second], [words('Tobias Vellquern'), words('Wren 0417', {parent: 5, ancestors: [5, 1], markedBy: 5, order: 9})]));
  assert.deepEqual([mixed.result, mixed.reason], ['unproven', '1 element(s) claim a role that does not count toward the caps (card or popover): a.card, claims card and names no case; ' + CARD_NOT_READ + '; 1 element(s) marked card measure as cards (a.card for c-0417)']);
  // no card on the page: the sentence is as it was
  const bare = counted(ready([]));
  assert.deepEqual([bare.result, bare.reason], ['satisfied', '1 main and 0 supporting; every surface and text node is inside a marked element that measures as its role']);
});
