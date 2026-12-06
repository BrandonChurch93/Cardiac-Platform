// The reading "sharp" (sharp.mjs): performance/retain-text-sharpness-under-load. What is held here with no browser: the
// pairing of two reads of the text and its tie rule, the comparison, the rungs, the two visits against a played page, the
// verdict's words. The pages of fixtures/sharp.mjs are judged in a real browser at the end, asked for as every live test is
// (LAYOUTCHECK_LIVE_FIXTURES=1), one browser, one page after another.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readdirSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {quoteFinder} from './basis.mjs';
import {root} from './bind.mjs';
import {ACTS} from './acts.mjs';
import {fixtureDir} from './fixtures/index.mjs';
import {sharpFixtures} from './fixtures/sharp.mjs';
import {fixtureTuple} from './inventory.mjs';
import {opened} from './reading-kit.mjs';
import {serve} from './serve.mjs';
import {readingVoid} from './tree.mjs';
import {browserPath, launch} from './visit.mjs';
import {SHARP, PROPS, basisOf, compareReads, countDrawnIn, freeVisit, heldVisit, ioOf, itemsOf, judge, pairWords, placeOf, reading, recordOf, rungsBelow, standsOn, takeAwayIn, verdictOf, visitWithin} from './sharp.mjs';

const configText = readFileSync(join(root, 'config/showcase.json'), 'utf8'), config = JSON.parse(configText), B = basisOf(config);
const props = {fontSize: '20px', fontWeight: '500', fontFamily: 'system-ui', fontStyle: 'normal', letterSpacing: 'normal', lineHeight: '26px', textTransform: 'none', color: 'rgb(243, 240, 233)',
  opacity: '1', visibility: 'visible', textShadow: 'none', transforms: 'none | none', filters: 'none | none', opacities: '1 | 1'};
let top = 0; const it = (text, over = {}) => ({order: top++, text, in: 'p.line', rect: [10, 10 + 30 * top, 100, 26], props: {...props, ...(over.props ?? {})}, ...(over.rect ? {rect: over.rect} : {})});
const list = (...words) => words.map(w => typeof w === 'string' ? it(w) : w), same = l => l.map(x => ({...x, props: {...x.props}}));

// THE PAIRING (ACTS.md, ruling 57).
test('sharp, the pairing: partners are the longest run of equal words in the census\'s own order, and a node put in before every other moves no other partner', () => {
  assert.deepEqual(pairWords(['a', 'b', 'c'], ['a', 'b', 'c']), [[0, 0], [1, 1], [2, 2]]);
  assert.deepEqual(pairWords(['a', 'b', 'c'], ['new', 'a', 'b', 'c']), [[0, 1], [1, 2], [2, 3]]);
  assert.deepEqual(pairWords(['a', 'b', 'c'], ['a', 'c']), [[0, 0], [2, 1]]);
  assert.deepEqual(pairWords(['a', '12', 'c'], ['a', '13', 'c']), [[0, 0], [2, 2]]);
  assert.deepEqual(pairWords([], ['a']), []);
});
test('sharp, the pairing: the tie rule is written and the same two lists always give the same partners', () => {
  // Two longest pairings stand here (a with a, or b with b). The rule: two heads of the same words are partners; otherwise the head
  // of the first list is passed where the longest pairing of what follows loses nothing by it, and the head of the second where it would.
  assert.deepEqual(pairWords(['a', 'b'], ['b', 'a']), [[1, 0]]);
  assert.deepEqual(pairWords(['b', 'a'], ['a', 'b']), [[1, 0]]);
  assert.deepEqual(pairWords(['x', 'x', 'y'], ['x', 'y', 'x']), [[0, 0], [2, 1]]);
  for (let k = 0; k < 3; k++) assert.deepEqual(pairWords(['a', 'b', 'a', 'c', 'a'], ['a', 'a', 'b', 'c']), pairWords(['a', 'b', 'a', 'c', 'a'], ['a', 'a', 'b', 'c']));
  assert.match(SHARP.tieRule, /Two heads of the same words are partners/);
});

// THE COMPARISON (ACTS.md, ruling 57): the lead's six, each with its twin.
test('sharp, the comparison: a node put in before every other on the held page\'s second read moves no partner, and nothing fails', () => {
  const held = list('Heart rate', '72', 'Rhythm'), again = [it('Loaded'), ...same(held)], free = same(held), c = compareReads({held, again, free});
  assert.equal(c.still, 3); assert.equal(c.compared, 3); assert.deepEqual(c.faults, []); assert.deepEqual(c.come.length, 1); assert.deepEqual(c.gone, []);
});
test('sharp, the comparison: a counter whose words change on the held page is listed as moving and not failed; the same change where the held page stands still fails', () => {
  const held = list('Heart rate', '12:00:01', 'Rhythm'), again = same(held), free = same(held); again[1] = it('12:00:02'); free[1] = it('12:00:07');
  const c = compareReads({held, again, free});
  assert.deepEqual(c.faults, []); assert.equal(c.still, 2); assert.equal(c.compared, 2); assert.equal(c.gone.length, 1); assert.equal(c.come.length, 1); assert.equal(c.freeMoving.length, 1);
  const twin = compareReads({held, again: same(held), free}); // the held page stands still: the clock's words changed with the step
  assert.deepEqual(twin.faults.map(f => f.kind), ['words', 'added']);
});
test('sharp, the comparison: a word changed by the step fails and names the item; the same words pass', () => {
  const held = list('Heart rate', '72', 'Rhythm'), free = same(held); free[2] = {...free[2], text: 'Rhythn'};
  const c = compareReads({held, again: same(held), free});
  assert.equal(c.faults[0].kind, 'words'); assert.match(c.faults[0].item, /"Rhythm" in p\.line/);
  assert.deepEqual(compareReads({held, again: same(held), free: same(held)}).faults, []);
});
test('sharp, the comparison: an item added by the step where the held page stands still fails; the same item where the held page moves is listed', () => {
  const held = list('Heart rate', '72', 'Rhythm'), free = [...same(held).slice(0, 2), it('Low quality'), ...same(held).slice(2)];
  const c = compareReads({held, again: same(held), free});
  assert.deepEqual(c.faults.map(f => f.kind), ['added']); assert.match(c.faults[0].item, /"Low quality"/);
  const again = [...same(held).slice(0, 2), it('Tip of the day'), ...same(held).slice(2)], twin = compareReads({held, again, free});
  assert.deepEqual(twin.faults, []); assert.equal(twin.freeMoving.length, 1);
});
test('sharp, the comparison: a property changed by the step fails with both values; a property that moves on the held page is listed and not compared', () => {
  const held = list('Heart rate', '72', 'Rhythm'), free = same(held); free[1].props.fontSize = '19px';
  const c = compareReads({held, again: same(held), free});
  assert.deepEqual(c.faults, [{kind: 'property', item: '"72" in p.line', property: 'fontSize', held: '20px', free: '19px'}]);
  const again = same(held); again[1].props.fontSize = '21px';
  const twin = compareReads({held, again, free});
  assert.deepEqual(twin.faults, []); assert.deepEqual(twin.movingProps, [{item: '"72" in p.line', property: 'fontSize', first: '20px', second: '21px'}]);
  // every property of the list is compared, and the ancestors' strings with them
  for (const p of PROPS.filter(p => p !== 'box')) { const f = same(held); f[0].props[p] = 'other'; assert.equal(compareReads({held, again: same(held), free: f}).faults[0]?.property, p, p); }
});
test('sharp, the comparison: the box is compared exactly, as the census rounds it; a box that moves on the held page is listed', () => {
  const held = list('Heart rate', '72'), free = same(held); free[0] = {...free[0], rect: [10, 40.001, 100, 26]};
  const c = compareReads({held, again: same(held), free});
  assert.equal(c.faults[0].kind, 'box'); assert.equal(c.faults[0].free, '10,40.001,100,26');
  const again = same(held); again[0] = {...again[0], rect: [10, 41, 100, 26]};
  assert.deepEqual(compareReads({held, again, free}).faults, []);
});
test('sharp, the comparison: properties not read for an item are counted, never taken as the same', () => {
  const held = list('Heart rate'), free = same(held); free[0].props = null;
  assert.equal(compareReads({held, again: same(held), free}).unread, 1);
});
test('sharp, the items of a read: the census\'s painted text items in its own order, each with the strings read beside it in the same call', () => {
  const read = {census: {runs: [{order: 7, text: 'b', rect: [1, 2, 3, 4], parentDesc: 'p'}, {order: 2, text: 'a', rect: [1, 2, 3, 4], parentDesc: 'h1'}], clippedToNothing: [{}], outOfView: [{}, {}]}, extra: {inked: 6, styles: [props], of: {2: 0, 7: 0}}};
  const got = itemsOf(read);
  assert.deepEqual(got.items.map(x => x.text), ['a', 'b']); assert.equal(got.items[0].props.fontSize, '20px');
  assert.deepEqual(got.notCompared, {clippedToNothing: 1, outOfView: 2, notRendered: 1});
});

