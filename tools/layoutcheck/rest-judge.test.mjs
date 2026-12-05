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
import {tmpdir} from 'node:os';
import {restAsk, restWait, REST_BOUND_MS, REST_EVERY_MS} from './rest.mjs';
import * as T from './tree.mjs';
import {settle, treeSeen, treeLine, treeLists, voidOf, readingVoid, workWatch} from './tree.mjs';
import {afterReading, beforeReading, levelAsk} from './visit.mjs';
import {verdictOf} from './listing.mjs';
import {judgeFromDisk} from './disk.mjs';
import {judgeReadings} from './readings.mjs';
import {opened} from './reading-kit.mjs';
import {fixtureTuple} from './inventory.mjs';
import {fixtures} from './fixtures/index.mjs';

const text = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const look = (over = {}) => ({atMs: 905, markStands: true, layer: {word: 'none', elements: 1}, readout: 'frame.settled', version: 2, settled: true, atRest: true, reason: null, ...over});
const alone = (over = {}) => look({readout: 'no readout', version: null, settled: null, atRest: null, ...over});
const waited = (seen = look(), over = {}) => ({...seen, asked: 1, boundMs: REST_BOUND_MS, everyMs: REST_EVERY_MS, waitedMs: 3, beganAtMs: 880, endedAtMs: 883, endedAfterReadyMs: 400, missing: [], ...over});
const level = {atMs: 904, path: '/app/sign-in/?tier=balanced', named: true, readout: 'said', pixelRatio: 1, logLength: 0, held: true};
// One visit's tree as beforeReading and afterReading leave it, with nothing in it that voids.
const tree = (atStart = look(), atEnd = look({atMs: 1901}), over = {}) => ({settled: waited(atStart), quiet: {watching: true, quiet: true, markStands: true, quietMs: 200, boundMs: 5000, changes: 5, origin: 7, endedAtMs: 900, waitedForTheMarkAgain: 0},
  atReading: T.hadTheWord(atStart) ? atStart : null, rest: {atStart, atEnd, boundMs: REST_BOUND_MS, backToTheWait: 0}, reading: {beganAtMs: 900, endedAtMs: 1900}, openAfterReadingMs: 1, fallback: {atStart: level, atEnd: {...level, atMs: 1902}},
  end: {watching: true, origin: 7, changes: 5, changesSince: 0, since: [], changesAfterReady: 0, lastChangeAfterReadyMs: null, mark: [{atMs: 100, to: 'up', waits: null}], notCounted: {attributes: 0, characters: 0, hiddenText: 0}, rowsKept: 5, rowsDropped: 0}, ...over});
const record = (plain = tree(), held = tree(), reduced = tree()) => ({load: {tree: plain}, still: {load: {tree: held}}, reduced: {load: {tree: reduced}}});

// A page that answers what the visit asks of it and keeps the order of the askings.
function played(answers = {}) {
  const asked = [], waits = [];
  const page = {evaluate: async what => {
    if (what === levelAsk) { asked.push('level'); return level; }
    if (what === settle) { asked.push('quiet'); return {watching: true, quiet: true, markStands: true, endedAtMs: 900, changes: 5, origin: 7, ...(answers.quiet ? answers.quiet(asked.filter(a => a === 'quiet').length) : {})}; }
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
  // Every wait the visit sends, the one on going back too, is the reader's own text with what is left of the reader's bound and
  // its step (the second reader: a bound of 0 handed only on going back left this file green; the guard read the first wait alone).
  assert.equal(back.waits.length, 2);
  for (const sent of back.waits) { const m = /, (\d+), (\d+)\)$/.exec(sent); assert.ok(m && +m[1] > REST_BOUND_MS - 1000 && +m[1] <= REST_BOUND_MS && +m[2] === REST_EVERY_MS, 'each wait is sent with the bound that is left and the step: ' + sent.slice(-30)); }
  assert.equal(back.waits[0].replace(/, \d+, \d+\)$/, ''), back.waits[1].replace(/, \d+, \d+\)$/, ''), 'and with the same text');
  assert.ok(back.waits[0].startsWith('(' + restWait.toString() + ')('), 'which is the reader\'s wait, whole');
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
  // The mark was down when the QUIET ended: no level and no look are taken on that quiet; the mark is waited for again and
  // all of it is taken from the start. By what the visit does (the second reader's break at the quiet's own mark left all green).
  const late = played({quiet: n => ({markStands: n > 1})});
  const then = await beforeReading(late.page, 1000);
  assert.deepEqual(late.asked, ['rest wait', 'quiet', 'mark', 'rest wait', 'quiet', 'level', 'rest look']);
  assert.equal(then.quiet.waitedForTheMarkAgain, 1); assert.equal(then.quiet.markStands, true);
});

test('a look before the reading that is not at rest voids the view and names which of the three', () => {
  const pending = look({layer: {word: 'pending', elements: 1}}), moving = look({atRest: false}), owing = look({settled: false, reason: 'worker-failed'});
  assert.equal(voidOf(record()), null);
  assert.equal(voidOf(record(tree(pending, pending)))?.sentence, 'the page was not at rest inside the 15000 ms it is waited for after the ready mark (provisional figure; plain visit): data-hairlines was "pending"');
  assert.equal(voidOf(record(tree(), tree(moving, moving)))?.sentence, 'the page was not at rest inside the 15000 ms it is waited for after the ready mark (provisional figure; held visit): frame.atRest was false');
  // frame.settled keeps the sentence it had, with tissue.reason; what else was missing follows in a sentence of its own.
  const both = voidOf(record(tree(look({settled: false, atRest: false, reason: 'loading'}), look())));
  assert.deepEqual(both.voids.map(x => x.sentence), ['the scene\'s readout did not say frame.settled true inside the 15000 ms the judge waits for it after the ready mark (provisional figure; plain visit): its tissue.reason was "loading"',
    'the page was not at rest inside the 15000 ms it is waited for after the ready mark (provisional figure; plain visit): frame.atRest was false']);
  // The look after is judged on its own (lead, 11:05 AM MT): what is not at rest there is said too, in a sentence that does not say the page was at rest before.
  assert.deepEqual(voidOf(record(tree(owing, owing)))?.voids.map(x => x.sentence.slice(0, 45)), ['the scene\'s readout did not say frame.settled', 'the page was not at rest when the reading end']);
  // A page read by the quiet alone is held to the layer's word and to nothing of the readout.
  assert.equal(voidOf(record(tree(alone(), alone()))), null);
  assert.equal(voidOf(record(tree(alone({layer: {word: 'pending', elements: 1}}), alone())))?.sentence?.endsWith('(provisional figure; plain visit): data-hairlines was "pending"'), true);
  // The lists: each visit not at rest, with what was missing.
  const lists = treeLists([{id: 'FI-4/wide', record: record(tree(pending, pending), tree(), tree(moving, moving))}, {id: 'IN-1/wide', record: record()}]);
  assert.deepEqual(lists.notAtRest, [{id: 'FI-4/wide', visit: 'plain', missing: ['data-hairlines']}, {id: 'FI-4/wide', visit: 'reduced', missing: ['frame.atRest']}]);
  assert.deepEqual(lists.voided.map(x => x.id), ['FI-4/wide']); assert.deepEqual(lists.unstated, []);
  assert.deepEqual(lists.lostRest, [{id: 'FI-4/wide', visit: 'plain', lost: ['data-hairlines']}, {id: 'FI-4/wide', visit: 'reduced', lost: ['frame.atRest']}], 'the look after, judged on its own');
});

