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
    settles: ['version', 'frame.settled', 'frame.atRest', 'tissue.reason'],
    acts: ['version', 'frame.frozen', 'frame.atRest', 'heart.outline'],
    level: ['canvas.pixelRatio', 'quality.log', 'quality.held'], // lead, 5 December 2026, 8:11 AM MT (level.test.mjs)
  });
  assert.ok(Object.isFrozen(R.READOUT_TAKES) && Object.values(R.READOUT_TAKES).every(Object.isFrozen), 'the list cannot be added to while a pass runs');
  // Every key that decides is inside what both visits take; nothing decides that was not taken.
  const within = (key, taken) => taken.some(t => key === t || key.startsWith(t + '.'));
  for (const key of R.READOUT_TAKES.decides) assert.ok(within(key, R.READOUT_TAKES.held) && within(key, R.READOUT_TAKES.beat), key);
  // What a reading that acts may take is inside what the judge's own held visit takes: it reaches for nothing new.
  for (const key of R.READOUT_TAKES.acts) assert.ok(within(key, R.READOUT_TAKES.held), key);
});

test('a reading that acts takes four keys through its own taker: the version, frame.frozen, frame.atRest and heart.outline', () => {
  // Lead, 5 December 2026, 6:06 AM MT: "READOUT_TAKES gets the entry "acts" naming exactly these keys: version, frame.frozen,
  // frame.atRest, heart.outline... His code takes them through a taker of readout.mjs as the visits do."
  assert.deepEqual(R.takeActs(two()), {version: 2, frozen: true, atRest: true, outline: [780, 375, 1070, 750]});
  assert.deepEqual(R.takeActs({...two(), frame: {...two().frame, frozen: false, atRest: false}}), {version: 2, frozen: false, atRest: false, outline: [780, 375, 1070, 750]});
  // Version 1 has no frame.atRest: null, never left out. No other part of the frame, the heart or the readout comes with them.
  assert.deepEqual(R.takeActs({version: 1, frame: {index: 0, frozen: true, timeMs: 0}, heart: {outline: [1, 2, 3, 4], depth: 9}}), {version: 1, frozen: true, atRest: null, outline: [1, 2, 3, 4]});
  assert.deepEqual(R.takeActs({}), {version: null, frozen: null, atRest: null, outline: null});
  assert.deepEqual(R.takeActs(null), {version: null, frozen: null, atRest: null, outline: null});
  assert.deepEqual(Object.keys(R.takeActs(two())), ['version', 'frozen', 'atRest', 'outline']);
  // It stands alone, as the other takers do: sent into the page as text.
  assert.deepEqual(new Function('return (' + R.takeActs.toString() + ')({version: 2, frame: {frozen: false, atRest: true, settled: true}, heart: {outline: [5, 6, 7, 8]}, route: {screen: "x"}})')(),
    {version: 2, frozen: false, atRest: true, outline: [5, 6, 7, 8]});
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

test('the wait on frame.settled takes four keys: the version, the word, frame.atRest beside it, and why no layer is drawn', () => {
  // Lead, 5 December 2026, 4:38 AM MT: "the judge waits for the mark, then for frame.settled true, then for the quiet... A page
  // with no readout, or a readout with no frame.settled, is not refused: it says so and has the quiet alone." And at 6:04 AM MT:
  // "Print frame.atRest beside it in the view's line, as read at the reading; it decides nothing".
  assert.deepEqual(R.takeSettled(two()), {version: 2, settled: true, atRest: true, reason: null});
  assert.deepEqual(R.takeSettled({...two(), frame: {...two().frame, settled: false, atRest: false}, tissue: {layers: [], reason: 'loading'}}), {version: 2, settled: false, atRest: false, reason: 'loading'});
  assert.deepEqual(R.takeSettled({...two(), frame: {...two().frame, atRest: false}}), {version: 2, settled: true, atRest: false, reason: null});
  // Version 1 has no such keys; a word that is not true or false is no word.
  assert.deepEqual(R.takeSettled({version: 1, frame: {index: 0, frozen: true, timeMs: 0}, heart: {outline: [1, 2, 3, 4]}}), {version: 1, settled: null, atRest: null, reason: null});
  assert.deepEqual(R.takeSettled({version: 2, frame: {settled: 'yes', atRest: 1}}), {version: 2, settled: null, atRest: null, reason: null});
  assert.deepEqual(R.takeSettled({}), {version: null, settled: null, atRest: null, reason: null});
  // It stands alone, as the other takers do: sent into the page as text.
  assert.equal(new Function('return (' + R.takeSettled.toString() + ')({version: 2, frame: {settled: true}, tissue: {reason: "not-asked"}})')().reason, 'not-asked');
});

// Since 5 December 2026, 9:51 AM MT the asking at the reading is the rest reader's one look (rest.mjs, restLook), which brings the
// layer's word with the readout's two; the wait before it is the reader's too. Both go through the same taker.
test('the readout is asked once more when the reading begins, through the rest reader\'s one look', () => {
  const visit = readFileSync(new URL('visit.mjs', new URL('./', import.meta.url)), 'utf8'), rest = readFileSync(new URL('rest.mjs', new URL('./', import.meta.url)), 'utf8');
  assert.ok(visit.includes('atReading: hadTheWord(rest.look) ? rest.look : null'), 'the asking at the reading is the reader\'s look, where the readout has the word');
  assert.ok(rest.includes('export const restAsk = inPage(restLook, takeSettled);'), 'the look is sent into the page with the wait\'s taker, and makes no new call of the readout beside its own');
});

// WHO CALLS THE READOUT, AND HOW. texts: [[file, text]] of the judge's folder, tests left out, in name order. What comes back is
// every fault, in words; none means the calls are as ruled. The judge's own: three in the visits, the rest reader's look
// (rest.mjs, restLook; until 9:51 AM MT the wait on frame.settled in tree.mjs) and the look at the level (tree.mjs, levelSeen). The fifth is ruled for one file that is not the judge's (lead, 5 December 2026, 6:06 AM
// MT: "The test's list of calls gains ['acts.mjs','']. Nothing else widens: any other caller, and any key outside the entry,
// still fails"): the reading that acts, where that file is in the folder, calls once, with no argument, and hands the answer
// whole to takeActs, which it has from readout.mjs and sends into the page with inPage.
// The judge's own are five from 8:11 AM MT on the same day: the look at the level (tree.mjs, levelSeen) is the second in tree.mjs
// (lead: "It saves canvas.pixelRatio and the length of quality.log at the start and end of every reading").
// Since 9:51 AM MT the wait on frame.settled is the rest reader's (rest.mjs, restLook; lead: "one reader of that rest under tools"):
// its one look holds the call tree.mjs's wait had, and the judge's own are five as they were.
const OWN_CALLS = [['rest.mjs', ''], ['tree.mjs', ''], ['visit.mjs', ''], ['visit.mjs', ''], ['visit.mjs', '']], ACTS = 'acts.mjs';
function readoutCallFaults(texts) {
  const faults = [], calls = [], acts = texts.find(([f]) => f === ACTS);
  for (const [f, text] of texts) for (const m of text.matchAll(/priorbeatReadout\s*\(([^)]*)\)/g)) calls.push([f, m[1]]);
  const want = [...(acts ? [[ACTS, '']] : []), ...OWN_CALLS];
  if (JSON.stringify(calls) !== JSON.stringify(want)) faults.push('the calls are ' + JSON.stringify(calls) + ', not ' + JSON.stringify(want));
  if (acts) { const text = acts[1];
    if (!/import\s*\{[^}]*\btakeActs\b[^}]*\}\s*from\s*'\.\/readout\.mjs'/.test(text)) faults.push(ACTS + ' does not import takeActs from readout.mjs');
    if (!/\binPage\(/.test(text) || !/,\s*takeActs\s*[,)]/.test(text)) faults.push(ACTS + ' does not send takeActs into the page with inPage');
    if (!/\b\w+\(\s*\w+\.priorbeatReadout\(\)\s*\)/.test(text)) faults.push(ACTS + ' does not hand the readout\'s answer whole to a taker');
    for (const m of text.matchAll(/\bframe\??\.(\w+)/g)) if (!['frozen', 'atRest'].includes(m[1])) faults.push(ACTS + ' reads frame.' + m[1]); }
  return faults;
}

