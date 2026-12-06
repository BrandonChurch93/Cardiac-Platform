// The tree watch's parts that need no browser: what voids a reading, what a void does to a view's clauses, and the lists printed
// at the end of a pass. Runs under `npm test` (Vitest) and under `node --test`. The watch itself, the quiet wait and the img
// rule are proven on the judge's own pages in a real browser (fixtures/index.mjs, names beginning tree-).
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {QUIET_MS, QUIET_BOUND_MS, OWN_MARK, quietSays, SETTLED_BOUND_MS, SETTLED_EVERY_MS, settledSays, voidOf, applyVoid, treeLine, treeLists, unlisted, unstatedOf} from './tree.mjs';
// A view's line as this file wrote its words: the label layer's part of it (the reader's two looks, which every record now
// holds) is taken out here, and is held word for word in rest-judge.test.mjs.
const lineOf = (id, rec) => treeLine(id, rec).replaceAll(/; label layer: [^;|]*?(?= \||;|$)/g, '');

const end = (over = {}) => ({watching: true, nowMs: 5000, readyAtMs: 1000, markStands: true, mark: [{atMs: 1000, to: 'up', waits: null}], changes: 40, changesAfterReady: 0,
  firstChangeAfterReadyMs: null, lastChangeAfterReadyMs: null, afterReady: [], sinceMs: 1500, changesSince: 0, since: [], notCounted: {attributes: 12, characters: 3, hiddenText: 6}, rowsKept: 40, rowsDropped: 0, ...over});
// The rest reader's two looks (rest.mjs), which every visit's record holds since the reader: a visit with no look after its
// reading, and a record with no look of the reader, is void (lead, 5 December 2026, 11:05 and 11:17 AM MT). Built from the
// asking at the reading or the wait a test gives, so each page reads as its test says; `rest: undefined` is a record made
// before the reader.
const looks = more => { const s = more.atReading ?? more.settled ?? null;
  const look = {atMs: 1490, markStands: true, layer: {word: 'none', elements: 1}, readout: s?.readout ?? 'no readout', version: s?.version ?? null, settled: s?.settled ?? null, atRest: s && 'atRest' in s ? s.atRest : s?.readout === 'frame.settled' ? true : null, reason: s?.reason ?? null, ...(s?.error ? {error: s.error} : {})};
  return {atStart: look, atEnd: {...look, atMs: 4991}, boundMs: 15000, backToTheWait: 0}; };
const tree = (over = {}, more = {}) => ({quiet: {watching: true, quiet: true, markStands: true, waitedMs: 200, imgs: {inTheDocument: 0, notComplete: [], completeWithNoNaturalSize: []}}, reading: {beganAtMs: 1500, endedAtMs: 4990}, openAfterReadingMs: 10, end: end(over), rest: looks(more), ...more});
const record = (plain = tree(), held = tree(), reduced = tree()) => ({load: {tree: plain}, still: {load: {tree: held}}, reduced: {load: {tree: reduced}}});
const swap = {atMs: 3545, afterReadyMs: 2545, kind: 'element put in', what: 'img', where: 'span.slot'};

test('the quiet numbers are provisional and are printed with the word', () => {
  assert.deepEqual([QUIET_MS, QUIET_BOUND_MS, OWN_MARK], [200, 5000, 'data-layoutcheck']);
  assert.equal(quietSays, 'provisional: quiet 200 ms, bound 5000 ms');
});

test('a reading on a page that stayed as it was is not void; a visit that never came to its reading holds no look of the rest reader and is void by that', () => {
  assert.equal(voidOf(record()), null);
  // A change before the reading began voids nothing, however long after the ready mark it came.
  assert.equal(voidOf(record(tree({changesAfterReady: 16, lastChangeAfterReadyMs: 300, afterReady: [swap]}))), null);
  // A visit that was not watched, or that never came to its reading, holds no look of the rest reader: void, visit by visit
  // (lead, 5 December 2026, 11:05 and 11:17 AM MT: "no look after voids the view", "the record with no rest key too").
  // Until then this line read: nothing to void.
  assert.deepEqual(voidOf({load: {}, still: {load: {tree: {quiet: null, reading: null, end: {watching: false}}}}, reduced: null})?.voids.map(x => [x.visit, x.sentence.slice(0, 43)]),
    [['plain', 'the record holds no look of the rest reader'], ['held', 'the record holds no look of the rest reader'], ['reduced', 'the record holds no look of the rest reader']]);
});

