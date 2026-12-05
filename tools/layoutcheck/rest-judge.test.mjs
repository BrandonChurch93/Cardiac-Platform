// THE JUDGE READS AT REST (lead, 5 December 2026, 9:01, 9:16 and 9:51 AM MT). The rest reader (rest.mjs, tested in rest.test.mjs)
// as the judge's visits use it: the bounded wait for the three, the quiet, the look at the level, then the one look as the
// last thing before the reading; the same look as the first thing after it. A look that is not at rest when the bound has run
// out voids the view and names which of the three; one of the three no longer true after the reading voids it and names which;
// a layer with no word is `unstated`: every clause unproven with that sentence, the view listed, the pass incomplete, nothing
// refused. No browser here: the page is played. live.test.mjs shows the same on the fixture pages whose names begin
// rest-layer- and readout-version-2-layer-. Runs under `npm test` (Vitest) and under `node --test`.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {restAsk, restWait, REST_BOUND_MS, REST_EVERY_MS} from './rest.mjs';
import * as T from './tree.mjs';
import {settle, treeSeen, treeLine, treeLists, voidOf, readingVoid, workWatch} from './tree.mjs';
import {afterReading, beforeReading, levelAsk} from './visit.mjs';
import {verdictOf} from './listing.mjs';

const text = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const look = (over = {}) => ({atMs: 905, markStands: true, layer: {word: 'none', elements: 1}, readout: 'frame.settled', version: 2, settled: true, atRest: true, reason: null, ...over});
const alone = (over = {}) => look({readout: 'no readout', version: null, settled: null, atRest: null, ...over});
const waited = (seen = look(), over = {}) => ({...seen, asked: 1, boundMs: REST_BOUND_MS, everyMs: REST_EVERY_MS, waitedMs: 3, beganAtMs: 880, endedAtMs: 883, endedAfterReadyMs: 400, missing: [], ...over});
const level = {atMs: 904, path: '/app/sign-in/?tier=balanced', named: true, readout: 'said', pixelRatio: 1, logLength: 0, held: true};
// One visit's tree as beforeReading and afterReading leave it, with nothing in it that voids.
const tree = (atStart = look(), atEnd = look({atMs: 1901}), over = {}) => ({settled: waited(atStart), quiet: {watching: true, quiet: true, markStands: true, quietMs: 200, boundMs: 5000, changes: 5, origin: 7, endedAtMs: 900, waitedForTheMarkAgain: 0},
  atReading: atStart.readout === 'frame.settled' ? atStart : null, rest: {atStart, atEnd, boundMs: REST_BOUND_MS, backToTheWait: 0}, reading: {beganAtMs: 900, endedAtMs: 1900}, openAfterReadingMs: 1, fallback: {atStart: level, atEnd: {...level, atMs: 1902}},
  end: {watching: true, origin: 7, changes: 5, changesSince: 0, since: [], changesAfterReady: 0, lastChangeAfterReadyMs: null, mark: [{atMs: 100, to: 'up', waits: null}], notCounted: {attributes: 0, characters: 0, hiddenText: 0}, rowsKept: 5, rowsDropped: 0}, ...over});
const record = (plain = tree(), held = tree(), reduced = tree()) => ({load: {tree: plain}, still: {load: {tree: held}}, reduced: {load: {tree: reduced}}});

// A page that answers what the visit asks of it and keeps the order of the askings.
function played(answers = {}) {
  const asked = [], waits = [];
  const page = {evaluate: async what => {
    if (what === levelAsk) { asked.push('level'); return level; }
    if (what === settle) { asked.push('quiet'); return {watching: true, quiet: true, markStands: true, endedAtMs: 900, changes: 5, origin: 7}; }
    if (what === treeSeen) { asked.push('tree'); return {watching: true, nowMs: 1903, since: []}; }
    if (what === restAsk) { asked.push('rest look'); return (answers.look ?? (() => look()))(asked.filter(a => a === 'rest look').length); }
    if (typeof what === 'string' && what.startsWith('(' + restWait.toString())) { asked.push('rest wait'); waits.push(what); return (answers.wait ?? (() => waited()))(asked.filter(a => a === 'rest wait').length); }
    asked.push('clock'); return 1900;
  }, locator: () => ({waitFor: async () => { asked.push('mark'); }})};
  return {page, asked, waits};
}