test('the look after the reading is judged on its own: one of the three not at rest there, or no longer said, voids and names which; and no look after voids', () => {
  const lost = record(tree(), tree(look({layer: {word: 'held', elements: 1}}), look({atMs: 1901, layer: {word: 'pending', elements: 1}})));
  const v = voidOf(lost);
  assert.equal(v.sentence, 'the page was at rest when the reading began and not when it ended (held visit): data-hairlines was "pending"');
  assert.equal(voidOf(record(tree(look(), look({settled: false, atRest: false, reason: 'loading'}))))?.sentence, 'the page was at rest when the reading began and not when it ended (plain visit): frame.settled was false, frame.atRest was false');
  // A word that was gone, and a readout that was gone, at the look after.
  assert.equal(voidOf(record(tree(look(), look({layer: {word: null, elements: 0}}))))?.sentence?.endsWith('data-hairlines was not there'), true);
  assert.equal(voidOf(record(tree(look(), alone())))?.sentence?.endsWith('frame.settled was not given (no readout), frame.atRest was not given (no readout)'), true);
  // Two elements with the word at the look after: no longer held or none, whatever the first of them says.
  assert.equal(voidOf(record(tree(look({layer: {word: 'held', elements: 1}}), look({layer: {word: 'held', elements: 2}}))))?.sentence, 'the page was at rest when the reading began and not when it ended (plain visit): data-hairlines was on 2 elements');
  // B (lead, 11:05 AM MT: "the look after is judged on its own; any of the three stated and not at rest there voids"). Not at
  // rest before and not at rest after: the wait says the first, the look after the second, and it does not say the page was at rest before.
  const pending = look({layer: {word: 'pending', elements: 1}}), no = look({layer: {word: null, elements: 0}});
  assert.deepEqual(voidOf(record(tree(pending, pending)))?.voids.map(x => x.sentence), ['the page was not at rest inside the 15000 ms it is waited for after the ready mark (provisional figure; plain visit): data-hairlines was "pending"',
    'the page was not at rest when the reading ended (plain visit): data-hairlines was "pending"']);
  // Unstated before and pending after: void by the look after alone. Unstated at both: unstated, and not void.
  assert.equal(voidOf(record(tree(no, pending)))?.sentence, 'the page was not at rest when the reading ended (plain visit): data-hairlines was "pending"');
  assert.equal(voidOf(record(tree(no, no))), null);
  // D (lead, 11:05 and 11:17 AM MT: "no look after voids the view", "the record with no rest key too"), on each of the three visits.
  assert.equal(voidOf(record(tree(look(), null)))?.sentence, 'the page was not looked at after the reading (plain visit): whether it was at rest when the reading ended is not known');
  assert.equal(voidOf(record(tree(), tree(), tree(look(), null)))?.sentence, 'the page was not looked at after the reading (reduced visit): whether it was at rest when the reading ended is not known');
  const old = tree(); delete old.rest;
  assert.equal(voidOf(record(tree(), old))?.sentence, 'the record holds no look of the rest reader (held visit): whether the page was at rest when the reading began and when it ended is not known');
  // A visit that broke off before its waits holds no tree at all, and one that was not made holds nothing.
  assert.equal(voidOf({load: {tree: tree()}, still: {load: {tree: tree()}}, reduced: {load: {}}})?.sentence, 'the record holds no look of the rest reader (reduced visit): whether the page was at rest when the reading began and when it ended is not known');
  assert.deepEqual(voidOf({load: {tree: tree()}})?.voids.map(x => x.visit), ['held', 'reduced']);
  assert.deepEqual(treeLists([{id: 'IN-1/wide', record: record(tree(look(), null), old)}, {id: 'IN-2/wide', record: record()}]).noLookAfter, [{id: 'IN-1/wide', visit: 'plain', holds: 'the look before'}, {id: 'IN-1/wide', visit: 'held', holds: 'no look'}]);
  // A counted change in the reading speaks before it, and both are said.
  const row = {atMs: 1500, afterReadyMs: 1400, kind: 'element put in', what: 'span', where: 'body'};
  const changed = tree(look(), look({atRest: false})); changed.end = {...changed.end, changes: 6, changesSince: 1, since: [row], lastChangeAfterReadyMs: 1400};
  assert.deepEqual(voidOf(record(changed))?.voids.map(x => x.sentence.slice(0, 28)), ['the page changed during the ', 'the page was at rest when th']);
  assert.deepEqual(treeLists([{id: 'TW-1/wide', record: lost}]).lostRest, [{id: 'TW-1/wide', visit: 'held', lost: ['data-hairlines']}]);
});

test('a readout is read only at a version the judge knows: version 1 by the quiet alone whatever it carries; any other is unstated at once, not void and not the quiet alone', () => {
  // Lead, 11:05 and 11:17 AM MT. Version 1 that carries the two words, both false: the quiet alone, nothing void, listed so.
  const one = look({version: 1, settled: false, atRest: false}), r1 = record(tree(one, one));
  assert.equal(voidOf(r1), null); assert.equal(T.unstatedOf(r1), null);
  assert.deepEqual(treeLists([{id: 'IN-1/wide', record: r1}]).quietAlone, ['IN-1/wide']);
  assert.ok(treeLine('IN-1/wide', r1).includes('; frame.settled: the readout (version 1) is not asked for it, the quiet alone; label layer: none to none'), treeLine('IN-1/wide', r1));
  assert.equal(treeLine('IN-1/wide', r1).split(' | ')[1].includes('at the reading:'), false, 'a readout of version 1 has no word at the reading');
  assert.deepEqual([treeLists([{id: 'IN-1/wide', record: r1}]).unsettled, treeLists([{id: 'IN-1/wide', record: r1}]).settledNotAtRest], [[], []]);
  // The four that are unstated: a version 2 with no frame.settled (though it says frame.atRest false), a readout that threw,
  // no version, another version (though it says both words true).
  const cases = [[look({readout: 'no frame.settled', settled: null, atRest: false}), 'the readout (version 2) says neither true nor false for frame.settled'],
    [look({readout: 'the readout threw', version: null, settled: null, atRest: null, error: 'TypeError: x'}), 'the readout threw (TypeError: x)'],
    [look({version: null}), 'the readout says no version, and the judge reads a readout at version 1 and version 2 only'],
    [look({version: 3}), 'the readout says version 3, and the judge reads a readout at version 1 and version 2 only']];
  for (const [at, why] of cases) {
    const r = record(tree(), tree(at, at)), u = T.unstatedOf(r), lists = treeLists([{id: 'IN-1/wide', record: r}]);
    assert.equal(u?.sentence, 'the readout\'s word is unstated (held visit): ' + why);
    assert.equal(voidOf(r), null, why + ': unstated is not void');
    assert.deepEqual(lists.quietAlone, [], why + ': not the quiet alone'); assert.deepEqual(lists.unstated, [{id: 'IN-1/wide', sentence: u.sentence}]); assert.deepEqual(lists.voided, []);
    assert.ok(treeLine('IN-1/wide', r).includes('; frame.settled: unstated (' + why + '); label layer: none to none'), treeLine('IN-1/wide', r));
    // What it does to the view's observations: unproven with the sentence, and the words say it is the readout that is not read.
    const got = T.applyUnstated([{limit: 'a', clause: 'x', result: 'satisfied', reason: 'it stood'}], u);
    assert.equal(got[0].result, 'unproven');
    assert.equal(got[0].reason, u.sentence + '. A reading begins only at rest, and rest is not known where the readout is not one the judge reads, so the clause is unproven. The reading said satisfied: it stood');
  }
  // Read by its words before and unstated after: its two words are no longer said, and the view is void.
  assert.equal(voidOf(record(tree(look(), cases[3][0])))?.sentence, 'the page was at rest when the reading began and not when it ended (plain visit): frame.settled was not given (' + cases[3][1] + '), frame.atRest was not given (' + cases[3][1] + ')');
  // A reading's own visit: unstated by the same words.
  const x = {reading: 'acts', load: {tree: {...tree(cases[1][0], cases[1][0]), work: {steps: []}}}};
  assert.equal(T.readingUnstated(x)?.sentence, 'the readout\'s word is unstated (the visit of the reading acts, before the reading): the readout threw (TypeError: x)'); assert.equal(readingVoid(x), null);
});