test('a counted change seen while the reading was taken voids it, with what changed and when', () => {
  const v = voidOf(record(tree({changesAfterReady: 16, lastChangeAfterReadyMs: 2550, changesSince: 16, since: [swap]})));
  assert.equal(v.sentence, 'the page changed during the reading (plain visit): element put in (img in span.slot) 2545 ms after the ready mark, and 15 more change(s), the last 2550 ms after it');
  assert.deepEqual(v.voids.map(x => [x.visit, x.changes]), [['plain', 16]]);
});

test('a counted change seen after the reading ended and before the page was closed voids it too, and says so', () => {
  const late = {atMs: 4995, afterReadyMs: 3995, kind: 'ready mark withdrawn', what: 'data-heart-waits: "cards"'};
  const v = voidOf(record(tree(), tree({changesAfterReady: 1, lastChangeAfterReadyMs: 3995, changesSince: 1, since: [late]})));
  assert.equal(v.sentence, 'the page changed after the reading ended (held visit): ready mark withdrawn (data-heart-waits: "cards") 3995 ms after the ready mark');
});

test('a quiet that was not reached inside its bound voids the reading, with the figures and the word provisional', () => {
  // Lead, 4:09 AM MT, Q1: "its clauses read unproven with the sentence, the pass goes on, the view is listed at the end".
  const restless = tree({}, {quiet: {watching: true, quiet: false, markStands: true, quietMs: 200, boundMs: 5000, waitedMs: 5012, sinceLastChangeMs: 31, imgs: {inTheDocument: 0, notComplete: [], completeWithNoNaturalSize: []}}});
  const v = voidOf(record(tree(), restless));
  assert.equal(v.sentence, 'the page was not quiet for 200 ms inside the 5000 ms the judge waits before a reading (provisional figures; held visit): its last counted change came 31 ms before the wait ended');
  assert.equal(treeLists([{id: 'IN-2/wide', record: record(tree(), restless)}]).voided[0].id, 'IN-2/wide');
  // An img that is not complete at the bound does not void: the reading is taken and the img is printed (the img rule).
  const img = tree({}, {quiet: {watching: true, quiet: true, markStands: true, quietMs: 200, boundMs: 5000, waitedMs: 5012, sinceLastChangeMs: 4000, imgs: {inTheDocument: 1, notComplete: ['http://x/a.png'], completeWithNoNaturalSize: []}}});
  assert.equal(voidOf(record(img)), null);
});

test('every visit that is void is named in the facts; the first speaks', () => {
  const one = tree({changesSince: 1, since: [swap], changesAfterReady: 1, lastChangeAfterReadyMs: 2545});
  const v = voidOf(record(tree(), one, one));
  assert.deepEqual(v.voids.map(x => x.visit), ['held', 'reduced']);
  assert.ok(v.sentence.includes('(held visit)'));
});

test('a void makes every clause the reading spoke for unproven and keeps what the reading said; not applicable stays', () => {
  const v = voidOf(record(tree({changesSince: 1, since: [swap], changesAfterReady: 1, lastChangeAfterReadyMs: 2545})));
  const out = applyVoid([{limit: 'a', clause: 'x', result: 'satisfied', reason: 'fine', facts: {n: 1}}, {limit: 'a', clause: 'y', result: 'failed', reason: 'bad'},
    {limit: 'a', clause: 'z', result: 'not-applicable', reason: 'below the breakpoint', basis: {}}, {limit: 'a', clause: 'w', result: 'unproven', reason: 'open'}], v);
  assert.deepEqual(out.map(o => o.result), ['unproven', 'unproven', 'not-applicable', 'unproven']);
  assert.ok(out[0].reason.startsWith('the page changed during the reading (plain visit): element put in (img in span.slot) 2545 ms after the ready mark. No reading is taken again yet, so the clause is unproven. The voided reading said satisfied: fine'));
  assert.ok(out[1].reason.endsWith('The voided reading said failed: bad'));
  assert.deepEqual(out[0].facts, {n: 1, voided: {by: [v.sentence], said: 'satisfied'}});
  assert.equal(out[2].reason, 'below the breakpoint');
  assert.deepEqual(applyVoid([{result: 'satisfied', reason: 'fine'}], null), [{result: 'satisfied', reason: 'fine'}]);
});