test('the visit: the wait for the three, the quiet, the level, then the one look last; and the same look first when the reading has ended', async () => {
  const {page, asked, waits} = played({look: n => look({atMs: 900 + n})});
  const seen = await beforeReading(page, 1000);
  assert.deepEqual(asked, ['rest wait', 'quiet', 'level', 'rest look'], 'the look is the last thing asked of the page before the reading');
  // The wait is sent with the reader's own bound and its own step: a wait cut to one asking (a bound of 0) is not the judge's.
  const sent = /, (\d+), (\d+)\)$/.exec(waits[0]);
  assert.ok(sent && +sent[1] > REST_BOUND_MS - 1000 && +sent[1] <= REST_BOUND_MS, 'the visit\'s wait is sent with the bound of ' + REST_BOUND_MS + ' ms, less only what has passed: ' + (sent ? sent[1] : waits[0].slice(-40)));
  assert.equal(+sent[2], REST_EVERY_MS);
  assert.deepEqual(seen.rest, {atStart: look({atMs: 901}), atEnd: null, boundMs: 15000, backToTheWait: 0});
  // The record keeps what it held before: the wait under `settled`, and the look under `atReading` where the readout has the word.
  assert.deepEqual(seen.settled, waited()); assert.deepEqual(seen.atReading, look({atMs: 901}));
  await afterReading(page, seen);
  assert.deepEqual(asked.slice(4), ['rest look', 'clock', 'level', 'tree'], 'the look is the first thing asked of the page after the reading');
  assert.deepEqual(seen.rest.atEnd, look({atMs: 902}));
  // Where the reading's kit has taken the look after already (tree.mjs, workWatch), the visit does not take it again.
  const kit = await beforeReading(page, 1000); kit.rest.atEnd = look({atMs: 77}); kit.fallback.atEnd = level;
  const before = asked.length; await afterReading(page, kit);
  assert.deepEqual(asked.slice(before), ['clock', 'tree']); assert.deepEqual(kit.rest.atEnd, look({atMs: 77}));
});

test('the visit: a page with no readout is asked the layer\'s word all the same, and a look that is not at rest goes back to the wait', async () => {
  // No readout: the look is still taken, and the record holds no asking at the reading.
  const none = played({look: () => alone(), wait: () => waited(alone())});
  const quietAlone = await beforeReading(none.page, 1000);
  assert.deepEqual(none.asked, ['rest wait', 'quiet', 'level', 'rest look']);
  assert.equal(quietAlone.atReading, null); assert.deepEqual(quietAlone.rest.atStart, alone());
  // The layer said pending at the look: back to the wait, the quiet and the level, and the look again.
  const back = played({look: n => look({layer: {word: n === 1 ? 'pending' : 'held', elements: 1}})});
  const seen = await beforeReading(back.page, 1000);
  assert.deepEqual(back.asked, ['rest wait', 'quiet', 'level', 'rest look', 'rest wait', 'quiet', 'level', 'rest look']);
  assert.equal(seen.rest.backToTheWait, 1); assert.equal(seen.rest.atStart.layer.word, 'held'); assert.equal(seen.settled.asked, 2);
  // No element with the word at the look (lead, 10:30 AM MT: "an absent element waits under the same bound"): back to the wait too.
  const young = played({look: n => look({layer: n === 1 ? {word: null, elements: 0} : {word: 'none', elements: 1}})});
  const grown = await beforeReading(young.page, 1000);
  assert.deepEqual(young.asked, ['rest wait', 'quiet', 'level', 'rest look', 'rest wait', 'quiet', 'level', 'rest look']); assert.equal(grown.rest.backToTheWait, 1); assert.equal(grown.rest.atStart.layer.word, 'none');
  // Two elements with it, or a word that is none of the three: unstated at once, nothing to go back for.
  const two = played({look: () => look({layer: {word: 'none', elements: 2}})}); await beforeReading(two.page, 1000);
  assert.deepEqual(two.asked, ['rest wait', 'quiet', 'level', 'rest look']);
  // The mark was down when the wait ended: the mark is waited for again, and the wait is taken from the start.
  const down = played({wait: n => waited(look({markStands: n > 1}))});
  const again = await beforeReading(down.page, 1000);
  assert.deepEqual(down.asked, ['rest wait', 'mark', 'rest wait', 'quiet', 'level', 'rest look']);
  assert.equal(again.quiet.waitedForTheMarkAgain, 1);
});