// The watch as the page holds it, played: the parts of a page that listenForTree and treeSeen read.
async function watched(play) {
  const g = globalThis, keep = {window: g.window, document: g.document, MutationObserver: g.MutationObserver, getComputedStyle: g.getComputedStyle, performance: Object.getOwnPropertyDescriptor(g, 'performance')};
  let deliver, now = 0; const win = {};
  const host = {nodeType: 1, id: 'priorbeat-heart', tagName: 'DIV', className: '', getAttribute: n => n === 'data-heart-ready' ? 'true' : null, hasAttribute: () => false, closest: () => null};
  g.window = win; g.document = {getElementById: () => host, addEventListener: () => {}, images: [], getAnimations: () => []}; g.MutationObserver = class { constructor(f) { deliver = f; } observe() {} };
  g.getComputedStyle = () => ({visibility: 'visible', display: 'block'}); Object.defineProperty(g, 'performance', {value: {now: () => now, timeOrigin: 7}, configurable: true, writable: true});
  const main = {nodeType: 1, id: '', tagName: 'MAIN', className: 'screen', word: 'held', getAttribute(n) { return n === 'data-hairlines' ? this.word : null; }, hasAttribute: () => false, closest: () => null};
  try {
    T.listenForTree({styles: [], mark: 'data-layoutcheck'});
    const at = (ms, records) => { now = ms; deliver(records); };
    at(100, [{type: 'attributes', target: host, attributeName: 'data-heart-ready', oldValue: null}]); // the mark rises
    const says = (ms, to) => { const from = main.word; main.word = to; at(ms, [{type: 'attributes', target: main, attributeName: 'data-hairlines', oldValue: from}]); };
    return await play({says, at, main, seen: since => treeSeen(since), quiet: () => settle([0, 0, null]), clock: ms => { now = ms; }});
  } finally { g.window = keep.window; g.document = keep.document; g.MutationObserver = keep.MutationObserver; g.getComputedStyle = keep.getComputedStyle; Object.defineProperty(g, 'performance', keep.performance); }
}

test('a change of the label layer\'s word after a reading began voids it, though both looks say held; one before it began does not', async () => {
  // Lead, 11:05 AM MT: "A change of data-hairlines after a reading began voids that reading; before it began it stays not counted, as ruled 9:16."
  const held = look({layer: {word: 'held', elements: 1}});
  const end = await watched(async ({says, seen, clock}) => { says(500, 'pending'); says(700, 'held'); says(1200, 'pending'); says(1230, 'held'); clock(1900); return seen(900); });
  // The watch: four changes of the word in all, two since the reading began at 900; it counts none of them as a change of the tree.
  assert.deepEqual(end.layerWord, {changes: 4, changesSince: 2, since: [{atMs: 1200, afterReadyMs: 1100, on: 'main.screen', from: 'held', to: 'pending'}, {atMs: 1230, afterReadyMs: 1130, on: 'main.screen', from: 'pending', to: 'held'}], lastAtMs: 1230, rowsKept: 4, rowsDropped: 0});
  assert.equal(end.changes, 0, 'a change of the word is not a counted change: the quiet is not touched by it'); assert.equal(end.notCounted.attributes, 4);
  const t = tree(held, held, {end: {...tree().end, ...end, origin: 7, mark: tree().end.mark}}), v = voidOf(record(tree(), t));
  assert.equal(v?.sentence, 'the label layer\'s word changed after the reading began (held visit): 2 change(s) of data-hairlines, the first from "held" to "pending" on main.screen 1100 ms after the ready mark');
  assert.deepEqual(treeLists([{id: 'FI-4/wide', record: record(tree(), t)}]).wordChanged, [{id: 'FI-4/wide', visit: 'held', changes: 2}]);
  // The view's line says it, on the visit it was seen in and on no other.
  const said = treeLine('FI-4/wide', record(tree(), t)).split(' | ');
  assert.ok(/^held: .*; label layer: held to held \(rest asked 1 time\(s\) in 3 ms\), its word changed 2 time\(s\) after the reading began; level named/.test(said[2]), said[2]);
  assert.equal(said[1].includes('its word changed'), false, said[1]);
  assert.deepEqual(treeLists([{id: 'FI-4/wide', record: record(tree(), t)}]).voided.map(x => x.id), ['FI-4/wide']);
  // Before the reading began: seen, and it voids nothing.
  const before = await watched(async ({says, seen, clock}) => { says(500, 'pending'); says(700, 'held'); clock(1900); return seen(900); });
  assert.equal(before.layerWord.changes, 2); assert.equal(before.layerWord.changesSince, 0);
  assert.equal(voidOf(record(tree(held, held, {end: {...tree().end, ...before, mark: tree().end.mark}}))), null);
  // A word set again to what it was is no change; and a change the rows did not keep is still counted since the reading began.
  const same = await watched(async ({says, seen, clock}) => { says(1200, 'held'); clock(1900); return seen(900); });
  assert.equal(same.layerWord.changes, 0);
  const many = await watched(async ({says, seen, clock}) => { for (let k = 0; k < 60; k++) says(200 + k, k % 2 ? 'held' : 'pending'); says(1500, 'pending'); clock(1900); return seen(900); });
  assert.equal(many.layerWord.changes, 61); assert.equal(many.layerWord.changesSince, 1); assert.deepEqual(many.layerWord.since, []); assert.ok(many.layerWord.rowsDropped > 0);
  assert.equal(voidOf(record(tree(held, look({layer: {word: 'held', elements: 1}}), {end: {...tree().end, ...many, mark: tree().end.mark}})))?.sentence,
    'the label layer\'s word changed after the reading began (plain visit): 1 change(s) of data-hairlines, none of them among the rows the watch kept');
  // The word left and came back before the watch was told (one delivery, two records): both changes are counted, each with
  // the word it went to, though the element says held again when the watch is told.
  const flip = await watched(async ({at, main, seen, clock}) => { main.word = 'held';
    at(1200, [{type: 'attributes', target: main, attributeName: 'data-hairlines', oldValue: 'held'}, {type: 'attributes', target: main, attributeName: 'data-hairlines', oldValue: 'pending'}]); clock(1900); return seen(900); });
  assert.deepEqual([flip.layerWord.changes, flip.layerWord.changesSince, flip.layerWord.since.map(r => r.from + ' to ' + r.to)], [2, 2, ['held to pending', 'pending to held']]);
  // The look after speaks before it where both void (the page held, then pending at the look after).
  const lost = tree(held, look({layer: {word: 'pending', elements: 1}}), {end: {...tree().end, ...end, mark: tree().end.mark}});
  assert.deepEqual(voidOf(record(lost))?.voids.map(x => x.sentence.slice(0, 41)), ['the page was at rest when the reading beg', 'the label layer\'s word changed after the ']);
  // A record whose watch did not hold the word's changes (made before this) is not voided by it.
  assert.equal(voidOf(record()), null);
});

