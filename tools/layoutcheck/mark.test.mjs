// Runs under `npm test` (Vitest) and under `node --test`. No browser.
// The ready mark found down at the census (lead, 5 December 2026, 4:28 and 4:40 PM MT): "The rule: the same page gets the same word
// whenever the census lands. A load fault is: the ready mark never came up within the bound. That stays failed ... A mark that was
// seen up and is later found down is the changed-page case. Its word is the fixture's own wanted word (unproven), wherever in
// the fall or the rise the census lands." "Its sentence must say what was seen and what was not: the mark stood when the reading
// began, it was found down, and whether it came back was not looked at."
// The census rows and the records here are written by hand, as census.mjs and visit.mjs write them. What a real browser makes
// of it is held by two pages timed by the judge's own asking of the readout: readout-mark-down-under-the-census and
// readout-mark-down-after-the-census (fixtures/index.mjs).
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
// The judge's names are taken through the module, so that on a judge without the rule each test fails by what it asserts.
import * as J from './judge.mjs';
const {judgeTuple} = J, MARK_FELL = J.MARK_FELL ?? 'the judge has no sentence for a mark that fell', markFell = (...a) => J.markFell(...a), underAFall = (...a) => J.underAFall(...a);
import {applyVoid, voidOf, hadTheWord} from './tree.mjs';
import * as D from './disk.mjs';
const lastWord = (...a) => D.lastWord(...a);
import {REST_BOUND_MS, REST_EVERY_MS} from './rest.mjs';

