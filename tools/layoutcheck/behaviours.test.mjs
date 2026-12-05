// The subject's behaviours: a list of their own in the inventory, beside the limits (lead, 5 December 2026, 6:25 AM MT: "they are
// the subject's behaviours, not layout limits, and I stretch no limit to hold them. They get a list of their own in the
// inventory, beside the limits: two entries, the drag (line 50) and the reset (line 73), each with its kit line... The refusal
// of an unknown clause stays"). Runs under `npm test` (Vitest) and under `node --test`. No browser.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BEHAVIOURS, behaviourLines, behaviours, behavioursOf, inventory, knownClauses, summarize, settle} from './inventory.mjs';
import {checkReadings} from './readings.mjs';
import {verdictOf} from './listing.mjs';

const config = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8')), cells = inventory(config);
const DRAG = 'drag-follows-the-hand-coasts-and-settles', RESET = 'reset-control-or-key-brings-it-back';
const refused = words => e => e instanceof Error && e.message.startsWith('reading refused: ') && e.message.includes(words);

test('the list holds two behaviours, the drag and the reset, each with its kit line', () => {
  assert.equal(BEHAVIOURS, 'behaviours');
  assert.deepEqual(behaviours, [
    {id: DRAG, kit: {file: 'kit/02-SUBJECT.md', line: 50, words: 'A dragged heart follows the hand one to one and keeps its speed when let go, then coasts and settles.'}},
    {id: RESET, kit: {file: 'kit/02-SUBJECT.md', line: 73, words: 'Press the reset control or `R` to bring it back.'}}]);
  assert.ok(Object.isFrozen(behaviours) && behaviours.every(b => Object.isFrozen(b) && Object.isFrozen(b.kit)), 'the list cannot be added to while a pass runs');
});

test('each behaviour\'s words stand on the line of the kit it names', () => {
  for (const b of behaviours) { const lines = readFileSync(new URL('../../' + b.kit.file, import.meta.url), 'utf8').split('\n');
    assert.ok(lines[b.kit.line - 1].includes(b.kit.words), b.id + ': line ' + b.kit.line + ' of ' + b.kit.file + ' reads ' + JSON.stringify(lines[b.kit.line - 1].slice(0, 120))); }
});

test('the list stands beside the limits: no limit carries its name, no cell holds a behaviour, and the cells are as they were', () => {
  assert.equal(config.layout.limits.some(l => l.id === BEHAVIOURS), false);
  assert.equal(cells.some(c => c.limit === BEHAVIOURS || c.clauses.some(k => behaviours.some(b => b.id === k.id))), false);
  const known = knownClauses(cells), limits = new Set(cells.flatMap(c => c.clauses.map(k => c.limit + '/' + k.id)));
  assert.deepEqual([...known].filter(k => !limits.has(k)), [BEHAVIOURS + '/' + DRAG, BEHAVIOURS + '/' + RESET]);
  assert.equal(known.size, limits.size + 2);
});

const page = (name, expect) => ({name, size: 'wide', path: '/reset.html?case=' + name, expect});
const reset = (over = {}) => ({name: 'reset', clauses: [BEHAVIOURS + '/' + RESET], judge: () => [], fixtures: [page('reset-back-wide', {[RESET]: 'satisfied'}), page('reset-not-back-wide', {[RESET]: 'failed'})], ...over});

test('a reading may speak for a behaviour on the list; one that is not on it is refused as any unknown clause is', () => {
  const known = knownClauses(cells);
  assert.equal(checkReadings([reset()], known), true);
  assert.throws(() => checkReadings([reset({clauses: [BEHAVIOURS + '/zoom-by-wheel']})], known), refused('a clause the inventory does not hold'));
  assert.throws(() => checkReadings([reset({clauses: ['light/' + RESET]})], known), refused('a clause the inventory does not hold'));
  // Bitten both ways, as every clause is; and one owner.
  assert.throws(() => checkReadings([reset({fixtures: [page('reset-back-wide', {[RESET]: 'satisfied'})]})], known), refused('no fixture page must be judged failed for ' + BEHAVIOURS + '/' + RESET));
  assert.throws(() => checkReadings([reset(), reset({name: 'reset2', fixtures: [page('a-wide', {[RESET]: 'satisfied'}), page('b-wide', {[RESET]: 'failed'})]})], known), refused('is owned by reset and by reset2'));
});

