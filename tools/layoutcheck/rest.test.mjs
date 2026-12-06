// The rest reader (lead, 5 December 2026, 9:01, 9:16 and 10:30 AM MT; rest.mjs). No browser: the page's functions are run as the text
// that is sent into a page, against a page made here, so that each is seen to stand alone. live.test.mjs shows the same on the
// fixture pages whose names begin rest-. Runs under `npm test` (Vitest) and under `node --test`.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as R from './rest.mjs';
import {takeSettled} from './readout.mjs';

// A BOUND OF THIS TEST'S OWN (lead, 5 December 2026, 12:30 PM MT: "A check that hangs is worse than a red one ... rest.test.mjs
// gets a bound of its own"). The page made here is asked at most ASKINGS times and sets at most TIMERS timers; one more and it
// throws, so the reader's promise is refused and the test is red. Why a count and not a time: this page's clock moves only
// when the page sets a timer, and where a test plays the reader's clock that one moves only in the test's own `quiet`. A wait
// that ends at once with the page not at rest sets no timer, so neither clock moves, the layer's word (which changes on a
// timer here) never changes, and the reader goes back to the wait for ever. That loop is made of settled promises alone, so no
// timer of the process runs while it spins: a time limit on the test, the runner's or this file's, is never rung.
// The whole file, green, asks one page 4 times and sets 4 timers on one page at most (measured at this commit); a wait of the
// product's own bound and step is 60 timers.
const ASKINGS = 200, TIMERS = 2000;
// A page made here. state: {readout: () => the readout's answer | null for no readout, layers: [words], up: whether the mark stands}.
// `evaluate` runs the expression's text with this page's document, window and clock, as a browser would.
const made = state => {
  let now = 1000, askings = 0, timers = 0; const calls = [];
  const heart = {getAttribute: n => n === 'data-heart-ready' ? (state.up === false ? null : 'true') : null};
  Object.defineProperty(heart, 'priorbeatReadout', {get: () => state.readout ? () => { calls.push('readout'); return state.readout(); } : undefined});
  const document = {getElementById: id => id === 'priorbeat-heart' && state.heart !== false ? heart : null,
    querySelectorAll: s => { assert.equal(s, '[data-hairlines]'); return (state.layers ?? []).map(w => ({getAttribute: () => w})); }};
  const performance = {now: () => now}, window = {__layoutcheckTree: state.tree ?? null};
  // The page's clock runs only when the page waits: each timer moves it on by what was asked, then runs.
  const setTimeout = (f, ms) => { if (++timers > TIMERS) throw new Error('the page made here has set ' + TIMERS + ' timers and is asked for one more: the wait does not end'); now += ms; state.tick?.(now); queueMicrotask(f); };
  const evaluate = async text => { if (++askings > ASKINGS) throw new Error('the page made here has been asked ' + ASKINGS + ' times and is asked once more: the reader goes back to the wait and nothing moves'); assert.equal(typeof text, 'string'); calls.push(text === R.restAsk ? 'look' : 'wait');
    return new Function('document', 'performance', 'window', 'setTimeout', 'return ' + text)(document, performance, window, setTimeout); };
  return {evaluate, calls, at: () => now, move: ms => { now += ms; }};
};
const two = (over = {}) => () => ({version: 2, frame: {settled: true, atRest: true, ...over}, tissue: {reason: 'not-asked'}});
const look = (over = {}) => ({atMs: 1000, markStands: true, layer: {word: 'none', elements: 1}, readout: 'frame.settled', version: 2, settled: true, atRest: true, reason: 'not-asked', ...over});