// THE RUNGS (ACTS.md, ruling 55).
test('sharp, the rungs: a rung is reached where each side of the buffer is within 1 px of its box times the rung', () => {
  const box = [986.667, 605.333];
  assert.equal(standsOn({buffer: [740, 454], box}, 0.75), true); assert.equal(standsOn({buffer: [740, 456], box}, 0.75), false);
  const held = {buffer: [986, 605], box};
  assert.deepEqual(rungsBelow(held, B.pixelRatios), [0.75, 0.5]);
  assert.deepEqual(placeOf({buffer: [986, 605], box}, held, B.pixelRatios), {at: 'top'});
  assert.deepEqual(placeOf({buffer: [493, 302], box}, held, B.pixelRatios), {at: 'rung', rung: 0.5});
  assert.deepEqual(placeOf({buffer: [592, 363], box}, held, B.pixelRatios), {at: 'lower, on no rung'});
  assert.deepEqual(placeOf({buffer: [1480, 908], box}, held, B.pixelRatios), {at: 'higher'});
});
test('sharp, the figures: the wait after a step is twice the basis\'s figure, worked from the basis\'s numbers; the whole bound and the interval are the ones acts already has', () => {
  const f = config.perf.fallback;
  assert.equal(B.afterStepMs, 2 * f.confirmWindows * config.perf.probeFrames / config.perf.minFps * 1000);
  const other = structuredClone(config); other.perf.probeFrames *= 2; assert.equal(basisOf(other).afterStepMs, 2 * B.afterStepMs);
  assert.equal(SHARP.everyMs, ACTS.settle.everyMs); assert.equal(SHARP.reading, ACTS.reading); assert.equal(B.lowest, Math.min(...f.pixelRatios));
});

