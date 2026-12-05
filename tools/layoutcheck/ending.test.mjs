// THE END OF A PASS, BY WHAT IT DOES (lead, 5 December 2026, 11:05 AM MT: "a test by what it does, not by the text ...
// cli.mjs:197 first"). ending.mjs is called here as cli.mjs calls it, on a folder of records, with no browser: the judging
// from disk is a stand-in that says every clause of every view satisfied, so that what is left to decide the pass is what the
// records themselves say of each view (void, unstated) and what the pass is (whole or partial). The code it returns is the
// code the command exits with. Runs under `npm test` (Vitest) and under `node --test`.
//
// The honest limit: cli.mjs's own last line, which hands this code to the process, is run by no test here, and the audit is
// handed to the test in memory and not written to the folder. A real pass shows both.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {mkdirSync, readFileSync, readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {BEHAVIOURS, behaviours, inventory} from './inventory.mjs';
import {endOfPass} from './ending.mjs';
import {REST_BOUND_MS, REST_EVERY_MS, restSays} from './rest.mjs';

const configText = readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'), config = JSON.parse(configText);
const look = (over = {}) => ({atMs: 905, markStands: true, layer: {word: 'none', elements: 1}, readout: 'frame.settled', version: 2, settled: true, atRest: true, reason: null, ...over});
const waited = (seen = look(), over = {}) => ({...seen, asked: 1, boundMs: REST_BOUND_MS, everyMs: REST_EVERY_MS, waitedMs: 3, beganAtMs: 880, endedAtMs: 883, endedAfterReadyMs: 400, missing: [], ...over});
const level = {atMs: 904, path: '/app/sign-in/?tier=balanced', named: true, readout: 'said', pixelRatio: 1, logLength: 0, held: true};
// One visit's tree as beforeReading and afterReading leave it, with nothing in it that voids (as in rest-judge.test.mjs).
const tree = (atStart = look(), atEnd = look({atMs: 1901})) => ({settled: waited(atStart), quiet: {watching: true, quiet: true, markStands: true, quietMs: 200, boundMs: 5000, changes: 5, origin: 7, endedAtMs: 900, waitedForTheMarkAgain: 0},
  atReading: atStart.readout === 'frame.settled' ? atStart : null, rest: {atStart, atEnd, boundMs: REST_BOUND_MS, backToTheWait: 0}, reading: {beganAtMs: 900, endedAtMs: 1900}, openAfterReadingMs: 1, fallback: {atStart: level, atEnd: {...level, atMs: 1902}},
  end: {watching: true, origin: 7, changes: 5, changesSince: 0, since: [], changesAfterReady: 0, lastChangeAfterReadyMs: null, mark: [{atMs: 100, to: 'up', waits: null}], notCounted: {attributes: 0, characters: 0, hiddenText: 0}, rowsKept: 5, rowsDropped: 0}});
const visit = t => ({started: '2026-12-05T18:00:00.000Z', ended: '2026-12-05T18:00:01.000Z', faults: [], files: [], load: {address: 'http://127.0.0.1:1/', tree: t}});
const record = (plain = tree(), held = tree(), reduced = tree()) => ({...visit(plain), still: visit(held), reduced: visit(reduced)});

// One pass's end, as cli.mjs calls it. `only` leaves that many views in a pass that is then partial; `records` puts a record
// of the test's own in place of the one at rest, by the view's id; `unspoken` is a view on which no reading speaks for a behaviour.
async function end({only = null, records = {}, unspoken = null} = {}) {
  const cells = inventory(config), tuples = new Map();
  for (const c of cells) if (!tuples.has(c.screen + '/' + c.size)) tuples.set(c.screen + '/' + c.size, {id: c.screen + '/' + c.size, screen: c.screen, size: c.size, path: c.path, width: c.width, height: c.height, band: c.band});
  const chosen = only === null ? [...tuples.values()] : [...tuples.values()].slice(0, only), s = {commit: 'c'.repeat(40), tree: 't'.repeat(40), configBlob: 'b', configSha256: 'h', judgeFiles: []};
  // The stand-in for the judging from disk: every clause of the view's cells that the inventory does not exclude, and every
  // behaviour, satisfied. It reads no file and knows nothing of the watch: the watch's word reaches the pass by the records.
  const judge = async ({tuple}) => ({faults: [], brief: null, observations: [
    ...cells.filter(c => c.screen === tuple.screen && c.size === tuple.size).flatMap(c => c.clauses.filter(k => !k.when.startsWith('excluded:')).map(k => ({limit: c.limit, clause: k.id, result: 'satisfied', reason: 'a stand-in', facts: {}}))),
    ...(tuple.id === unspoken ? [] : behaviours).map(b => ({limit: BEHAVIOURS, clause: b.id, result: 'satisfied', reason: 'a stand-in', facts: {}}))]});
  // One folder of a fixed name for every call and every run, made once and left empty: the audit is handed to the test and
  // not written (each is about 2 MB). (Until 5 December 2026, 12:00 PM MT each call made a folder of its own and left it.)
  const dir = join(tmpdir(), 'layout-ending-test'), lines = [], wrote = []; mkdirSync(dir, {recursive: true});
  const code = await endOfPass({dir, chosen, records: chosen.map(t => records[t.id] ?? record()), config, configText, basis: () => null, cells, tuples, selfTest: [], partial: chosen.length !== tuples.size, jobs: 1,
    started: new Date(), s, dist: 'no dist is read', distBefore: 'd', version: 'no browser', judge, subjectNow: () => s, fingerprint: () => 'd', print: l => lines.push(l), write: (path, bytes, how) => wrote.push({path, bytes, how})});
  assert.deepEqual(wrote.map(w => [w.path, w.how]), [[join(dir, 'audit.json'), {flag: 'wx'}]], 'one file is written at the end, the audit, and never over another');
  assert.deepEqual(readdirSync(dir), []);
  return {code, lines, audit: JSON.parse(wrote[0].bytes.toString('utf8'))};
}

