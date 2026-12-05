// The guard on the scene's readout version (lead, 5 December 2026, 3:48, 4:09 and 4:42 AM MT): the judge stops with "cannot judge"
// on a readout version it has not read the keys of; it knows 1 and 2, and the keys it takes are one list. Runs under `npm test`
// (Vitest) and under `node --test`. No browser here; the pages that say version 2 and version 3 are judged in a real browser by
// live.test.mjs and at the start of every pass.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import * as R from './readout.mjs';
const {READOUT_VERSIONS, readoutSaid, readoutRefusal} = R;
import {fixtures} from './fixtures/index.mjs';
import {fixtureRow} from './listing.mjs';

const visit = versions => ({load: {readoutVersions: versions}});
const record = (plain, held, reduced) => ({...visit(plain), still: visit(held), reduced: visit(reduced)});

test('the judge knows versions 1 and 2 of the readout and no other', () => { assert.deepEqual(READOUT_VERSIONS, [1, 2]); });

test('what a visit records of the readout: no readout, the version, or that it gave none', () => {
  assert.deepEqual(readoutSaid([]), {readout: 'not asked', readoutVersions: []});
  assert.deepEqual(readoutSaid([null, null]), {readout: 'no readout', readoutVersions: []});
  assert.deepEqual(readoutSaid([{version: 1}, {version: 1}]), {readout: 'version 1', readoutVersions: [1]});
  assert.deepEqual(readoutSaid([{version: 1}, null, {version: 2}]), {readout: 'version 1, version 2', readoutVersions: [1, 2]});
  assert.deepEqual(readoutSaid([{frame: {}}]), {readout: 'no version', readoutVersions: [null]});
  assert.deepEqual(readoutSaid([{version: '1'}]), {readout: 'version "1"', readoutVersions: ['1']});
  // A readout that threw gave no version; the clauses that read it say so themselves.
  assert.deepEqual(readoutSaid([{error: 'Error: x'}]), {readout: 'the readout threw', readoutVersions: []});
  assert.deepEqual(readoutSaid([{error: 'Error: x'}, {version: 1}]), {readout: 'version 1', readoutVersions: [1]});
});

test('a page with no readout is not refused, and a readout of version 1 or of version 2 is not refused', () => {
  assert.equal(readoutRefusal(record([], [], []), 'IN-1/wide'), null);
  assert.equal(readoutRefusal(record([1], [1], [1]), 'IN-1/wide'), null);
  assert.equal(readoutRefusal(record([2], [2], [2]), 'IN-1/wide'), null);
  assert.equal(readoutRefusal(record([1], [1, 2], [2]), 'IN-1/wide'), null);
  assert.equal(readoutRefusal({...record([1], [1], [1]), readings: {open: visit([2])}}, 'TW-1/medium'), null);
  assert.equal(readoutRefusal({load: {}, still: {load: {}}, reduced: {load: {}}}, 'IN-1/wide'), null); // a visit that never came to ask
});

test('a readout version the judge does not know is refused, in any one of the visits, with the view and the version', () => {
  const knows = '; this judge knows 1, 2';
  assert.equal(readoutRefusal(record([3], [3], [3]), 'IN-1/wide'), "cannot judge: the scene's readout on IN-1/wide says version 3" + knows);
  assert.equal(readoutRefusal(record([1], [2, 3], [1]), 'FI-4/phone'), "cannot judge: the scene's readout on FI-4/phone says version 3" + knows);
  assert.equal(readoutRefusal(record([], [], [0]), 'TW-1/medium'), "cannot judge: the scene's readout on TW-1/medium says version 0" + knows);
  assert.equal(readoutRefusal(record([null], [], []), 'TW-1/medium'), "cannot judge: the scene's readout on TW-1/medium says no version" + knows);
  assert.equal(readoutRefusal(record(['2'], [], []), 'TW-1/medium'), "cannot judge: the scene's readout on TW-1/medium says version \"2\"" + knows);
  assert.equal(readoutRefusal(record([2.5], [], []), 'TW-1/medium'), "cannot judge: the scene's readout on TW-1/medium says version 2.5" + knows);
  assert.equal(readoutRefusal({...record([1], [2], [1]), readings: {open: visit([3])}}, 'TW-1/medium'), "cannot judge: the scene's readout on TW-1/medium says version 3" + knows);
});