test('a reading\'s own visit: a change of the layer\'s word inside an act\'s window is the act\'s, and one outside every act voids the reading', async () => {
  let n = 5, word = 0; const origin = 7, rows = [];
  const quiet = () => ({watching: true, quiet: true, changes: n, layerChanges: word, origin, endedAtMs: 1000});
  const waitOf = () => ({quiet: quiet(), settled: waited(), atReading: look(), rest: {atStart: look(), atEnd: null, boundMs: 15000, backToTheWait: 0}, fallback: {atStart: level, atEnd: null}});
  const see = async () => ({watching: true, origin, changes: n, nowMs: 1000, since: [], layerWord: {changes: word, changesSince: rows.length, since: rows.slice(0, 6)}});
  const first = waitOf(), w = workWatch(first, see, async () => waitOf(), async () => level, async () => look());
  // Inside the act's window: the press makes the layer say pending, the wait after it sees held again. The act's own.
  await w.act('turn the heart', async () => { word += 2; });
  await w.leave(); await w.close('the end of the reading');
  const x = {reading: 'acts', load: {tree: {...first, reading: {beganAtMs: 1000, endedAtMs: 1900}, end: null, work: w.work}}, files: [], faults: []};
  assert.deepEqual(w.work.steps.map(s => s.kind), ['act']); assert.equal(readingVoid(x), null);
  // Outside every act: after the act's quiet and before the end of the reading.
  const first2 = waitOf(), w2 = workWatch(first2, see, async () => waitOf(), async () => level, async () => look());
  await w2.act('turn the heart', async () => {});
  word += 2; rows.push({atMs: 1500, afterReadyMs: 1400, on: 'main.screen', from: 'held', to: 'pending'}, {atMs: 1520, afterReadyMs: 1420, on: 'main.screen', from: 'pending', to: 'held'});
  await w2.leave(); await w2.close('the end of the reading');
  assert.deepEqual(w2.work.steps.map(s => s.kind), ['act', 'word']);
  const y = {reading: 'acts', load: {tree: {...first2, reading: {beganAtMs: 1000, endedAtMs: 1900}, end: null, work: w2.work}}, files: [], faults: []};
  assert.equal(readingVoid(y)?.sentence, 'the label layer\'s word changed outside the acts of the reading acts: 2 change(s) of data-hairlines after the act turn the heart and before the end of the reading, the first from "held" to "pending" on main.screen 1400 ms after the ready mark');
  assert.deepEqual(treeLists([{id: 'IN-1/wide', record: {...record(), readings: {acts: y}}}]).readingsVoided.map(v => [v.id, v.reading]), [['IN-1/wide', 'acts']]);
  // The quiet says the word's count as it stood when it ended: the watch round the work counts from there.
  const q = await watched(async ({says, quiet}) => { says(500, 'pending'); says(700, 'held'); return quiet(); });
  assert.equal(q.layerChanges, 2);
});

test('a reading\'s own visit: ONE change of the layer\'s word outside every act is enough to void the reading', async () => {
  let word = 0; const origin = 7, rows = [];
  const waitOf = () => ({quiet: {watching: true, quiet: true, changes: 5, layerChanges: word, origin, endedAtMs: 1000}, settled: waited(), atReading: look(), rest: {atStart: look(), atEnd: null, boundMs: 15000, backToTheWait: 0}, fallback: {atStart: level, atEnd: null}});
  const see = async () => ({watching: true, origin, changes: 5, nowMs: 1000, since: [], layerWord: {changes: word, changesSince: rows.length, since: rows.slice(0, 6)}});
  const first = waitOf(), w = workWatch(first, see, async () => waitOf(), async () => level, async () => look());
  await w.act('turn the heart', async () => {});
  // After the act's quiet and before the end of the reading the word goes from held to pending, once, and stays.
  word += 1; rows.push({atMs: 1500, afterReadyMs: 1400, on: 'main.screen', from: 'held', to: 'pending'});
  await w.leave(); await w.close('the end of the reading');
  assert.deepEqual(w.work.steps.map(s => s.kind), ['act', 'word']); assert.equal(w.work.steps[1].changes, 1);
  const x = {reading: 'acts', load: {tree: {...first, reading: {beganAtMs: 1000, endedAtMs: 1900}, end: null, work: w.work}}, files: [], faults: []};
  assert.equal(readingVoid(x)?.sentence, 'the label layer\'s word changed outside the acts of the reading acts: 1 change(s) of data-hairlines after the act turn the heart and before the end of the reading, the first from "held" to "pending" on main.screen 1400 ms after the ready mark');
  assert.deepEqual(treeLists([{id: 'IN-1/wide', record: {...record(), readings: {acts: x}}}]).readingsVoided.map(v => [v.id, v.reading]), [['IN-1/wide', 'acts']]);
});