test('a look before the reading that is not at rest voids the view and names which of the three', () => {
  const pending = look({layer: {word: 'pending', elements: 1}}), moving = look({atRest: false}), owing = look({settled: false, reason: 'worker-failed'});
  assert.equal(voidOf(record()), null);
  assert.equal(voidOf(record(tree(pending, pending))).sentence, 'the page was not at rest inside the 15000 ms it is waited for after the ready mark (provisional figure; plain visit): data-hairlines was "pending"');
  assert.equal(voidOf(record(tree(), tree(moving, moving))).sentence, 'the page was not at rest inside the 15000 ms it is waited for after the ready mark (provisional figure; held visit): frame.atRest was false');
  // frame.settled keeps the sentence it had, with tissue.reason; what else was missing follows in a sentence of its own.
  const both = voidOf(record(tree(look({settled: false, atRest: false, reason: 'loading'}), look())));
  assert.deepEqual(both.voids.map(x => x.sentence), ['the scene\'s readout did not say frame.settled true inside the 15000 ms the judge waits for it after the ready mark (provisional figure; plain visit): its tissue.reason was "loading"',
    'the page was not at rest inside the 15000 ms it is waited for after the ready mark (provisional figure; plain visit): frame.atRest was false']);
  assert.equal(voidOf(record(tree(owing, owing))).voids.length, 1);
  // A page read by the quiet alone is held to the layer's word and to nothing of the readout.
  assert.equal(voidOf(record(tree(alone(), alone()))), null);
  assert.equal(voidOf(record(tree(alone({layer: {word: 'pending', elements: 1}}), alone()))).sentence.endsWith('(provisional figure; plain visit): data-hairlines was "pending"'), true);
  // The lists: each visit not at rest, with what was missing.
  const lists = treeLists([{id: 'FI-4/wide', record: record(tree(pending, pending), tree(), tree(moving, moving))}, {id: 'IN-1/wide', record: record()}]);
  assert.deepEqual(lists.notAtRest, [{id: 'FI-4/wide', visit: 'plain', missing: ['data-hairlines']}, {id: 'FI-4/wide', visit: 'reduced', missing: ['frame.atRest']}]);
  assert.deepEqual(lists.voided.map(x => x.id), ['FI-4/wide']); assert.deepEqual(lists.unstated, []); assert.deepEqual(lists.lostRest, []);
});