test('the layer\'s word is data-hairlines, one of none, pending, held; the bound is the wait\'s own and is provisional', () => {
  assert.equal(R.LAYER_WORD, 'data-hairlines'); assert.deepEqual(R.LAYER_SAYS, ['none', 'pending', 'held']); assert.ok(Object.isFrozen(R.LAYER_SAYS));
  assert.equal(R.REST_BOUND_MS, 15000); assert.equal(R.REST_EVERY_MS, 250);
  assert.match(R.restSays, /provisional/); assert.match(R.restSays, /15000 ms/);
  // What the pass prints of the reader, held whole and sentence by sentence (the second reader took two sentences out and all
  // stayed green): each sentence of the ruled words is here once, in this order, and nothing else is.
  assert.deepEqual(R.restSays.split('; '), [
    'a reading begins only at rest: one look finds frame.settled true, frame.atRest true and the label layer\'s word data-hairlines held or none',
    'rest is waited for at most 15000 ms after the ready mark, asked every 250 ms (provisional figures)',
    'a page with no readout, or a readout of version 1, is read by the quiet alone and its layer\'s word is asked all the same',
    'a readout of version 2 is read by its words',
    'a readout of no version or of any other, one of version 2 that says neither true nor false for frame.settled, and one that threw, read unstated at once',
    'a page with no element that carries the word is waited for under the same bound',
    'a layer with no word when the bound ends, with the word on more than one element, or with a word that is none of the three, reads unstated and is not a pass',
    'the same look is taken as the first thing after the reading and is judged on its own, and a reading with no look after it is void',
    'a change of the layer\'s word after the reading began voids it, whatever the two looks say']);
});

test('at rest is all three in one look: frame.settled true, frame.atRest true, the layer\'s word held or none', () => {
  assert.deepEqual(R.restOf(look()), {atRest: true, missing: [], layer: 'none', unstated: null, readoutUnstated: null, quietAlone: false, absent: false});
  assert.deepEqual(R.restOf(look({layer: {word: 'held', elements: 1}})), {atRest: true, missing: [], layer: 'held', unstated: null, readoutUnstated: null, quietAlone: false, absent: false});
  assert.deepEqual(R.restOf(look({layer: {word: 'pending', elements: 1}})).missing, ['data-hairlines']);
  assert.deepEqual(R.restOf(look({settled: false})).missing, ['frame.settled']);
  assert.deepEqual(R.restOf(look({atRest: false})).missing, ['frame.atRest']);
  assert.deepEqual(R.restOf(look({atRest: null})).missing, ['frame.atRest'], 'a readout with frame.settled and no frame.atRest is not at rest');
  assert.deepEqual(R.restOf(look({settled: false, atRest: false, layer: {word: 'pending', elements: 1}})), {atRest: false, missing: ['frame.settled', 'frame.atRest', 'data-hairlines'], layer: 'pending', unstated: null, readoutUnstated: null, quietAlone: false, absent: false});
  // No readout, and a readout of version 1: the quiet alone. The layer's word is asked all the same.
  for (const over of [{readout: 'no readout', version: null}, {readout: 'no frame.settled', version: 1}]) {
    assert.deepEqual(R.restOf(look({...over, settled: null, atRest: null})), {atRest: true, missing: [], layer: 'none', unstated: null, readoutUnstated: null, quietAlone: true, absent: false});
    assert.deepEqual(R.restOf(look({...over, settled: null, atRest: null, layer: {word: 'pending', elements: 1}})).missing, ['data-hairlines']); }
  // It stands alone: the wait runs it inside the page.
  assert.deepEqual(new Function('return (' + R.restOf.toString() + ')')()(look({atRest: false})).missing, ['frame.atRest']);
});