test('a layer with no word is unstated: every clause unproven with the sentence, the view listed, not void and not refused', () => {
  const no = look({layer: {word: null, elements: 0}}), two = look({layer: {word: 'held', elements: 2}}), odd = look({layer: {word: 'ready', elements: 1}});
  assert.equal(T.unstatedOf(record()), null);
  const u = T.unstatedOf(record(tree(no, no), tree(), tree(two, two)));
  assert.equal(u.sentence, 'the label layer\'s word is unstated (plain visit): the page has no data-hairlines');
  assert.deepEqual(u.unstated, [{visit: 'plain', sentence: u.sentence}, {visit: 'reduced', sentence: 'the label layer\'s word is unstated (reduced visit): 2 elements of the page have data-hairlines'}]);
  assert.equal(T.unstatedOf(record(tree(odd, odd)))?.sentence, 'the label layer\'s word is unstated (plain visit): data-hairlines says "ready", which is none of none, pending, held');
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
  assert.equal(readingVoid(x)?.sentence, 'the page was at rest when the reading began and not when it ended (the visit of the reading acts, after the act open the sheet): data-hairlines was "pending"');
  assert.equal(T.readingUnstated(x)?.sentence, 'the label layer\'s word is unstated (the visit of the reading acts, after the act close it): the page has no data-hairlines');
  assert.equal(T.readingPart('acts', x), 'reading acts: 2 act(s) (open the sheet: 0 counted change(s); close it: 0 counted change(s)); VOID: ' + readingVoid(x).sentence + '; UNSTATED: ' + T.readingUnstated(x).sentence + '; the first load: level named, quality.held true; quality.log 0 to 0, canvas.pixelRatio 1 to 1');
  // Before the reading: the first wait's own looks.
  const ended = (t, atEnd = t.rest.atStart) => ({...t, rest: {...t.rest, atEnd}}); // each wait holds its look after (D: one with none is void)
  const y = {reading: 'acts', load: {tree: {...ended(waitOf(pending)), reading: {beganAtMs: 1000, endedAtMs: 1900}, end: null, work: {steps: []}}}};
  assert.equal(readingVoid(y)?.sentence, 'the page was not at rest inside the 15000 ms it is waited for after the ready mark (provisional figure; the visit of the reading acts, before the reading): data-hairlines was "pending"');
  const z = {reading: 'acts', load: {tree: {...ended(waitOf(no)), reading: {beganAtMs: 1000, endedAtMs: 1900}, end: null, work: {steps: []}}}};
  assert.equal(readingVoid(z), null); assert.equal(T.readingUnstated(z)?.sentence, 'the label layer\'s word is unstated (the visit of the reading acts, before the reading): the page has no data-hairlines');
  assert.deepEqual(treeLists([{id: 'IN-1/wide', record: {...record(), readings: {acts: z}}}]).readingsUnstated, [{id: 'IN-1/wide', reading: 'acts', sentence: T.readingUnstated(z).sentence}]);
  // A reading whose visit is at rest and stated says no more than it did.
  const fine = {reading: 'acts', load: {tree: {...ended(waitOf(look())), reading: {beganAtMs: 1000, endedAtMs: 1900}, end: null, work: {steps: []}}}};
  assert.equal(T.readingUnstated(fine), null); assert.equal(readingVoid(fine), null);
  // D in a reading's own visit: a wait with no look after it voids that reading, the first load's or an act's.
  const cut = {reading: 'acts', load: {tree: {...waitOf(look()), reading: {beganAtMs: 1000, endedAtMs: 1900}, end: null, work: {steps: []}}}};
  assert.equal(readingVoid(cut)?.sentence, 'the page was not looked at after the reading (the visit of the reading acts, the first load): whether it was at rest when the reading ended is not known');
  const step = {kind: 'act', name: 'open the sheet', changes: 0, settled: waited(), quiet: quiet(), rest: {atStart: look(), atEnd: null, boundMs: 15000, backToTheWait: 0}};
  const cutAct = {reading: 'acts', load: {tree: {...ended(waitOf(look())), reading: {beganAtMs: 1000, endedAtMs: 1900}, end: null, work: {steps: [step]}}}};
  assert.equal(readingVoid(cutAct)?.sentence, 'the page was not looked at after the reading (the visit of the reading acts, after the act open the sheet): whether it was at rest when the reading ended is not known');
  const bare = {reading: 'acts', load: {tree: {...ended(waitOf(look())), reading: {beganAtMs: 1000, endedAtMs: 1900}, end: null, work: {steps: [{...step, rest: undefined}]}}}};
  assert.equal(readingVoid(bare)?.sentence, 'the record holds no look of the rest reader (the visit of the reading acts, after the act open the sheet): whether the page was at rest when the reading began and when it ended is not known'); assert.equal(T.readingPart('acts', fine), 'reading acts: no act; no counted change outside them; the first load: level named, quality.held true; quality.log 0 to unknown, canvas.pixelRatio 1 to unknown');
});

// BY WHAT THE JUDGE DOES (lead, 5 December 2026, 11:05 AM MT: "a test by what it does, not by the text"). The three below call
// the judge's own functions on records and on a played page, and read what comes out.
const config = JSON.parse(text('../../config/showcase.json'));
const visitOf = t => ({files: [], faults: [], load: {http: 200, finalPath: null, pageErrors: [], consoleErrors: [], failedRequests: [], badResponses: [], outsideRequests: [], tree: t}});
const onDisk = (plain = tree(), held = tree(), reduced = tree()) => ({...visitOf(plain), still: visitOf(held), reduced: visitOf(reduced)});
// The door takes no reading but the registered ones, so a view judged here with no file holds one clause: application-runs,
// failed by its load fault (the picture is missing). What a void and an unstated word do to every other clause is held on
// observations handed to applyVoid and applyUnstated, below and in tree.test.mjs.
const judged = rec => judgeFromDisk({dir: tmpdir(), record: rec, tuple: fixtureTuple(fixtures.find(f => f.name === 'ok-wide'), config), config, configText: '', basis: () => null, asked: []});

// A LOAD FAULT NEEDS NO REST TO BE A FAULT (lead, 5 December 2026, 11:58 AM MT: "A view whose record holds a load fault reads
// FAILED, as it did before this round; D's sentence is added to the reason. D alone, with no load fault, reads unproven. Why:
// the rest rules guard a judgement of layout; a load fault needs no rest to be a fault"; and 12:30 PM MT: "A load fault is a
// fault whatever else the record lacks. Beside a void of another kind (the page changed, not at rest) and beside an unstated
// word, application-runs reads failed with the fault's words, and the sentence says what was not known ... What was read and
// failed stays failed; nothing unread becomes failed by it").
const stays = '; the clause stays failed, since a load fault needs no rest to be a fault';
const said3 = got => got.observations.map(o => [o.limit + '/' + o.clause, o.result, o.reason]);
const runs = got => got.observations.filter(o => o.clause === 'application-runs').map(o => [o.result, o.reason]);
const missing = 'picture missing or not 1920x1080';