// THE TWO VISITS AGAINST A PLAYED PAGE (ACTS.md, rulings 53, 56 and 58). The page is played by a clock of the test's own.
const box = [1000, 600];
// The played page draws a picture every 40 ms unless told otherwise (pictures: the pictures drawn by t ms), and the count of them
// is played as the reading asks for it: begun, read, taken away (counter false: the page gives no way to count; a counter that
// is a function is asked at each count and may throw). calls keeps the order of the reads and of what was asked of the count.
function played({at = () => 1, named = false, host = true, inHost = 1, onPage = inHost, canvas = true, readMs = 0, pictures = t => Math.floor(t / 40), counter = true, readThrows = null}) {
  let now = 500; const reads = [], calls = [], io = {
    look: async () => ({now, origin: 1700000000000, address: '/x' + (named ? '?tier=balanced' : ''), named, host, inHost, onPage, canvas: canvas === true || (typeof canvas === 'function' && canvas(now - 500)) ? {buffer: box.map(v => Math.floor(v * at(now - 500))), box} : null}),
    sleep: async ms => { now += ms; }, read: async suffix => { calls.push('read ' + suffix); if (suffix === readThrows) throw Error('the page did not answer'); reads.push([suffix, now - 500]); now += readMs; }};
  if (counter) io.drawn = {begin: async () => { calls.push('begin'); return {from: pictures(now - 500), on: true, n: 0}; },
    count: async h => { calls.push('count'); if (typeof counter === 'function') counter(); if (h.on) h.n = pictures(now - 500) - h.from; return h.n; },
    end: async h => { calls.push('end'); if (h.on) h.n = pictures(now - 500) - h.from; h.on = false; return h.n; }};
  return {io, reads, calls, now: () => now - 500};
}
test('sharp, the free visit: every step inside the waits is seen, the looking ends at the lowest pixel ratio of the basis, and the text is read once, there', async () => {
  const p = played({at: t => t < 6000 ? 1 : t < 13000 ? 0.75 : 0.5}), v = await freeVisit(p.io, SHARP, B);
  assert.equal(v.end, 'the lowest pixel ratio of the basis'); assert.deepEqual(v.drops.map(d => [d.ms, d.to]), [[6000, [750, 450]], [13000, [500, 300]]]);
  assert.equal(v.E, 13000); assert.deepEqual(p.reads, [['free', 13000]]); assert.equal(v.readAgain, false); assert.deepEqual(v.readAt, {buffer: [500, 300], box});
});
test('sharp, the free visit: with no step it waits the first bound out from its first look, reads once, and says the wait ran out', async () => {
  const p = played({}), v = await freeVisit(p.io, SHARP, B);
  assert.equal(v.end, 'a wait ran out'); assert.equal(v.E, SHARP.firstStepMs); assert.deepEqual(v.drops, []); assert.deepEqual(v.waits, [{kind: 'to the first step', ms: SHARP.firstStepMs, ranOut: true}]); assert.deepEqual(p.reads, [['free', SHARP.firstStepMs]]);
});
test('sharp, the free visit: after a step seen the wait for the next is the basis\'s, and a rung that comes later is not seen', async () => {
  const p = played({at: t => t < 3000 ? 1 : t < 3000 + B.afterStepMs + 500 ? 0.75 : 0.5}), v = await freeVisit(p.io, SHARP, B);
  assert.equal(v.end, 'a wait ran out'); assert.equal(v.drops.length, 1); assert.equal(v.E, 3000 + B.afterStepMs); assert.deepEqual(v.waits.map(w => [w.kind, w.ranOut]), [['to the first step', false], ['after a step seen', true]]);
});
test('sharp, the free visit: a ratio that moves during the read is read once again, and said; one that moves during both is said too', async () => {
  const p = played({at: t => t < 950 ? 1 : 0.5}); // the step falls between the last look and the look after the read
  const slow = {...p.io, read: async s => { await p.io.read(s); await p.io.sleep(60); }}, v = await freeVisit(slow, {...SHARP, firstStepMs: 900}, B);
  assert.equal(v.readAgain, true); assert.equal(v.movedTwice, false); assert.deepEqual(p.reads.map(r => r[0]), ['free', 'free-again']); assert.deepEqual(v.readAt.buffer, [500, 300]);
  const q = played({at: t => 1 - Math.floor(t / 50) * 0.01}), never = {...q.io, read: async s => { await q.io.read(s); await q.io.sleep(60); }}, w = await freeVisit(never, {...SHARP, firstStepMs: 300}, {...B, afterStepMs: 0});
  assert.equal(w.readAgain, true); assert.equal(w.movedTwice, true);
});
test('sharp, the free visit: no canvas in the scene\'s host ends at the first look with nothing waited; a canvas with no buffer or no box is looked for, for the first bound', async () => {
  const none = played({inHost: 0}), v = await freeVisit(none.io, SHARP, B);
  assert.equal(v.end, 'no canvas'); assert.equal(none.now(), 0); assert.deepEqual(none.reads, []);
  const blank = played({canvas: false}), w = await freeVisit(blank.io, SHARP, B);
  assert.equal(w.end, 'no buffer or box'); assert.equal(blank.now(), SHARP.firstStepMs); assert.deepEqual(blank.reads, []);
  const late = played({canvas: t => t >= 700, at: t => t < 2000 ? 1 : 0.5}), x = await freeVisit(late.io, SHARP, B);
  assert.equal(x.firstCanvasMs - x.firstLookMs, 700); assert.equal(x.E, 1300); // the waits count from the look that found the buffer and the box
});
test('sharp, the free visit: an address that names the level is no free visit, and nothing is waited or read', async () => {
  const p = played({named: true}), v = await freeVisit(p.io, SHARP, B);
  assert.equal(v.end, 'the level is named'); assert.equal(p.now(), 0); assert.deepEqual(p.reads, []);
});
test('sharp, the held visit: it reads at the free visit\'s ms after its own first look and once more 1,000 ms later, and its ratio must stand at every look', async () => {
  const p = played({named: true}), v = await heldVisit(p.io, SHARP, 13000);
  assert.deepEqual(p.reads, [['held', 13000], ['held-again', 13000 + SHARP.heldAgainMs]]); assert.equal(v.moved, null); assert.equal(v.end, 'read'); assert.deepEqual(v.top, {buffer: [1000, 600], box});
  const q = played({named: true, at: t => t < 4000 ? 1 : 0.75}), w = await heldVisit(q.io, SHARP, 13000);
  assert.equal(w.moved.ms, 4000); assert.deepEqual(w.moved.buffer, [750, 450]);
});
test('sharp, the held visit: where the free visit showed no step against its first look, its waits are skipped; an address that does not name the level is no held visit', async () => {
  const p = played({named: true}), v = await heldVisit(p.io, SHARP, 20000, () => false);
  assert.equal(v.end, 'not read'); assert.equal(p.now(), 0); assert.deepEqual(p.reads, []); assert.deepEqual(v.top.buffer, [1000, 600]);
  const q = played({}), w = await heldVisit(q.io, SHARP, 100);
  assert.equal(w.end, 'the level is not named'); assert.deepEqual(q.reads, []);
});
// THE PICTURES COUNTED ON THE HELD LOAD (ACTS.md, rulings 53 and 57).
test('sharp, the held visit: the pictures are counted by one listener begun on the held load, read after the first read and before the second, and taken away after the second read', async () => {
  const p = played({named: true}), v = await heldVisit(p.io, SHARP, 13000);
  assert.deepEqual(p.calls, ['begin', 'read held', 'count', 'count', 'read held-again', 'end']);
  assert.deepEqual(v.drawn, {afterFirstRead: 325, beforeSecondRead: 350, between: 25, atTakingAway: 350, takenAway: true});
  const none = played({named: true, pictures: () => 1}), w = await heldVisit(none.io, SHARP, 13000); // one picture at the page's start and no other
  assert.deepEqual(w.drawn, {afterFirstRead: 0, beforeSecondRead: 0, between: 0, atTakingAway: 0, takenAway: true}); assert.equal(none.calls.at(-1), 'end');
});
test('sharp, the held visit: a count that is not kept is null and never 0; a visit that reads nothing begins no count; a visit that breaks off takes its listener away', async () => {
  const bare = played({named: true, counter: false}), v = await heldVisit(bare.io, SHARP, 13000);
  assert.equal(v.drawn, null); assert.equal(v.end, 'read'); assert.deepEqual(bare.calls, ['read held', 'read held-again']);
  const mute = played({named: true, counter: () => { throw Error('the page did not answer'); }}), w = await heldVisit(mute.io, SHARP, 13000);
  assert.deepEqual({after: w.drawn.afterFirstRead, before: w.drawn.beforeSecondRead, between: w.drawn.between, takenAway: w.drawn.takenAway}, {after: null, before: null, between: null, takenAway: true}); assert.equal(mute.calls.at(-1), 'end');
  const unread = played({named: true}), x = await heldVisit(unread.io, SHARP, 20000, () => false);
  assert.equal(x.end, 'not read'); assert.deepEqual(unread.calls, []); assert.equal(x.drawn, undefined);
  const free = played({}), y = await heldVisit(free.io, SHARP, 100); assert.equal(y.end, 'the level is not named'); assert.deepEqual(free.calls, []);
  const broken = played({named: true, readThrows: 'held-again'}); await assert.rejects(heldVisit(broken.io, SHARP, 13000), /did not answer/);
  assert.deepEqual(broken.calls, ['begin', 'read held', 'count', 'count', 'read held-again', 'end']);
});
// The two functions the page is given, against a stand-in for the document: an event target of the test's own, handed in under
// the name document. The listener only counts; taken away, it counts no more, and one left in place goes on counting.
test('sharp, the count: the one listener only counts the events of the name it is given, puts no name on the page, and counts nothing once it is taken away', () => {
  const doc = new EventTarget(), within = fn => new Function('document', 'return (' + fn + ')')(doc), begin = within(countDrawnIn), end = within(takeAwayIn);
  const send = (name, times = 1) => { for (let k = 0; k < times; k++) doc.dispatchEvent(new Event(name)); };
  const before = Object.getOwnPropertyNames(globalThis).length, h = begin('priorbeat:drawn'), left = begin('priorbeat:drawn');
  assert.deepEqual(Object.keys(h).sort(), ['event', 'heard', 'n']); assert.equal(h.n, 0);
  send('priorbeat:drawn', 3); send('priorbeat:step', 5); assert.equal(h.n, 3);
  assert.equal(end(h), 3); send('priorbeat:drawn', 4);
  assert.equal(h.n, 3, 'taken away, the listener counts no more'); assert.equal(left.n, 7, 'a listener left in place goes on counting');
  assert.equal(end(left), 7); assert.equal(Object.getOwnPropertyNames(globalThis).length, before, 'no name was put on the global object');
  for (const fn of [countDrawnIn, takeAwayIn]) assert.ok(!/window|globalThis|dataset|setAttribute|append|innerHTML|textContent|style|dispatch/.test(String(fn)), 'the function writes into the page: ' + fn);
});