// A readout of version 2 as the scene's source describes it (src/core/scene-readout.ts at 56343de, read): every key of
// version 1, and more. The values are made up; the keys are the point.
const two = () => ({version: 2,
  frame: {index: 0, timeMs: 0, frozen: true, beatPhase: 0, beatScale: 1, settled: true, atRest: true},
  heart: {outline: [780, 375, 1070, 750], envelope: [778, 373, 1072, 752], depth: 420, depthNear: 380, depthFar: 470, sizeMm: [90, 120, 80]},
  camera: {azimuth: 0, elevation: 0, focusDepth: 420, depthOfField: null}, floor: {screenBox: [0, 700, 1920, 1080]}, canvas: {cssBox: [0, 0, 1920, 1080]},
  scene: {pxPerMmAtHeart: 2.4, drawn: 7}, anchors: [{id: 'a', visible: null}], light: {active: false, screen: null, onTissue: false, nearestPanel: null, othersDim: 0},
  tissue: {layers: ['scar'], reason: null}, route: {screen: 'FI-4', section: 'rhythm', heartState: 'wave', renderedState: 'wave'}, quality: {log: []}, depthOrder: {room: []}});

test('the keys the judge takes of the readout are one list', () => {
  assert.deepEqual(R.READOUT_TAKES, {
    held: ['version', 'frame', 'heart', 'camera', 'floor', 'canvas'],
    beat: ['version', 'frame', 'heart.outline'],
    decides: ['version', 'frame.frozen', 'frame.timeMs', 'heart.outline'],
    settles: ['version', 'frame.settled', 'tissue.reason'],
  });
  assert.ok(Object.isFrozen(R.READOUT_TAKES) && Object.values(R.READOUT_TAKES).every(Object.isFrozen), 'the list cannot be added to while a pass runs');
  // Every key that decides is inside what both visits take; nothing decides that was not taken.
  const within = (key, taken) => taken.some(t => key === t || key.startsWith(t + '.'));
  for (const key of R.READOUT_TAKES.decides) assert.ok(within(key, R.READOUT_TAKES.held) && within(key, R.READOUT_TAKES.beat), key);
});

test('what leaves the page is the listed keys and no other: the route and the light of version 2 never reach the record', () => {
  const held = R.takeHeld(two(), R.READOUT_TAKES.held);
  assert.deepEqual(Object.keys(held), ['version', 'frame', 'heart', 'camera', 'floor', 'canvas']);
  assert.deepEqual(held.frame, two().frame); assert.deepEqual(held.heart, two().heart); // whole, as they came, the new keys with them
  for (const gone of ['route', 'light', 'scene', 'anchors', 'tissue', 'quality', 'depthOrder']) assert.equal(gone in held, false, gone);
  // A part the readout does not give is null, never left out; version 1 gives these six and reads the same.
  assert.deepEqual(R.takeHeld({version: 1, frame: {index: 0, frozen: true, timeMs: 0}, heart: {outline: [1, 2, 3, 4]}}, R.READOUT_TAKES.held),
    {version: 1, frame: {index: 0, frozen: true, timeMs: 0}, heart: {outline: [1, 2, 3, 4]}, camera: null, floor: null, canvas: null});
  assert.deepEqual(R.takeHeld({}, R.READOUT_TAKES.held), {version: null, frame: null, heart: null, camera: null, floor: null, canvas: null});
  const beat = R.takeBeat(two());
  assert.deepEqual(beat, {version: 2, frame: two().frame, outline: [780, 375, 1070, 750]});
  assert.deepEqual(R.takeBeat({version: 1, frame: {timeMs: 5}, heart: null}), {version: 1, frame: {timeMs: 5}, outline: null});
  assert.deepEqual(R.takeBeat({}), {version: null, frame: null, outline: null});
});

test('the wait on frame.settled takes three keys: the version, the word, and why no layer is drawn', () => {
  // Lead, 5 December 2026, 4:38 AM MT: "the judge waits for the mark, then for frame.settled true, then for the quiet... A page
  // with no readout, or a readout with no frame.settled, is not refused: it says so and has the quiet alone."
  assert.deepEqual(R.takeSettled(two()), {version: 2, settled: true, reason: null});
  assert.deepEqual(R.takeSettled({...two(), frame: {...two().frame, settled: false}, tissue: {layers: [], reason: 'loading'}}), {version: 2, settled: false, reason: 'loading'});
  // Version 1 has no such key; a word that is not true or false is no word.
  assert.deepEqual(R.takeSettled({version: 1, frame: {index: 0, frozen: true, timeMs: 0}, heart: {outline: [1, 2, 3, 4]}}), {version: 1, settled: null, reason: null});
  assert.deepEqual(R.takeSettled({version: 2, frame: {settled: 'yes'}}), {version: 2, settled: null, reason: null});
  assert.deepEqual(R.takeSettled({}), {version: null, settled: null, reason: null});
  // It stands alone, as the other takers do: sent into the page as text.
  assert.equal(new Function('return (' + R.takeSettled.toString() + ')({version: 2, frame: {settled: true}, tissue: {reason: "not-asked"}})')().reason, 'not-asked');
});