test('judging from disk: on an unstated view and on a void one the clause that failed by a load fault stays failed with the sentence added; a clause that did not is unproven with it', async () => {
  // A record with no file: at rest it is judged as it stands. No picture, so the application is not seen to run: a load fault.
  const rest = await judged(onDisk());
  assert.equal(rest.unstated, undefined); assert.equal(rest.voided, undefined);
  assert.deepEqual(said3(rest), [['smallerScreens/application-runs', 'failed', missing]]);
  // Unstated on one visit.
  const no = look({layer: {word: null, elements: 0}}), U = 'the label layer\'s word is unstated (held visit): the page has no data-hairlines', u = await judged(onDisk(tree(), tree(no, no)));
  assert.equal(u.unstated?.sentence, U); assert.equal(u.voided, undefined);
  assert.deepEqual(said3(u), [['smallerScreens/application-runs', 'failed', missing + '. ' + U + stays]]);
  assert.deepEqual(u.observations.map(o => [o.facts.besideLoadFault ?? null, o.facts.unstated ?? null]), [[{by: [U], said: 'failed'}, null]]);
  // The same view's clauses that no load fault failed: unproven with the sentence, each with what it said.
  const layout = [{limit: 'smallerScreens', clause: 'application-runs', result: 'failed', reason: 'on arrival 1 surface(s) are cut by the window', facts: {}}, {limit: 'accentColor', clause: 'red-confined-to-heart', result: 'satisfied', reason: 'red is on the heart alone', facts: {}}];
  assert.deepEqual(T.applyUnstated(layout, u.unstated).map(o => [o.result, o.reason, o.facts.unstated]), layout.map(o => ['unproven',
    U + '. A reading begins only at rest, and rest is not known where the layer does not say its word, so the clause is unproven. The reading said ' + o.result + ': ' + o.reason, {by: [U], said: o.result}]));
  // Void on one visit.
  const pending = look({atMs: 1901, layer: {word: 'pending', elements: 1}}), v = await judged(onDisk(tree(), tree(), tree(look(), pending)));
  const V = 'the page was at rest when the reading began and not when it ended (reduced visit): data-hairlines was "pending"';
  assert.equal(v.voided?.sentence, V); assert.equal(v.unstated, undefined);
  assert.deepEqual(said3(v), [['smallerScreens/application-runs', 'failed', missing + '. ' + V + stays]]);
  assert.deepEqual(v.observations.map(o => [o.facts.besideLoadFault ?? null, o.facts.voided ?? null]), [[{by: [V], said: 'failed'}, null]]);
  assert.deepEqual(T.applyVoid(layout, v.voided).map(o => [o.result, o.reason, o.facts.voided]), layout.map(o => ['unproven',
    V + '. No reading is taken again yet, so the clause is unproven. The voided reading said ' + o.result + ': ' + o.reason, {by: [V], said: o.result}]));
  // Both: the void speaks first, and the unstated is kept beside it, on the failed clause and on an unproven one.
  const both = await judged(onDisk(tree(look(), pending), tree(no, no))), V1 = V.replace('reduced visit', 'plain visit');
  assert.deepEqual(said3(both), [['smallerScreens/application-runs', 'failed', missing + '. ' + V1 + '. ' + U + stays]]);
  assert.deepEqual(both.observations[0].facts.besideLoadFault, {by: [V1, U], said: 'failed'});
  const twice = T.applyUnstated(T.applyVoid(layout, both.voided), both.unstated);
  assert.ok(twice.every(o => o.result === 'unproven' && o.reason.startsWith(V1 + '. No reading is taken again yet') && o.facts.unstated.by[0] === U), JSON.stringify(twice));
});

test('a visit that broke off before its waits: by its load fault the view reads failed, with D\'s sentence added to the reason; D alone, with no load fault, reads unproven', async () => {
  const noLook = visit => 'the record holds no look of the rest reader (' + visit + ' visit): whether the page was at rest when the reading began and when it ended is not known';
  // The plain visit broke off at its wait for the ready mark: a fault in the record, and no tree, so no look of the reader.
  const timeout = 'locator.waitFor: Timeout 150000ms exceeded.', off = {...visitOf(undefined), faults: [timeout]};
  const plain = await judged({...off, still: visitOf(tree()), reduced: visitOf(tree())});
  assert.equal(plain.voided?.sentence, noLook('plain'), 'the view is still void by D, and listed so');
  assert.deepEqual(plain.faults, [timeout, missing]);
  assert.deepEqual(runs(plain), [['failed', timeout + '; ' + missing + '. ' + noLook('plain') + stays]]);
  assert.deepEqual(plain.observations.find(o => o.clause === 'application-runs').facts.besideLoadFault, {by: [noLook('plain')], said: 'failed'});
  // The plain visit broke off inside its reading: its record holds the look before and none after, and the fault. The same.
  const cut = await judged({...visitOf(tree(look(), null)), faults: [timeout], still: visitOf(tree()), reduced: visitOf(tree())});
  assert.deepEqual(runs(cut), [['failed', timeout + '; ' + missing + '. the page was not looked at after the reading (plain visit): whether it was at rest when the reading ended is not known' + stays]]);
  // The visit with reduced motion broke off, and the plain one is whole: the beating check fails by that visit's load fault.
  const reduced = await judged({...visitOf(tree()), faults: [], still: visitOf(tree()), reduced: {...visitOf(undefined), faults: [timeout]}});
  assert.equal(reduced.voided?.sentence, noLook('reduced'));
  // (No file stands in this folder, so the plain visit's picture is missing: that fault speaks first, as it did.)
  assert.deepEqual(runs(reduced), [['failed', missing + '. ' + noLook('reduced') + stays]]);
  // D alone: a record that holds no look and no load fault. Every clause read from the page is unproven with D's sentence.
  const said = [{limit: 'smallerScreens', clause: 'application-runs', result: 'failed', reason: 'on arrival 1 surface(s) are cut by the window', facts: {}}, {limit: 'accentColor', clause: 'red-confined-to-heart', result: 'satisfied', reason: 'red is on the heart alone', facts: {}}];
  const alone = voidOf(record(null)); assert.equal(alone.sentence, noLook('plain'));
  assert.deepEqual(T.applyVoid(said, alone).map(o => [o.result, o.reason]), said.map(o => ['unproven', noLook('plain') + '. No reading is taken again yet, so the clause is unproven. The voided reading said ' + o.result + ': ' + o.reason]));
  // A failed clause that is a judgement of layout is voided, load fault beside it or not; the load fault's own stays. And
  // nothing that was not failed becomes failed by the mark: a clause marked and unproven, or satisfied, is voided like any other.
  const marked = {byLoadFault: 'boom'}, mixed = T.applyVoid([{...said[0], facts: marked}, said[0], said[1], {...said[1], facts: marked}, {...said[0], result: 'unproven', facts: marked}], alone).map(o => o.result);
  assert.deepEqual(mixed, ['failed', 'unproven', 'unproven', 'unproven', 'unproven']);
  const u = {sentence: 'the label layer\'s word is unstated (plain visit): the page has no data-hairlines', unstated: [{visit: 'plain', sentence: 'the label layer\'s word is unstated (plain visit): the page has no data-hairlines'}]};
  assert.deepEqual(T.applyUnstated([{...said[0], facts: marked}, said[0], said[1], {...said[1], facts: marked}, {...said[0], result: 'unproven', facts: marked}], u).map(o => o.result), ['failed', 'unproven', 'unproven', 'unproven', 'unproven']);
});