const obs = (clause, result, limit = BEHAVIOURS, more = {}) => ({limit, clause, result, reason: 'r of ' + clause, facts: {reading: 'reset'}, ...more});

test('what is said of a behaviour is kept in a list of its own, a row for each behaviour on each view visited, and reaches no cell', () => {
  const judged = [{tuple: {id: 'TW-1/wide'}, observations: [obs('center-and-focal-plane', 'unproven', 'stage'), obs(RESET, 'satisfied')]},
    {tuple: {id: 'TW-1/phone'}, observations: [obs(RESET, 'unproven')]}, {tuple: {id: 'FI-4/wide'}, observations: [obs(RESET, 'failed')]},
    {tuple: {id: 'IN-1/wide'}, observations: [obs(RESET, 'not-applicable', BEHAVIOURS, {basis: {file: 'kit/02-SUBJECT.md', line: 1}})]}, {tuple: {id: 'IN-1/phone'}, observations: []}];
  const out = behavioursOf(judged), silent = 'no reading speaks for this behaviour on this view';
  assert.deepEqual(out.rows.map(r => [r.view, r.behaviour, r.status, r.reason]), [
    ['TW-1/wide', DRAG, 'unproven', silent], ['TW-1/wide', RESET, 'passed', 'r of ' + RESET],
    ['TW-1/phone', DRAG, 'unproven', silent], ['TW-1/phone', RESET, 'unproven', 'r of ' + RESET],
    ['FI-4/wide', DRAG, 'unproven', silent], ['FI-4/wide', RESET, 'failed', 'r of ' + RESET],
    ['IN-1/wide', DRAG, 'unproven', silent], ['IN-1/wide', RESET, 'notApplicable', 'r of ' + RESET],
    ['IN-1/phone', DRAG, 'unproven', silent], ['IN-1/phone', RESET, 'unproven', silent]]);
  assert.deepEqual(out.rows[1].facts, {reading: 'reset'}); assert.equal(out.rows[0].facts, undefined);
  assert.deepEqual(out.counts, {[DRAG]: {passed: 0, failed: 0, unproven: 5, notApplicable: 0, unspoken: 5}, [RESET]: {passed: 1, failed: 1, unproven: 2, notApplicable: 1, unspoken: 1}});
  assert.deepEqual([out.failed, out.unproven], [1, 7]);
  assert.deepEqual(out.list, behaviours);
  // The audit carries the standing of the two rules in the lead's words: the first ruled, the second provisional and his.
  assert.ok(out.note.includes('(ruled, the lead, 6:37 AM MT 5 December 2026)') && out.note.includes('(provisional, the lead\'s, 6:40 AM MT 5 December)') && !/not ruled/i.test(out.note), out.note);
  assert.ok(!/not ruled, the judge's own choice/i.test(readFileSync(new URL('./README.md', import.meta.url), 'utf8')));
  // What is left for the cells is everything else, in its order.
  assert.deepEqual(out.forCells.map(j => j.observations.map(o => o.limit + '/' + o.clause)), [['stage/center-and-focal-plane'], [], [], [], []]);
  assert.equal(out.forCells[0].tuple, judged[0].tuple);
  // A behaviour that is not on the list stops the pass, as an unknown clause does. So does one said twice, or not applicable with no basis.
  assert.throws(() => behavioursOf([{tuple: {id: 'X/wide'}, observations: [obs('zoom-by-wheel', 'satisfied')]}]), /observation for an unknown behaviour behaviours\/zoom-by-wheel/);
  assert.throws(() => behavioursOf([{tuple: {id: 'X/wide'}, observations: [obs(RESET, 'satisfied'), obs(RESET, 'unproven')]}]), /two observations of one behaviour/);
  assert.throws(() => behavioursOf([{tuple: {id: 'X/wide'}, observations: [obs(RESET, 'not-applicable')]}]), /not applicable needs a basis/);
  assert.throws(() => behavioursOf([{tuple: {id: 'X/wide'}, observations: [obs(RESET, 'fine')]}]), /a result is one of/);
  // The cells' own counts know nothing of it.
  assert.equal(summarize(inventory(config).map(settle)).total, cells.length);
});

const green = {partial: false, bound: true, loadFaults: 0, counts: {passed: 1672, failed: 0, unproven: 0, notApplicable: 0}, listed: {filesListed: 8, bytesListed: 24, inTheFolderAndNotListed: [], listedAndNotInTheFolder: [], listedTwice: []}};

// Ruled (lead, 5 December 2026, 6:37 AM MT), and said in the README and the audit: a behaviour on the list that is failed
// or unproven on a view visited keeps the pass from reading complete, as a cell does. It changes no cell and no count of the cells.
test('a behaviour read failed or left unproven makes the pass INCOMPLETE; it never turns a partial run into a verdict', () => {
  assert.equal(verdictOf({...green, behaviours: {failed: 0, unproven: 0}}).verdict, 'complete');
  assert.equal(verdictOf({...green, behaviours: {failed: 1, unproven: 0}}).verdict, 'INCOMPLETE');
  assert.equal(verdictOf({...green, behaviours: {failed: 0, unproven: 1}}).verdict, 'INCOMPLETE');
  assert.equal(verdictOf({...green, partial: true, behaviours: {failed: 1, unproven: 0}}).verdict, 'PARTIAL RUN, NOT A VERDICT');
  assert.equal(verdictOf({...green}).verdict, 'complete'); // a caller that reads no behaviour (the tests of the listing) is as it was
});

test('the lines printed of the behaviours: the list with each kit line and its counts, every failure whole, the unproven by their reasons', () => {
  const out = behavioursOf([{tuple: {id: 'TW-1/wide'}, observations: [obs(RESET, 'failed')]}, {tuple: {id: 'TW-1/phone'}, observations: [obs(RESET, 'unproven')]}, {tuple: {id: 'IN-1/phone'}, observations: [obs(RESET, 'unproven')]}]);
  assert.deepEqual(behaviourLines(out), [
    'Behaviours of the subject (a list beside the limits, in no cell and no count of the cells): 2, each read on each of the 3 views visited.',
    '  behaviours/' + DRAG + ' (kit/02-SUBJECT.md line 50): 0 passed, 0 failed, 3 unproven, 0 not applicable; no reading spoke for it on 3 of them.',
    '  behaviours/' + RESET + ' (kit/02-SUBJECT.md line 73): 0 passed, 1 failed, 2 unproven, 0 not applicable; no reading spoke for it on 0 of them.',
    '  FAILED TW-1/wide behaviours/' + RESET + ': r of ' + RESET,
    '  unproven on 2 (TW-1/phone first) behaviours/' + RESET + ': r of ' + RESET]);
});

test('the command line holds readings to the limits and the behaviours together, keeps the behaviours out of the cells, and prints them', () => {
  // The pass's end stands in ending.mjs, which cli.mjs calls (ending.test.mjs shows by what it does that a behaviour no
  // reading spoke for keeps the pass from complete).
  const cli = readFileSync(new URL('./cli.mjs', import.meta.url), 'utf8'), ending = readFileSync(new URL('./ending.mjs', import.meta.url), 'utf8');
  assert.ok(cli.includes('checkReadings(readings, knownClauses(cells))'));
  assert.ok(cli.includes('return endOfPass({'));
  assert.ok(ending.includes('behavioursOf(judged)'));
  assert.ok(ending.includes('for (const line of behaviourLines(report.behaviours)) print(line)'));
  assert.ok(ending.includes('voided: treeWatch.voided.length, behaviours: behaved})'), 'the verdict is given the behaviours\' counts');
  assert.ok(ending.includes("throw Error('observation for an unknown clause '"), 'the refusal of an unknown clause stays');
});
