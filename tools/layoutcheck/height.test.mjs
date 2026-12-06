// Runs under `npm test` (Vitest) and under `node --test`. No browser.
// stage/visible-heart-height-share (ordered by the lead, 5 December 2026, 4:50 PM MT). The kit: kit/02-SUBJECT.md line 119, "Heart
// size: on Findings and Plan screens at wide size the heart's height on screen stays within `checks.heartFill.tolerance` of the
// share measured from `K1` at Phase 0 and written to `checks.heartFill.share`"; the config's own word of how that share was
// made: "Measure the heart's height in K1 as a share of the picture's height."
// The still pictures' reading and the readout are written here by hand, as outline.mjs and visit.mjs write them. What a real
// browser makes of it is held by the readout-heart-height-* pages (fixtures/index.mjs).
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as J from './judge.mjs';
import {inventory} from './inventory.mjs';

const config = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const {share, tolerance} = config.checks.heartFill, W = 1920, H = 1080;
const none = {background: false, image: false, backdrop: false, border: false, shadow: false};
const row = (i, desc, over = {}) => ({i, desc, tag: desc.split(/[.#]/)[0], rect: [0, 0, W, H], laid: [W, H], visible: [0, 0, W, H], role: null, opened: null, markedBy: -1, parent: -1,
  paint: none, transforms: [], opacity: 1, pointerEvents: 'auto', position: 'static', inTarget: false, ancestors: [], ...over});
const page = (screen = 'FI-4') => ({viewport: [W, H], devicePixelRatio: 1, scroll: [0, 0], document: [W, H], host: {i: 2, rect: [0, 0, W, H], data: {heartReady: 'true'}},
  elements: [row(1, 'main', {screen}), row(2, 'div#priorbeat-heart', {parent: 1, ancestors: [1]}), row(3, 'canvas', {parent: 2, ancestors: [2, 1], canvas: {backing: [W, H]}})], runs: [], clippedToNothing: [], outOfView: [], scrollers: []});
const visit = {files: [], faults: [], load: {address: 'a', http: 200, finalPath: null, pageErrors: [], consoleErrors: [], failedRequests: [], badResponses: [], outsideRequests: []}};
// A heart `px` high in the still pictures, its middle at 0.411 of the window's height, and a readout that gives the same box.
const box = px => [760, Math.round(H * .411 - px / 2), 1160, Math.round(H * .411 - px / 2) + px];
const readout = (b, over = {}) => ({version: 1, frame: {frozen: true, timeMs: 0}, heart: {outline: b}, ...over});
const still = (b, said = b && readout(b), after = said) => ({record: {path: '/x', faults: [], load: {...visit.load, address: 'a?still'}}, census: null, readout: said ? {before: said, after} : null, ink: null, layout: null, scrolled: null, error: null,
  whole: {bodySum: 80, canvases: [[0, 0, W, H]], bodies: b ? 1 : 0, heart: b ? {box: b} : null, drawn: {bodies: b ? 1 : 0, largest: b ? {box: b} : null, next: []}}}); // the reading of pictures d and e (whole.test.mjs)
const tuple = (over = {}) => ({screen: 'FI-4', size: 'wide', width: W, height: H, band: 'wide', path: '/x', id: 'FI-4/wide', ...over});
const judge = (s, t = tuple()) => J.judgeTuple({tuple: t, config, configText: '', visit, census: page(t.screen), probe: {fonts: [], styles: []}, picture: {width: W, height: H}, basis: () => null, still: s});
const said = (s, t) => judge(s, t).observations.filter(o => o.clause === 'visible-heart-height-share');
const word = (s, t) => said(s, t).map(o => o.result);
const px = f => Math.round(f * H);

test('the figures are the config\'s own and no other', () => {
  assert.equal(typeof share, 'number'); assert.equal(typeof tolerance, 'number');
  const o = said(still(box(px(share))))[0];
  assert.deepEqual(o.facts.heartFill, {share, tolerance, lowest: share - tolerance, highest: share + tolerance});
  assert.equal(o.limit, 'stage');
});

test('a heart whose height on screen is within the tolerance of the share is satisfied; outside it, failed; each says what it read', () => {
  const at = px(share), low = Math.ceil((share - tolerance) * H), high = Math.floor((share + tolerance) * H);
  for (const h of [at, low, high]) {
    const [o] = said(still(box(h)));
    assert.equal(o.result, 'satisfied', h + ' px');
    assert.ok(o.reason.startsWith('the heart\'s drawn body is ' + h + ' px high in the still picture, ' + (h / H).toFixed(4) + ' of the window\'s ' + H + ' px'), o.reason);
    assert.equal(o.facts.heightPx, h); assert.equal(o.facts.heightShare, h / H);
  }
  for (const h of [low - 1, high + 1, 40]) {
    const [o] = said(still(box(h)));
    assert.equal(o.result, 'failed', h + ' px');
    assert.ok(o.reason.startsWith('the heart\'s drawn body is ' + h + ' px high in the still picture, ' + (h / H).toFixed(4) + ' of the window\'s ' + H + ' px') && o.reason.includes(h < at ? 'under' : 'over'), o.reason);
  }
  // nothing drawn at all, where the readout says so too: the heart has no height on screen
  // every sentence that reads a height prints the share read and the config's two figures by name (lead, 5 December 2026, 5:34 PM MT)
  for (const h of [at, low, high, low - 1, high + 1]) { const [o] = said(still(box(h)));
    for (const w of [(h / H).toFixed(4) + ' of the window', 'checks.heartFill.share ' + share, 'checks.heartFill.tolerance ' + tolerance]) assert.ok(o.reason.includes(w), w + ' in: ' + o.reason); }
  // the height is the pictures', not the readout's: a body one px under the least, and a readout that agrees within 2 px and says a height inside the range
  const b = box(low - 1), [byPicture] = said(still(b, readout([b[0], b[1] - .8, b[2], b[3] + .8])));
  assert.ok((low - 1 + 1.6) / H >= share - tolerance);
  assert.equal(byPicture.result, 'failed'); assert.equal(byPicture.facts.heightPx, low - 1); assert.ok(byPicture.reason.includes('the readout says ' + (low - 1 + 1.6).toFixed(1) + ' px high'), byPicture.reason);
  // nothing drawn at all: the pictures are what is measured, whatever the readout says or does not say
  for (const q of [readout(null), readout(box(at)), null, {error: 'boom'}]) { const [gone] = said(still(null, q));
    assert.equal(gone.result, 'failed'); assert.ok(gone.reason.startsWith('no pixel changed inside any canvas when the canvases were hidden'), gone.reason); assert.equal(gone.facts.heightPx, 0); }
});

test('unproven, with the reason, wherever the pictures and the readout do not make one witnessed frame', () => {
  const b = box(px(share)), far = box(px(share) - 40);
  const cases = [
    [null, 'this record holds no pictures d and e, so the whole heart is not read'],
    [still(b, null), 'no scene readout on this page'],
    [still(b, {error: 'boom'}), 'the scene readout threw: boom'],
    [still(b, readout(b), readout(far)), 'the scene readout changed between the first and the last still picture'],
    [still(b, readout(b, {frame: {frozen: false, timeMs: 0}})), 'the scene readout does not say the frame is frozen at the still address'],
    [still(b, readout(far)), 'the scene readout and the pictures disagree by more than 2 px (provisional)'],
    [still(far, readout(b)), 'the scene readout and the pictures disagree by more than 2 px (provisional)']];
  for (const [s, why] of cases) { const got = said(s); assert.equal(got.length, 1, why); assert.equal(got[0].result, 'unproven', why); assert.ok(got[0].reason.startsWith(why), got[0].reason); }
  // a heart of the wrong height is not failed on a frame that is not witnessed
  assert.deepEqual(word(still(box(40), readout(box(300)))), ['unproven']);
  assert.deepEqual(word(still(box(40), null)), ['unproven']);
});

test('a config that gives no figure makes no figure: unproven, naming the key', () => {
  for (const [fill, key] of [[undefined, 'checks.heartFill'], [{share: null, tolerance}, 'checks.heartFill.share'], [{share, tolerance: 'a'}, 'checks.heartFill.tolerance'], [{share: 0.03, tolerance: 0.05}, 'checks.heartFill'], [{share: 0.99, tolerance: 0.05}, 'checks.heartFill']]) {
    const [o] = J.judgeTuple({tuple: tuple(), config: {...config, checks: {...config.checks, heartFill: fill}}, configText: '', visit, census: page(), probe: {fonts: [], styles: []}, picture: {width: W, height: H}, basis: () => null, still: still(box(px(share)))})
      .observations.filter(x => x.clause === 'visible-heart-height-share');
    assert.equal(o.result, 'unproven'); assert.ok(o.reason.includes(key) && o.reason.includes('no figure is invented'), o.reason);
  }
});

test('the clause is spoken where the inventory asks it: the wide Findings and Plan views, and the judge\'s own pages at the wide size', () => {
  const s = still(box(px(share)));
  for (const t of [tuple(), tuple({screen: 'PL-2', id: 'PL-2/wide'}), tuple({screen: 'FX-1', id: 'fixture/x'})]) assert.deepEqual(word(s, t), ['satisfied'], t.id);
  for (const t of [tuple({screen: 'IN-1', id: 'IN-1/wide'}), tuple({screen: 'HO-2', id: 'HO-2/wide'}), tuple({size: 'medium', band: 'medium', width: 1280, height: 800, id: 'FI-4/medium'}), tuple({screen: 'FX-1', size: 'phone', band: 'sheets', width: 390, height: 844, id: 'fixture/y'})])
    assert.deepEqual(word(s, t), [], t.id);
  // and it is the inventory's own list: every view where the clause is required is one of these, and no other
  const asks = inventory(config).filter(c => c.limit === 'stage' && c.clauses.some(x => x.id === 'visible-heart-height-share' && x.when === 'required')).map(c => c.screen + '/' + c.size);
  assert.ok(asks.length > 0);
  for (const id of asks) { const [screen, size] = id.split('/'); assert.equal(size, 'wide', id); assert.ok(J.asksHeartHeight({screen, band: 'wide'}), id); }
  const all = inventory(config).filter(c => c.limit === 'stage');
  for (const c of all) if (!asks.includes(c.screen + '/' + c.size)) assert.equal(J.asksHeartHeight({screen: c.screen, band: c.size === 'wide' ? 'wide' : 'other'}), false, c.screen + '/' + c.size);
});

test('the centre clause is as it was, and a marked stage does not hold this clause', () => {
  const s = still(box(px(share))), got = judge(s);
  assert.deepEqual(got.observations.filter(o => o.clause === 'center-and-focal-plane').length, 1);
  const marked = {...page(), elements: [...page().elements, row(4, 'figure.stage', {role: 'stage', markedBy: 4, parent: 1, ancestors: [1], rect: [576, 64, 768, 522], visible: [576, 64, 768, 522]})]};
  const held = J.judgeTuple({tuple: tuple(), config, configText: '', visit, census: marked, probe: {fonts: [], styles: []}, picture: {width: W, height: H}, basis: () => null, still: {...s, census: marked}});
  assert.deepEqual(held.observations.filter(o => o.clause === 'visible-heart-height-share').map(o => o.result), ['satisfied']);
});