test('one of the three no longer true when the reading has ended voids it and names which', () => {
  const lost = record(tree(), tree(look({layer: {word: 'held', elements: 1}}), look({atMs: 1901, layer: {word: 'pending', elements: 1}})));
  const v = voidOf(lost);
  assert.equal(v.sentence, 'the page was at rest when the reading began and not when it ended (held visit): data-hairlines was "pending"');
  assert.equal(voidOf(record(tree(look(), look({settled: false, atRest: false, reason: 'loading'})))).sentence, 'the page was at rest when the reading began and not when it ended (plain visit): frame.settled was false, frame.atRest was false');
  // A word that was gone, and a readout that was gone, at the look after.
  assert.equal(voidOf(record(tree(look(), look({layer: {word: null, elements: 0}})))).sentence.endsWith('data-hairlines was not there'), true);
  assert.equal(voidOf(record(tree(look(), alone()))).sentence.endsWith('frame.settled was not given (no readout), frame.atRest was not given (no readout)'), true);
  // What was not true before the reading is the wait's to say, and is not said twice.
  const pending = look({layer: {word: 'pending', elements: 1}});
  assert.equal(voidOf(record(tree(pending, pending))).voids.length, 1);
  // A look after that was not taken (the visit broke off) voids nothing by this.
  assert.equal(voidOf(record(tree(look(), null))), null);
  // A counted change in the reading speaks before it, and both are said.
  const row = {atMs: 1500, afterReadyMs: 1400, kind: 'element put in', what: 'span', where: 'body'};
  const changed = tree(look(), look({atRest: false})); changed.end = {...changed.end, changes: 6, changesSince: 1, since: [row], lastChangeAfterReadyMs: 1400};
  assert.deepEqual(voidOf(record(changed)).voids.map(x => x.sentence.slice(0, 28)), ['the page changed during the ', 'the page was at rest when th']);
  assert.deepEqual(treeLists([{id: 'TW-1/wide', record: lost}]).lostRest, [{id: 'TW-1/wide', visit: 'held', lost: ['data-hairlines']}]);
});

test('a layer with no word is unstated: every clause unproven with the sentence, the view listed, not void and not refused', () => {
  const no = look({layer: {word: null, elements: 0}}), two = look({layer: {word: 'held', elements: 2}}), odd = look({layer: {word: 'ready', elements: 1}});
  assert.equal(T.unstatedOf(record()), null);
  const u = T.unstatedOf(record(tree(no, no), tree(), tree(two, two)));
  assert.equal(u.sentence, 'the label layer\'s word is unstated (plain visit): the page has no data-hairlines');
  assert.deepEqual(u.unstated, [{visit: 'plain', sentence: u.sentence}, {visit: 'reduced', sentence: 'the label layer\'s word is unstated (reduced visit): 2 elements of the page have data-hairlines'}]);
  assert.equal(T.unstatedOf(record(tree(odd, odd))).sentence, 'the label layer\'s word is unstated (plain visit): data-hairlines says "ready", which is none of none, pending, held');
  assert.equal(voidOf(record(tree(no, no))), null, 'unstated is not void');
  // What it does to a view's observations.
  const obs = [{limit: 'a', clause: 'x', result: 'satisfied', reason: 'it stood', facts: {n: 1}}, {limit: 'a', clause: 'y', result: 'not-applicable', reason: 'not at this size'}, {limit: 'a', clause: 'z', result: 'failed', reason: 'it leaned'}];
  assert.equal(T.applyUnstated(obs, null), obs);
  const got = T.applyUnstated(obs, u);
  assert.deepEqual(got.map(o => o.result), ['unproven', 'not-applicable', 'unproven']);
  assert.equal(got[0].reason, u.sentence + '. A reading begins only at rest, and rest is not known where the layer does not say its word, so the clause is unproven. The reading said satisfied: it stood');
  assert.deepEqual(got[0].facts, {n: 1, unstated: {by: u.unstated.map(x => x.sentence), said: 'satisfied'}});
  assert.equal(got[1], obs[1]);
  // A view that is void as well: the void's sentence speaks, and the unstated is kept in the facts.
  const v = voidOf(record(tree(look({atRest: false, layer: {word: null, elements: 0}}), no))), voided = T.applyVoid(obs, v), bothSaid = T.applyUnstated(voided, u);
  assert.equal(bothSaid[0].reason, voided[0].reason); assert.equal(bothSaid[0].facts.unstated.said, 'satisfied'); assert.equal(bothSaid[0].facts.voided.said, 'satisfied');
  // The lists and the line.
  const lists = treeLists([{id: 'IN-1/wide', record: record(tree(no, no))}, {id: 'IN-2/wide', record: record()}]);
  assert.deepEqual(lists.unstated, [{id: 'IN-1/wide', sentence: u.sentence}]); assert.deepEqual(lists.voided, []);
  assert.ok(treeLine('IN-1/wide', record(tree(no, no))).includes('; label layer: unstated (the page has no data-hairlines) to unstated (the page has no data-hairlines) (rest asked 1 time(s) in 3 ms); level named, quality.held true;'));
});

