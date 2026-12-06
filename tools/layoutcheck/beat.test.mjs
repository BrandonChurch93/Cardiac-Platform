// The beating check's two pure parts: how many pixels changed inside a box, and what the judge says of a beating record.
// Runs under `npm test` (Vitest) and under `node --test`. No browser: the pictures are made here.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import * as outline from './outline.mjs';
const {changedIn} = outline;
import {beatVerdict, runsWithBeats, BEAT_MIN_PX, BEAT_STILL_MS} from './judge.mjs';

const pic = (w, h, paint = () => [0, 0, 0]) => { const data = new Uint8Array(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set(paint(x, y), (y * w + x) * 3); return {width: w, height: h, data}; };

test('changedIn counts only pixels inside the box that differ by the threshold or more', () => {
  const a = pic(40, 30), b = pic(40, 30, (x, y) => x >= 10 && x < 14 && y >= 5 && y < 10 ? [20, 0, 0] : x === 30 ? [7, 7, 7] : x === 39 ? [200, 200, 200] : [0, 0, 0]);
  assert.deepEqual(changedIn({a, b, box: [0, 0, 39, 30]}), {pixels: 20, box: [0, 0, 39, 30], area: 39 * 30});
  assert.equal(changedIn({a, b, box: [12, 0, 20, 30]}).pixels, 10);
  assert.equal(changedIn({a, b, box: [0, 0, 40, 30]}).pixels, 20 + 30);
  assert.equal(changedIn({a, b, box: [-50.5, -3, 400, 300]}).pixels, 50, 'a box wider than the picture is cut to it');
  assert.equal(changedIn({a, b, box: [20, 20, 10, 10]}).area, 0);
  assert.throws(() => changedIn({a, b: pic(41, 30), box: [0, 0, 1, 1]}), /different sizes/);
});

const read = (events, timeMs, frozen = false, outline = null) => ({at: 0, events, last: events ? {at: 0, index: 0, timeMs, frozen} : null, readout: outline ? {frame: {index: 0, frozen, timeMs}, outline} : null});
// A beating record as disk.mjs hands it to the judge. Each later picture is [scene time before it, what it shows]: pictures
// that show the same number are the same picture inside the heart's box, and two that differ differ by `px` pixels there
// (or by the difference of the numbers where px is not given). Picture a shows 0. The reading after a picture is 5 ms later.
const record = ({t0 = 100, later = [[150, 0]], n = 6, frozenSeen = false, bound = 5000, box = [0, 0, 10, 10], px = null} = {}) => {
  const shows = [0, ...later.map(l => l[1])], pairs = [];
  for (let i = 0; i < shows.length; i++) for (let j = i + 1; j < shows.length; j++) pairs.push({from: i, to: j, pixels: shows[i] === shows[j] ? 0 : px ?? Math.abs(shows[i] - shows[j])});
  return {probe: {boundMs: bound, a: {before: read(3, t0 - 10), after: read(4, t0)}, later: later.map(([t], k) => ({before: read(6 + k, t), after: read(7 + k, t + 5), file: '.b' + (k + 1) + '.png'})),
    waitedMs: 300, timedOut: later.length < 3, eventsSinceFirstPicture: n, end: {events: 4 + n, frozenSeen}},
  box, boxFrom: 'test', changed: later.map(([t], k) => ({file: '.b' + (k + 1) + '.png', sceneMs: t, pixels: pairs.find(p => p.from === 0 && p.to === k + 1).pixels})), pairs, error: null, loadFaults: []};
};

// Lead, 5 December 2026, 3:37 AM MT: "the change seen twice, first to a later picture and again between two later ones, 16 pixels
// or more each; the reason prints which pairs changed and by how many pixels."
test('the two pure parts: which two changes do not overlap in time, and from which picture on nothing changed', () => {
  const {seenTwice, stoodFrom} = outline;
  assert.equal(typeof seenTwice, 'function'); assert.equal(typeof stoodFrom, 'function');
  const P = (...l) => l.map(([from, to, pixels]) => ({from, to, pixels}));
  // one arrival between a and b1: every pair from a changed, none between later pictures
  const once = P([0, 1, 40], [0, 2, 40], [0, 3, 40], [1, 2, 0], [1, 3, 0], [2, 3, 0]);
  assert.equal(seenTwice(once, 16), null); assert.equal(stoodFrom(once, 4, 16), 1);
  // one arrival between b1 and b2: a to b2 and b1 to b2 both changed, and they are one change
  const late = P([0, 1, 0], [0, 2, 40], [0, 3, 40], [1, 2, 40], [1, 3, 40], [2, 3, 0]);
  assert.equal(seenTwice(late, 16), null); assert.equal(stoodFrom(late, 4, 16), 2);
  // a beat: a to b1, then b1 to b2
  const beat = P([0, 1, 40], [0, 2, 60], [1, 2, 30]);
  assert.deepEqual(seenTwice(beat, 16), [{from: 0, to: 1, pixels: 40}, {from: 1, to: 2, pixels: 30}]); assert.equal(stoodFrom(beat, 3, 16), 2);
  // under the count is no change
  assert.equal(seenTwice(P([0, 1, 40], [0, 2, 40], [1, 2, 15]), 16), null);
  // nothing changed at all: it stood from the first picture
  assert.equal(stoodFrom(P([0, 1, 0], [0, 2, 3], [1, 2, 3]), 3, 16), 0);
  assert.equal(seenTwice([], 16), null); assert.equal(stoodFrom([], 1, 16), 0);
});

test('a heart whose picture changes twice inside its box, in two stretches that do not overlap, beats; the reason names the pairs', () => {
  const v = beatVerdict(record({later: [[150, 40], [720, 70]]}), 'untouched page');
  assert.equal(v.result, 'satisfied');
  assert.match(v.why, /^untouched page: frame.timeMs moved from 100 to 720 and the picture inside the heart's box changed twice: a to b1 by 40 pixels, then b1 to b2 by 30 pixels/);
  assert.match(v.why, /all pairs: a-b1 40, a-b2 70, b1-b2 30/);
  const rest = beatVerdict(record({later: [[150, 0], [720, 30], [1700, 900]]}), 'x');
  assert.equal(rest.result, 'satisfied', 'a heart may rest before the first change');
  assert.match(rest.why, /a to b2 by 30 pixels, then b2 to b3 by 870 pixels/);
});

test('one change is an arrival, not a beat: failed once the ruled stretch of scene time has passed after it with no other, unproven before', () => {
  // satisfied before this rule: the first later picture differs from the first, and that was all that was asked
  const one = beatVerdict(record({later: [[150, BEAT_MIN_PX]]}), 'x');
  assert.equal(one.result, 'unproven'); assert.match(one.why, /changed once \(a to b1 by 16 pixels\).*a second change/);
  const stood = beatVerdict(record({later: [[150, 40], [720, 40], [1700, 40]]}), 'x');
  assert.equal(stood.result, 'failed');
  assert.match(stood.why, /changed once \(a to b1 by 40 pixels\) and then stood for 1545 ms of scene time \(b1 to b3\)/);
  assert.match(stood.why, /all pairs: a-b1 40, a-b2 40, a-b3 40, b1-b2 0, b1-b3 0, b2-b3 0/);
  const short = beatVerdict(record({later: [[150, 40], [720, 40], [155 + BEAT_STILL_MS - 1, 40]]}), 'x');
  assert.equal(short.result, 'unproven'); assert.match(short.why, /changed once .* only 1499 ms of scene time were watched after it/);
  // an arrival between two later pictures is one change as well, though two pairs show it
  const late = beatVerdict(record({later: [[150, 0], [720, 40], [725 + BEAT_STILL_MS, 40]]}), 'x');
  assert.equal(late.result, 'failed'); assert.match(late.why, /changed once \(a to b2 by 40 pixels\) and then stood for 1500 ms of scene time \(b2 to b3\)/);
  // a record with no pairs (written by an older visit) is not read as a beat
  const old = record({later: [[150, 40], [720, 70]]}); delete old.pairs;
  assert.equal(beatVerdict(old, 'x').result, 'unproven');
});

test('time that moves over a picture that does not is failed only after the ruled stretch of scene time', () => {
  const short = beatVerdict(record({later: [[150, 0], [720, BEAT_MIN_PX - 1]]}), 'x');
  assert.equal(short.result, 'unproven'); assert.match(short.why, /ran on by 620 ms .* at most 15 pixel/);
  const long = beatVerdict(record({later: [[150, 0], [720, 2], [100 + BEAT_STILL_MS, 0]]}), 'x');
  assert.equal(long.result, 'failed'); assert.match(long.why, /the time moves and the drawn heart does not/);
});

test('events whose time stands fail; too few events, no record and no box are unproven; a held frame or a load fault fails', () => {
  assert.equal(beatVerdict(record({later: [], n: 40}), 'x').result, 'failed');
  assert.match(beatVerdict(record({later: [], n: 40}), 'x').why, /40 drawn events came in the 5000 ms .* did not pass 100/);
  assert.equal(beatVerdict(record({later: [], n: 1}), 'x').result, 'unproven');
  assert.equal(beatVerdict(record({later: [], n: 0}), 'x').result, 'unproven');
  assert.equal(beatVerdict(null, 'x').result, 'unproven');
  assert.equal(beatVerdict({probe: null, faults: ['Timeout 20000ms exceeded'], loadFaults: []}, 'x').result, 'unproven');
  assert.equal(beatVerdict({...record({later: [[150, 500], [720, 900]]}), box: null, changed: [], pairs: []}, 'x').result, 'unproven');
  assert.equal(beatVerdict(record({later: [[150, 500], [720, 900]], frozenSeen: true}), 'x').result, 'failed');
  assert.equal(beatVerdict({...record({later: [[150, 500], [720, 900]]}), loadFaults: ['page error: boom']}, 'x').result, 'failed');
  assert.equal(beatVerdict({...record({later: [[150, 500], [720, 900]]}), error: 'picture .b1.png is missing'}, 'x').result, 'unproven');
});

// A LOAD FAULT NEEDS NO REST TO BE A FAULT (lead, 5 December 2026, 11:58 AM MT). A beating check that failed by its visit's load
// fault says so with the fault's own words, and application-runs carries them whichever of its parts speaks: by that mark a
// visit that holds no look of the rest reader does not turn the clause unproven (tree.mjs, applyVoid; rest-judge.test.mjs).
test('a beating check that failed by a load fault is marked with the fault, and application-runs carries the mark whichever part speaks', () => {
  const beats = record({later: [[150, 500], [720, 900]]}), fine = beatVerdict(beats, 'untouched page');
  const off = beatVerdict({probe: null, faults: ['Timeout 150000ms exceeded.'], loadFaults: ['Timeout 150000ms exceeded.']}, 'untouched page with reduced motion asked for');
  assert.deepEqual(off, {result: 'failed', why: 'untouched page with reduced motion asked for: the page did not load clean: Timeout 150000ms exceeded.', byLoadFault: 'Timeout 150000ms exceeded.'});
  assert.equal(fine.byLoadFault, undefined); assert.equal(beatVerdict(record({later: [[150, 500], [720, 900]], frozenSeen: true}), 'x').byLoadFault, undefined, 'a held frame is no load fault');
  const obs = (result, reason) => ({limit: 'smallerScreens', clause: 'application-runs', result, reason, facts: {address: 'a'}});
  // Nothing cut on arrival: the beat's load fault fails the clause, and marks it.
  const byBeat = runsWithBeats(obs('satisfied', 'loaded'), [fine, off], {address: 'a'});
  assert.deepEqual([byBeat.result, byBeat.reason, byBeat.facts.byLoadFault], ['failed', off.why, off.why]);
  // A surface cut on arrival speaks first, as it did; the load fault beside it marks the clause all the same.
  const byArrival = runsWithBeats(obs('failed', 'a card is cut'), [fine, off], {address: 'a'});
  assert.deepEqual([byArrival.result, byArrival.reason, byArrival.facts.byLoadFault, byArrival.facts.address], ['failed', 'a card is cut', off.why, 'a']);
  // No load fault: no mark, and the clause as it was.
  const held = beatVerdict(record({later: [[150, 500], [720, 900]], frozenSeen: true}), 'untouched page');
  assert.equal(runsWithBeats(obs('satisfied', 'loaded'), [held, fine], {}).facts.byLoadFault, undefined); assert.equal(runsWithBeats(obs('satisfied', 'loaded'), [held, fine], {}).result, 'failed');
  assert.equal(runsWithBeats(obs('failed', 'a card is cut'), [fine, fine], {}).facts.byLoadFault, undefined);
  const calm = obs('satisfied', 'loaded'); assert.deepEqual(runsWithBeats(calm, [fine, fine], {}), {...calm, reason: 'loaded; ' + fine.why + '; ' + fine.why});
});