test('the line of a view: the mark, the last counted change, what was not counted, how long the page stayed open', () => {
  const twice = tree({mark: [{atMs: 884.2, to: 'up', waits: null}, {atMs: 2600, to: 'down', waits: 'cards'}, {atMs: 4919, to: 'up', waits: null}], changesAfterReady: 17, lastChangeAfterReadyMs: 2550});
  const line = lineOf('IN-2/wide', record(twice, tree(), tree({}, {quiet: null, reading: null, openAfterReadingMs: null})));
  assert.equal(line, 'IN-2/wide | plain: mark up 884, down 2600 (data-heart-waits: "cards"), up 4919; 17 counted change(s) after the mark, the last 2550 ms after it; not counted after the mark: 12 attribute(s), 3 character change(s), 6 hidden text node(s); open 10 ms after the reading'
    + ' | held: mark up 1000; no counted change after the mark; not counted after the mark: 12 attribute(s), 3 character change(s), 6 hidden text node(s); open 10 ms after the reading'
    + ' | reduced: mark up 1000; no counted change after the mark; not counted after the mark: 12 attribute(s), 3 character change(s), 6 hidden text node(s); open unknown after the reading');
  assert.ok(lineOf('X/wide', {load: {}, still: null, reduced: {load: {tree: tree({mark: []})}}}).startsWith('X/wide | plain: not watched | held: not watched | reduced: mark never up;'));
  const restless = tree(); restless.quiet.quiet = false; restless.quiet.boundMs = 5000;
  assert.ok(lineOf('X/wide', record(restless)).includes('plain: quiet not reached in 5000 ms; mark up 1000'));
});

test('the lists at the end of a pass name the views, and nothing is listed for a view that stood still', () => {
  const moved = tree({changesAfterReady: 16, lastChangeAfterReadyMs: 2550, changesSince: 16, since: [swap]});
  const twice = tree({mark: [{atMs: 884, to: 'up', waits: null}, {atMs: 2600, to: 'down', waits: 'cards'}, {atMs: 4919, to: 'up', waits: null}]});
  const slow = tree(); slow.quiet.imgs = {inTheDocument: 2, notComplete: ['http://127.0.0.1:1/never.png'], completeWithNoNaturalSize: ['http://127.0.0.1:1/broken.png']};
  const lists = treeLists([{id: 'IN-1/wide', record: record()}, {id: 'IN-2/wide', record: record(moved)}, {id: 'IN-2/phone', record: record(tree(), twice)}, {id: 'IN-3/phone', record: record(tree(), tree(), slow)}]);
  assert.deepEqual(lists.changedAfterReady, ['IN-2/wide']);
  assert.deepEqual(lists.markNotOnceUp, ['IN-2/phone']);
  assert.deepEqual(lists.voided.map(x => x.id), ['IN-2/wide']);
  assert.ok(lists.voided[0].sentence.startsWith('the page changed during the reading (plain visit)'));
  assert.deepEqual(lists.imgs, [{id: 'IN-3/phone', visit: 'reduced', address: 'http://127.0.0.1:1/never.png', state: 'not loaded when the wait ended'}, {id: 'IN-3/phone', visit: 'reduced', address: 'http://127.0.0.1:1/broken.png', state: 'complete with no natural size'}]);
});

test('a fixture page can name words its own line and lists must hold; a missing one is said', () => {
  const r = record(tree({mark: [{atMs: 884, to: 'up', waits: null}, {atMs: 2600, to: 'down', waits: 'things'}]}));
  assert.deepEqual(unlisted({name: 'p', listed: ['down 2600 (data-heart-waits: "things")', /[1-9]\d* hidden text node\(s\)/]}, r), []);
  const miss = unlisted({name: 'p', listed: ['down 9999', /\b0 attribute\(s\)/]}, r);
  assert.deepEqual(miss.map(m => m.want), ['down 9999', '/\\b0 attribute\\(s\\)/']);
  assert.ok(miss[0].got.startsWith('p | plain: mark up 884, down 2600'));
  assert.deepEqual(unlisted({name: 'p'}, r), []);
});