test('the code a pass ends with is what its word says: 0 for a pass that is complete, 1 for one that is not (cli.mjs hands on what this returns)', async () => {
  const whole = await end();
  assert.deepEqual([whole.audit.verdict, whole.audit.complete], ['complete', true], 'the stand-in pass, every view at rest, reads complete: ' + whole.lines[0]);
  assert.equal(whole.code, 0, 'a complete pass ends with 0');
  // A pass that is not complete for a reason the watch has no part in: only some of the views were visited.
  const part = await end({only: 3});
  assert.deepEqual([part.audit.verdict, part.audit.complete], ['PARTIAL RUN, NOT A VERDICT', false]);
  assert.equal(part.code, 1, 'a pass whose audit says complete false ends with 1, got ' + part.code);
});

test('a view whose label layer has no word makes the pass INCOMPLETE with code 1, though every clause was said satisfied', async () => {
  const none = record(tree(look({layer: {word: null, elements: 0}})));
  const got = await end({records: {'IN-1/wide': none}});
  assert.deepEqual(got.audit.treeWatch.unstated.map(u => u.id), ['IN-1/wide'], 'the view is on the list of the unstated');
  assert.deepEqual([got.audit.verdict, got.audit.complete], ['INCOMPLETE', false], 'one unstated view among ' + got.audit.tuplesVisited + ' keeps the pass from reading complete');
  assert.equal(got.code, 1);
  assert.ok(got.lines.some(l => l.startsWith('Layout, measured live: INCOMPLETE')), 'the first printed line says INCOMPLETE');
});

test('a view voided by the look after its reading makes the pass INCOMPLETE with code 1, though every clause was said satisfied', async () => {
  const lost = record(tree(look({layer: {word: 'held', elements: 1}}), look({atMs: 1901, layer: {word: 'pending', elements: 1}})));
  const got = await end({records: {'FI-4/phone': lost}});
  assert.deepEqual(got.audit.treeWatch.voided.map(u => u.id), ['FI-4/phone'], 'the view is on the list of the voided');
  assert.deepEqual([got.audit.verdict, got.audit.complete], ['INCOMPLETE', false]);
  assert.equal(got.code, 1);
});

test('a behaviour no reading spoke for on one view makes the pass INCOMPLETE with code 1', async () => {
  const got = await end({unspoken: 'PL-1/tablet'});
  assert.equal(got.audit.behaviours.unproven, behaviours.length, 'each behaviour is unproven on that one view');
  assert.deepEqual([got.audit.verdict, got.audit.complete, got.code], ['INCOMPLETE', false, 1]);
});

// A reading's own visit (readings.mjs), as the record keeps it beside the judge's three: the same looks, round the reading's own work.
const own = t => ({reading: 'acts', ...visit({...t, end: null, work: {steps: []}})});

test('a reading\'s own visit, unstated or void, makes the pass INCOMPLETE with code 1, though the judge\'s three visits were at rest', async () => {
  const unstated = await end({records: {'TW-1/wide': {...record(), readings: {acts: own(tree(look({layer: {word: null, elements: 0}})))}}}});
  assert.deepEqual(unstated.audit.treeWatch.readingsUnstated.map(u => u.id + ' ' + u.reading), ['TW-1/wide acts']);
  assert.deepEqual([unstated.audit.treeWatch.unstated.length, unstated.audit.treeWatch.voided.length, unstated.audit.treeWatch.readingsVoided.length], [0, 0, 0], 'nothing else in the records keeps the pass from complete');
  assert.deepEqual([unstated.audit.verdict, unstated.audit.complete, unstated.code], ['INCOMPLETE', false, 1]);
  const voided = await end({records: {'TW-1/wide': {...record(), readings: {acts: own(tree(look({layer: {word: 'held', elements: 1}}), look({atMs: 1901, layer: {word: 'pending', elements: 1}})))}}}});
  assert.deepEqual(voided.audit.treeWatch.readingsVoided.map(u => u.id + ' ' + u.reading), ['TW-1/wide acts']);
  assert.deepEqual([voided.audit.treeWatch.unstated.length, voided.audit.treeWatch.voided.length, voided.audit.treeWatch.readingsUnstated.length], [0, 0, 0]);
  assert.deepEqual([voided.audit.verdict, voided.audit.complete, voided.code], ['INCOMPLETE', false, 1]);
});