test('the view\'s line says the layer\'s word at both looks, before the level\'s words, and a record made before the reader says nothing of it', () => {
  const line = treeLine('IN-1/wide', record(tree(look({layer: {word: 'held', elements: 1}}), look({layer: {word: 'pending', elements: 1}})), tree(alone(), alone()), tree(look(), null)));
  assert.match(line, /plain: [^|]*; at the reading: frame\.settled true, frame\.atRest true; label layer: held to pending \(rest asked 1 time\(s\) in 3 ms\); level named, quality\.held true; quality\.log 0 to 0, canvas\.pixelRatio 1 to 1 \|/);
  assert.match(line, /held: [^|]*; frame\.settled: no readout, the quiet alone; label layer: none to none \(rest asked 1 time\(s\) in 3 ms\); level named/);
  assert.match(line, /reduced: [^|]*; label layer: none to not looked at \(rest asked 1 time\(s\) in 3 ms\); level named[^|]*$/);
  const old = tree(); delete old.rest;
  assert.equal(treeLine('X', record(old, old, old)).includes('label layer'), false);
  // The wait's own words where frame.settled was true and the page was not at rest inside the bound.
  const never = tree(look({atRest: false}), look({atRest: false})); never.settled = waited(look({atRest: false}), {asked: 61, waitedMs: 15020, missing: ['frame.atRest']});
  assert.ok(treeLine('X', record(never)).includes('frame.settled: true, and the page not at rest in 15000 ms (asked 61 time(s); missing frame.atRest); at the reading: frame.settled true, frame.atRest false; label layer: none to none (rest asked 61 time(s) in 15020 ms)'));
});

