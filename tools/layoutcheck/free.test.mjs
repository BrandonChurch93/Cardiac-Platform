// A FREE FIRST LOAD, for a reading that declares it (lead, 5 December 2026, 9:44 PM MT; clause 4 of the text limit, whose
// reading waits for the page's own step). Runs under `npm test` (Vitest) and under `node --test`. No browser here; live.test.mjs
// shows the same on the page `readout-version-2-level-free-steps`.
// The lead's words: "The kit names the level in every live address it opens, except the first load of a reading that declares
// a free first load." "for the free first load of a reading that declares it: nothing the watch counts voids that load. Each
// counted change is still counted and is printed in the audit as not void by the reading's declaration; hand the counts to the
// reading if that costs nothing more." "On the HELD second load everything voids as today: the step in both places, and a node
// in or out." "the free address IS printed in the audit, as it was opened, with the words that no level was named by the
// reading's declaration." And of the jobs figure: "A reading is handed {origin, path, code, viewport, id, dir} ... and the jobs
// figure is not in it. Hand it in."
// The step voids in two places (found by the action author, 9:39 PM MT): the level's two looks (tree.mjs, stepOf) and the watch's
// count of a canvas's width or height given another value (the 'stray' row). Both are spared on the free first load, and there only.
// KEPT (lead, 9:50 PM MT): a change of the label layer's word outside an act, and the rest reader's look when the load is left,
// void a free first load as they void any other, and the sentence names the row that voided.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as K from './reading-kit.mjs';
import * as R from './readout.mjs';
import * as T from './tree.mjs';
import * as S from './readings.mjs';

const at = (over = {}) => ({atMs: 905, path: '/app/sign-in/?tier=balanced', named: true, readout: 'said', pixelRatio: 1, logLength: 0, held: true, ...over});
const fb = (start = {}, end = {}) => ({atStart: at(start), atEnd: at({atMs: 1901, ...end})});
const freeLooks = (end = {}) => fb({path: '/app/sign-in/', named: false, held: false}, {path: '/app/sign-in/', named: false, held: false, ...end});
const rested = {atMs: 904, markStands: true, layer: {word: 'none', elements: 1}, readout: 'no readout', version: null, settled: null, atRest: null, reason: null};
const rest = (end = {}) => ({atStart: rested, atEnd: {...rested, atMs: 1901, ...end}, boundMs: 15000, backToTheWait: 0});
const quiet = (over = {}) => ({watching: true, quiet: true, quietMs: 200, boundMs: 5000, changes: 5, origin: 7, endedAtMs: 900, ...over});
const tree = (fallback, over = {}) => ({settled: null, quiet: quiet(), atReading: null, rest: rest(), reading: {beganAtMs: 900, endedAtMs: 1900}, fallback, ...over});
const SAYS = 'no level was named in this address, by the reading\'s declaration of a free first load';
const FREE = {...R.LEVEL, inTheAddress: false, freeFirstLoad: true, says: SAYS}, NAMED = {...R.LEVEL, inTheAddress: true};
const x = (level, fallback, steps = [], over = {}) => ({reading: 'sharp', load: {address: 'http://h/app/sign-in/', level, tree: {...tree(fallback, over), work: {steps}}}});
const STEP = {logLength: 1, pixelRatio: 0.75};
const canvas = {atMs: 1500, afterReadyMs: 1400, kind: 'canvas width changed', what: 'canvas from 1920 to 1440', where: 'div#priorbeat-heart'};
const stray = (after = 'the quiet before the reading', before = 'the load of /app/sign-in/', changes = 3) => ({kind: 'stray', after, before, changes, first: [canvas]});
const held = (fallback = fb(), over = {}) => ({kind: 'load', what: 'the load of /app/sign-in/', address: 'http://h/app/sign-in/?tier=balanced', http: 200, settled: null, quiet: quiet(), atReading: null, rest: rest(), fallback, ...over});
const stepWords = where => 'the scene\'s frame-rate fallback took a step during the reading (the visit of the reading sharp, ' + where + '): quality.log grew from 0 to 1 entries, canvas.pixelRatio went from 1 to 0.75';