test('no word is unstated, in a word of its own, and is never at rest: no element, more than one, or a word that is none of the three; only the absent element may yet come', () => {
  const none = R.restOf(look({layer: {word: null, elements: 0}}));
  assert.deepEqual(none, {atRest: false, missing: [], layer: 'unstated', unstated: 'the page has no data-hairlines', readoutUnstated: null, quietAlone: false, absent: true});
  // Lead, 10:30 AM MT: "an absent element waits under the same bound and is `unstated` only when the bound ends with none; two
  // elements or a foreign word are `unstated` at once". absent says which it is; it is not one of the three that can be missing.
  assert.equal(R.restOf(look({layer: {word: 'held', elements: 2}})).absent, false); assert.equal(R.restOf(look({layer: {word: 'ready', elements: 1}})).absent, false);
  assert.equal(R.restOf(look({readout: 'no readout', settled: null, atRest: null, layer: {word: null, elements: 0}})).absent, true);
  assert.equal(R.restOf(look({layer: {word: 'held', elements: 2}})).unstated, '2 elements of the page have data-hairlines');
  assert.equal(R.restOf(look({layer: {word: 'held', elements: 2}})).atRest, false);
  assert.equal(R.restOf(look({layer: {word: 'ready', elements: 1}})).unstated, 'data-hairlines says "ready", which is none of none, pending, held');
  assert.equal(R.restOf(look({layer: {word: '', elements: 1}})).unstated, 'data-hairlines says "", which is none of none, pending, held');
  // What the readout lacks is still named beside it.
  assert.deepEqual(R.restOf(look({atRest: false, layer: {word: null, elements: 0}})).missing, ['frame.atRest']);
  assert.equal(R.layerWord(look({layer: {word: null, elements: 0}})), 'unstated (the page has no data-hairlines)');
  assert.equal(R.layerWord(look({layer: {word: 'held', elements: 1}})), 'held'); assert.equal(R.layerWord(null), 'not looked at');
});

test('one look is one call of the page and one call of the readout, and brings the three with the mark', async () => {
  const page = made({readout: two({atRest: false}), layers: ['pending']});
  assert.deepEqual(await page.evaluate(R.restAsk), {atMs: 1000, markStands: true, layer: {word: 'pending', elements: 1}, readout: 'frame.settled', version: 2, settled: true, atRest: false, reason: 'not-asked'});
  assert.deepEqual(page.calls, ['look', 'readout']);
  assert.deepEqual(await made({readout: null, layers: []}).evaluate(R.restAsk), {atMs: 1000, markStands: true, layer: {word: null, elements: 0}, readout: 'no readout', version: null, settled: null, atRest: null, reason: null});
  assert.equal((await made({readout: () => ({version: 1, frame: {frozen: false}}), layers: ['none']}).evaluate(R.restAsk)).readout, 'no frame.settled');
  const threw = await made({readout: () => { throw new TypeError('x'); }, layers: ['held', 'held']}).evaluate(R.restAsk);
  assert.equal(threw.readout, 'the readout threw'); assert.equal(threw.error, 'TypeError: x'); assert.deepEqual(threw.layer, {word: 'held', elements: 2});
  assert.equal((await made({heart: false, layers: ['none']}).evaluate(R.restAsk)).markStands, false);
  assert.equal(R.restAsk, '(' + R.restLook.toString() + ')(' + takeSettled.toString() + ')', 'the look is sent with the taker of the wait\'s keys and nothing else');
});