// THE VERDICT (ACTS.md, rulings 53 to 59).
const censusOf = items => ({runs: items.map(x => ({order: x.order, text: x.text, rect: x.rect, parentDesc: x.in})), clippedToNothing: [], outOfView: []});
const readOf = items => ({census: censusOf(items), extra: {inked: items.length, styles: items.map(x => x.props), of: Object.fromEntries(items.map((x, i) => [x.order, i]))}});
async function passOf({page = {at: t => t < 6000 ? 1 : t < 13000 ? 0.75 : 0.5}, heldPage = {named: true}, texts = {}} = {}) {
  const f = played(page), free = await freeVisit(f.io, SHARP, B), rec = {schema: 'cardiac-layout-sharp/1', jobs: null, pagesOpen: 1, used: {...SHARP, basis: B}, free, held: null};
  if (free.end === 'the lowest pixel ratio of the basis' || free.end === 'a wait ran out') { const h = played(heldPage); rec.held = await heldVisit(h.io, SHARP, free.E, t => placeOf(free.readAt, t, B.pixelRatios).at === 'rung'); }
  const base = list('Heart rate', '72', 'Rhythm'), reads = {held: readOf(texts.held ?? base), again: readOf(texts.again ?? same(base)), free: readOf(texts.free ?? same(base))};
  return {rec, reads, v: verdictOf(rec, reads, config)};
}
test('sharp, the verdict: a step seen and the text the same is satisfied, and the reason prints the rungs, the ratio the text was read at, the ms to each step, the counts, the jobs word, both moments and every figure as provisional', async () => {
  const {v} = await passOf();
  assert.equal(v.result, 'satisfied', v.reason);
  for (const words of ['2 of 2 rungs seen from outside; 3 reflection rungs not seen from outside', 'read at ratio 0.5', '6000 ms', '13000 ms', '3 still text items compared', 'The jobs figure is not handed to a reading',
    'began to load at', 'provisional until the look sample', 'ACTS.md, ruling 58', 'text the scene itself paints inside its canvas is not read', 'a second load in the page of the first', 'the rungs passed on the way are seen as ratios and not as text',
    'no allowance', '20000 ms', '12000 ms', '100 ms', '1000 ms', '180000 ms']) assert.ok(v.reason.includes(words), words + ' | ' + v.reason);
  assert.equal(v.basis, 'config');
});
test('sharp, the verdict: one rung seen and the next not reached inside the wait is a pass of the rung seen, printed as 1 of 2, never as a pass of both', async () => {
  const {v} = await passOf({page: {at: t => t < 3000 ? 1 : 0.75}});
  assert.equal(v.result, 'satisfied', v.reason); assert.ok(v.reason.includes('1 of 2 rungs seen from outside'), v.reason); assert.ok(v.reason.includes('read at ratio 0.75'), v.reason);
});
test('sharp, the verdict: a difference fails with the item and both values; the same pages with the text the same pass', async () => {
  const base = list('Heart rate', '72', 'Rhythm'), free = same(base); free[1].props.fontSize = '15px';
  const {v} = await passOf({texts: {held: base, again: same(base), free}});
  assert.equal(v.result, 'failed', v.reason); assert.ok(v.reason.includes('"72" in p.line') && v.reason.includes('"20px"') && v.reason.includes('"15px"'), v.reason); assert.equal(v.basis, 'config');
});
test('sharp, the verdict: no step inside the bound is unproven, and prints the waits made, each ratio seen with its ms and the held ratio', async () => {
  const {v} = await passOf({page: {}});
  assert.equal(v.result, 'unproven', v.reason);
  for (const words of ['no step', 'The judge made no load', '20000 ms', 'ratio 1 (1000x600 in 1000x600) at 0 ms', 'the held visit stood at ratio 1']) assert.ok(v.reason.includes(words), words + ' | ' + v.reason);
});
test('sharp, the verdict: a lower ratio that stands on no rung of the basis is unproven and prints the buffer, the box and the rungs', async () => {
  const {v} = await passOf({page: {at: t => t < 3000 ? 1 : 0.6}});
  assert.equal(v.result, 'unproven', v.reason);
  for (const words of ['600x360', '1000x600', '1, 0.75, 0.5', 'on no rung']) assert.ok(v.reason.includes(words), words + ' | ' + v.reason);
});
test('sharp, the verdict: a held visit whose ratio moves did not take the word: unproven', async () => {
  const {v} = await passOf({heldPage: {named: true, at: t => t < 4000 ? 1 : 0.75}});
  assert.equal(v.result, 'unproven', v.reason); assert.ok(v.reason.includes('the word was not taken'), v.reason);
});
// STILL ONLY WHERE THE PAGE DREW (ACTS.md, ruling 57). Both ways: the same reads with no picture counted between the held
// visit's two reads are unproven, whether the text is the same or differs; with pictures counted they pass and fail as before.
test('sharp, the verdict: where no picture was counted between the held visit\'s two reads the clause is unproven before any difference is read, never passed and never failed; with a picture counted the same reads pass and fail', async () => {
  const base = list('Heart rate', '72', 'Rhythm'), other = same(base); other[1].props.fontSize = '15px';
  const still = {named: true, pictures: () => 1}, none = 'no picture was counted between the held visit\'s two reads', printed = 'Pictures counted between the held visit\'s two reads: ';
  const a = await passOf({heldPage: still});
  assert.equal(a.v.result, 'unproven', a.v.reason); assert.equal(a.v.basis, null);
  for (const words of [none, 'Nothing was compared: the clause is not passed and not failed', printed + '0 (', 'taken away after the second read', 'ACTS.md, ruling 53 and ACTS.md, ruling 57']) assert.ok(a.v.reason.includes(words), words + ' | ' + a.v.reason);
  const b = await passOf({heldPage: still, texts: {held: base, again: same(base), free: other}});
  assert.equal(b.v.result, 'unproven', b.v.reason); assert.ok(b.v.reason.includes(none) && !b.v.reason.includes('15px') && !b.v.reason.includes('did not stand the same'), b.v.reason); assert.equal(b.v.facts.comparison, undefined);
  const c = await passOf(), d = await passOf({texts: {held: base, again: same(base), free: other}});
  assert.equal(c.v.result, 'satisfied', c.v.reason); assert.equal(d.v.result, 'failed', d.v.reason);
  for (const v of [c.v, d.v]) for (const words of ['25 pictures counted between the held visit\'s two reads, so what reads the same in both stood while the page drew', printed + '25 (']) assert.ok(v.reason.includes(words), words + ' | ' + v.reason);
  const one = await passOf({heldPage: {named: true, pictures: t => t < 13500 ? 0 : 1}}); // one picture between the two reads is enough, and is printed as one
  assert.equal(one.v.result, 'satisfied', one.v.reason); assert.ok(one.v.reason.includes('1 picture counted between'), one.v.reason);
});
test('sharp, the verdict: where no count was kept the clause is unproven in its own sentence, whether the text is the same or differs', async () => {
  const base = list('Heart rate', '72', 'Rhythm'), other = same(base); other[1].props.fontSize = '15px';
  for (const heldPage of [{named: true, counter: false}, {named: true, counter: () => { throw Error('the page did not answer'); }}]) for (const texts of [{}, {held: base, again: same(base), free: other}]) {
    const {v} = await passOf({heldPage, texts});
    assert.equal(v.result, 'unproven', v.reason); assert.equal(v.basis, null);
    for (const words of ['no count was kept of the pictures the page drew between the held visit\'s two reads', 'Nothing was compared: the clause is not passed and not failed', 'Pictures counted between the held visit\'s two reads: no count was kept']) assert.ok(v.reason.includes(words), words + ' | ' + v.reason);
    assert.ok(!v.reason.includes('15px'), v.reason);
  }
  // a record of before this rule, which holds no count, is not passed and not failed either
  const old = await passOf(); delete old.rec.held.drawn; assert.equal(verdictOf(old.rec, old.reads, config).result, 'unproven');
  const odd = await passOf(); odd.rec.held.drawn.between = -1; assert.equal(verdictOf(odd.rec, odd.reads, config).result, 'unproven');
});
test('sharp, the verdict: the count of the pictures is printed in every reason, whatever the reading says', async () => {
  const base = list('Heart rate', '72', 'Rhythm'), other = same(base); other[1].props.fontSize = '15px'; const printed = 'Pictures counted between the held visit\'s two reads: ';
  const cases = {satisfied: await passOf(), failed: await passOf({texts: {held: base, again: same(base), free: other}}), 'no step': await passOf({page: {}}), 'on no rung': await passOf({page: {at: t => t < 3000 ? 1 : 0.6}}),
    'the held ratio moved': await passOf({heldPage: {named: true, at: t => t < 4000 ? 1 : 0.75}}), 'no canvas': await passOf({page: {inHost: 0}}), 'no buffer or box': await passOf({page: {canvas: false}}), 'the level is named': await passOf({page: {named: true}}),
    'higher than the held': await passOf({page: {at: t => t < 3000 ? 1 : 0.75}, heldPage: {named: true, at: () => 0.5}}), 'nothing compared': await passOf({texts: {held: list('1', '2'), again: list('3', '4'), free: list('5', '6')}}),
    'no picture': await passOf({heldPage: {named: true, pictures: () => 1}}), 'no count kept': await passOf({heldPage: {named: true, counter: false}})};
  for (const [name, c] of Object.entries(cases)) assert.ok(c.v.reason.includes(printed), name + ': ' + c.v.reason);
  const unsaved = await passOf(); assert.ok(verdictOf(unsaved.rec, {...unsaved.reads, free: null}, config).reason.includes(printed));
  const twice = await passOf(); twice.rec.free.movedTwice = true; assert.ok(verdictOf(twice.rec, twice.reads, config).reason.includes(printed));
  assert.ok(verdictOf(null, null, config).reason.includes(printed)); // no record at all
  for (const name of ['satisfied', 'failed', 'the held ratio moved', 'nothing compared']) assert.ok(cases[name].v.reason.includes(printed + '25 ('), name + ': ' + cases[name].v.reason);
  for (const name of ['no step', 'no canvas', 'no buffer or box', 'the level is named']) assert.ok(cases[name].v.reason.includes(printed + 'none, for the held visit made no two reads'), name + ': ' + cases[name].v.reason);
});
// A READING TAKEN FROM THE PAGE NEVER SAYS NOT APPLICABLE (ACTS.md, ruling 60). No canvas in the scene's host: nothing was read,
// and the reason says what was looked for and not found. The word not-applicable does not stand in the module at all.
test('sharp, the verdict: no canvas of the scene is unproven, nothing read, and says what was looked for and not found; a canvas with no buffer or box is unproven; the reading never says not applicable', async () => {
  const {v} = await passOf({page: {inHost: 0}});
  assert.equal(v.result, 'unproven', v.reason); assert.equal(v.basis, null);
  for (const words of ['nothing was read', 'Looked for: a canvas inside the element with the id priorbeat-heart', 'Not found: that element holds no canvas (the page holds no canvas at all)', 'never says not applicable', 'ACTS.md, ruling 60']) assert.ok(v.reason.includes(words), words + ' | ' + v.reason);
  const other = await passOf({page: {inHost: 0, onPage: 2}}); assert.equal(other.v.result, 'unproven'); assert.ok(other.v.reason.includes('Not found: that element holds no canvas (2 canvases elsewhere on the page, which are not the scene\'s)'), other.v.reason);
  assert.equal(readFileSync(join(root, 'tools/layoutcheck/sharp.mjs'), 'utf8').includes('not-applicable'), false, 'sharp.mjs holds the word not-applicable');
  const blank = await passOf({page: {canvas: false}});
  assert.equal(blank.v.result, 'unproven', blank.v.reason); assert.ok(blank.v.reason.includes('no buffer or no box'), blank.v.reason);
});
test('sharp, the verdict: a free visit whose address names the level is unproven; so is a free visit that stands higher than the held one, and nothing compared', async () => {
  const named = await passOf({page: {named: true}});
  assert.equal(named.v.result, 'unproven'); assert.ok(named.v.reason.includes('names the level'), named.v.reason);
  const higher = await passOf({page: {at: t => t < 3000 ? 1 : 0.75}, heldPage: {named: true, at: () => 0.5}});
  assert.equal(higher.v.result, 'unproven'); assert.ok(higher.v.reason.includes('higher than the held'), higher.v.reason);
  const base = list('1', '2'), none = await passOf({texts: {held: base, again: list('3', '4'), free: list('5', '6')}});
  assert.equal(none.v.result, 'unproven'); assert.ok(none.v.reason.includes('nothing was compared'), none.v.reason);
  const twice = await passOf(); twice.rec.free.movedTwice = true;
  assert.equal(verdictOf(twice.rec, twice.reads, config).result, 'unproven');
  const noRead = await passOf(); assert.equal(verdictOf(noRead.rec, {...noRead.reads, free: null}, config).result, 'unproven');
});
test('sharp, the judge: the observation is the clause\'s own, with the basis found in the tree; no record is unproven', async () => {
  const basis = quoteFinder(root), {rec, reads} = await passOf(), files = {'.record.json': rec, '.free.json': reads.free, '.held.json': reads.held, '.held-again.json': reads.again};
  const read = s => files[s] ? Buffer.from(JSON.stringify(files[s])) : null, [o] = await judge({tuple: {id: 'x/wide'}, config, basis, read});
  assert.equal(o.limit, 'performance'); assert.equal(o.clause, 'retain-text-sharpness-under-load'); assert.equal(o.result, 'satisfied'); assert.equal(o.basis.quote, 'Never give up the sharpness of text.'); assert.equal(o.facts.reading, 'sharp');
  const [n] = await judge({tuple: {id: 'x/wide'}, config, basis, read: () => null}); assert.equal(n.result, 'unproven');
  const na = await passOf({page: {inHost: 0}}), [a] = await judge({tuple: {id: 'x/wide'}, config, basis, read: s => s === '.record.json' ? Buffer.from(JSON.stringify(na.rec)) : null});
  assert.equal(a.result, 'unproven'); assert.equal(a.basis, undefined); assert.ok(a.reason.includes('nothing was read'), a.reason);
  assert.deepEqual(reading.clauses, ['performance/retain-text-sharpness-under-load']); assert.equal(reading.name, 'sharp');
});
// THE FREE FIRST LOAD (ACTS.md, ruling 59). The reading declares it to the kit and hands the path as it came; the kit's second
// load is asked once, with the same path; what the kit's watch counted on the load just left, and the jobs figure, are kept in
// the record and printed.
test('sharp, the visit: the kit is asked for a free first load; the second load is the kit\'s, asked once; what its watch counted on the load left and the jobs figure are kept and printed', async () => {
  const where = {id: 'x/wide', code: 'FX-1', path: '/x?case=a', origin: 'http://h', viewport: {width: 10, height: 10}, jobs: 3}; let asked = null;
  await visitWithin({contexts: () => []}, where, {boundMs: 5000, closeMs: 100}, {open: async (browser, at, name, work, options) => { asked = {at, name, options}; return {id: at.id, load: {}, files: [], faults: []}; }});
  assert.deepEqual(asked.options, {freeFirstLoad: true}); assert.equal(asked.name, 'sharp'); assert.equal(asked.at.path, '/x?case=a');
  const free = played({at: t => t < 6000 ? 1 : t < 13000 ? 0.75 : 0.5}), held = played({named: true}), loads = []; let on = free;
  const io = {look: () => on.io.look(), sleep: ms => on.io.sleep(ms), read: s => on.io.read(s), drawn: {begin: () => on.io.drawn.begin(), count: h => on.io.drawn.count(h), end: h => on.io.drawn.end(h)}};
  const rec = await recordOf({io, where, config, pagesOpen: 2, load: async (path, o) => { loads.push([path, o]); on = held; return {rest: {}, quiet: {}, left: {changes: 4, words: 0, replaced: false}}; }});
  assert.deepEqual(loads, [['/x?case=a', {code: 'FX-1'}]]); assert.deepEqual(rec.left, {changes: 4, words: 0, replaced: false}); assert.equal(rec.jobs, 3); assert.equal(rec.pagesOpen, 2); assert.equal(rec.held.end, 'read');
  const base = list('Heart rate', '72', 'Rhythm'), v = verdictOf(rec, {held: readOf(base), again: readOf(same(base)), free: readOf(same(base))}, config);
  assert.equal(v.result, 'satisfied', v.reason);
  for (const words of ['Jobs 3; 2 pages stood open', 'On the free first load, from the kit\'s quiet before the reading to the leaving of that load (this reading makes no act, so that is the whole of its stay), the kit\'s watch counted 4 changes and 0 changes of the label layer\'s word, and the document was not replaced', 'by this reading\'s declaration of a free first load a counted change voids nothing there', 'ACTS.md, ruling 59']) assert.ok(v.reason.includes(words), words + ' | ' + v.reason);
  // No second load where the free visit has nothing to compare: the kit's count of the first load is then in the kit's record alone, and the reason says so.
  on = played({inHost: 0}); const none = await recordOf({io, where, config, pagesOpen: 1, load: async () => { throw Error('no second load is asked'); }});
  assert.equal(none.left, null); assert.equal(none.held, null); assert.ok(verdictOf(none, {}, config).reason.includes('The free first load was not left for a second load'), verdictOf(none, {}, config).reason);
});
test('sharp, the bound: a page that does not answer inside the reading\'s bound gives a fault in those words, and the visit returns', async () => {
  const where = {id: 'x/wide', code: 'FX-1', path: '/x', origin: 'http://h', viewport: {width: 10, height: 10}}, t0 = Date.now();
  const got = await visitWithin({contexts: () => []}, where, {boundMs: 150, closeMs: 100}, {open: () => new Promise(() => {})});
  assert.ok(Date.now() - t0 < 2000); assert.match(got.faults[0], /did not answer inside the reading's bound of 150 ms/); assert.match(got.faults[0], /provisional/);
  const well = await visitWithin({contexts: () => []}, where, {boundMs: 5000, closeMs: 100}, {open: async () => ({id: 'x/wide', load: {}, files: [], faults: []})});
  assert.deepEqual(well.faults, []);
});

// THE PAGES, IN A REAL BROWSER. The reading's own visit is made and its own judge asked on every page of its list, whether or
// not the reading stands on the judge's list (readings.mjs); the judge's own live test walks the same pages through its seam.
// The kit's watch is held here too: a page that must pass or fail must not be void, since a void visit reads unproven in a pass.
const have = existsSync(browserPath()), asked = process.env.LAYOUTCHECK_LIVE_FIXTURES === '1';
const skip = !asked ? 'not asked for: set LAYOUTCHECK_LIVE_FIXTURES=1' : have ? false : 'no browser at ' + browserPath();
test('sharp, in a real browser: every page of the reading is judged as written (' + sharpFixtures.length + ' pages)', {skip, timeout: 900000}, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-sharp-')), fx = await serve(fixtureDir), wrong = [], said = [], browser = await launch();
  try {
    for (const f of sharpFixtures) {
      const tuple = fixtureTuple(f, config), at = {origin: fx.origin, path: f.path, code: 'FX-1', viewport: tuple, id: 'fixture-' + f.name, dir, readyMs: 20000, jobs: 1}, t0 = Date.now(); // jobs 1, as cli.mjs hands it on a fixture page
      const record = await reading.visit(browser, at), took = Date.now() - t0, v = readingVoid(record);
      if (record.faults.length) { wrong.push(f.name + ': the visit had a fault: ' + record.faults.join('; ')); continue; }
      const stem = at.id.replaceAll('/', '-') + '.sharp', read = suffix => { const hit = readdirSync(dir).filter(n => n === stem + suffix); return hit.length ? readFileSync(join(dir, hit[0])) : null; };
      const got = await judge({tuple, config, basis: quoteFinder(root), read, visit: record}), want = f.expect['retain-text-sharpness-under-load'], words = f.says?.['retain-text-sharpness-under-load'];
      // A void of the kit's watch, as the judge's seam gives it (readings.mjs, judgeReadings): unproven, with the kit's sentence first and what the reading said kept beside it.
      const own = got[0], o = v ? {result: 'unproven', reason: v.sentence + '. No reading is taken again yet, so the clause is unproven. The voided reading said ' + own.result + ': ' + own.reason} : own;
      said.push(f.name + ' | ' + took + ' ms | the kit\'s watch: ' + (v?.sentence ?? 'not void') + ' | the reading itself: ' + own.result + ': ' + own.reason);
      // The void the free first load keeps: the reading itself says failed, the row is named, and the cell is unproven, never failed.
      if (f.name === 'sharp-word-changes-wide' && !(own.result === 'failed' && v?.voids.some(x => x.row === 'the label layer\'s word changed outside an act') && o.result === 'unproven')) wrong.push(f.name + ': wanted the reading itself to say failed and the kit\'s watch to void the free first load by the row of the label layer\'s word, got ' + own.result + ' and ' + JSON.stringify(v?.voids.map(x => x.row ?? x.sentence) ?? null));
      if (v && want !== 'unproven') wrong.push(f.name + ': the kit\'s watch voided the visit of a page that must be judged ' + want + ': ' + v.sentence);
      if (record.load?.level?.freeFirstLoad !== true || record.load?.level?.inTheAddress !== false || /[?&]tier=/.test(record.load?.askedPath ?? '')) wrong.push(f.name + ': the first load was not a free one: ' + JSON.stringify(record.load?.level) + ' at ' + record.load?.askedPath);
      if (!o.reason.includes('Jobs 1; ')) wrong.push(f.name + ': the reason does not print the jobs figure handed to the visit: ' + o.reason);
      if (o.result === 'not-applicable') wrong.push(f.name + ': a reading taken from the page said not applicable (' + o.reason + ')');
      if (got.length !== 1 || o.result !== want) wrong.push(f.name + ': wanted ' + want + ', got ' + o.result + ' (' + o.reason + ')');
      else if (words && !o.reason.includes(words)) wrong.push(f.name + ': the reason does not hold "' + words + '": ' + o.reason);
      if (!o.reason.includes('ACTS.md, ruling ') || /AM MT|PM MT/.test(o.reason)) wrong.push(f.name + ': the reason cites no ruling of ACTS.md, or cites a minute: ' + o.reason);
    }
  } finally { await browser.close(); await fx.close(); }
  if (process.env.LAYOUTCHECK_ACTS_TIMES) console.log(said.join('\n'));
  assert.deepEqual(wrong, []);
});