test('the first address: the level named as before; with the declaration the path as given, and the record says so in words', () => {
  assert.deepEqual(K.firstAddress('/app/sign-in/'), {address: '/app/sign-in/?tier=balanced', level: NAMED});
  assert.deepEqual(K.firstAddress('/app/sign-in/', {}), {address: '/app/sign-in/?tier=balanced', level: NAMED});
  assert.deepEqual(K.firstAddress('/app/sign-in/', {freeFirstLoad: false}), {address: '/app/sign-in/?tier=balanced', level: NAMED});
  assert.deepEqual(K.firstAddress('/app/sign-in/', {still: 0}), {address: '/app/sign-in/?studyFrame=0', level: {...R.LEVEL, inTheAddress: false}});
  assert.deepEqual(K.firstAddress('/app/sign-in/', {freeFirstLoad: true}), {address: '/app/sign-in/', level: FREE});
  assert.deepEqual(K.firstAddress('/page.html?case=ok', {freeFirstLoad: true}), {address: '/page.html?case=ok', level: FREE});
  assert.equal(K.FREE_FIRST_LOAD_SAYS, SAYS);
  // the declaration is the word true and nothing else
  for (const odd of [1, 'true', 'yes', {}, null]) assert.throws(() => K.firstAddress('/app/sign-in/', {freeFirstLoad: odd}), /freeFirstLoad is true or false/);
  // a free load names no level: a path that names one, and the still address, are refused with it
  assert.throws(() => K.firstAddress('/app/sign-in/?tier=balanced', {freeFirstLoad: true}), /a free first load names no level, and this path names one: \/app\/sign-in\/\?tier=balanced/);
  assert.throws(() => K.firstAddress('/app/sign-in/?a=1&tier=quality', {freeFirstLoad: true}), /a free first load names no level/);
  assert.throws(() => K.firstAddress('/app/sign-in/', {freeFirstLoad: true, still: 0}), /a free first load is a live one: the still address is not opened with it/);
});

test('on a declared free first load the step is not void in either place: the level\'s two looks, and the watch\'s count', () => {
  // the step by the two looks alone, by the watch's count alone, and both, with the held load after them
  assert.equal(T.readingVoid(x(FREE, freeLooks(STEP))), null);
  assert.equal(T.readingVoid(x(FREE, freeLooks(), [stray()])), null);
  assert.equal(T.readingVoid(x(FREE, freeLooks(STEP), [stray(), held()])), null);
  // the end of the reading on the first load, with no second load made
  assert.equal(T.readingVoid(x(FREE, freeLooks(STEP), [stray('the quiet before the reading', 'the end of the reading')])), null);
  // the same records without the declaration are void, as before, and the step by the looks speaks first
  const a = T.readingVoid(x(NAMED, fb({}, STEP), [stray(), held()]));
  assert.equal(a.sentence, stepWords('the first load'));
  assert.deepEqual(a.voids.map(v => v.sentence.slice(0, 60)), [stepWords('the first load').slice(0, 60), 'the page changed outside the acts of the reading sharp: 3 co']);
  assert.match(T.readingVoid(x(NAMED, fb(), [stray()])).sentence, /^the page changed outside the acts of the reading sharp: 3 counted change\(s\) after the quiet before the reading and before the load of \/app\/sign-in\/, the first canvas width changed/);
  // the declaration is read from the record's own word, true and nothing else
  for (const odd of [{...FREE, freeFirstLoad: 'true'}, {...FREE, freeFirstLoad: 1}, {...NAMED, says: SAYS}, undefined])
    assert.equal(T.readingVoid(x(odd, freeLooks(STEP), [stray()]))?.sentence, stepWords('the first load'), JSON.stringify(odd ?? null));
});

