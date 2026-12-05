// The rest reader (lead, 5 December 2026, 9:01, 9:16 and 10:30 AM MT; rest.mjs). No browser: the page's functions are run as the text
// that is sent into a page, against a page made here, so that each is seen to stand alone. live.test.mjs shows the same on the
// fixture pages whose names begin rest-. Runs under `npm test` (Vitest) and under `node --test`.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as R from './rest.mjs';
import {takeSettled} from './readout.mjs';

// A page made here. state: {readout: () => the readout's answer | null for no readout, layers: [words], up: whether the mark stands}.
// `evaluate` runs the expression's text with this page's document, window and clock, as a browser would.
const made = state => {
  let now = 1000; const calls = [];
  const heart = {getAttribute: n => n === 'data-heart-ready' ? (state.up === false ? null : 'true') : null};
  Object.defineProperty(heart, 'priorbeatReadout', {get: () => state.readout ? () => { calls.push('readout'); return state.readout(); } : undefined});
  const document = {getElementById: id => id === 'priorbeat-heart' && state.heart !== false ? heart : null,
    querySelectorAll: s => { assert.equal(s, '[data-hairlines]'); return (state.layers ?? []).map(w => ({getAttribute: () => w})); }};
  const performance = {now: () => now}, window = {__layoutcheckTree: state.tree ?? null};
  // The page's clock runs only when the page waits: each timer moves it on by what was asked, then runs.
  const setTimeout = (f, ms) => { now += ms; state.tick?.(now); queueMicrotask(f); };
  const evaluate = async text => { assert.equal(typeof text, 'string'); calls.push(text === R.restAsk ? 'look' : 'wait');
    return new Function('document', 'performance', 'window', 'setTimeout', 'return ' + text)(document, performance, window, setTimeout); };
  return {evaluate, calls, at: () => now, move: ms => { now += ms; }};
};
const two = (over = {}) => () => ({version: 2, frame: {settled: true, atRest: true, ...over}, tissue: {reason: 'not-asked'}});
const look = (over = {}) => ({atMs: 1000, markStands: true, layer: {word: 'none', elements: 1}, readout: 'frame.settled', version: 2, settled: true, atRest: true, reason: 'not-asked', ...over});

test('the layer\'s word is data-hairlines, one of none, pending, held; the bound is the wait\'s own and is provisional', () => {
  assert.equal(R.LAYER_WORD, 'data-hairlines'); assert.deepEqual(R.LAYER_SAYS, ['none', 'pending', 'held']); assert.ok(Object.isFrozen(R.LAYER_SAYS));
  assert.equal(R.REST_BOUND_MS, 15000); assert.equal(R.REST_EVERY_MS, 250);
  assert.match(R.restSays, /provisional/); assert.match(R.restSays, /15000 ms/);
});

test('at rest is all three in one look: frame.settled true, frame.atRest true, the layer\'s word held or none', () => {
  assert.deepEqual(R.restOf(look()), {atRest: true, missing: [], layer: 'none', unstated: null, quietAlone: false, absent: false});
  assert.deepEqual(R.restOf(look({layer: {word: 'held', elements: 1}})), {atRest: true, missing: [], layer: 'held', unstated: null, quietAlone: false, absent: false});
  assert.deepEqual(R.restOf(look({layer: {word: 'pending', elements: 1}})).missing, ['data-hairlines']);
  assert.deepEqual(R.restOf(look({settled: false})).missing, ['frame.settled']);
  assert.deepEqual(R.restOf(look({atRest: false})).missing, ['frame.atRest']);
  assert.deepEqual(R.restOf(look({atRest: null})).missing, ['frame.atRest'], 'a readout with frame.settled and no frame.atRest is not at rest');
  assert.deepEqual(R.restOf(look({settled: false, atRest: false, layer: {word: 'pending', elements: 1}})), {atRest: false, missing: ['frame.settled', 'frame.atRest', 'data-hairlines'], layer: 'pending', unstated: null, quietAlone: false, absent: false});
  // No readout, a readout with no frame.settled (version 1), a readout that threw: the quiet alone. The layer's word is asked all the same.
  for (const readout of ['no readout', 'no frame.settled', 'the readout threw']) {
    assert.deepEqual(R.restOf(look({readout, settled: null, atRest: null})), {atRest: true, missing: [], layer: 'none', unstated: null, quietAlone: true, absent: false});
    assert.deepEqual(R.restOf(look({readout, settled: null, atRest: null, layer: {word: 'pending', elements: 1}})).missing, ['data-hairlines']); }
  // It stands alone: the wait runs it inside the page.
  assert.deepEqual(new Function('return (' + R.restOf.toString() + ')')()(look({atRest: false})).missing, ['frame.atRest']);
});

test('no word is unstated, in a word of its own, and is never at rest: no element, more than one, or a word that is none of the three; only the absent element may yet come', () => {
  const none = R.restOf(look({layer: {word: null, elements: 0}}));
  assert.deepEqual(none, {atRest: false, missing: [], layer: 'unstated', unstated: 'the page has no data-hairlines', quietAlone: false, absent: true});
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

test('what is no longer true at the look after the reading is named; what was not true before it is not said again', () => {
  assert.deepEqual(R.restLost(look(), look()), []);
  assert.deepEqual(R.restLost(look({layer: {word: 'held', elements: 1}}), look({layer: {word: 'pending', elements: 1}})), ['data-hairlines']);
  assert.deepEqual(R.restLost(look(), look({settled: false, atRest: false})), ['frame.settled', 'frame.atRest']);
  assert.deepEqual(R.restLost(look({atRest: false}), look({atRest: false, settled: false})), ['frame.settled']);
  assert.deepEqual(R.restLost(look(), look({layer: {word: null, elements: 0}})), ['data-hairlines'], 'a word that has gone is no longer held or none');
  assert.deepEqual(R.restLost(look({layer: {word: null, elements: 0}}), look({layer: {word: null, elements: 0}})), []);
  assert.deepEqual(R.restLost(look(), null), []); assert.deepEqual(R.restLost(null, look()), []);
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
  assert.equal(R.unstatedSentence('plain visit', look({layer: {word: null, elements: 0}})), 'the label layer\'s word is unstated (plain visit): the page has no data-hairlines');
  assert.equal(R.unstatedSentence('plain visit', look()), null);
});

test('the reader stands by itself: it imports the readout\'s taker and nothing else, so the acts, the survey and the film\'s capture can use the same one', () => {
  const text = readFileSync(new URL('./rest.mjs', import.meta.url), 'utf8');
  assert.deepEqual([...text.matchAll(/^import .* from '([^']+)';$/gm)].map(m => m[1]), ['./readout.mjs']);
  assert.equal(text.split('priorbeatReadout(').length - 1, 1, 'one call of the readout, in the look');
});