// THE HELD VISIT ON A REAL PAGE: the kit's own page at its own address, which names the level. The looks and the reads are the
// ones the pass will make: the canvas found with its buffer and its box, the census and the strings beside it from one call,
// every painted text item with its strings, the two reads at their ms, and what moves on the held page listed by the comparison.
test('sharp, in a real browser: the held visit of a real page is looked at and read as written, and a held page whose ratio moves is seen to move', {skip, timeout: 300000}, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-sharp-held-')), fx = await serve(fixtureDir), wrong = [], said = [], browser = await launch(), E = 1800; // a test's figure: the page not-taken steps 2,000 ms after its script began
  const page = (name, size) => ({name: 'sharp-held-' + name + '-' + size, size, path: '/sharp.html?case=readout-' + name});
  try {
    for (const [f, want] of [[page('steps', 'wide'), 'still'], [page('steps', 'phone'), 'still'], [page('clock', 'wide'), 'clock'], [page('not-taken', 'wide'), 'moves']]) {
      const tuple = fixtureTuple(f, config), at = {origin: fx.origin, path: f.path, code: 'FX-1', viewport: tuple, id: 'fixture-' + f.name, dir, readyMs: 20000}, stem = at.id.replaceAll('/', '-') + '.sharp';
      let held = null; const record = await opened(browser, at, 'sharp', async (p, save) => { held = await heldVisit(ioOf(p, (suffix, what) => save(suffix, Buffer.from(JSON.stringify(what)))), SHARP, E); });
      const bad = why => wrong.push(f.name + ': ' + why);
      if (record.faults.length || !held) { bad('the visit had a fault: ' + record.faults.join('; ')); continue; }
      said.push(f.name + ' | ' + JSON.stringify({...held, originMs: undefined}));
      if (held.end !== 'read' || !held.named || !(held.reads[0].atMs >= E) || !(held.reads[1].atMs >= held.reads[0].atMs + SHARP.heldAgainMs)) { bad('not read at its two moments: ' + JSON.stringify(held)); continue; }
      if (!standsOn(held.top, 1) || !(held.top.box[0] > 0 && held.top.box[1] > 0)) bad('the canvas of the scene was not found at ratio 1: ' + JSON.stringify(held.top));
      const get = s => JSON.parse(readFileSync(join(dir, stem + s))), a = itemsOf(get('.held.json')), b = itemsOf(get('.held-again.json')), c = compareReads({held: a.items, again: b.items, free: a.items});
      if (!a.items.length || a.items.some(x => !x.props || PROPS.some(p => p !== 'box' && typeof x.props[p] !== 'string'))) bad('a painted text item has no strings beside it: ' + JSON.stringify(a.items.find(x => !x.props) ?? a.items[0]));
      const title = a.items.find(x => x.text === 'Findings');
      if (!title || title.props.fontSize !== '20px' || title.props.fontWeight !== '500' || title.props.visibility !== 'visible' || !/^none( \| none)+$/.test(title.props.transforms) || !/^1( \| 1)+$/.test(title.props.opacities)) bad('the strings of "Findings" are not the page\'s: ' + JSON.stringify(title));
      if (c.faults.length || c.unread) bad('a read compared with itself differs: ' + JSON.stringify(c.faults[0]));
      if (want === 'clock' ? !(c.gone.length === 1 && c.come.length === 1 && /in p\.clock$/.test(c.gone[0]) && c.compared === a.items.length - 1) : !(c.gone.length === 0 && c.come.length === 0 && c.compared === a.items.length)) bad('what moves on the held page is not listed as it is: ' + JSON.stringify({gone: c.gone, come: c.come, compared: c.compared, items: a.items.length}));
      if (want === 'moves' ? !(held.moved && standsOn({buffer: held.moved.buffer, box: held.moved.box}, 0.75)) : held.moved !== null) bad('the held ratio ' + (want === 'moves' ? 'moved and was not seen to move to 0.75' : 'stood and was seen to move') + ': ' + JSON.stringify(held.moved));
    }
  } finally { await browser.close(); await fx.close(); }
  if (process.env.LAYOUTCHECK_ACTS_TIMES) console.log(said.join('\n'));
  assert.deepEqual(wrong, []);
});