test('the readout is called in five places, with no argument, and its parts leave the page through the list alone', () => {
  const dir = new URL('./', import.meta.url), files = readdirSync(dir).filter(f => f.endsWith('.mjs') && !f.endsWith('.test.mjs') && !f.endsWith('.node-test.mjs')).sort();
  // Version 2 throws a TypeError for an argument that is not an object, or an object with a key but `visible`. The judge passes none.
  // Three in the visits; the fourth is the rest reader's look, which its wait asks too (rest.mjs, restLook); the fifth is the look at the level (tree.mjs, levelSeen).
  assert.deepEqual(readoutCallFaults(files.map(f => [f, readFileSync(new URL(f, dir), 'utf8')])), []);
  assert.ok(readFileSync(new URL('rest.mjs', dir), 'utf8').includes('inPage(restWait, restLook, takeSettled, restOf, boundMs, everyMs)'), 'the wait is sent into the page with its look, its taker and its two numbers');
  const visit = readFileSync(new URL('visit.mjs', dir), 'utf8');
  assert.equal(visit.split('takeHeld').length - 1 >= 2 && visit.split('takeBeat').length - 1 >= 2, true, 'both takers are passed into the page');
  // Inside the judge's own files no part of the readout is read by name but those that decide.
  for (const f of ['visit.mjs', 'disk.mjs', 'judge.mjs', 'outline.mjs']) { const text = readFileSync(new URL(f, dir), 'utf8');
    for (const m of text.matchAll(/\bframe\??\.(\w+)/g)) assert.ok(['frozen', 'timeMs'].includes(m[1]), f + ' reads frame.' + m[1]);
    // (frame.settled and frame.atRest are held by the line above; the bare words are the judge's own, of its rest wait.)
    for (const word of ['depthNear', 'depthFar', 'sizeMm', 'depthOfField', 'pxPerMmAtHeart', 'screenBox', 'heartState', 'renderedState', 'nearestPanel', 'othersDim', 'onTissue'])
      assert.equal(text.includes(word), false, f + ' names ' + word); }
});