test('the wait asks the same look until the three are true, under its bound, and says what was missing when the bound ran out', async () => {
  // pending for 600 ms, then held: waited for, and seen to have asked more than once
  const s = {readout: two(), layers: ['pending'], tick: now => { if (now >= 1600) s.layers = ['held']; }}, late = made(s);
  const got = await late.evaluate(R.restWaitAsk(15000, 250));
  assert.equal(got.asked, 4); assert.equal(got.waitedMs, 750); assert.deepEqual(got.missing, []); assert.equal(got.layer.word, 'held'); assert.equal(got.boundMs, 15000); assert.equal(got.everyMs, 250);
  assert.equal(got.readout, 'frame.settled'); assert.equal(got.settled, true); assert.equal(got.beganAtMs, 1000); assert.equal(got.endedAtMs, 1750);
  // pending for ever: the bound runs out and the wait names it
  const never = await made({readout: two(), layers: ['pending']}).evaluate(R.restWaitAsk(1000, 250));
  assert.deepEqual(never.missing, ['data-hairlines']); assert.equal(never.waitedMs, 1000); assert.equal(never.asked, 5);
  // frame.atRest false for ever, with a held layer
  assert.deepEqual((await made({readout: two({atRest: false}), layers: ['held']}).evaluate(R.restWaitAsk(500, 250))).missing, ['frame.atRest']);
  // at rest at once: one asking, no waiting
  const once = await made({readout: two(), layers: ['none']}).evaluate(R.restWaitAsk(15000, 250)); assert.equal(once.asked, 1); assert.equal(once.waitedMs, 0);
  // no element with the word yet (a page read before its screen is made): waited for under the same bound, as pending is
  const young = {readout: two(), layers: [], tick: now => { if (now >= 1600) young.layers = ['none']; }};
  const came = await made(young).evaluate(R.restWaitAsk(15000, 250)); assert.equal(came.asked, 4); assert.equal(came.waitedMs, 750); assert.equal(came.absent, false); assert.equal(R.restOf(came).atRest, true);
  // no element for ever: the bound runs out; none of the three is missing, and the wait says the element was absent
  const mute = await made({readout: two(), layers: []}).evaluate(R.restWaitAsk(1000, 250));
  assert.equal(mute.asked, 5); assert.equal(mute.waitedMs, 1000); assert.deepEqual(mute.missing, []); assert.equal(mute.absent, true); assert.equal(R.restOf(mute).layer, 'unstated');
  // the same with no readout: the quiet alone does not let an absent word through
  assert.equal((await made({readout: null, layers: []}).evaluate(R.restWaitAsk(500, 250))).asked, 3);
  // two elements, or a word that is none of the three: nothing to wait for, unstated at once; the readout's two are waited for all the same
  assert.equal((await made({readout: two(), layers: ['none', 'none']}).evaluate(R.restWaitAsk(15000, 250))).asked, 1);
  assert.equal((await made({readout: two(), layers: ['ready']}).evaluate(R.restWaitAsk(15000, 250))).asked, 1);
  const odd = {readout: two({settled: false}), layers: ['ready'], tick: now => { if (now >= 1500) odd.readout = two(); }};
  const unsaid = await made(odd).evaluate(R.restWaitAsk(15000, 250)); assert.equal(unsaid.asked, 3); assert.deepEqual(unsaid.missing, []); assert.equal(unsaid.absent, false); assert.equal(R.restOf(unsaid).layer, 'unstated');
  // no readout: the layer's word is waited for all the same
  const bare = {readout: null, layers: ['pending'], tick: now => { if (now >= 1250) bare.layers = ['none']; }};
  const alone = await made(bare).evaluate(R.restWaitAsk(15000, 250)); assert.equal(alone.asked, 2); assert.equal(alone.readout, 'no readout'); assert.deepEqual(alone.missing, []);
  // the mark down ends the wait at once: a reading begins only while it stands
  const down = await made({readout: two({settled: false}), layers: ['pending'], up: false}).evaluate(R.restWaitAsk(15000, 250)); assert.equal(down.asked, 1); assert.equal(down.markStands, false);
  // a bound of nothing is one asking
  assert.equal((await made({readout: two({settled: false}), layers: ['pending']}).evaluate(R.restWaitAsk(0, 250))).asked, 1);
  // how long after the ready mark it ended, where the judge's watch is in the page
  assert.equal((await made({readout: two(), layers: ['none'], tree: {ready: 400}}).evaluate(R.restWaitAsk(15000, 250))).endedAfterReadyMs, 600);
});