// THE LISTENER IS IN FACT TAKEN AWAY (ACTS.md, ruling 53). The reading's own held visit is made on a real page that goes on
// drawing. The browser itself is asked which listeners stand on the document for the scene's drawn event (its own protocol, not
// the page): none before the visit, one more while the visit stands between its two reads, none after. And the visit's own
// counter, kept by a second handle of the test's, stands at the number given at the taking away while a counter begun after
// the visit counts on.
test('sharp, in a real browser: the one listener of the held visit is on the document between the two reads and gone after the second, and its count stands still while the page draws on', {skip, timeout: 120000}, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-sharp-drawn-')), fx = await serve(fixtureDir), browser = await launch(), f = {name: 'sharp-drawn-taken-away-wide', size: 'wide', path: '/sharp.html?case=readout-steps'};
  const seen = {};
  try {
    const tuple = fixtureTuple(f, config), at = {origin: fx.origin, path: f.path, code: 'FX-1', viewport: tuple, id: 'fixture-' + f.name, dir, readyMs: 20000};
    const record = await opened(browser, at, 'sharp', async (p, save) => {
      const cdp = await p.context().newCDPSession(p);
      const listeners = async () => { const {result} = await cdp.send('Runtime.evaluate', {expression: 'document'}), {listeners} = await cdp.send('DOMDebugger.getEventListeners', {objectId: result.objectId}); return listeners.filter(l => l.type === 'priorbeat:drawn').length; };
      const io = ioOf(p, (suffix, what) => save(suffix, Buffer.from(JSON.stringify(what)))); let mine = null;
      const watched = {...io, read: async s => { if (s === 'held-again') seen.between = await listeners(); return io.read(s); },
        drawn: {...io.drawn, begin: async () => { const h = await io.drawn.begin(); mine = await h.evaluateHandle(x => x); return h; }}};
      seen.before = await listeners();
      seen.held = await heldVisit(watched, SHARP, 300);
      seen.after = await listeners();
      const fresh = await io.drawn.begin(); await new Promise(r => setTimeout(r, 400));
      seen.mineLater = await mine.evaluate(x => x.n); seen.freshLater = await io.drawn.end(fresh); seen.atEnd = await listeners();
      await mine.dispose(); await cdp.detach();
    });
    seen.faults = record.faults;
  } finally { await browser.close(); await fx.close(); }
  if (process.env.LAYOUTCHECK_ACTS_TIMES) console.log(f.name + ' | ' + JSON.stringify({...seen, held: seen.held && {end: seen.held.end, named: seen.held.named, reads: seen.held.reads, drawn: seen.held.drawn}}));
  assert.deepEqual(seen.faults, []); assert.equal(seen.held.end, 'read'); assert.equal(seen.held.named, true);
  assert.equal(seen.between, seen.before + 1, 'one listener more stands on the document between the two reads'); assert.equal(seen.after, seen.before, 'the listener is gone after the second read'); assert.equal(seen.atEnd, seen.before);
  const D = seen.held.drawn;
  assert.ok(D.takenAway && D.between >= 1 && D.atTakingAway >= D.beforeSecondRead && D.beforeSecondRead - D.afterFirstRead === D.between, JSON.stringify(D));
  assert.equal(seen.mineLater, D.atTakingAway, 'the visit\'s counter stands at the number given at the taking away'); assert.ok(seen.freshLater >= 1, 'the page drew on after the visit: ' + seen.freshLater);
});