test("the judge's own measuring span carries the judge's mark, so the watch does not count it", () => {
  const census = readFileSync(new URL('./census.mjs', import.meta.url), 'utf8');
  assert.ok(census.includes("setAttribute('" + OWN_MARK + "'") || census.includes(OWN_MARK + '="figure-probe"'), 'census.mjs marks its figure probe');
});

// ---- The wait on frame.settled (lead, 5 December 2026, 4:38 AM MT) ----
const settled = (over = {}) => ({asked: 1, boundMs: 15000, everyMs: 250, waitedMs: 20, beganAtMs: 1400, endedAtMs: 1420, endedAfterReadyMs: 420, readout: 'frame.settled', version: 2, settled: true, reason: null, markStands: true, ...over});

test('the bound of the wait on frame.settled is provisional and is printed with the word', () => {
  assert.deepEqual([SETTLED_BOUND_MS, SETTLED_EVERY_MS], [15000, 250]);
  assert.equal(settledSays, 'provisional: frame.settled waited for at most 15000 ms, asked every 250 ms');
});

test('a view whose readout does not say frame.settled true inside the bound is unproven, with tissue.reason in the sentence, and listed', () => {
  const never = tree({}, {settled: settled({asked: 61, waitedMs: 15030, settled: false, reason: 'worker-failed'})});
  const rec = record(tree({}, {settled: settled()}), never, tree({}, {settled: settled()}));
  const v = voidOf(rec);
  assert.equal(v.sentence, 'the scene\'s readout did not say frame.settled true inside the 15000 ms the judge waits for it after the ready mark (provisional figure; held visit): its tissue.reason was "worker-failed"');
  const lists = treeLists([{id: 'FI-4/wide', record: rec}]);
  assert.deepEqual(lists.unsettled, [{id: 'FI-4/wide', visit: 'held', reason: 'worker-failed'}]);
  assert.equal(lists.voided[0].id, 'FI-4/wide');
  assert.deepEqual(lists.quietAlone, []);
  // The clauses of the view read unproven, failed ones too, and keep what the reading said.
  const out = applyVoid([{clause: 'a', result: 'failed', reason: 'r'}, {clause: 'b', result: 'not-applicable', reason: 'n'}], v);
  assert.deepEqual(out.map(o => o.result), ['unproven', 'not-applicable']);
  assert.ok(out[0].reason.startsWith(v.sentence) && out[0].reason.endsWith('The voided reading said failed: r'));
  // A reason of null is said as null: the layers drew and something else is owed.
  assert.ok(voidOf(record(tree({}, {settled: settled({settled: false, reason: null})}))).sentence.endsWith('its tissue.reason was null'));
  // A settled readout voids nothing, however long it took.
  assert.equal(voidOf(record(tree({}, {settled: settled({asked: 20, waitedMs: 4800})}))), null);
});

test('a page with no readout, or a readout of version 1, is not refused: it says so and has the quiet alone; a readout that threw is unstated', () => {
  const none = tree({}, {settled: settled({readout: 'no readout', version: null, settled: null, asked: 0})}), one = tree({}, {settled: settled({readout: 'no frame.settled', version: 1, settled: null})});
  const threw = tree({}, {settled: settled({readout: 'the readout threw', version: null, settled: null, error: 'TypeError: x'})});
  assert.equal(voidOf(record(none, one, threw)), null);
  // A readout that threw had the quiet alone until 11:05 AM MT ("the quiet alone is for no readout at all and for version 1 ... and nothing else"): it is unstated now.
  assert.equal(unstatedOf(record(none, one, threw))?.sentence, 'the readout\'s word is unstated (reduced visit): the readout threw (TypeError: x)'); assert.equal(unstatedOf(record(none, one, none)), null);
  const line = lineOf('FX/wide', record(none, one, threw));
  assert.ok(line.includes('open 10 ms after the reading; frame.settled: no readout, the quiet alone |'), line);
  assert.ok(line.includes('frame.settled: the readout (version 1) has no such key, the quiet alone |'), line);
  assert.ok(line.endsWith('frame.settled: unstated (the readout threw (TypeError: x))'), line);
  assert.deepEqual(treeLists([{id: 'TH/wide', record: record(threw, threw, threw)}]).quietAlone, []);
  assert.deepEqual(treeLists([{id: 'FX/wide', record: record(none, one, threw)}, {id: 'OK/wide', record: record(tree({}, {settled: settled()}), tree({}, {settled: settled()}), tree({}, {settled: settled()}))}]).quietAlone, ['FX/wide']);
});