test('on the held second load everything voids as before: the step in both places, and a node in or out', () => {
  const byLooks = T.readingVoid(x(FREE, freeLooks(STEP), [stray(), held(fb({}, STEP))]));
  assert.equal(byLooks.sentence, stepWords('the load of /app/sign-in/')); assert.equal(byLooks.voids.length, 1);
  const byCount = T.readingVoid(x(FREE, freeLooks(STEP), [stray(), held(), stray('the load of /app/sign-in/', 'the end of the reading', 2)]));
  assert.match(byCount.sentence, /^the page changed outside the acts of the reading sharp: 2 counted change\(s\) after the load of \/app\/sign-in\/ and before the end of the reading/); assert.equal(byCount.voids.length, 1);
  // a document a press brought is not the free first load either
  const act = {kind: 'act', name: 'follow the link', changes: 1, first: [], replacedTheDocument: true, settled: null, quiet: quiet({origin: 8}), atReading: null, rest: rest(), fallback: fb()};
  assert.match(T.readingVoid(x(FREE, freeLooks(), [act, stray('the act follow the link', 'the end of the reading', 1)])).sentence, /^the page changed outside the acts of the reading sharp: 1 counted change/);
  // and after the document was replaced outside every act, what follows is not the first load's
  const gone = {kind: 'replaced', after: 'the quiet before the reading', before: 'the act press'};
  const v = T.readingVoid(x(FREE, freeLooks(), [gone, stray('the act press', 'the end of the reading', 1)]));
  assert.deepEqual(v.voids.map(s => s.sentence.slice(0, 40)), ['the document was replaced outside the ac', 'the page changed outside the acts of the']);
});