test('the reader: the wait, the caller\'s own stillness, then one look as the last thing; a look that is not at rest goes back to the wait under what is left of the bound', async () => {
  // at rest: one wait, the stillness, one look
  const still = made({readout: two(), layers: ['held']}), order = [];
  const got = await R.readRest(still, {quiet: async wait => { order.push('quiet after a wait that asked ' + wait.asked); }});
  assert.deepEqual(still.calls.filter(c => c !== 'readout'), ['wait', 'look']); assert.deepEqual(order, ['quiet after a wait that asked 1']);
  assert.equal(got.is.atRest, true); assert.equal(got.word, 'at rest'); assert.equal(got.backToTheWait, 0); assert.equal(got.look.layer.word, 'held'); assert.equal(got.wait.asked, 1);
  // the layer goes back to pending during the stillness: the look is not at rest, the wait is taken again, and then it holds
  const s = {readout: two(), layers: ['held']}, flap = made(s); let quiets = 0;
  const again = await R.readRest(flap, {quiet: async () => { if (++quiets === 1) { s.layers = ['pending']; s.tick = now => { if (now >= flap.t0 + 500) s.layers = ['held']; }; flap.t0 = flap.at(); } }});
  assert.deepEqual(flap.calls.filter(c => c !== 'readout'), ['wait', 'look', 'wait', 'look']); assert.equal(again.backToTheWait, 1); assert.equal(again.word, 'at rest'); assert.equal(again.wait.asked, 1 + 3);
  // never at rest: the bound runs out, on the reader's own clock too, and the reader says which was missing; it is not a pass
  let clock = 0; const never = made({readout: two({atRest: false}), layers: ['pending']});
  const out = await R.readRest(never, {boundMs: 1000, now: () => clock, quiet: async () => { clock += 1000; }});
  assert.equal(out.word, 'not at rest'); assert.equal(out.is.atRest, false); assert.deepEqual(out.is.missing, ['frame.atRest', 'data-hairlines']); assert.equal(out.wait.boundMs, 1000);
  assert.deepEqual(never.calls.filter(c => c !== 'readout'), ['wait', 'look'], 'with the bound used up the wait is not taken again');
  // a word that is none of the three: unstated at once, in its own word, and not a pass
  const odd = made({readout: two(), layers: ['ready']}), foreign = await R.readRest(odd);
  assert.equal(foreign.word, 'unstated'); assert.equal(foreign.is.atRest, false); assert.deepEqual(odd.calls.filter(c => c !== 'readout'), ['wait', 'look']); assert.equal(foreign.wait.asked, 1);
  // no element with the word, for ever: waited for under the bound, and unstated only when the bound has ended with none; not void's word
  let tock = 0; const gone = made({readout: two(), layers: []});
  const mute = await R.readRest(gone, {boundMs: 1000, now: () => tock, quiet: async () => { tock += 1000; }});
  assert.equal(mute.word, 'unstated'); assert.equal(mute.is.atRest, false); assert.equal(mute.is.unstated, 'the page has no data-hairlines'); assert.equal(mute.wait.asked, 5); assert.deepEqual(mute.is.missing, []);
  assert.deepEqual(gone.calls.filter(c => c !== 'readout'), ['wait', 'look']);
  // no element at the look, with the bound not used up: back to the wait, as for pending; the word comes and the page is at rest
  const y = {readout: two(), layers: ['none']}, young = made(y); let stills = 0;
  const grew = await R.readRest(young, {quiet: async () => { if (++stills === 1) { y.layers = []; const t0 = young.at(); y.tick = now => { if (now >= t0 + 500) y.layers = ['held']; }; } }});
  assert.deepEqual(young.calls.filter(c => c !== 'readout'), ['wait', 'look', 'wait', 'look']); assert.equal(grew.backToTheWait, 1); assert.equal(grew.word, 'at rest'); assert.equal(grew.wait.asked, 1 + 3);
  // the caller's stillness may say the page must be waited for from the start (the judge: the mark went down): the bound begins again
  const m = made({readout: two(), layers: ['none']}); let n = 0;
  const twice = await R.readRest(m, {quiet: async () => ++n === 1 ? false : true});
  assert.deepEqual(m.calls.filter(c => c !== 'readout'), ['wait', 'wait', 'look']); assert.equal(twice.startedAgain, 1); assert.equal(twice.wait.asked, 1);
});