// THE JOIN (ACTS.md, ruling 59). The reading stands on the judge's list by one line of readings.mjs, and its pages reach a pass's
// self-test and the judge owner's live fixture test through that list alone: a part of their own, which is the whole list.
test('sharp, the join: the reading stands on the judge\'s list by one line of readings.mjs; its pages are a part of their own there, and the whole list; ACTS.md names the count as the list stands', async () => {
  const {allFixtures, checkReadings, fixtureParts, readings, readingsFor} = await import('./readings.mjs'), {inventory, knownClauses} = await import('./inventory.mjs'), {fixtures: theirs} = await import('./fixtures/index.mjs');
  const lines = readFileSync(join(root, 'tools/layoutcheck/readings.mjs'), 'utf8').split('\n').filter(l => l.includes('sharp'));
  assert.deepEqual(lines, ['  import(\'./sharp.mjs\'),'], 'readings.mjs holds one line that names this reading, in its list, and no other');
  assert.ok(readings.includes(reading), 'the reading sharp is on the judge\'s list');
  assert.equal(checkReadings(readings, knownClauses(inventory(config))), true);
  assert.deepEqual(fixtureParts().filter(p => p.pages === sharpFixtures).map(p => p.name), ['the pages of the registered reading sharp']);
  const all = allFixtures(), names = new Set(theirs.map(f => f.name));
  for (const f of sharpFixtures) {
    assert.ok(all.includes(f), f.name + ' is among the pages of a pass'); assert.deepEqual(readingsFor(f), [reading], f.name + ' names this reading and no other');
    assert.ok(!names.has(f.name), f.name + ' is no name of the judge\'s own'); assert.ok(f.path.startsWith('/sharp.html?case=') && !f.path.includes('tier='), f.name + ': a page of fixtures/sharp.html, and its address names no level');
    assert.deepEqual(Object.keys(f).filter(k => !['name', 'size', 'path', 'expect', 'says'].includes(k)), [], f.name + ' holds name, size, path, expect and says, and nothing else');
  }
  assert.equal(new Set(sharpFixtures.map(f => f.name)).size, sharpFixtures.length);
  const md = readFileSync(join(root, 'tools/layoutcheck/ACTS.md'), 'utf8').replace(/\s+/g, ' ');
  assert.ok(md.includes('the reading sharp registers ' + sharpFixtures.length + ' pages'), 'ACTS.md names the pages the reading sharp registers, ' + sharpFixtures.length + ' as the list stands');
});