test('the line of a view says how long the wait on frame.settled took, or that it ran out', () => {
  const line = lineOf('FI-4/wide', record(tree({}, {settled: settled({asked: 13, waitedMs: 3120.4, endedAfterReadyMs: 3620})}), tree({}, {settled: settled()}), tree({}, {settled: settled({asked: 61, waitedMs: 15030, settled: false, reason: 'loading'})})));
  assert.ok(line.includes('frame.settled: true after 3120 ms of waiting, 3620 ms after the mark (asked 13 time(s)) |'), line);
  assert.ok(line.includes('frame.settled: true after 20 ms of waiting, 420 ms after the mark (asked 1 time(s)) |'), line);
  assert.ok(line.endsWith('frame.settled: not true in 15000 ms (asked 61 time(s); tissue.reason "loading")'), line);
  // A visit recorded before this wait existed says nothing of it.
  assert.equal(lineOf('X', record()).includes('frame.settled'), false);
});

// ---- frame.atRest beside frame.settled, as read at the reading (lead, 5 December 2026, 6:04 AM MT) ----
// "Print frame.atRest beside it in the view's line, as read at the reading; it decides nothing; I rule if any view reads
// settled true and atRest false."
const atReading = (over = {}) => settled({asked: 1, waitedMs: 19, beganAtMs: 1700, endedAtMs: 1719, endedAfterReadyMs: 719, boundMs: 0, atRest: true, ...over});

test('the line of a view says frame.settled and frame.atRest as the readout gave them when the reading began', () => {
  const both = tree({}, {settled: settled({atRest: false}), atReading: atReading()}), moving = tree({}, {settled: settled(), atReading: atReading({atRest: false})});
  const none = tree({}, {settled: settled(), atReading: atReading({atRest: null})});
  const line = lineOf('FI-4/wide', record(both, moving, none));
  assert.ok(line.includes('(asked 1 time(s)); at the reading: frame.settled true, frame.atRest true |'), line);
  assert.ok(line.includes('(asked 1 time(s)); at the reading: frame.settled true, frame.atRest false |'), line);
  assert.ok(line.endsWith('(asked 1 time(s)); at the reading: frame.settled true, frame.atRest not given'), line);
  // What the wait's last asking had of frame.atRest is not what is printed: the asking at the reading is.
  assert.equal(line.split('frame.atRest false').length - 1, 1);
  // A page read with the quiet alone was not asked again, and says nothing of it; nor does a visit recorded before this.
  const alone = tree({}, {settled: settled({readout: 'no readout', version: null, settled: null, asked: 0}), atReading: null});
  assert.equal(lineOf('X', record(alone, tree({}, {settled: settled()}), tree())).includes('at the reading'), false);
  // An asking that threw, or found the readout gone, says so.
  assert.ok(lineOf('X', record(tree({}, {settled: settled(), atReading: atReading({readout: 'the readout threw', settled: null, atRest: null, error: 'TypeError: x'})}))).includes('at the reading: the readout threw (TypeError: x) |'));
  assert.ok(lineOf('X', record(tree({}, {settled: settled(), atReading: atReading({readout: 'no readout', settled: null, atRest: null})}))).includes('at the reading: no readout |'));
});