// Each alone (12:30 PM MT): a load fault the plain visit itself holds (a page error; the visit ran to its end), beside a void
// of another kind and beside an unstated word.
const withError = (plain = tree(), held = tree(), reduced = tree()) => { const r = onDisk(plain, held, reduced); return {...r, load: {...r.load, pageErrors: ['Error: boom']}}; };
const fault = '1 page error(s): Error: boom; ' + missing;
test('a load fault beside a page that changed after the reading began: application-runs stays failed with the fault\'s words and the void\'s sentence', async () => {
  const changed = tree(look(), look({atMs: 1901}), {end: {watching: true, origin: 7, changes: 6, changesSince: 1, since: [{kind: 'element added', what: 'div', where: 'main', atMs: 1500, afterReadyMs: 1400}], changesAfterReady: 1, lastChangeAfterReadyMs: 1400,
    mark: [{atMs: 100, to: 'up', waits: null}], notCounted: {attributes: 0, characters: 0, hiddenText: 0}, rowsKept: 6, rowsDropped: 0}});
  const got = await judged(withError(changed)), V = got.voided?.sentence;
  assert.equal(V, 'the page changed during the reading (plain visit): element added (div in main) 1400 ms after the ready mark');
  assert.deepEqual(said3(got), [['smallerScreens/application-runs', 'failed', fault + '. ' + V + stays]]);
  // Two visits void, the held one twice (not at rest at the bound, and the look after it, which is judged on its own): the
  // first speaks in the reason, and the facts hold every sentence.
  const not = look({atRest: false}), two = await judged(withError(changed, tree(not, {...not, atMs: 1901})));
  const V2 = 'the page was not at rest inside the 15000 ms it is waited for after the ready mark (provisional figure; held visit): frame.atRest was false';
  assert.deepEqual(said3(two), [['smallerScreens/application-runs', 'failed', fault + '. ' + V + stays]]);
  assert.deepEqual(two.observations[0].facts.besideLoadFault, {by: [V, V2, 'the page was not at rest when the reading ended (held visit): frame.atRest was false'], said: 'failed'});
});
test('a load fault beside a page that was not at rest when the bound ran out: application-runs stays failed with the fault\'s words and the void\'s sentence', async () => {
  const not = look({atRest: false}), got = await judged(withError(tree(), tree(not, {...not, atMs: 1901}))), V = got.voided?.sentence;
  assert.equal(V, 'the page was not at rest inside the 15000 ms it is waited for after the ready mark (provisional figure; held visit): frame.atRest was false');
  assert.deepEqual(said3(got), [['smallerScreens/application-runs', 'failed', fault + '. ' + V + stays]]);
});
test('a load fault beside an unstated word, the layer\'s or the readout\'s: application-runs stays failed with the fault\'s words and the unstated sentence', async () => {
  const no = look({layer: {word: null, elements: 0}}), got = await judged(withError(tree(no, no)));
  const U = 'the label layer\'s word is unstated (plain visit): the page has no data-hairlines';
  assert.equal(got.unstated?.sentence, U); assert.equal(got.voided, undefined);
  assert.deepEqual(said3(got), [['smallerScreens/application-runs', 'failed', fault + '. ' + U + stays]]);
  const three = look({version: 3}), other = await judged(withError(tree(), tree(), tree(three, three)));
  const R3 = 'the readout\'s word is unstated (reduced visit): the readout says version 3, and the judge reads a readout at version 1 and version 2 only';
  assert.deepEqual(runs(other), [['failed', fault + '. ' + R3 + stays]]);
});

test('a reading whose own visit is unstated: its clauses come out unproven with that sentence, and a clause of another reading is left as it said', async () => {
  const red = 'accentColor/red-confined-to-heart', dim = 'light/other-panels-dim', no = look({layer: {word: null, elements: 0}});
  const own = (t, reading) => ({reading, load: {tree: {...t, reading: {beganAtMs: 900, endedAtMs: 1900}, end: null, work: {steps: []}}}, files: [], faults: []});
  const acts = {name: 'acts', clauses: [red], fixtures: [], visit: () => null, judge: () => [{limit: 'accentColor', clause: 'red-confined-to-heart', result: 'satisfied', reason: 'red is on the heart alone', facts: {seen: 1}}]};
  const calm = {name: 'calm', clauses: [dim], fixtures: [], visit: () => null, judge: () => [{limit: 'light', clause: 'other-panels-dim', result: 'failed', reason: 'a panel is bright', facts: {}}]};
  const rec = {files: [], readings: {acts: own(tree(no, no), 'acts'), calm: own(tree(), 'calm')}};
  const got = await judgeReadings({dir: tmpdir(), record: rec, tuple: {id: 'IN-1/wide', screen: 'IN-1', size: 'wide', band: 'wide'}, config, configText: '', basis: () => null, census: {elements: []}, still: null, judged: []}, [acts, calm]);
  assert.deepEqual({result: got[0].result, reason: got[0].reason}, {result: 'unproven', reason: 'the label layer\'s word is unstated (the visit of the reading acts, before the reading): the page has no data-hairlines'
    + '. A reading begins only at rest, and rest is not known where the layer does not say its word, so the clause is unproven. The reading said satisfied: red is on the heart alone'});
  assert.deepEqual(got[0].facts.unstated, {by: ['the label layer\'s word is unstated (the visit of the reading acts, before the reading): the page has no data-hairlines'], said: 'satisfied'}); assert.equal(got[0].facts.seen, 1);
  assert.deepEqual({result: got[1].result, reason: got[1].reason}, {result: 'failed', reason: 'a panel is bright'});
  // A readout the judge does not read, on a reading's own visit: unstated the same way, and the sentence says which word.
  const three = look({version: 3}), other = await judgeReadings({dir: tmpdir(), record: {files: [], readings: {acts: own(tree(three, three), 'acts')}}, tuple: {id: 'IN-1/wide', screen: 'IN-1', size: 'wide', band: 'wide'}, config, configText: '', basis: () => null, census: {elements: []}, still: null, judged: []}, [acts]);
  assert.equal(other[0].result, 'unproven');
  assert.equal(other[0].reason, 'the readout\'s word is unstated (the visit of the reading acts, before the reading): the readout says version 3, and the judge reads a readout at version 1 and version 2 only'
    + '. A reading begins only at rest, and rest is not known where the readout is not one the judge reads, so the clause is unproven. The reading said satisfied: red is on the heart alone');
});

