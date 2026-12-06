// NO STAGE HEART, AND THE TWO CLAUSES OF panelZones THAT HOLD THINGS CLEAR OF THE HEART (lead, 5 December 2026, 7:08 PM and 7:13 PM MT).
// "do not make the clause not applicable by the kit's sentence alone. Rule: where the kit says no stage heart AND the run measures
// no drawn body in any canvas, it is not applicable, with both named in the words (the kit basis and what was measured), the same
// pair the centre clause already keeps. Where a body is drawn there, it is read as on any other view." And, 7:13 PM: "for both
// clauses of panelZones, on the two conditions together".
// The readings are written here by hand, as disk.mjs writes them.
// Runs under `npm test` (Vitest) and under `node --test`.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as J from './judge.mjs';
import {noStageHeart} from './basis.mjs';

const config = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const W = 1920, H = 1080, none = {background: false, image: false, backdrop: false, border: false, shadow: false};
const row = (i, desc, over = {}) => ({i, desc, tag: desc.split(/[.#]/)[0], rect: [0, 0, W, H], laid: [W, H], visible: [0, 0, W, H], role: null, opened: null, markedBy: -1, parent: -1,
  paint: none, transforms: [], opacity: 1, pointerEvents: 'auto', position: 'static', inTarget: false, ancestors: [], ...over});
const page = (screen, more = []) => ({viewport: [W, H], devicePixelRatio: 1, scroll: [0, 0], document: [W, H], host: {i: 2, rect: [576, 64, 768, 522], data: {heartReady: 'true'}},
  elements: [row(1, 'main', {screen}), row(2, 'div#priorbeat-heart', {parent: 1, ancestors: [1], rect: [576, 64, 768, 522], visible: [576, 64, 768, 522]}), row(3, 'canvas', {parent: 2, ancestors: [2, 1], rect: [576, 64, 768, 522], visible: [576, 64, 768, 522], canvas: {backing: [768, 522]}}), ...more], runs: [], clippedToNothing: [], outOfView: [], scrollers: []});
const visit = {files: [], faults: [], load: {address: 'a', http: 200, finalPath: null, pageErrors: [], consoleErrors: [], failedRequests: [], badResponses: [], outsideRequests: []}};
const BOX = [791, 308, 1129, 580], readout = {version: 1, frame: {frozen: true, timeMs: 0}, heart: {outline: BOX}};
const covered = heart => ({differ: 8, drawn: {bodies: heart ? 1 : 0, largest: heart ? {pixels: 72000, box: heart} : null, next: []}, heart: heart ? {pixels: 72000, box: heart} : null, panels: [], marks: [], texts: []});
const still = (heart, said = null) => ({record: {path: '/x', faults: [], load: {...visit.load, address: 'a?still'}}, census: null, readout: said ? {before: said, after: said} : null, ink: null, layout: null, scrolled: null, error: null,
  outline: null, whole: null, cover: covered(heart)});
const basis = (file, sentence) => ({file, line: 104, quote: sentence});
const two = (screen, s, more = []) => { const t = {screen, size: 'wide', width: W, height: H, band: 'wide', path: '/x', id: screen + '/wide'};
  const got = J.judgeTuple({tuple: t, config, configText: '', visit, census: page(screen, more), probe: {fonts: [], styles: []}, picture: {width: W, height: H}, basis, still: s}).observations;
  return ['panels-outside-heart-outline', 'only-permitted-occluders'].map(c => { const x = got.filter(o => o.clause === c); assert.equal(x.length, 1, c); return x[0]; }); };
const MEASURED = 'no pixel changed inside any canvas when the canvases were hidden with every marked element hidden as well';

test('where the kit says no stage heart and no body is drawn in any canvas, both clauses are not applicable, and say both', () => {
  for (const screen of ['IN-2', 'IN-3']) {
    const k = noStageHeart[screen], [panels, nothing] = two(screen, still(null));
    const begins = 'no stage heart on ' + screen + ' (' + k.file + ' line 104: "' + k.sentence + '"); measured in this run: ' + MEASURED + ', so there is no heart\'s shape to hold ';
    assert.deepEqual([panels.result, panels.reason], ['not-applicable', begins + 'a panel clear of']);
    assert.deepEqual([nothing.result, nothing.reason], ['not-applicable', begins + 'a marked element or a line of text clear of']);
    for (const o of [panels, nothing]) { assert.equal(o.limit, 'panelZones'); assert.deepEqual(o.basis, {file: k.file, line: 104, quote: k.sentence}); }
  }
});

test('where a body is drawn there, both clauses read it as on any other view', () => {
  // no readout: the body is not witnessed, as on any view
  for (const o of two('IN-2', still(BOX))) { assert.equal(o.result, 'unproven'); assert.ok(o.reason.startsWith('no scene readout on this page, so which drawn body is the heart is not shown'), o.reason); assert.equal(o.basis, undefined); }
  // with a readout that the pictures bear out: read, and satisfied where nothing stands on it
  for (const o of two('IN-2', still(BOX, readout))) { assert.equal(o.result, 'satisfied'); assert.ok(o.reason.includes('paints on the heart\'s shape') || o.reason.includes('paints a pixel on the heart\'s shape'), o.reason); }
});

test('the kit\'s sentence alone does nothing, and neither does the measurement alone', () => {
  // no picture with the marked elements hidden: unproven, on IN-2 as anywhere
  for (const o of two('IN-2', {...still(null), cover: null})) { assert.equal(o.result, 'unproven'); assert.ok(o.reason.startsWith('no picture of the still page with its marked elements hidden'), o.reason); }
  // no body drawn on a view the kit gives a stage heart: unproven, as before
  const [panels, nothing] = two('FI-4', still(null));
  assert.deepEqual([panels.result, panels.reason], ['unproven', MEASURED + ', so no heart\'s shape is in the pictures to hold a panel clear of']);
  assert.deepEqual([nothing.result, nothing.reason], ['unproven', MEASURED + ', so no heart\'s shape is in the pictures to hold a marked element or a line of text clear of']);
});

test('a role fault of the panel kind still fails both there, and says there is no stage heart', () => {
  const sheet = row(4, 'section.panel', {role: 'sheet', markedBy: 4, parent: 1, ancestors: [1], rect: [38, 120, 461, 240], visible: [38, 120, 461, 240], paint: {...none, background: true}});
  for (const o of two('IN-2', still(null), [sheet])) {
    assert.equal(o.result, 'failed');
    assert.ok(o.reason.startsWith('failed by a role fault, not by paint on the heart: '), o.reason);
    assert.ok(o.reason.includes('sheet at or above the medium breakpoint'), o.reason);
    assert.ok(o.reason.includes('; there is no heart on this view to paint on: no stage heart on IN-2 (kit/02A-SCREENS.md line 104: '), o.reason);
  }
});

test('a surface outside every mark still leaves both unproven there, and says there is no stage heart', () => {
  const loose = [row(4, 'div.loose', {parent: 1, ancestors: [1], rect: [100, 700, 200, 100], visible: [100, 700, 200, 100], paint: {...none, background: true}}),
    row(5, 'button', {parent: 4, ancestors: [4, 1], rect: [110, 710, 60, 48], visible: [110, 710, 60, 48], target: true})];
  for (const o of two('IN-3', still(null), loose)) {
    assert.equal(o.result, 'unproven');
    assert.ok(o.reason.startsWith('not every surface is accounted for: '), o.reason);
    assert.ok(o.reason.includes('; there is no heart on this view to paint on: no stage heart on IN-3 (kit/02A-SCREENS.md line 104: '), o.reason);
    assert.equal(o.facts.pictures.result, 'not-applicable');
  }
});

test('a rule that is not approved makes nothing not applicable: unproven, and says what it would be', () => {
  const k = noStageHeart['IN-2'];
  try { k.approved = false;
    for (const o of two('IN-2', still(null))) {
      assert.equal(o.result, 'unproven');
      assert.equal(o.reason, 'would be not applicable (no stage heart on IN-2 (' + k.file + ' line 104: "' + k.sentence + '"); measured in this run: ' + MEASURED + '), but this rule is not approved yet');
      assert.deepEqual(o.facts.proposedBasis, {file: k.file, line: 104, quote: k.sentence}); assert.equal(o.basis, undefined);
    }
  } finally { k.approved = true; }
});