// Superseded for every record the judge now makes (lead, 5 December 2026, 9:51 AM MT): the rest reader's look decides, and a view
// that reads frame.atRest false there is void (rest-judge.test.mjs). What is held here is a record made before the reader, with
// no `rest` in it. Until 11:17 AM MT it was read as it was, and not voided; since then ("the record with no rest key too") it
// is void for holding no look of the reader, and its lists read as they did.
test('a record made before the rest reader is void for holding no look of it; a view that reads settled true and atRest false is listed as it was', () => {
  const moving = tree({}, {settled: settled(), atReading: atReading({atRest: false}), rest: undefined}), still = tree({}, {settled: settled(), atReading: atReading(), rest: undefined});
  const rec = record(still, moving, still), lists = treeLists([{id: 'FI-4/wide', record: rec}, {id: 'IN-1/wide', record: record(still, still, still)}]);
  assert.equal(voidOf(rec)?.sentence, 'the record holds no look of the rest reader (plain visit): whether the page was at rest when the reading began and when it ended is not known');
  assert.deepEqual(lists.settledNotAtRest, [{id: 'FI-4/wide', visit: 'held'}]);
  assert.deepEqual(lists.voided.map(x => x.id), ['FI-4/wide', 'IN-1/wide']);
  assert.deepEqual(lists.noLookAfter.map(x => [x.id, x.visit, x.holds]).slice(0, 3), [['FI-4/wide', 'plain', 'no look'], ['FI-4/wide', 'held', 'no look'], ['FI-4/wide', 'reduced', 'no look']]);
  assert.deepEqual(lists.notSettledAtReading, []);
  // frame.atRest not given (version 1 has no such key) is not "false".
  assert.deepEqual(treeLists([{id: 'A', record: record(tree({}, {settled: settled(), atReading: atReading({atRest: null}), rest: undefined}))}]).settledNotAtRest, []);
});

test('a record made before the rest reader: a readout that said frame.settled true in the wait and not at the reading is listed, with its word, and the record is void for holding no look', () => {
  const fell = tree({}, {settled: settled(), atReading: atReading({settled: false, atRest: false, reason: 'loading'}), rest: undefined});
  const rec = record(fell), lists = treeLists([{id: 'TW-1/wide', record: rec}]);
  assert.ok(lineOf('TW-1/wide', rec).includes('at the reading: frame.settled false (tissue.reason "loading"), frame.atRest false |'));
  assert.deepEqual(lists.notSettledAtReading, [{id: 'TW-1/wide', visit: 'plain', reason: 'loading'}]);
  assert.deepEqual(lists.settledNotAtRest, []);
  assert.equal(voidOf(rec)?.voids.filter(x => x.visit === 'plain').length, 1); // the wait said true, so no sentence of the wait's: only the one for no look (until 11:17 AM MT: nothing void)
  assert.equal(voidOf(rec)?.sentence, 'the record holds no look of the rest reader (plain visit): whether the page was at rest when the reading began and when it ended is not known');
});

// ---- animations with an end, in the quiet before a reading (lead, 5 December 2026, 6:34 AM MT) ----
// "The product pass is not made on a judge that can begin a reading while an animation that started after the rest wait still
// runs... A bound that runs out voids the view and prints the count and the names of what ran... The bound is not lengthened
// and no animation is excepted without my word."
const quietWith = animations => ({watching: true, quiet: true, markStands: true, quietMs: 200, boundMs: 5000, waitedMs: 5004, sinceLastChangeMs: 4100, imgs: {inTheDocument: 0, notComplete: [], completeWithNoNaturalSize: []}, animations});
const ran = (n, names) => ({withAnEnd: {waitedFor: n, names, stillRunning: 0, stillRunningNames: []}});
const runsOn = (n, names) => ({withAnEnd: {waitedFor: n, names, stillRunning: n, stillRunningNames: names}});

test('an animation with an end still running when the quiet\'s bound runs out voids the reading, with the count and the names', () => {
  const flight = tree({}, {quiet: quietWith(runsOn(2, ['case-flight on img', 'fade on canvas#priorbeat-heart']))});
  const v = voidOf(record(tree(), tree(), flight));
  assert.equal(v.sentence, '2 animation(s) with an end still ran when the 5000 ms the judge waits before a reading ran out (provisional figure; reduced visit): case-flight on img, fade on canvas#priorbeat-heart');
  assert.deepEqual(v.voids.map(x => x.visit), ['reduced']);
  // The view is listed among the voided, and in a list of its own with the names.
  const lists = treeLists([{id: 'IN-2/wide', record: record(tree(), tree(), flight)}, {id: 'IN-1/wide', record: record()}]);
  assert.deepEqual(lists.voided.map(x => x.id), ['IN-2/wide']);
  assert.deepEqual(lists.animationsOutlastedTheQuiet, [{id: 'IN-2/wide', visit: 'reduced', count: 2, names: ['case-flight on img', 'fade on canvas#priorbeat-heart']}]);
  // It voids with no watch on the tree too: the animations are asked of the page itself.
  const unwatched = tree({}, {quiet: {...quietWith(runsOn(1, ['x on p'])), watching: false}});
  assert.ok(voidOf(record(unwatched)).sentence.startsWith('1 animation(s) with an end still ran when the 5000 ms'));
  // Both grounds are said where both hold: the tree not quiet, and an animation still running.
  const both = tree({}, {quiet: {...quietWith(runsOn(1, ['x on p'])), quiet: false, sinceLastChangeMs: 31}});
  assert.deepEqual(voidOf(record(both)).voids.map(x => x.sentence.slice(0, 22)), ['the page was not quiet', '1 animation(s) with an']);
});