test('what the pass prints of rest names each view by its list: the quiet alone, the look after judged on its own, no look after, the word changed, and the unstated', async () => {
  const no = look({layer: {word: null, elements: 0}}), pending = look({atMs: 1901, layer: {word: 'pending', elements: 1}}), one = look({readout: 'no frame.settled', version: 1, settled: null, atRest: null});
  const three = look({version: 3}), cut = tree(); cut.rest.atEnd = null;
  const moved = tree(look({layer: {word: 'held', elements: 1}}), look({atMs: 1901, layer: {word: 'held', elements: 1}})); moved.quiet.layerChanges = 1;
  moved.end.layerWord = {changes: 3, changesSince: 2, since: [{atMs: 1200, afterReadyMs: 1100, on: 'div#labels', from: 'held', to: 'pending'}], lastAtMs: 1230, rowsKept: 3, rowsDropped: 0};
  const {lines, code, audit} = await end({only: 6, records: {'IN-1/wide': record(tree(no, no)), 'IN-1/medium': record(tree(), tree(look(), pending)), 'IN-1/tablet': record(cut), 'IN-1/phone': record(tree(), tree(), moved), 'IN-2/wide': record(tree(one, one)), 'IN-2/medium': record(tree(), tree(three, three))}});
  assert.deepEqual(audit.tuples.map(t => t.id), ['IN-1/wide', 'IN-1/medium', 'IN-1/tablet', 'IN-1/phone', 'IN-2/wide', 'IN-2/medium'], 'the six views this test names are the six the pass read');
  assert.equal(code, 1);
  const line = starts => { const hit = lines.filter(l => l.startsWith(starts)); assert.equal(hit.length, 1, starts + ': ' + hit.length + ' line(s)'); return hit[0]; };
  assert.equal(line('Views read with the quiet alone'), 'Views read with the quiet alone (no readout, or a readout of version 1): 1: IN-2/wide');
  const rest = line('Rest (');
  assert.ok(rest.startsWith('Rest (' + restSays + '). Visits not at rest when the wait\'s bound of 15000 ms ran out (provisional; voided): none. '), 'the reader\'s own words are printed whole, before the lists');
  assert.ok(rest.includes('. Visits not at rest at the look after the reading, which is judged on its own (voided): 1: IN-1/medium held (data-hairlines)'), rest);
  assert.ok(rest.includes('. Visits with no look after the reading (voided): 1: IN-1/tablet plain (the record holds the look before)'), rest);
  assert.ok(rest.endsWith('. Visits where the label layer\'s word changed after the reading began (voided): 1: IN-1/phone reduced (2 change(s))'), rest);
  // Both lists say that a clause that failed by a load fault stays failed (lead, 12:30 PM MT: such a view stays in the list
  // while its application-runs reads failed, so the list's words say so).
  assert.equal(line('Views where the label layer\'s word or the readout\'s is unstated'), 'Views where the label layer\'s word or the readout\'s is unstated, their clauses unproven (not void, not refused; the pass is incomplete; a clause that failed by a load fault stays failed): 2');
  assert.equal(line('Readings voided'), 'Readings voided, their views unproven (a clause that failed by a load fault stays failed): 3');
  assert.ok(lines.includes('  IN-1/wide: the label layer\'s word is unstated (plain visit): the page has no data-hairlines'), 'the view with no word is named under the line with its sentence');
  assert.ok(lines.includes('  IN-2/medium: the readout\'s word is unstated (held visit): the readout says version 3, and the judge reads a readout at version 1 and version 2 only'), 'and the view whose readout the judge does not read');
  assert.deepEqual(audit.treeWatch.voided.map(v => v.id), ['IN-1/medium', 'IN-1/tablet', 'IN-1/phone']);
  // A pass with none of them prints each list as none.
  const calm = await end({only: 1}), calmRest = calm.lines.find(l => l.startsWith('Rest ('));
  for (const words of ['judged on its own (voided): none', 'no look after the reading (voided): none', 'changed after the reading began (voided): none']) assert.ok(calmRest.includes(words), words + ' in: ' + calmRest);
  assert.ok(calm.lines.includes('Readings voided, their views unproven (a clause that failed by a load fault stays failed): none'), 'the list of voided views, with none');
});

test('the two lines the gate parses are the last two printed, in their order, with the audit\'s own digest and the bytes written', async () => {
  const {lines} = await end({only: 1});
  assert.match(lines.at(-2), /^Audit: \/.+\/audit\.json sha256 [0-9a-f]{64}$/);
  assert.match(lines.at(-1), /^Written: \d+ files, \d+ bytes, in \d+\.\d s\.$/);
});