const config = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const none = {background: false, image: false, backdrop: false, border: false, shadow: false};
const row = (i, desc, over = {}) => ({i, desc, tag: desc.split(/[.#]/)[0], rect: [576, 64, 768, 522], laid: [768, 522], visible: [576, 64, 768, 522], role: null, opened: null, markedBy: -1, parent: -1,
  paint: none, transforms: [], opacity: 1, pointerEvents: 'auto', position: 'static', inTarget: false, ancestors: [], ...over});
const main = row(1, 'main', {rect: [0, 0, 1920, 1080], visible: [0, 0, 1920, 1080], screen: 'FX-1'});
const heart = row(2, 'div#priorbeat-heart', {parent: 1, ancestors: [1]});
const canvas = row(3, 'canvas', {parent: 2, ancestors: [2, 1], canvas: {backing: [768, 522]}});
// The page as the census finds it: with the mark, or inside a fall (the page says what it waits for and carries no mark).
const page = up => ({viewport: [1920, 1080], devicePixelRatio: 1, scroll: [0, 0], document: [1920, 1080], host: {i: 2, rect: [576, 64, 768, 522], data: up ? {heartReady: 'true'} : {heartWaits: 'things'}},
  elements: [main, heart, canvas], runs: [], clippedToNothing: [], outOfView: [], scrollers: []});
// The record of a visit whose reading began at 900 ms with the mark standing, and under which the mark fell at 950 ms.
const look = (over = {}) => ({atMs: 905, markStands: true, layer: {word: 'none', elements: 1}, readout: 'frame.settled', version: 2, settled: true, atRest: true, reason: null, ...over});
const level = {atMs: 904, path: '/app/sign-in/?tier=balanced', named: true, readout: 'said', pixelRatio: 1, logLength: 0, held: true};
const fall = {atMs: 950, afterReadyMs: 850, kind: 'ready mark withdrawn', what: 'data-heart-waits: "things"'};
const tree = (fell, stood = true) => ({settled: {...look(), asked: 1, boundMs: REST_BOUND_MS, everyMs: REST_EVERY_MS, waitedMs: 3, beganAtMs: 880, endedAtMs: 883, endedAfterReadyMs: 400, missing: []},
  quiet: {watching: true, quiet: true, ...(stood === null ? {} : {markStands: stood}), quietMs: 200, boundMs: 5000, changes: 5, origin: 7, endedAtMs: 900, waitedForTheMarkAgain: 0},
  atReading: hadTheWord(look()) ? look() : null, rest: {atStart: look(), atEnd: look({atMs: 1901}), boundMs: REST_BOUND_MS, backToTheWait: 0}, reading: {beganAtMs: 900, endedAtMs: 1900}, openAfterReadingMs: 1,
  fallback: {atStart: level, atEnd: {...level, atMs: 1902}},
  end: {watching: true, origin: 7, changes: fell ? 7 : 5, changesSince: fell ? 2 : 0, since: fell ? [fall, {atMs: 990, afterReadyMs: 890, kind: 'ready mark set', what: ''}] : [], changesAfterReady: fell ? 2 : 0, lastChangeAfterReadyMs: fell ? 890 : null,
    mark: [{atMs: 100, to: 'up', waits: null}, ...(fell ? [{atMs: 950, to: 'down', waits: 'things'}, {atMs: 990, to: 'up', waits: null}] : [])], notCounted: {attributes: 0, characters: 0, hiddenText: 0}, rowsKept: fell ? 7 : 5, rowsDropped: 0}});
const visitOf = (t, faults = []) => ({files: [], faults, load: {address: 'a', http: 200, finalPath: null, pageErrors: [], consoleErrors: [], failedRequests: [], badResponses: [], outsideRequests: [], ...(t ? {tree: t} : {})}});
const tuple = {screen: 'FX-1', size: 'wide', width: 1920, height: 1080, band: 'wide', path: '/x', id: 'FX-1/wide'};
const judge = (visit, census) => judgeTuple({tuple, config, configText: '', visit, census, probe: {fonts: [], styles: []}, picture: {width: 1920, height: 1080}, basis: () => null});
// The view as the pass reads it: judged, then voided by what the record's watch saw (disk.mjs does the same two steps).
const whole = (visit, census) => { const j = judge(visit, census), v = voidOf({...visit, still: visitOf(tree(false)), reduced: visitOf(tree(false))}); return {...j, observations: applyVoid(j.observations, v), voided: v}; };
const runs = got => got.observations.filter(o => o.clause === 'application-runs');
const words = got => got.observations.map(o => [o.limit + '/' + o.clause, o.result]);
const WITHDRAWN = 'the page changed during the reading (plain visit): ready mark withdrawn (data-heart-waits: "things") 850 ms after the ready mark';

test('one page, one word: the census inside the fall and the census outside it read the same, clause by clause', () => {
  const inside = whole(visitOf(tree(true)), page(false)), outside = whole(visitOf(tree(true)), page(true));
  assert.deepEqual(inside.faults, [], 'a mark found down after it stood is no load fault');
  assert.deepEqual(words(inside), words(outside));
  assert.ok(words(inside).length > 1, 'and every clause is judged, not application-runs alone');
  for (const got of [inside, outside]) {
    assert.deepEqual(runs(got).map(o => o.result), ['unproven']);
    assert.ok(runs(got)[0].reason.startsWith(WITHDRAWN), runs(got)[0].reason);
    assert.ok(got.voided.sentence.startsWith(WITHDRAWN));
    assert.equal(got.observations.filter(o => o.result === 'satisfied' || o.result === 'failed').length, 0, 'nothing passes and nothing fails on a page that changed under the reading');
  }
  // what was seen and what was not, in the sentence of the one that found it down
  assert.ok(runs(inside)[0].reason.includes(MARK_FELL), runs(inside)[0].reason);
  assert.equal(MARK_FELL, 'the ready mark stood when the reading began and was found down when the page was read; whether it came back was not looked at');
  assert.ok(!runs(outside)[0].reason.includes(MARK_FELL));
});

// The guard (lead, 5 December 2026, 5:24 PM MT, on reading 8233e5d, where the guard turned application-runs alone: "That would
// let a clause pass on a page that said it was not ready when it was read ... in the guard's case every clause is read as a void
// would read it, by the mark's sentence ...: nothing satisfied, nothing failed except by a load fault of another kind"). A void
// leaves a cell that is not applicable as it is (tree.mjs, applyVoid), and so does the guard.
test('never satisfied by it: with the mark found down and no void in the record, every clause reads unproven by the mark\'s sentence', () => {
  const got = judge(visitOf(tree(false)), page(false));
  assert.equal(voidOf({...visitOf(tree(false)), still: visitOf(tree(false)), reduced: visitOf(tree(false))}), null, 'this record shows no change: no void');
  assert.deepEqual(got.faults, []);
  assert.deepEqual(runs(got).map(o => o.result), ['unproven']);
  assert.ok(runs(got)[0].reason.startsWith(MARK_FELL + '. Read from the page as it was then, the clause said '), runs(got)[0].reason);
  // the same census with the mark up has a clause that passes and one that fails; found down, neither word is kept
  const up = judge(visitOf(tree(false)), page(true));
  assert.ok(up.observations.some(o => o.result === 'satisfied') && up.observations.some(o => o.result === 'failed'), JSON.stringify(words(up)));
  assert.deepEqual(words(got), words(up).map(([id]) => [id, 'unproven']));
  assert.ok(got.observations.every((o, i) => o.reason === MARK_FELL + '. Read from the page as it was then, the clause said ' + up.observations[i].result + ': ' + up.observations[i].reason
    && o.facts.markFell.said === up.observations[i].result), JSON.stringify(got.observations.map(o => o.reason)));
  // whatever the census of that moment made of the clause
  const said = (result, facts) => ({limit: 'smallerScreens', clause: 'application-runs', result, reason: 'r', ...(facts ? {facts} : {})}), other = {limit: 'count', clause: 'x', result: 'satisfied', reason: 'fine'};
  assert.deepEqual(underAFall([said('satisfied'), other]).map(o => [o.clause, o.result, o.reason, o.facts?.markFell]),
    [['application-runs', 'unproven', MARK_FELL + '. Read from the page as it was then, the clause said satisfied: r', {said: 'satisfied'}],
      ['x', 'unproven', MARK_FELL + '. Read from the page as it was then, the clause said satisfied: fine', {said: 'satisfied'}]]);
  assert.equal(underAFall([said('failed', {cut: 1})])[0].result, 'unproven', 'a cut read on a page that was changing is not a fault established');
  assert.equal(underAFall([{...other, result: 'failed'}])[0].result, 'unproven', 'nor is a failure of any other clause');
  assert.deepEqual(underAFall([said('failed', {byLoadFault: 'boom'})]), [said('failed', {byLoadFault: 'boom'})], 'a load fault of another kind stays failed');
  const na = {...other, result: 'not-applicable'};
  assert.deepEqual(underAFall([na]), [na], 'a cell that is not applicable stays so, as under a void');
  // said once: a clause the guard has turned is not turned again
  const once = underAFall([other]);
  assert.deepEqual(underAFall(once), once);
});

test('the guard is the last word of the view: it reaches a clause that a registered reading added after the judge spoke', () => {
  const visit = visitOf(tree(false)), plain = {...visit, still: visitOf(tree(false)), reduced: visitOf(tree(false))};
  const theirs = {limit: 'light', clause: 'other-panels-dim', result: 'satisfied', reason: 'a reading said so', facts: {reading: 'acts'}};
  const judged = judge(visit, page(false)), whole = {...judged, observations: [...judged.observations, theirs]};
  const got = lastWord(whole, plain, page(false));
  assert.equal(got.voided, undefined, 'this record shows no change: no void');
  assert.deepEqual(got.observations.at(-1), {...theirs, result: 'unproven', reason: MARK_FELL + '. Read from the page as it was then, the clause said satisfied: a reading said so', facts: {reading: 'acts', markFell: {said: 'satisfied'}}});
  assert.deepEqual(got.observations.slice(0, -1), judged.observations, 'and the judge\'s own clauses are not turned twice');
  assert.equal(got.observations.filter(o => o.result === 'satisfied' || o.result === 'failed').length, 0);
  // with the mark standing, and with no census, the reading's word is its own
  assert.deepEqual(lastWord({...judged, observations: [theirs]}, plain, page(true)).observations, [theirs]);
  assert.deepEqual(lastWord({...judged, observations: [theirs]}, plain, null).observations, [theirs]);
  // under a void the void speaks first and the guard's sentence is kept inside it
  const fell = {...visitOf(tree(true)), still: visitOf(tree(false)), reduced: visitOf(tree(false))}, both = lastWord({...judged, observations: [theirs]}, fell, page(false));
  assert.ok(both.voided.sentence.startsWith(WITHDRAWN));
  assert.ok(both.observations[0].result === 'unproven' && both.observations[0].reason.startsWith(WITHDRAWN) && both.observations[0].reason.includes(MARK_FELL), both.observations[0].reason);
});

test('a load fault stays a load fault: the mark never up, and a mark found down with no word that it stood', () => {
  // The mark never came up within the bound: the visit's wait threw, no census was saved. Failed by the timeout's words.
  const timeout = 'locator.waitFor: Timeout 150000ms exceeded.', never = judgeTuple({tuple, config, configText: '', visit: visitOf(null, [timeout]), census: null, probe: null, picture: null, basis: () => null});
  assert.deepEqual(runs(never).map(o => [o.result, o.facts.byLoadFault]), [['failed', timeout]]);
  assert.ok(runs(never)[0].reason.startsWith(timeout));
  // A census that finds the mark down where the record does not say the mark stood when the reading began: no tree at all, a
  // quiet with no such word, a quiet that says it did not stand. Each is "heart not ready", failed, and marked as a load fault.
  for (const [name, visit] of [['no tree', visitOf(null)], ['no word', visitOf(tree(false, null))], ['the record says down', visitOf(tree(false, false))]]) {
    const got = judge(visit, page(false));
    assert.deepEqual(got.faults, ['heart not ready'], name);
    assert.deepEqual(runs(got).map(o => [o.result, o.reason, o.facts.byLoadFault]), [['failed', 'heart not ready', 'heart not ready']], name);
    assert.equal(got.observations.length, 1, name);
  }
  // and it stays failed under a void, as every load fault does
  const beside = whole(visitOf(tree(true, false)), page(false));
  assert.deepEqual(runs(beside).map(o => o.result), ['failed']);
  assert.ok(runs(beside)[0].reason.startsWith('heart not ready. ' + WITHDRAWN) && runs(beside)[0].reason.endsWith('; the clause stays failed, since a load fault needs no rest to be a fault'), runs(beside)[0].reason);
  // the host gone is the same reading of the mark, and the canvas gone with it is another fault of the load check
  assert.deepEqual(judge(visitOf(null), {...page(false), host: null}).faults, ['heart not ready', 'no visible heart canvas']);
});

test('the rule touches the mark alone: the other readings of the load check are as they were, and markFell says which case a record is', () => {
  const gone = {...page(false), host: null};
  assert.deepEqual(judge(visitOf(tree(true)), gone).faults, ['no visible heart canvas'], 'the host gone after the mark stood: the mark is no fault, the canvas still is');
  assert.deepEqual(runs(judge(visitOf(tree(true)), gone)).map(o => [o.result, o.facts.byLoadFault]), [['failed', 'no visible heart canvas']]);
  assert.equal(markFell(visitOf(tree(true)), page(false)), true);
  for (const [visit, census] of [[visitOf(tree(true)), page(true)], [visitOf(tree(true)), null], [visitOf(null), page(false)], [visitOf(tree(false, null)), page(false)], [visitOf(tree(false, false)), page(false)], [{}, page(false)]])
    assert.equal(markFell(visit, census), false);
});

test('a page with the mark standing is judged as before', () => {
  const got = judge(visitOf(tree(false)), page(true));
  assert.deepEqual(got.faults, []);
  assert.ok(runs(got).every(o => !o.reason.includes(MARK_FELL) && o.facts?.markFell === undefined));
});