test('an animation that had ended and was not heard of when the quiet\'s bound ran out voids the reading, with the count and the names', () => {
  const untold = (n, names, of = ran(n, names)) => ({withAnEnd: {...of.withAnEnd, endedUntold: {count: n, names}}});
  const v = voidOf(record(tree(), tree({}, {quiet: quietWith(untold(2, ['fx-silent on p', 'fade on canvas#priorbeat-heart']))})));
  assert.equal(v.sentence, '2 animation(s) with an end had ended, and no finish or cancel of theirs had been heard, when the 5000 ms the judge waits before a reading ran out (provisional figure; held visit): fx-silent on p, fade on canvas#priorbeat-heart');
  assert.deepEqual(treeLists([{id: 'IN-2/wide', record: record(tree(), tree({}, {quiet: quietWith(untold(1, ['x on p']))}))}]).voided.map(x => x.id), ['IN-2/wide']);
  // Heard of inside the bound: nothing. And both grounds are said where one still ran and another had ended unheard.
  assert.equal(voidOf(record(tree({}, {quiet: quietWith(untold(0, [], ran(1, ['x on p'])))}))), null);
  const both = {withAnEnd: {...runsOn(1, ['y on p']).withAnEnd, endedUntold: {count: 1, names: ['x on p']}}};
  assert.deepEqual(voidOf(record(tree({}, {quiet: quietWith(both)}))).voids.map(x => x.sentence.slice(0, 40)), ['1 animation(s) with an end still ran whe', '1 animation(s) with an end had ended, an']);
});

test('an animation that ended inside the bound voids nothing; the line says what the quiet waited for', () => {
  const waited = tree({}, {quiet: quietWith(ran(1, ['fx-late on p']))});
  assert.equal(voidOf(record(waited)), null);
  const lists = treeLists([{id: 'IN-2/wide', record: record(waited)}]);
  assert.deepEqual([lists.voided, lists.animationsOutlastedTheQuiet], [[], []]);
  const line = lineOf('IN-2/wide', record(waited, tree({}, {quiet: quietWith(runsOn(1, ['fx-too-long on p']))}), tree({}, {quiet: quietWith(ran(0, []))})));
  assert.ok(line.includes('plain: the quiet waited for 1 animation(s) with an end (fx-late on p); mark up 1000'), line);
  assert.ok(line.includes('held: 1 animation(s) with an end still ran at the quiet\'s bound of 5000 ms (fx-too-long on p); mark up 1000'), line);
  assert.ok(line.includes('reduced: mark up 1000'), line);
  // A record made before this was asked (no animations in its quiet) reads as it did.
  assert.equal(voidOf(record()), null); assert.ok(lineOf('IN-1/wide', record()).includes('plain: mark up 1000'));
});

test('the quiet asks the page for its animations with an end, and the README names what it cannot see', () => {
  const src = readFileSync(new URL('./tree.mjs', import.meta.url), 'utf8'), settleText = src.slice(src.indexOf('export function settle('), src.indexOf('export function levelSeen('));
  assert.ok(settleText.includes('document.getAnimations()') && settleText.includes('endTime'), 'the quiet looks at the running animations and their end');
  const readme = readFileSync(new URL('./README.md', import.meta.url), 'utf8');
  assert.ok(readme.includes('Motion a script draws frame by frame is not seen by this wait.'));
});