// A browser that answers what the kit asks of it and keeps the order of the askings (reading-kit.mjs, opened).
function playedBrowser() {
  const p = played({look: n => look({atMs: 900 + n})}), closed = [];
  const page = {...p.page, on: () => {}, route: async () => {}, setDefaultTimeout: () => {}, addInitScript: async () => {}, goto: async () => ({status: () => 200}), waitForTimeout: async () => {},
    waitForLoadState: async () => {}, url: () => 'http://127.0.0.1:1/page.html?case=ok&tier=balanced', close: async () => { closed.push(true); },
    locator: () => { const l = {first: () => l, waitFor: async () => {}}; return l; },
    evaluate: async (what, arg) => {
      if (what === treeSeen) { p.asked.push('tree'); return {watching: true, nowMs: 1903, origin: 7, changes: 5, since: [], layerWord: {changes: 0, changesSince: 0, since: []}}; }
      if (typeof what === 'function' && what !== levelAsk && what !== settle && what !== restAsk) { const src = String(what);
        if (src.includes('document.fonts.ready')) return true;
        if (src.includes('performance.now()')) { p.asked.push('clock'); return 1900; }
        return {settled: true, waitedMs: 0, running: 0}; } // atRest (visit.mjs)
      return p.page.evaluate(what, arg);
    }};
  return {browser: {newPage: async () => page}, asked: p.asked, closed};
}

test('the kit: when a reading\'s work ends, the look after is taken before the watch is read, on the wait the last act left, so a reading with acts is not void for want of it', async () => {
  const at = {origin: 'http://127.0.0.1:1', path: '/page.html?case=ok', code: 'FX-1', viewport: {width: 1920, height: 1080}, id: 'fixture-ok-wide', dir: tmpdir(), readyMs: 1000};
  const b = playedBrowser(); let mark = 0;
  const got = await opened(b.browser, at, 'acts', async (page, save, {act}) => { await act('open the sheet', async () => {}); mark = b.asked.length; });
  assert.deepEqual(got.faults, []); assert.equal(b.closed.length, 1);
  // After the work: the look, then the watch read to close the work, then what afterReading asks. The look is the first.
  const after = b.asked.slice(mark);
  assert.equal(after[0], 'rest look', 'the first thing asked of the page when the work has ended is the reader\'s look: ' + after.join(', '));
  assert.ok(after.indexOf('tree') > 0, after.join(', '));
  // Every wait of the record holds its two looks: the first load's taken just before the press, the act's when the work ended.
  const t = got.load.tree, step = t.work.steps.find(s => s.kind === 'act');
  assert.ok(t.rest.atEnd && step.rest.atStart && step.rest.atEnd, 'both waits hold both looks');
  assert.ok(t.rest.atStart.atMs < t.rest.atEnd.atMs && t.rest.atEnd.atMs < step.rest.atStart.atMs && step.rest.atStart.atMs < step.rest.atEnd.atMs, 'in the order they were taken');
  assert.equal(readingVoid(got), null); assert.equal(T.readingUnstated(got), null);
  // With no act the look after is the first load's own, and is taken once.
  const c = playedBrowser(), plain = await opened(c.browser, at, 'acts', async () => {});
  assert.deepEqual(plain.faults, []); assert.equal(c.asked.filter(a => a === 'rest look').length, 2); assert.equal(readingVoid(plain), null);
});

test('a pass with a view or a reading unstated is incomplete, as with one voided', () => {
  const base = {partial: false, bound: true, loadFaults: 0, counts: {unproven: 0, failed: 0}, listed: {inTheFolderAndNotListed: [], listedAndNotInTheFolder: [], listedTwice: []}};
  assert.equal(verdictOf(base).verdict, 'complete');
  assert.deepEqual([verdictOf({...base, unstated: 1}).verdict, verdictOf({...base, unstated: 1}).complete], ['INCOMPLETE', false]);
  assert.equal(verdictOf({...base, readingsUnstated: 1}).verdict, 'INCOMPLETE');
});

// What the files of the judge do with the one reader is held by what they do: the visit's order of askings and its bound (the
// two tests at the top), the kit's look after (the kit's test), the judging from disk and the readings (their two tests), and
// the pass's end with its printed lists and its code (ending.test.mjs). Until 11:05 AM MT this test looked for their text only
// (the second reader: "look for the text only"); what is left here is what no behaviour holds: the wait that is gone, and the
// source of the last two printed lines (Audit, which the gate reads, and Written), which ending.test.mjs reads as printed.
test('the wait on frame.settled alone is gone, and the last two printed lines, Audit and Written, are written as they were', async () => {
  assert.equal(T.settledWait, undefined, 'the reader\'s wait asks for the three; no other wait is exported');
  const cli = text('./ending.mjs'), tail = cli.slice(cli.indexOf("print('Audit: '"));
  assert.ok(tail.startsWith("print('Audit: ' + join(dir, 'audit.json') + ' sha256 ' + sha(auditBytes));\n    print('Written: ' + (report.written.filesBeforeTheAudit + 1) + ' files, ' + (report.written.bytesBeforeTheAudit + auditBytes.length) + ' bytes, in ' + report.window.seconds.toFixed(1) + ' s.');\n  }"));
});

test('the fixture pages: every page says a word but the ones that must not, and the seven pages of the reader are on the list once', async () => {
  const page = text('./fixtures/page.html'), {fixtures} = await import('./fixtures/index.mjs');
  assert.ok(page.includes("'data-hairlines'"), 'the page sets the layer\'s word');
  const seven = ['readout-version-2-layer-pending-then-held', 'rest-layer-pending-for-ever', 'rest-layer-no-word', 'readout-version-2-layer-held-then-pending', 'rest-layer-two-elements', 'readout-version-2-layer-word-comes-late', 'readout-version-2-layer-held-pending-held'];
  for (const name of seven) {
    assert.equal(page.includes("'" + name + "': () => {}"), true, 'the page knows the case ' + name);
    assert.equal(fixtures.filter(f => f.path === '/page.html?case=' + name).length, 1, name + ' is on the list once');
  }
  const by = name => fixtures.find(f => f.path === '/page.html?case=' + name);
  assert.equal(by('rest-layer-pending-for-ever').says['application-runs'], 'the page was not at rest inside the 15000 ms it is waited for after the ready mark (provisional figure; plain visit): data-hairlines was "pending"');
  assert.equal(by('rest-layer-no-word').says['application-runs'], 'the label layer\'s word is unstated (plain visit): the page has no data-hairlines');
  assert.equal(by('rest-layer-two-elements').says['application-runs'], 'the label layer\'s word is unstated (plain visit): 2 elements of the page have data-hairlines');
  assert.equal(by('readout-version-2-layer-held-then-pending').says['application-runs'], 'the page was at rest when the reading began and not when it ended (plain visit): data-hairlines was "pending"');
  // The page whose word leaves and comes back between the two looks is void by the change alone (lead, 11:05 AM MT): its looks lose nothing.
  const flip = by('readout-version-2-layer-held-pending-held');
  assert.equal(flip.expect['application-runs'], 'unproven'); assert.ok(flip.says['application-runs'].startsWith('the label layer\'s word changed after the reading began (plain visit): 2 change(s) of data-hairlines, the first from "held" to "pending" on '));
  assert.ok(flip.listed.includes('"lostRest":[]') && flip.listed.includes('"unstated":[]') && flip.listed.some(l => String(l).includes('"wordChanged":[{"id":"readout-version-2-layer-held-pending-held-medium","visit":"plain","changes":2}')));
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