test('what stays void on a free first load, each named by its row: a wait that ran out, the look after, the label layer\'s word, the document replaced', () => {
  // KEPT by the lead's word of 9:50 PM MT: "The label layer's word changed outside an act, and the rest reader's look after
  // (settled, at rest, the layer's word): each voids the free load as today ... What I add is print only: the audit says which
  // row voided; for the word, its values in the order heard with their times against the steps seen; for the look after,
  // which of the three was untrue at the leaving."
  const ROW = '; on the free first load, where no counted change voids, the row that voided is ';
  const heard = [{atMs: 1500, afterReadyMs: 1400, on: 'div.layer', from: 'held', to: 'pending'}, {atMs: 1750, afterReadyMs: 1650, on: 'div.layer', from: 'pending', to: 'held'}];
  const word = {kind: 'word', after: 'the quiet before the reading', before: 'the load of /app/sign-in/', changes: 2, first: heard, heard};
  const early = {...canvas, atMs: 1300, afterReadyMs: 1200}, late = {...canvas, atMs: 1600, afterReadyMs: 1500, kind: 'canvas height changed', what: 'canvas from 1080 to 810'};
  const put = {atMs: 1310, afterReadyMs: 1210, kind: 'element put in', what: 'span', where: 'body'};
  const w = T.readingVoid(x(FREE, freeLooks(STEP), [{...stray(), first: [early, put, late], canvas: [early, late]}, word, held()]));
  assert.equal(w.voids.length, 1); assert.equal(w.voids[0].row, 'the label layer\'s word changed outside an act');
  assert.equal(w.sentence, 'the label layer\'s word changed outside the acts of the reading sharp: 2 change(s) of data-hairlines after the quiet before the reading and before the load of /app/sign-in/, the first from "held" to "pending" on div.layer 1400 ms after the ready mark'
    + ROW + 'the label layer\'s word changed outside an act: in the order heard, among the canvas\'s changes the watch kept on this load, each at its time after the ready mark: '
    + '1200 ms canvas width changed (canvas from 1920 to 1440 in div#priorbeat-heart); 1400 ms the word from "held" to "pending"; 1500 ms canvas height changed (canvas from 1080 to 810 in div#priorbeat-heart); 1650 ms the word from "pending" to "held"'
    + ' (2 of 2 change(s) of the word handed by the watch, 2 change(s) of the canvas kept)');
  // more changes of the word than the watch handed, and no canvas row kept
  assert.ok(T.readingVoid(x(FREE, freeLooks(), [{...word, changes: 9}, held()])).sentence.endsWith('1400 ms the word from "held" to "pending"; 1650 ms the word from "pending" to "held" (2 of 9 change(s) of the word handed by the watch, 0 change(s) of the canvas kept)'));
  // the same row on the held second load, and in a reading that declares nothing, says what it said before and no more
  const plain = 'the label layer\'s word changed outside the acts of the reading sharp: 2 change(s) of data-hairlines after the load of /app/sign-in/ and before the end of the reading, the first from "held" to "pending" on div.layer 1400 ms after the ready mark';
  assert.equal(T.readingVoid(x(FREE, freeLooks(), [held(), {...word, after: 'the load of /app/sign-in/', before: 'the end of the reading'}])).sentence, plain);
  assert.equal(T.readingVoid(x(NAMED, fb(), [{...word, after: 'the load of /app/sign-in/', before: 'the end of the reading'}])).sentence, plain);
  // the look when the load is left: which of the three is untrue there
  const LOOK = ROW + 'the rest reader\'s look after a wait: ';
  const lost = T.readingVoid(x(FREE, freeLooks(STEP), [stray(), held()], {rest: {...rest(), atEnd: null}}));
  assert.equal(lost.sentence, 'the page was not looked at after the reading (the visit of the reading sharp, the first load): whether it was at rest when the reading ended is not known' + LOOK + 'no look was taken there');
  const moved = T.readingVoid(x(FREE, freeLooks(STEP), [stray(), held()], {rest: rest({layer: {word: 'pending', elements: 1}})}));
  assert.equal(moved.voids.length, 1);
  assert.equal(moved.sentence, 'the page was at rest when the reading began and not when it ended (the visit of the reading sharp, the first load): data-hairlines was "pending"' + LOOK + 'of the three (frame.settled, frame.atRest, data-hairlines), untrue at the leaving: data-hairlines');
  const two = {...rested, readout: 'frame.settled', version: 2, settled: true, atRest: true, layer: {word: 'held', elements: 1}};
  const both = T.readingVoid(x(FREE, freeLooks(), [held()], {rest: {atStart: two, atEnd: {...two, atMs: 1901, settled: false, atRest: false}, boundMs: 15000, backToTheWait: 0}}));
  assert.ok(both.sentence.endsWith(LOOK + 'of the three (frame.settled, frame.atRest, data-hairlines), untrue at the leaving: frame.settled, frame.atRest'), both.sentence);
  // with a press on the first load, the first wait's look after is the one taken just before the press, and the press's wait is the one left
  const act = {kind: 'act', name: 'press', changes: 1, first: [], replacedTheDocument: false, settled: null, quiet: quiet(), atReading: null, rest: rest({layer: {word: 'pending', elements: 1}})};
  const pressed = T.readingVoid(x(FREE, freeLooks(), [act, held()], {rest: rest({layer: {word: 'pending', elements: 1}})}));
  assert.deepEqual(pressed.voids.map(v => v.sentence.split(LOOK)[1]), ['of the three (frame.settled, frame.atRest, data-hairlines), untrue just before the next press: data-hairlines', 'of the three (frame.settled, frame.atRest, data-hairlines), untrue at the leaving: data-hairlines']);
  // the held second load's look says what it said before and no more
  assert.equal(T.readingVoid(x(FREE, freeLooks(), [held(fb(), {rest: rest({layer: {word: 'pending', elements: 1}})})])).sentence,
    'the page was at rest when the reading began and not when it ended (the visit of the reading sharp, after the load of /app/sign-in/): data-hairlines was "pending"');
  // a wait that ran out, and the document replaced
  const waited = T.readingVoid(x(FREE, freeLooks(STEP), [stray()], {quiet: quiet({quiet: false})}));
  assert.match(waited.sentence, /^the page was not quiet for 200 ms inside the 5000 ms/); assert.ok(waited.sentence.endsWith(ROW + 'a wait before the reading that ran out'), waited.sentence);
  const gone = T.readingVoid(x(FREE, freeLooks(), [{kind: 'replaced', after: 'the quiet before the reading', before: 'the end of the reading'}]));
  assert.equal(gone.sentence, 'the document was replaced outside the acts and loads of the reading sharp, after the quiet before the reading and before the end of the reading' + ROW + 'the document replaced outside an act or a load');
  // none of these words is added where no free first load is declared
  for (const v of [T.readingVoid(x(NAMED, fb(), [stray()], {quiet: quiet({quiet: false}), rest: {...rest(), atEnd: null}})), T.readingVoid(x(NAMED, fb(), [{kind: 'replaced', after: 'a', before: 'b'}]))])
    for (const s of v.voids) { assert.equal(s.sentence.includes('free first load'), false, s.sentence); assert.equal('row' in s, false); }
});