test('a reading\'s own visit: every wait holds its two looks, the look after is taken before each press and when the work ends, and the reading is void or unstated by them', async () => {
  let n = 5; const origin = 7, looks = [], quiet = () => ({watching: true, quiet: true, changes: n, origin, endedAtMs: 1000});
  const waitOf = atStart => ({quiet: quiet(), settled: waited(atStart), atReading: atStart, rest: {atStart, atEnd: null, boundMs: 15000, backToTheWait: 0}, fallback: {atStart: level, atEnd: null}});
  const first = waitOf(look()), see = async () => ({watching: true, origin, changes: n, nowMs: 1000, since: []});
  const pending = look({layer: {word: 'pending', elements: 1}}), no = look({layer: {word: null, elements: 0}});
  const answers = [look({atMs: 1}), pending, look({atMs: 3})];
  const w = workWatch(first, see, async () => waitOf(looks.length === 1 ? look({atMs: 50}) : no), async () => level, async () => { const a = answers[looks.length]; looks.push(a); return a; });
  const got = await w.act('open the sheet', async () => {});
  assert.deepEqual(first.rest.atEnd, look({atMs: 1}), 'the first wait\'s look after is taken just before the first press');
  assert.deepEqual(got.rest, {atStart: look({atMs: 50}), atEnd: null, boundMs: 15000, backToTheWait: 0});
  await w.act('close it', async () => {});
  assert.deepEqual(w.work.steps[0].rest.atEnd, pending, 'the look after the first act\'s wait is taken just before the second press');
  await w.leave(); await w.close('the end of the reading'); await w.leave();
  assert.deepEqual(w.work.steps[1].rest.atEnd, look({atMs: 3})); assert.equal(looks.length, 3);
  const x = {reading: 'acts', load: {tree: {...first, reading: {beganAtMs: 1000, endedAtMs: 1900}, end: null, work: w.work}}, files: [], faults: []};
  assert.equal(readingVoid(x).sentence, 'the page was at rest when the reading began and not when it ended (the visit of the reading acts, after the act open the sheet): data-hairlines was "pending"');
  assert.equal(T.readingUnstated(x).sentence, 'the label layer\'s word is unstated (the visit of the reading acts, after the act close it): the page has no data-hairlines');
  assert.equal(T.readingPart('acts', x), 'reading acts: 2 act(s) (open the sheet: 0 counted change(s); close it: 0 counted change(s)); VOID: ' + readingVoid(x).sentence + '; UNSTATED: ' + T.readingUnstated(x).sentence + '; the first load: level named, quality.held true; quality.log 0 to 0, canvas.pixelRatio 1 to 1');
  // Before the reading: the first wait's own looks.
  const y = {reading: 'acts', load: {tree: {...waitOf(pending), reading: {beganAtMs: 1000, endedAtMs: 1900}, end: null, work: {steps: []}}}};
  assert.equal(readingVoid(y).sentence, 'the page was not at rest inside the 15000 ms it is waited for after the ready mark (provisional figure; the visit of the reading acts, before the reading): data-hairlines was "pending"');
  const z = {reading: 'acts', load: {tree: {...waitOf(no), reading: {beganAtMs: 1000, endedAtMs: 1900}, end: null, work: {steps: []}}}};
  assert.equal(readingVoid(z), null); assert.equal(T.readingUnstated(z).sentence, 'the label layer\'s word is unstated (the visit of the reading acts, before the reading): the page has no data-hairlines');
  assert.deepEqual(treeLists([{id: 'IN-1/wide', record: {...record(), readings: {acts: z}}}]).readingsUnstated, [{id: 'IN-1/wide', reading: 'acts', sentence: T.readingUnstated(z).sentence}]);
  // A reading whose visit is at rest and stated says no more than it did.
  const fine = {reading: 'acts', load: {tree: {...waitOf(look()), reading: {beganAtMs: 1000, endedAtMs: 1900}, end: null, work: {steps: []}}}};
  assert.equal(T.readingUnstated(fine), null); assert.equal(T.readingPart('acts', fine), 'reading acts: no act; no counted change outside them; the first load: level named, quality.held true; quality.log 0 to unknown, canvas.pixelRatio 1 to unknown');
});

test('a pass with a view or a reading unstated is incomplete, as with one voided', () => {
  const base = {partial: false, bound: true, loadFaults: 0, counts: {unproven: 0, failed: 0}, listed: {inTheFolderAndNotListed: [], listedAndNotInTheFolder: [], listedTwice: []}};
  assert.equal(verdictOf(base).verdict, 'complete');
  assert.deepEqual([verdictOf({...base, unstated: 1}).verdict, verdictOf({...base, unstated: 1}).complete], ['INCOMPLETE', false]);
  assert.equal(verdictOf({...base, readingsUnstated: 1}).verdict, 'INCOMPLETE');
});

test('the judge\'s files use the one reader: the visit, the kit, the judging from disk, the readings and the command line', async () => {
  const visit = text('./visit.mjs'), kit = text('./reading-kit.mjs'), disk = text('./disk.mjs'), readings = text('./readings.mjs'), cli = text('./ending.mjs'), tree = text('./tree.mjs'); // cli: the pass's end, which cli.mjs calls (ending.mjs)
  assert.ok(visit.includes('readRest(page, {quiet:'), 'the visit\'s wait and look are the reader\'s');
  assert.ok(visit.includes('if (tree.rest && tree.rest.atEnd === null) tree.rest.atEnd = await page.evaluate(restAsk);\n  tree.reading.endedAtMs'), 'the look after is the first thing afterReading asks');
  assert.equal(tree.includes('export function settledWait('), false, 'the wait on frame.settled alone is gone: the reader\'s wait asks for the three');
  assert.ok(kit.includes('() => again(() => page.evaluate(restAsk))'), 'the kit hands the watch the same look');
  assert.ok(kit.includes("await watch.leave(); await watch.close('the end of the reading');"), 'the look after is taken before the watch is read at the end of the work');
  assert.ok(disk.includes('applyUnstated(applyVoid(whole.observations, v), u)'));
  assert.ok(readings.includes('readingUnstated(own)'));
  for (const words of ['restSays', 'tw.notAtRest', 'tw.lostRest', 'tw.unstated', 'tw.readingsUnstated', 'unstated: treeWatch.unstated.length', 'readingsUnstated: treeWatch.readingsUnstated.length']) assert.ok(cli.includes(words), words);
  // The two lines the gate parses are the last two printed, and are as they were.
  const tail = cli.slice(cli.indexOf("print('Audit: '"));
  assert.ok(tail.startsWith("print('Audit: ' + join(dir, 'audit.json') + ' sha256 ' + sha(auditBytes));\n    print('Written: ' + (report.written.filesBeforeTheAudit + 1) + ' files, ' + (report.written.bytesBeforeTheAudit + auditBytes.length) + ' bytes, in ' + report.window.seconds.toFixed(1) + ' s.');\n  }"));
  assert.equal(cli.slice(0, cli.indexOf("print('Audit: '")).includes('label layer\\\'s word is unstated'), true);
});