test('the look after the reading is judged on its own: what is not at rest there is named, and what was true before it and is no longer said', () => {
  assert.deepEqual(R.restLost(look(), look()), []);
  assert.deepEqual(R.restLost(look({layer: {word: 'held', elements: 1}}), look({layer: {word: 'pending', elements: 1}})), ['data-hairlines']);
  assert.deepEqual(R.restLost(look(), look({settled: false, atRest: false})), ['frame.settled', 'frame.atRest']);
  // Lead, 11:05 AM MT: "the look after is judged on its own; any of the three stated and not at rest there voids", whatever the look before said.
  assert.deepEqual(R.restLost(look({atRest: false}), look({atRest: false, settled: false})), ['frame.settled', 'frame.atRest']);
  assert.deepEqual(R.restLost(look({layer: {word: null, elements: 0}}), look({layer: {word: 'pending', elements: 1}})), ['data-hairlines'], 'unstated before, pending after');
  assert.deepEqual(R.restLost(null, look({atRest: false})), ['frame.atRest'], 'no look before, not at rest after');
  // Two elements with the word at the look after: the word is no longer held or none, whatever the first of them says.
  assert.deepEqual(R.restLost(look({layer: {word: 'held', elements: 1}}), look({layer: {word: 'held', elements: 2}})), ['data-hairlines']);
  assert.deepEqual(R.restLost(look(), look({layer: {word: 'ready', elements: 1}})), ['data-hairlines']);
  // A readout that said its two words before and throws, or says another version, at the look after: they are no longer said.
  assert.deepEqual(R.restLost(look(), look({readout: 'the readout threw', version: null, settled: null, atRest: null, error: 'TypeError: x'})), ['frame.settled', 'frame.atRest']);
  assert.deepEqual(R.restLost(look(), look({version: 3})), ['frame.settled', 'frame.atRest']);
  // A page read by the quiet alone at both looks is held to the layer's word and to nothing of the readout.
  const one = look({readout: 'no frame.settled', version: 1, settled: null, atRest: null});
  assert.deepEqual(R.restLost(one, one), []); assert.deepEqual(R.restLost(one, {...one, layer: {word: 'pending', elements: 1}}), ['data-hairlines']);
  assert.deepEqual(R.restLost(look(), look({layer: {word: null, elements: 0}})), ['data-hairlines'], 'a word that has gone is no longer held or none');
  assert.deepEqual(R.restLost(look({layer: {word: null, elements: 0}}), look({layer: {word: null, elements: 0}})), []);
  assert.deepEqual(R.restLost(look(), null), [], 'no look after names none of the three: it voids in a sentence of its own (lookAfterSentence)'); assert.deepEqual(R.restLost(null, look()), []);
  // a readout that was there and is not at the end: its two words are no longer true
  assert.deepEqual(R.restLost(look(), look({readout: 'no readout', settled: null, atRest: null})), ['frame.settled', 'frame.atRest']);
});

test('the sentences name which of the three, with what each said', () => {
  assert.equal(R.saidOf(look({atRest: false, layer: {word: 'pending', elements: 1}}), ['frame.atRest', 'data-hairlines']), 'frame.atRest was false, data-hairlines was "pending"');
  assert.equal(R.saidOf(look({atRest: null}), ['frame.atRest']), 'frame.atRest was not given');
  assert.equal(R.saidOf(look({layer: {word: null, elements: 0}}), ['data-hairlines']), 'data-hairlines was not there');
  assert.equal(R.saidOf(look({readout: 'no readout', settled: null, atRest: null}), ['frame.settled']), 'frame.settled was not given (no readout)');
  assert.equal(R.notAtRestSentence('plain visit', look({atRest: false, layer: {word: 'pending', elements: 1}}), 15000),
    'the page was not at rest inside the 15000 ms it is waited for after the ready mark (provisional figure; plain visit): frame.atRest was false, data-hairlines was "pending"');
  assert.equal(R.notAtRestSentence('plain visit', look(), 15000), null);
  assert.equal(R.lostRestSentence('held visit', look({layer: {word: 'held', elements: 1}}), look({layer: {word: 'pending', elements: 1}})),
    'the page was at rest when the reading began and not when it ended (held visit): data-hairlines was "pending"');
  assert.equal(R.lostRestSentence('held visit', look(), look()), null);
  assert.equal(R.lostRestSentence('held visit', look({layer: {word: 'held', elements: 1}}), look({layer: {word: 'held', elements: 2}})),
    'the page was at rest when the reading began and not when it ended (held visit): data-hairlines was on 2 elements');
  // The look before was not at rest itself (the bound ran out, or the word was unstated): the sentence does not say it was.
  assert.equal(R.lostRestSentence('plain visit', look({layer: {word: null, elements: 0}}), look({layer: {word: 'pending', elements: 1}})),
    'the page was not at rest when the reading ended (plain visit): data-hairlines was "pending"');
  // No look after the reading voids (lead, 11:05 and 11:17 AM MT: "no look after voids the view", "the record with no rest key too").
  assert.equal(R.lookAfterSentence('reduced visit', {atStart: look(), atEnd: null}), 'the page was not looked at after the reading (reduced visit): whether it was at rest when the reading ended is not known');
  assert.equal(R.lookAfterSentence('reduced visit', {atStart: look()}), R.lookAfterSentence('reduced visit', {atStart: look(), atEnd: null}));
  assert.equal(R.lookAfterSentence('reduced visit', null), 'the record holds no look of the rest reader (reduced visit): whether the page was at rest when the reading began and when it ended is not known');
  assert.equal(R.lookAfterSentence('reduced visit', undefined), R.lookAfterSentence('reduced visit', null));
  assert.equal(R.lookAfterSentence('held visit', {atStart: look(), atEnd: look()}), null);
  assert.equal(R.lookAfterSentence('held visit', {atStart: look({layer: {word: 'held', elements: 1}}), atEnd: look({layer: {word: 'pending', elements: 1}})}), 'the page was at rest when the reading began and not when it ended (held visit): data-hairlines was "pending"');
  assert.equal(R.unstatedSentence('plain visit', look({layer: {word: null, elements: 0}})), 'the label layer\'s word is unstated (plain visit): the page has no data-hairlines');
  assert.equal(R.unstatedSentence('plain visit', look()), null);
});