test('what the free first load held is kept and said: the counted changes and the level\'s two looks, not void by the reading\'s declaration', () => {
  assert.equal(T.freeFirstLoadOf(x(NAMED, fb(), [stray()])), null);
  assert.deepEqual(T.freeFirstLoadOf(x(FREE, freeLooks())), {changes: 0, first: null, step: null});
  assert.deepEqual(T.freeFirstLoadOf(x(FREE, freeLooks(STEP), [stray(), held(fb({}, STEP)), stray('the load of /app/sign-in/', 'the end of the reading', 2)])), {changes: 3, first: canvas, step: stepWords('the first load')});
  // two rows of the first load are added together
  const act = {kind: 'act', name: 'press', changes: 1, first: [], replacedTheDocument: false, settled: null, quiet: quiet(), atReading: null, rest: rest()};
  assert.equal(T.freeFirstLoadOf(x(FREE, freeLooks(), [stray('the quiet before the reading', 'the act press', 1), act, stray('the act press', 'the end of the reading', 4)])).changes, 5);
  // the view's line
  const line = T.readingPart('sharp', x(FREE, freeLooks(STEP), [stray(), held()]));
  assert.equal(line, 'reading sharp: no act, 1 more load(s); no counted change outside them but on the free first load; the first load: level not named, quality.held false; quality.log 0 to 1, canvas.pixelRatio 1 to 0.75'
    + '; the load of /app/sign-in/: level named, quality.held true; quality.log 0 to 0, canvas.pixelRatio 1 to 1'
    + '; the free first load (' + SAYS + '): 3 counted change(s) outside every act, the first canvas width changed (canvas from 1920 to 1440 in div#priorbeat-heart) 1400 ms after the ready mark, and a change between the level\'s two looks, none of them void by the reading\'s declaration');
  const calm = T.readingPart('sharp', x(FREE, freeLooks(), [held()]));
  assert.ok(calm.includes('; no counted change outside them; '), calm);
  assert.ok(calm.endsWith('; the free first load (' + SAYS + '): no counted change outside every act and no change between the level\'s two looks'), calm);
  // a reading that declares none says nothing of it, and a void on the held load is still said
  assert.equal(T.readingPart('sharp', x(NAMED, fb(), [held()])).includes('free first load'), false);
  assert.ok(T.readingPart('sharp', x(FREE, freeLooks(STEP), [stray(), held(fb({}, STEP))])).includes('; VOID: ' + stepWords('the load of /app/sign-in/')));
});

test('with no act made, the kit\'s books hand back what the watch counted on the document just left since the quiet before the reading', async () => {
  let n = 5, words = 0, origin = 7;
  const first = {quiet: quiet({layerChanges: 0}), settled: null, atReading: null, fallback: {atStart: at(), atEnd: null}};
  const see = async () => ({watching: true, origin, changes: n, nowMs: 1000, since: [canvas], layerWord: {changes: words, since: []}});
  const w = T.workWatch(first, see, async () => ({quiet: quiet({changes: n, layerChanges: words}), settled: null, atReading: null, fallback: {atStart: at(), atEnd: null}}), async () => at());
  assert.deepEqual((await w.close('a look')).outside, {changes: 0, words: 0, replaced: false});
  n = 8; words = 2;
  assert.deepEqual((await w.close('the load of /b')).outside, {changes: 3, words: 2, replaced: false});
  assert.deepEqual(w.work.steps.map(s => [s.kind, s.changes]), [['stray', 3], ['word', 2]]);
  // the canvas's changes among the rows handed, and the word's changes as handed, are kept on their rows for the audit's line
  assert.deepEqual(w.work.steps[0].canvas, [canvas]); assert.deepEqual(w.work.steps[1].heard, []);
  origin = 9;
  assert.deepEqual((await w.close('the end of the reading')).outside, {changes: 0, words: 0, replaced: true});
});