// RULING 53, THE LEAD'S WORDS OF DECEMBER 6, 2026, set exactly in ACTS.md and at the head of sharp.mjs; the words they replace stand in neither as the rule.
test('sharp, the rulings: ruling 53 says in the lead\'s own words what the reading adds to the page, and ruling 57 holds the rule of the pictures', () => {
  const flat = t => t.replace(/^\/\/ ?/gm, '').replace(/\s+/g, ' '), md = flat(readFileSync(join(root, 'tools/layoutcheck/ACTS.md'), 'utf8')), src = flat(readFileSync(join(root, 'tools/layoutcheck/sharp.mjs'), 'utf8'));
  const words = 'Nothing is pressed or moved by this reading. One listener that only counts the scene\'s own drawn events is added on the held load; it changes nothing in the page and is taken away after the second read.';
  assert.ok(md.includes('- ' + words), 'ACTS.md, ruling 53'); assert.ok(src.includes(words), 'sharp.mjs');
  assert.ok(!md.includes('- Nothing is pressed, moved or put into the page by this reading.') && !src.includes('Nothing is pressed, moved or put into the page'), 'the old words still stand as the rule');
  for (const rule of ['An item counts as still only when the page drew at least one picture between the two agreeing reads; otherwise it is unproven, never passed and never failed.', 'The count is printed in every reason.', 'kept in a handle of the judge\'s with no name on the page'])
    assert.ok(md.includes(rule), 'ACTS.md does not hold: ' + rule);
});

// ACTS.md holds the rulings this reading cites, by number, under the same head as the reading acts's; no reason cites a mail's minute.
test('sharp, the rulings: every ruling a reason of this reading cites stands numbered in ACTS.md, and the limits it prints are named there', () => {
  const src = readFileSync(join(root, 'tools/layoutcheck/sharp.mjs'), 'utf8'), md = readFileSync(join(root, 'tools/layoutcheck/ACTS.md'), 'utf8');
  const head = '## The lead\'s rulings of December 5, 2026, provisional until the look sample', body = md.slice(md.indexOf(head) + head.length).split(/\n## /)[0], numbered = new Set([...body.matchAll(/^(\d+)\. \S/gm)].map(m => Number(m[1])));
  const cited = new Set([...src.matchAll(/\b(?:cite|prov)\(([\d, ]+)\)/g)].flatMap(m => m[1].split(',').map(Number)));
  assert.deepEqual([...cited].sort((a, b) => a - b), [40, 53, 54, 55, 56, 57, 58, 59, 60]); assert.deepEqual([...cited].filter(n => !numbered.has(n)), []);
  assert.ok(!/[AP]M MT/.test(src), 'sharp.mjs cites no minute of a mail');
  const flat = md.replace(/\s+/g, ' ');
  for (const limit of ['the text is read once, at the lowest ratio seen', 'the held visit is a second load in the page of the first, so what a page keeps between loads is carried into it', 'text the scene itself paints inside its canvas is not read by this reading', SHARP.tieRule])
    assert.ok(flat.includes(limit), 'ACTS.md does not hold: ' + limit);
});