test('a readout is read only at a version the judge knows: 1 by the quiet alone, 2 by its words; anything else is unstated at once, whatever it carries', async () => {
  // Lead, 11:05 and 11:17 AM MT: "the quiet alone is for no readout at all and for version 1 ... and nothing else"; "the judge reads
  // a readout only at a version it knows (1 by the quiet alone, 2 by its words). No version, or any other version, is unstated
  // at once, whatever it carries."
  const is = over => R.restOf(look(over));
  // Version 1: the quiet alone, whatever words it carries.
  assert.deepEqual(is({version: 1, settled: false, atRest: false}), {atRest: true, missing: [], layer: 'none', unstated: null, readoutUnstated: null, quietAlone: true, absent: false});
  // Version 2 with no true or false frame.settled: unstated, even where it says frame.atRest false; nothing of it is `missing`.
  assert.deepEqual(is({readout: 'no frame.settled', settled: null, atRest: false}), {atRest: false, missing: [], layer: 'none', unstated: null, readoutUnstated: 'the readout (version 2) says neither true nor false for frame.settled', quietAlone: false, absent: false});
  // A readout that threw at the look.
  assert.deepEqual(is({readout: 'the readout threw', version: null, settled: null, atRest: null, error: 'TypeError: x'}), {atRest: false, missing: [], layer: 'none', unstated: null, readoutUnstated: 'the readout threw (TypeError: x)', quietAlone: false, absent: false});
  // No version, or another version: unstated whatever it carries.
  assert.equal(is({version: null}).readoutUnstated, 'the readout says no version, and the judge reads a readout at version 1 and version 2 only');
  assert.equal(is({version: 3}).readoutUnstated, 'the readout says version 3, and the judge reads a readout at version 1 and version 2 only');
  assert.equal(is({version: '2'}).readoutUnstated, 'the readout says version "2", and the judge reads a readout at version 1 and version 2 only');
  assert.equal(is({version: 3}).atRest, false); assert.equal(is({version: null}).quietAlone, false); assert.deepEqual(is({version: 3, settled: false, atRest: false}).missing, []);
  // It stands alone still: the wait runs it inside the page.
  assert.equal(new Function('return (' + R.restOf.toString() + ')')()(look({version: 7})).readoutUnstated, is({version: 7}).readoutUnstated);
  // The sentences: the readout's in words of its own, beside the layer's where both are unstated.
  const threw = look({readout: 'the readout threw', version: null, settled: null, atRest: null, error: 'TypeError: x'});
  assert.equal(R.unstatedSentence('plain visit', threw), 'the readout\'s word is unstated (plain visit): the readout threw (TypeError: x)');
  assert.equal(R.unstatedSentence('plain visit', {...threw, layer: {word: null, elements: 0}}), 'the label layer\'s word is unstated (plain visit): the page has no data-hairlines; the readout\'s word is unstated (plain visit): the readout threw (TypeError: x)');
  // The bound did not run out on such a look, so no sentence says it did, though the layer said pending at it.
  assert.equal(R.notAtRestSentence('plain visit', {...threw, layer: {word: 'pending', elements: 1}}, 15000), null);
  // AT ONCE: the wait asks once and the reader's word is unstated, though the layer says pending and the bound is not used up.
  const page = made({readout: () => { throw new TypeError('x'); }, layers: ['pending']}), got = await R.readRest(page);
  assert.equal(got.word, 'unstated'); assert.equal(got.wait.asked, 1); assert.deepEqual(page.calls.filter(c => c !== 'readout'), ['wait', 'look']); assert.equal(got.backToTheWait, 0);
  const bare = made({readout: () => ({version: 2, frame: {atRest: false}}), layers: ['none']}), none = await R.readRest(bare);
  assert.equal(none.word, 'unstated'); assert.equal(none.wait.asked, 1); assert.equal(none.is.readoutUnstated, 'the readout (version 2) says neither true nor false for frame.settled');
  const other = made({readout: () => ({version: 3, frame: {settled: false, atRest: false}}), layers: ['held']}), third = await R.readRest(other);
  assert.equal(third.word, 'unstated'); assert.equal(third.wait.asked, 1);
  // Version 1 with a layer at rest is at rest by the quiet alone, as it was.
  assert.equal((await R.readRest(made({readout: () => ({version: 1, frame: {frozen: false}}), layers: ['none']}))).word, 'at rest');
});