test('the readout is called in four places, with no argument, and its parts leave the page through the list alone', () => {
  const dir = new URL('./', import.meta.url), files = readdirSync(dir).filter(f => f.endsWith('.mjs') && !f.endsWith('.test.mjs') && !f.endsWith('.node-test.mjs'));
  const calls = [];
  for (const f of files) { const text = readFileSync(new URL(f, dir), 'utf8');
    for (const m of text.matchAll(/priorbeatReadout\s*\(([^)]*)\)/g)) calls.push([f, m[1]]); }
  // Version 2 throws a TypeError for an argument that is not an object, or an object with a key but `visible`. The judge passes none.
  // Three in the visits; the fourth is the wait on frame.settled (tree.mjs, settledWait).
  assert.deepEqual(calls, [['tree.mjs', ''], ['visit.mjs', ''], ['visit.mjs', ''], ['visit.mjs', '']]);
  assert.ok(readFileSync(new URL('visit.mjs', dir), 'utf8').includes('inPage(settledWait, takeSettled, SETTLED_BOUND_MS, SETTLED_EVERY_MS)'), 'the wait is sent into the page with its taker and its two numbers');
  const visit = readFileSync(new URL('visit.mjs', dir), 'utf8');
  assert.equal(visit.split('takeHeld').length - 1 >= 2 && visit.split('takeBeat').length - 1 >= 2, true, 'both takers are passed into the page');
  // Inside the judge's own files no part of the readout is read by name but those that decide.
  for (const f of ['visit.mjs', 'disk.mjs', 'judge.mjs', 'outline.mjs']) { const text = readFileSync(new URL(f, dir), 'utf8');
    for (const m of text.matchAll(/\bframe\??\.(\w+)/g)) assert.ok(['frozen', 'timeMs'].includes(m[1]), f + ' reads frame.' + m[1]);
    // (frame.settled and frame.atRest are held by the line above; the bare words are the judge's own, of its rest wait.)
    for (const word of ['depthNear', 'depthFar', 'sizeMm', 'depthOfField', 'pxPerMmAtHeart', 'screenBox', 'heartState', 'renderedState', 'nearestPanel', 'othersDim', 'onTissue'])
      assert.equal(text.includes(word), false, f + ' names ' + word); }
});

test('one page says version 3 and must be refused; one says version 2 and is judged as the page of version 1 is', () => {
  const refusing = fixtures.filter(f => f.refuses);
  assert.deepEqual(refusing.map(f => [f.name, f.path, f.expect, f.refuses]), [['readout-version-3-wide', '/page.html?case=readout-version-3', {}, 'says version 3; this judge knows 1, 2']]);
  const of = name => fixtures.find(f => f.name === name), two = of('readout-version-2-wide'), one = of('readout-agrees-wide');
  assert.ok(two && one && !two.refuses);
  assert.deepEqual(two.expect, one.expect); assert.notDeepEqual(two.expect, {});
  const page = readFileSync(new URL('./fixtures/page.html', import.meta.url), 'utf8');
  assert.ok(page.includes("const version = q === 'readout-version-3' ? 3 : q === 'readout-version-2' ? 2 : 1"), 'the page gives 3, 2 and 1 by its case');
  assert.equal(fixtureRow(refusing[0], {files: []}, []).refuses, 'says version 3; this judge knows 1, 2');
});

test('a page that says version 2 says so in its name, as the live test reads the name', () => {
  // live.test.mjs takes the version a page's visits must record from the page's name: readout-version-<n>, or 1 for any other
  // page named readout-. The pages of the wait on frame.settled give a readout of version 2 (version 1 has no such word), so
  // their names begin readout-version-2-. Found by the live test on d6bffc4, which had named them otherwise.
  const page = readFileSync(new URL('./fixtures/page.html', import.meta.url), 'utf8');
  const late = page.split('\n').find(l => l.includes('const lateMs = '));
  assert.ok(late, 'the page has the line that makes a readout settle late');
  const names = [...late.matchAll(/'(readout-[a-z0-9-]+)'/g)].map(m => m[1]);
  assert.equal(names.length >= 2, true);
  for (const n of names) assert.ok(n.startsWith('readout-version-2-'), n + ' gives a readout of version 2 and does not say so in its name');
  for (const f of fixtures) if ((f.listed ?? []).some(w => /frame\\?\.settled: (true|not true)/.test(String(w)))) assert.ok(f.path.includes('case=readout-version-2'), f.name + ' is listed with words only version 2 gives');
});

test('the command line asks the guard on its own pages and on every view of the product', () => {
  const cli = readFileSync(new URL('./cli.mjs', import.meta.url), 'utf8');
  assert.equal(cli.split('readoutRefusal(').length - 1, 2, 'once in the self-test, once in the pass');
});