test('the reading that acts is the one caller beside the judge, through takeActs; any other caller and any other key is a fault', () => {
  const own = [['rest.mjs', 'h.priorbeatReadout()'], ['tree.mjs', 'h.priorbeatReadout()'], ['visit.mjs', 'h.priorbeatReadout() h.priorbeatReadout() h.priorbeatReadout()']];
  const good = "import {inPage, takeActs} from './readout.mjs';\nconst ask = inPage(take => { const h = document.getElementById('priorbeat-heart');\n"
    + "  try { return take(h.priorbeatReadout()); } catch (e) { return {error: String(e)}; } }, takeActs);\nconst held = still?.readout?.before?.frame?.frozen === true || said.atRest;";
  assert.deepEqual(readoutCallFaults(own), []); // this branch: the file is not in the folder
  assert.deepEqual(readoutCallFaults([[ACTS, good], ...own]), []);
  const faults = text => readoutCallFaults([[ACTS, text], ...own]);
  // As the file stood at c16177f (read there, line 346): the answer's parts read by name inside the page, no taker.
  const asItStood = "import {opened} from './reading-kit.mjs';\nconst readout = () => page.evaluate(() => { const q = h.priorbeatReadout(); return {version: q?.version ?? null, frozen: q?.frame?.frozen ?? null, outline: q?.heart?.outline ?? null}; });";
  assert.deepEqual(faults(asItStood), [ACTS + ' does not import takeActs from readout.mjs', ACTS + ' does not send takeActs into the page with inPage', ACTS + ' does not hand the readout\'s answer whole to a taker']);
  // A key outside the entry, read off the answer or off the frame.
  assert.deepEqual(faults(good.replace('take(h.priorbeatReadout())', 'take(h.priorbeatReadout()), h.priorbeatReadout().camera')).length, 1);
  assert.deepEqual(faults(good + '\nconst s = q.frame.settled;'), [ACTS + ' reads frame.settled']);
  assert.deepEqual(faults(good.replace('take(h.priorbeatReadout())', 'h.priorbeatReadout().camera')).length, 1);
  // An argument; a second call; a call in any other file; a call gone from the judge's own.
  assert.equal(faults(good.replace('priorbeatReadout()', 'priorbeatReadout({visible: true})')).length, 2);
  assert.equal(faults(good + '\nconst again = take(h.priorbeatReadout());').length, 1);
  assert.equal(readoutCallFaults([[ACTS, good], ['other.mjs', 'x.priorbeatReadout()'], ...own]).length, 1);
  assert.equal(readoutCallFaults([['judge.mjs', 'x.priorbeatReadout()'], ...own]).length, 1);
  assert.equal(readoutCallFaults([[ACTS, good], own[0]]).length, 1);
  // Another taker's name does not stand in for this one.
  assert.deepEqual(faults(good.replaceAll('takeActs', 'takeHeld')), [ACTS + ' does not import takeActs from readout.mjs', ACTS + ' does not send takeActs into the page with inPage']);
});

test('one page says version 3 and must be refused; one says version 2 and is judged as the page of version 1 is', () => {
  const refusing = fixtures.filter(f => f.refuses);
  // The second refused page is the level's (lead, 5 December 2026, 8:11 AM MT; level.test.mjs): it says version 2 and does not say quality.held true.
  assert.deepEqual(refusing.map(f => [f.name, f.path, f.expect, f.refuses]), [['readout-version-3-wide', '/page.html?case=readout-version-3', {}, 'says version 3; this judge knows 1, 2'],
    ['readout-version-2-level-not-held-wide', '/page.html?case=readout-version-2-level-not-held', {}, 'does not say quality.held true at an address that names the level (tier=balanced), plain visit at /page.html?case=readout-version-2-level-not-held&tier=balanced, when the reading began: it says false']]);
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