test('the look reads the first element with the word, and says how many carry one', async () => {
  // Lead, 9:16 AM MT: "the first element with the attribute". The words differ here, so the first is told from the last.
  assert.deepEqual((await made({readout: two(), layers: ['held', 'pending', 'none']}).evaluate(R.restAsk)).layer, {word: 'held', elements: 3});
  assert.deepEqual((await made({readout: two(), layers: ['pending', 'held']}).evaluate(R.restAsk)).layer, {word: 'pending', elements: 2});
});

test('where the caller\'s stillness says the page must be waited for from the start, the bound begins again: the next wait is sent with the whole of it', async () => {
  const m = made({readout: two(), layers: ['none']}), sent = []; let clock = 0, n = 0;
  const page = {evaluate: text => { const bound = /, (\d+), (\d+)\)$/.exec(text); if (text !== R.restAsk) sent.push(+bound[1]); return m.evaluate(text); }};
  // 900 of the 1000 ms go by in the first stillness, which says: from the start. Then the second wait has 1000 ms, not the 100 left.
  const got = await R.readRest(page, {boundMs: 1000, now: () => clock, quiet: async () => { if (++n === 1) { clock += 900; return false; } return true; }});
  assert.deepEqual(sent, [1000, 1000], 'the bound each wait was sent with');
  assert.equal(got.startedAgain, 1); assert.equal(got.word, 'at rest'); assert.equal(got.wait.asked, 1, 'the askings are counted from the start again');
  // And a look that is not at rest goes back to the wait under what is LEFT of the bound, not under a new one.
  const s = {readout: two(), layers: ['held']}, flap = made(s), left = []; let t = 0, q = 0;
  const p2 = {evaluate: text => { const bound = /, (\d+), (\d+)\)$/.exec(text); if (text !== R.restAsk) left.push(+bound[1]); return flap.evaluate(text); }};
  await R.readRest(p2, {boundMs: 1000, now: () => t, quiet: async () => { if (++q === 1) { t += 400; s.layers = ['pending']; s.tick = () => { s.layers = ['held']; }; } }});
  assert.deepEqual(left, [1000, 600]);
});

test('the reader stands by itself: it imports the readout\'s taker and nothing else, so the acts, the survey and the film\'s capture can use the same one', () => {
  const text = readFileSync(new URL('./rest.mjs', import.meta.url), 'utf8');
  assert.deepEqual([...text.matchAll(/^import .* from '([^']+)';$/gm)].map(m => m[1]), ['./readout.mjs']);
  assert.equal(text.split('priorbeatReadout(').length - 1, 1, 'one call of the readout, in the look');
});
