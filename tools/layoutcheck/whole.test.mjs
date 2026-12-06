// THE WHOLE HEART FOR THE CENTRE AND THE HEIGHT (lead, 5 December 2026, 7:08 PM and 7:13 PM MT): "I want both to read the whole heart
// from d and e... Then a disagreement means what it says." And: "NO FALLBACK. A record with no d and e reads these two clauses
// unproven, the reason named (\"this record holds no pictures d and e, so the whole heart is not read\"). One clause name, one way
// of reading it." d and e are the still pictures with every marked element hidden (visit.mjs, hideMarked); b and c are the two with
// the marked elements shown, in which a panel over the heart cuts the drawn body short.
// The two readings are written here by hand, as disk.mjs writes them: still.outline from b and c, still.whole from d and e.
// Runs under `npm test` (Vitest) and under `node --test`.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as J from './judge.mjs';

const config = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const {share} = config.checks.heartFill, W = 1920, H = 1080;
const none = {background: false, image: false, backdrop: false, border: false, shadow: false};
const row = (i, desc, over = {}) => ({i, desc, tag: desc.split(/[.#]/)[0], rect: [0, 0, W, H], laid: [W, H], visible: [0, 0, W, H], role: null, opened: null, markedBy: -1, parent: -1,
  paint: none, transforms: [], opacity: 1, pointerEvents: 'auto', position: 'static', inTarget: false, ancestors: [], ...over});
const page = {viewport: [W, H], devicePixelRatio: 1, scroll: [0, 0], document: [W, H], host: {i: 2, rect: [0, 0, W, H], data: {heartReady: 'true'}},
  elements: [row(1, 'main', {screen: 'FI-4'}), row(2, 'div#priorbeat-heart', {parent: 1, ancestors: [1]}), row(3, 'canvas', {parent: 2, ancestors: [2, 1], canvas: {backing: [W, H]}})], runs: [], clippedToNothing: [], outOfView: [], scrollers: []};
const visit = {files: [], faults: [], load: {address: 'a', http: 200, finalPath: null, pageErrors: [], consoleErrors: [], failedRequests: [], badResponses: [], outsideRequests: []}};
const px = Math.round(share * H), TOP = Math.round(H * .411 - px / 2), WHOLE = [760, TOP, 1160, TOP + px], CUT = [760, TOP, 1130, TOP + px];
const reading = b => b && {bodySum: 80, canvases: [[0, 0, W, H]], bodies: 1, heart: {box: b}, drawn: {bodies: 1, largest: {box: b}, next: []}};
const still = (marksShown, marksHidden, more = {}) => ({record: {path: '/x', faults: [], load: {...visit.load, address: 'a?still'}}, census: null,
  readout: {before: {version: 1, frame: {frozen: true, timeMs: 0}, heart: {outline: WHOLE}}, after: {version: 1, frame: {frozen: true, timeMs: 0}, heart: {outline: WHOLE}}},
  ink: null, layout: null, scrolled: null, error: null, cover: null, outline: reading(marksShown), whole: reading(marksHidden), ...more});
const tuple = {screen: 'FI-4', size: 'wide', width: W, height: H, band: 'wide', path: '/x', id: 'FI-4/wide'};
const two = s => { const got = J.judgeTuple({tuple, config, configText: '', visit, census: page, probe: {fonts: [], styles: []}, picture: {width: W, height: H}, basis: () => null, still: s}).observations;
  const one = c => { const x = got.filter(o => o.clause === c); assert.equal(x.length, 1, c); return x[0]; };
  return [one('center-and-focal-plane'), one('visible-heart-height-share')]; };

test('the centre and the height read the heart from the pictures with the marked elements hidden: a panel over the heart does not cut it short', () => {
  // with the marks shown the body ends 30 px short of the readout's box; with them hidden it is that box
  const [centre, height] = two(still(CUT, WHOLE));
  assert.equal(centre.result, 'unproven'); assert.ok(!centre.reason.includes('disagree'), centre.reason);
  assert.ok(centre.reason.startsWith('the largest drawn body (400 x ' + px + ' px) stands at 0.5000, '), centre.reason);
  assert.deepEqual(centre.facts.heartBoxPx, WHOLE);
  assert.equal(height.result, 'satisfied'); assert.equal(height.facts.heightPx, px); assert.deepEqual(height.facts.heartBoxPx, WHOLE);
  // each says how the heart was read
  for (const o of [centre, height]) assert.ok(o.reason.includes('; the body is read with every marked element but the stage hidden'), o.reason);
  for (const o of [centre, height]) assert.deepEqual(o.facts.outline, reading(WHOLE));
});

test('then a disagreement means what it says: the whole heart is not where the readout puts it', () => {
  const [centre, height] = two(still(WHOLE, CUT));
  assert.equal(centre.result, 'failed'); assert.ok(centre.reason.startsWith('the scene readout and the pictures disagree by more than 2 px (provisional): '), centre.reason);
  assert.equal(height.result, 'unproven'); assert.ok(height.reason.startsWith('the scene readout and the pictures disagree by more than 2 px (provisional), so which drawn body is the heart is not shown and its height is not read: '), height.reason);
});

test('no fallback: a record with no pictures d and e reads both clauses unproven and says why', () => {
  for (const s of [still(WHOLE, null), null]) {
    const [centre, height] = two(s);
    for (const o of [centre, height]) assert.deepEqual([o.result, o.reason], ['unproven', 'this record holds no pictures d and e, so the whole heart is not read']);
  }
  // pictures that could not be read say that instead
  const [centre, height] = two(still(WHOLE, null, {error: 'the pictures are not one size'}));
  for (const o of [centre, height]) assert.deepEqual([o.result, o.reason], ['unproven', 'no picture of the still page with its canvases hidden: the pictures are not one size']);
});