test('the fixture pages: every page says a word but the ones that must not, and the six pages of the reader are on the list once', async () => {
  const page = text('./fixtures/page.html'), {fixtures} = await import('./fixtures/index.mjs');
  assert.ok(page.includes("'data-hairlines'"), 'the page sets the layer\'s word');
  const six = ['readout-version-2-layer-pending-then-held', 'rest-layer-pending-for-ever', 'rest-layer-no-word', 'readout-version-2-layer-held-then-pending', 'rest-layer-two-elements', 'readout-version-2-layer-word-comes-late'];
  for (const name of six) {
    assert.equal(page.includes("'" + name + "': () => {}"), true, 'the page knows the case ' + name);
    assert.equal(fixtures.filter(f => f.path === '/page.html?case=' + name).length, 1, name + ' is on the list once');
  }
  const by = name => fixtures.find(f => f.path === '/page.html?case=' + name);
  assert.equal(by('rest-layer-pending-for-ever').says['application-runs'], 'the page was not at rest inside the 15000 ms it is waited for after the ready mark (provisional figure; plain visit): data-hairlines was "pending"');
  assert.equal(by('rest-layer-no-word').says['application-runs'], 'the label layer\'s word is unstated (plain visit): the page has no data-hairlines');
  assert.equal(by('rest-layer-two-elements').says['application-runs'], 'the label layer\'s word is unstated (plain visit): 2 elements of the page have data-hairlines');
  assert.equal(by('readout-version-2-layer-held-then-pending').says['application-runs'], 'the page was at rest when the reading began and not when it ended (plain visit): data-hairlines was "pending"');
  // An absent element is waited for under the bound (lead, 10:30 AM MT): the page with none for ever is unstated only after the
  // whole bound, in each visit, and the page whose word comes late is judged, its wait seen to ask four times.
  assert.equal(by('rest-layer-no-word').listed.some(l => String(l).includes('rest asked \\d\\d+ time\\(s\\) in 15\\d{3} ms')), true, 'the page with no word wants the whole bound in its line');
  assert.equal(by('readout-version-2-layer-word-comes-late').expect['application-runs'], 'satisfied');
  assert.equal(by('readout-version-2-layer-word-comes-late').listed.some(l => String(l).includes('label layer: held to held \\(rest asked 4 time\\(s\\)')), true);
  // The page that says frame.atRest false for good is now void by it (lead, 9:51 AM MT: "the 6:04 ruling on that page is superseded").
  assert.equal(by('readout-version-2-not-at-rest').says['application-runs'], 'the page was not at rest inside the 15000 ms it is waited for after the ready mark (provisional figure; plain visit): frame.atRest was false');
  const readme = text('./README.md');
  for (const words of ['data-hairlines', 'unstated', 'the page was not at rest inside the', 'the page was at rest when the reading began and not when it ended', 'an absent element waits under the same bound']) assert.equal(readme.includes(words), true, words);
});