test('with an act between, the figure handed is what was counted since that act\'s quiet; the document\'s whole count is the sum of its rows', async () => {
  // Lead, 5 December 2026, 10:25 PM MT: `left` is what was counted since the last closing of the books on that document: since
  // the quiet before the reading, or since the last act's quiet. The audit's figure (freeFirstLoadOf) adds all the first
  // load's rows. So where the reading made an act on the document it then leaves, the two differ, and both are held here.
  let n = 5;
  const first = {quiet: quiet({layerChanges: 0}), settled: null, atReading: null, fallback: {atStart: at(), atEnd: null}};
  const see = async () => ({watching: true, origin: 7, changes: n, nowMs: 1000, since: [canvas], layerWord: {changes: 0, since: []}});
  const w = T.workWatch(first, see, async () => ({quiet: quiet({changes: n, layerChanges: 0}), settled: null, atReading: null, fallback: {atStart: at(), atEnd: null}}), async () => at());
  n = 6;                                              // one change by itself before the press
  const pressed = await w.act('press', async () => { n = 10; });   // four inside the act's window: the act's own
  assert.equal(pressed.changes, 4);
  n = 12;                                             // two by itself after the act's quiet
  const handed = (await w.close('the load of /b')).outside;
  assert.deepEqual(handed, {changes: 2, words: 0, replaced: false});
  assert.deepEqual(w.work.steps.map(s => [s.kind, s.changes]), [['stray', 1], ['act', 4], ['stray', 2]]);
  const rows = w.work.steps.filter(s => s.kind === 'stray').reduce((sum, s) => sum + s.changes, 0);
  assert.equal(rows, 3);
  assert.equal(T.freeFirstLoadOf(x(FREE, freeLooks(), w.work.steps)).changes, 3);
  assert.notEqual(handed.changes, rows);
});

test('an address that names no level is not refused for what its readout says of the hold', () => {
  const judge = t => ({load: {tree: t}}), record = {...judge(tree(fb())), still: judge(tree(fb({named: false}, {named: false}))), reduced: judge(tree(fb())),
    readings: {sharp: x(FREE, freeLooks(STEP), [stray(), held()])}};
  assert.equal(R.readoutRefusal(record, 'IN-1/wide'), null);
  // the held second load is asked as every named address is
  record.readings.sharp = x(FREE, freeLooks(STEP), [stray(), held(fb({held: false}, {held: false}))]);
  assert.match(R.readoutRefusal(record, 'IN-1/wide'), /does not say quality\.held true at an address that names the level \(tier=balanced\), the visit of the reading sharp, the load of \/app\/sign-in\//);
});

test('a reading is handed the jobs figure of the pass with the view', () => {
  const tuple = {screen: 'IN-1', size: 'wide', width: 1920, height: 1080, band: 'wide', path: '/app/sign-in/', id: 'IN-1/wide'};
  assert.deepEqual(S.viewHanded({origin: 'http://h', tuple, dir: '/tmp/x', jobs: 4}), {origin: 'http://h', path: '/app/sign-in/', code: 'IN-1', viewport: tuple, id: 'IN-1/wide', dir: '/tmp/x', jobs: 4});
  for (const odd of [undefined, 0, 1.5, '4', null]) assert.throws(() => S.viewHanded({origin: 'http://h', tuple, dir: '/tmp/x', jobs: odd}), /the jobs figure handed to a reading is a whole number, 1 or more/);
  // cli.mjs has no test that runs it without a browser: its two lines are read as text. The product's views are handed the
  // pass's figure; the judge's own pages, visited one at a time, are handed 1.
  const cli = readFileSync(new URL('./cli.mjs', import.meta.url), 'utf8');
  assert.equal(cli.split('const at = viewHanded({origin: site.origin, tuple: t, dir, jobs}), r = await visitAll(browser, at);').length, 2);
  assert.equal(cli.split("const at = {origin: fx.origin, path: f.path, code: 'FX-1', viewport: tuple, id: 'fixture-' + f.name, dir, readyMs: 20000, jobs: 1};").length, 2);
});
