// The beating check's two pure parts: how many pixels changed inside a box, and what the judge says of a beating record.
// Runs under `npm test` (Vitest) and under `node --test`. No browser: the pictures are made here.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {changedIn} from './outline.mjs';
import {beatVerdict, BEAT_MIN_PX, BEAT_STILL_MS} from './judge.mjs';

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
const record = ({t0 = 100, later = [[150, 0]], n = 6, frozenSeen = false, bound = 5000, box = [0, 0, 10, 10]} = {}) => ({
  probe: {boundMs: bound, a: {before: read(3, t0 - 10), after: read(4, t0)}, later: later.map(([t], k) => ({before: read(6 + k, t), after: read(7 + k, t + 5), file: '.b' + (k + 1) + '.png'})),
    waitedMs: 300, timedOut: later.length < 3, eventsSinceFirstPicture: n, end: {events: 4 + n, frozenSeen}},
  box, boxFrom: 'test', changed: later.map(([t, pixels], k) => ({file: '.b' + (k + 1) + '.png', sceneMs: t, pixels})), error: null, loadFaults: []});

test('a heart whose time moves and whose pixels change inside its box beats', () => {
  const v = beatVerdict(record({later: [[150, BEAT_MIN_PX]]}), 'untouched page');
  assert.equal(v.result, 'satisfied'); assert.match(v.why, /^untouched page: frame.timeMs moved from 100 to 150 and 16 pixels changed/);
  assert.equal(beatVerdict(record({later: [[150, 0], [720, 3], [1700, 900]]}), 'x').result, 'satisfied', 'a later picture may show the change');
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
  assert.equal(beatVerdict({...record({later: [[150, 500]]}), box: null, changed: []}, 'x').result, 'unproven');
  assert.equal(beatVerdict(record({later: [[150, 500]], frozenSeen: true}), 'x').result, 'failed');
  assert.equal(beatVerdict({...record({later: [[150, 500]]}), loadFaults: ['page error: boom']}, 'x').result, 'failed');
  assert.equal(beatVerdict({...record({later: [[150, 500]]}), error: 'picture .b1.png is missing'}, 'x').result, 'unproven');
});
