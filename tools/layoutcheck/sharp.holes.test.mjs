// The reading "sharp" (sharp.mjs): what it says and no test of sharp.test.mjs held. Each row below was written against a break
// of sharp.mjs that turned nothing red there, and was seen red by that break before it stood (ACTS.md, rulings 53 to 60).
// No browser here: played pages, played records and stand-in loads only. sharp.mjs and sharp.test.mjs are not changed by this
// file, and nothing is taken out of the reading. The helpers at the head are those of sharp.test.mjs, written again because
// that file exports nothing.
//   THE STRINGS      the fourteen names stand written here and are held equal to PROPS; a test that walked PROPS itself would
//                    lose a row together with its string.
//   THE CAUSES       of unproven that no page and no played record reached. Two of them (the held visit not made, the held
//                    visit not read though a step shows) are reached by a record the visit as written never writes; each says so.
//   THE JOINS        between the visit, the record and the judge; and the figure SHARP.named.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {quoteFinder} from './basis.mjs';
import {root} from './bind.mjs';
import {SHARP, PROPS, basisOf, compareReads, freeVisit, heldVisit, itemsOf, judge, placeOf, recordOf, verdictOf} from './sharp.mjs';

const config = JSON.parse(readFileSync(join(root, 'config/showcase.json'), 'utf8')), B = basisOf(config);
const props = {fontSize: '20px', fontWeight: '500', fontFamily: 'system-ui', fontStyle: 'normal', letterSpacing: 'normal', lineHeight: '26px', textTransform: 'none', color: 'rgb(243, 240, 233)',
  opacity: '1', visibility: 'visible', textShadow: 'none', transforms: 'none | none', filters: 'none | none', opacities: '1 | 1'};
let top = 0; const it = (text, over = {}) => ({order: top++, text, in: 'p.line', rect: [10, 10 + 30 * top, 100, 26], props: {...props, ...(over.props ?? {})}, ...(over.rect ? {rect: over.rect} : {})});
const list = (...words) => words.map(w => typeof w === 'string' ? it(w) : w), same = l => l.map(x => ({...x, props: x.props && {...x.props}}));
const box = [1000, 600];
function played({at = () => 1, named = false, host = true, inHost = 1, onPage = inHost, canvas = true, readMs = 0}) {
  let now = 500; const reads = [], io = {
    look: async () => ({now, origin: 1700000000000, address: '/x' + (named ? '?tier=balanced' : ''), named, host, inHost, onPage, canvas: canvas === true || (typeof canvas === 'function' && canvas(now - 500)) ? {buffer: box.map(v => Math.floor(v * at(now - 500))), box} : null}),
    sleep: async ms => { now += ms; }, read: async suffix => { reads.push([suffix, now - 500]); now += readMs; },
    // the played page draws a picture every 40 ms, and the count of them is played as the held visit asks for it (ACTS.md, ruling 57)
    drawn: {begin: async () => ({from: Math.floor((now - 500) / 40)}), count: async h => Math.floor((now - 500) / 40) - h.from, end: async h => Math.floor((now - 500) / 40) - h.from}};
  return {io, reads, now: () => now - 500};
}
const censusOf = items => ({runs: items.map(x => ({order: x.order, text: x.text, rect: x.rect, parentDesc: x.in})), clippedToNothing: [], outOfView: []});
const readOf = items => ({census: censusOf(items), extra: {inked: items.length, styles: items.map(x => x.props), of: Object.fromEntries(items.map((x, i) => [x.order, i]))}});
const STEPS = {at: t => t < 6000 ? 1 : t < 13000 ? 0.75 : 0.5};
// A record made as the visit makes it, by played pages: the free visit, and the held visit where the free one ended in a read.
async function passOf({page = STEPS, heldPage = {named: true}, texts = {}} = {}) {
  const f = played(page), free = await freeVisit(f.io, SHARP, B), rec = {schema: 'cardiac-layout-sharp/1', jobs: null, pagesOpen: 1, used: {...SHARP, basis: B}, free, held: null};
  let h = null;
  if (free.end === 'the lowest pixel ratio of the basis' || free.end === 'a wait ran out') { h = played(heldPage); rec.held = await heldVisit(h.io, SHARP, free.E, t => placeOf(free.readAt, t, B.pixelRatios).at === 'rung'); }
  const base = list('Heart rate', '72', 'Rhythm'), reads = {held: readOf(texts.held ?? base), again: readOf(texts.again ?? same(base)), free: readOf(texts.free ?? same(base))};
  return {rec, reads, f, h, v: verdictOf(rec, reads, config)};
}
// The whole record of one cell through recordOf, with a stand-in for the kit's second load: `heldPage` is what the page plays
// after that load (null: the load is not expected, and throws).
const where = {id: 'x/wide', code: 'FX-1', path: '/x', origin: 'http://h', viewport: {width: 10, height: 10}, jobs: 1};
async function recordThrough(page, heldPage) {
  const free = played(page), held = heldPage ? played(heldPage) : null, loads = []; let on = free;
  const io = {look: () => on.io.look(), sleep: ms => on.io.sleep(ms), read: s => on.io.read(s), drawn: {begin: () => on.io.drawn.begin(), count: h => on.io.drawn.count(h), end: h => on.io.drawn.end(h)}};
  const rec = await recordOf({io, where, config, pagesOpen: 1, load: async (path, o) => { loads.push([path, o]); if (!held) throw Error('no second load is asked'); on = held; return {rest: {}, quiet: {}, left: {changes: 0, words: 0, replaced: false}}; }});
  return {rec, free, held, loads};
}
const holds = (v, ...words) => { for (const w of words) assert.ok(v.reason.includes(w), w + ' | ' + v.reason); };

// THE STRINGS (ACTS.md, ruling 57). The fourteen names, written out; with them the box, which sharp.test.mjs holds.
const NAMES = ['fontSize', 'fontWeight', 'fontFamily', 'fontStyle', 'letterSpacing', 'lineHeight', 'textTransform', 'color', 'opacity', 'visibility', 'textShadow', 'transforms', 'filters', 'opacities'];
const OTHER = {fontSize: '19px', fontWeight: '400', fontFamily: 'serif', fontStyle: 'italic', letterSpacing: '1px', lineHeight: '24px', textTransform: 'uppercase', color: 'rgb(200, 200, 200)',
  opacity: '0.9', visibility: 'hidden', textShadow: 'rgb(0, 0, 0) 0px 0px 2px', transforms: 'none | matrix(1, 0, 0, 1, 0, 3)', filters: 'none | blur(1px)', opacities: '1 | 0.9'};
test('sharp, the strings: what is compared of an item is these fourteen strings, written here, and the box; a pass prints the fourteen by name', async () => {
  assert.equal(NAMES.length, 14); assert.equal(new Set(NAMES).size, 14);
  assert.deepEqual(PROPS, [...NAMES, 'box']);
  assert.deepEqual(Object.keys(props), NAMES, 'the played item holds each of the fourteen'); assert.deepEqual(Object.keys(OTHER), NAMES);
  const {v} = await passOf(); assert.equal(v.result, 'satisfied', v.reason);
  holds(v, 'Compared exactly, as strings: fontSize, fontWeight, fontFamily, fontStyle, letterSpacing, lineHeight, textTransform, color, opacity, visibility, textShadow, transforms, filters, opacities (the last three on the item\'s element and each ancestor), and the box');
});
for (const name of NAMES) test('sharp, the strings: two reads that differ in ' + name + ' alone fail, and the reason names ' + name + ' with both values; the same reads without the difference pass', async () => {
  assert.notEqual(OTHER[name], props[name]);
  const base = list('Heart rate', '72', 'Rhythm'), free = same(base); free[1].props[name] = OTHER[name];
  for (const p of NAMES) assert.equal(free[1].props[p] === base[1].props[p], p !== name, p); // that string alone
  assert.deepEqual(free[1].rect, base[1].rect);
  assert.deepEqual(compareReads({held: base, again: same(base), free}).faults, [{kind: 'property', item: '"72" in p.line', property: name, held: props[name], free: OTHER[name]}]);
  const {v} = await passOf({texts: {held: base, again: same(base), free}});
  assert.equal(v.result, 'failed', v.reason); assert.equal(v.basis, 'config');
  holds(v, 'the text did not stand the same: 1 difference. the item "72" in p.line has ' + name + ' ' + JSON.stringify(props[name]) + ' on the held page and ' + JSON.stringify(OTHER[name]) + ' in the free visit\'s read. ');
  const twin = await passOf({texts: {held: base, again: same(base), free: same(base)}});
  assert.equal(twin.v.result, 'satisfied', twin.v.reason);
});

// THE CAUSES OF UNPROVEN (ACTS.md, rulings 53, 54, 56 and 57), each reached by a played page, a stand-in load or a played record.
test('sharp, unproven: a page with no element of the scene\'s id ends the free visit at its first look, nothing waited, nothing read, no second load asked; the verdict is unproven and says so', async () => {
  const p = played({host: false, inHost: 0, onPage: 1}), free = await freeVisit(p.io, SHARP, B);
  assert.equal(free.end, 'no host'); assert.equal(p.now(), 0); assert.deepEqual(p.reads, []);
  const still = played({host: false}), again = await freeVisit(still.io, SHARP, B); // whatever else the look says, no host ends it
  assert.equal(again.end, 'no host'); assert.equal(still.now(), 0); assert.deepEqual(still.reads, []);
  const {rec, loads} = await recordThrough({host: false, inHost: 0, onPage: 1}, null);
  assert.equal(rec.free.end, 'no host'); assert.equal(rec.held, null); assert.deepEqual(loads, []);
  const v = verdictOf(rec, {}, config);
  assert.equal(v.result, 'unproven', v.reason); assert.equal(v.basis, null);
  holds(v, 'the page holds no element with the id priorbeat-heart at the free visit\'s first look, so the scene\'s canvas cannot be told from another', 'ACTS.md, ruling 54');
  assert.ok(!v.reason.includes('nothing was read: there is no canvas'), 'no host is not said as no canvas: ' + v.reason);
});
test('sharp, unproven: a canvas of the scene that had a buffer and a box and then has none ends the free visit there, nothing read, no second load asked; the verdict is unproven and gives the ms', async () => {
  const p = played({canvas: t => t < 1000}), free = await freeVisit(p.io, SHARP, B);
  assert.equal(free.end, 'the canvas was lost'); assert.equal(free.lostMs, 1000); assert.equal(p.now(), 1000); assert.deepEqual(p.reads, []);
  const {rec, loads} = await recordThrough({canvas: t => t < 1000, at: t => t < 500 ? 1 : 0.75}, null);
  assert.equal(rec.free.end, 'the canvas was lost'); assert.equal(rec.held, null); assert.deepEqual(loads, []);
  const v = verdictOf(rec, {}, config);
  assert.equal(v.result, 'unproven', v.reason); assert.equal(v.basis, null);
  holds(v, 'the scene\'s canvas had a buffer and a box and then lost one, 1000 ms after the first look that found it', 'ratio 0.75 (750x450 in 1000x600) at 500 ms', 'ACTS.md, ruling 56');
});
test('sharp, unproven: a record whose free visit ended in a read and that holds no held visit is unproven, the held visit not made; the same record with its held visit passes', async () => {
  // The visit as written never writes this record: recordOf makes the held visit wherever the free one ended in a read
  // (sharp.test.mjs, the visit). It is reached by a record played here, as a file read back from a folder could be.
  const {rec, reads, v: whole} = await passOf();
  assert.equal(whole.result, 'satisfied', whole.reason);
  const v = verdictOf({...rec, held: null}, reads, config);
  assert.equal(v.result, 'unproven', v.reason); assert.equal(v.basis, null);
  holds(v, 'the held visit was not made. Seen: the free visit\'s ratios: ratio 1 (1000x600 in 1000x600) at 0 ms', 'ACTS.md, ruling 56');
});
test('sharp, unproven: a second load whose address does not name the level is no held visit: nothing waited or read on it, and the verdict is unproven and gives the address', async () => {
  const {rec, held, loads} = await recordThrough(STEPS, {named: false});
  assert.equal(loads.length, 1); assert.equal(rec.held.end, 'the level is not named'); assert.equal(held.now(), 0); assert.deepEqual(held.reads, []);
  const base = list('Heart rate', '72', 'Rhythm'), reads = {held: readOf(base), again: readOf(same(base)), free: readOf(same(base))}, v = verdictOf(rec, reads, config);
  assert.equal(v.result, 'unproven', v.reason); assert.equal(v.basis, null);
  holds(v, 'the held visit was not held: its address /x does not name the level', 'ACTS.md, ruling 53');
  const twin = await recordThrough(STEPS, {named: true}); assert.equal(verdictOf(twin.rec, reads, config).result, 'satisfied');
});
test('sharp, unproven: a held visit that finds no host, no canvas in it, or none with a buffer and a box reads nothing; the verdict is unproven, the held visit found no canvas where the free one did', async () => {
  const base = list('Heart rate', '72', 'Rhythm'), reads = {held: readOf(base), again: readOf(same(base)), free: readOf(same(base))};
  for (const [heldPage, end, waited] of [[{named: true, inHost: 0}, 'no canvas', 0], [{named: true, host: false}, 'no canvas', 0], [{named: true, canvas: false}, 'no buffer or box', SHARP.firstStepMs]]) {
    const alone = played(heldPage), h = await heldVisit(alone.io, SHARP, 13000);
    assert.equal(h.end, end, JSON.stringify(heldPage)); assert.equal(alone.now(), waited); assert.deepEqual(alone.reads, []);
    const {rec, held} = await recordThrough(STEPS, heldPage);
    assert.equal(rec.held.end, end); assert.deepEqual(held.reads, []);
    const v = verdictOf(rec, reads, config);
    assert.equal(v.result, 'unproven', v.reason); assert.equal(v.basis, null);
    holds(v, 'the held visit found no canvas of the scene with a buffer and a box, where the free visit found one. Seen: the free visit\'s ratios: ratio 1 (1000x600 in 1000x600) at 0 ms', 'ACTS.md, ruling 56');
  }
});
test('sharp, unproven: a page whose ratio stood lower on the way than at the read was not read at the lowest ratio seen: unproven, with the ratio of the read and the lower one; the same page without the dip passes', async () => {
  const dip = await passOf({page: {at: t => t < 3000 ? 1 : t < 5000 ? 0.6 : 0.75}});
  assert.deepEqual(dip.rec.free.readAt, {buffer: [750, 450], box}); assert.equal(dip.rec.held.end, 'read');
  assert.equal(dip.v.result, 'unproven', dip.v.reason); assert.equal(dip.v.basis, null);
  holds(dip.v, 'the page\'s ratio stood lower before the text was read than at the read (0.75 (750x450 in 1000x600)), so the text was not read at the lowest ratio seen', 'ratio 0.6 (600x360 in 1000x600) at 3000 ms', 'ratio 0.75 (750x450 in 1000x600) at 5000 ms');
  const twin = await passOf({page: {at: t => t < 3000 ? 1 : 0.75}});
  assert.equal(twin.v.result, 'satisfied', twin.v.reason);
});
test('sharp, unproven: a record whose held visit was looked at and not read, though the free visit shows a step against it, is unproven; the same record with the held visit read passes', async () => {
  // The visit as written never writes this record either: recordOf reads the held visit wherever the free one stands on a rung
  // below it (the row of the join below holds that). It is reached by a held visit played here and told not to read.
  const {rec, reads, v: whole} = await passOf();
  assert.equal(whole.result, 'satisfied', whole.reason);
  const h = played({named: true}), held = await heldVisit(h.io, SHARP, rec.free.E, () => false);
  assert.equal(held.end, 'not read'); assert.deepEqual(h.reads, []);
  const v = verdictOf({...rec, held}, reads, config);
  assert.equal(v.result, 'unproven', v.reason); assert.equal(v.basis, null);
  holds(v, 'the held visit was not read though the free visit shows a step against it', 'the held visit stood at ratio 1 (1000x600 in 1000x600) at its first look');
});
test('sharp, unproven: a census row that finds no strings beside it is an item not read; the verdict is unproven, never satisfied and never failed, and counts the items; the same reads with the strings pass', async () => {
  const base = list('Heart rate', '72', 'Rhythm'), whole = readOf(same(base)), lacking = readOf(same(base)); delete lacking.extra.of[base[1].order];
  assert.deepEqual(itemsOf(whole).items.map(x => x.props === null), [false, false, false]);
  assert.deepEqual(itemsOf(lacking).items.map(x => x.props === null), [false, true, false]); // no row of strings for that order: null, not an empty set
  const free = await passOf(), rec = free.rec;
  for (const reads of [{held: readOf(base), again: readOf(same(base)), free: lacking}, {held: lacking, again: readOf(same(base)), free: readOf(same(base))}, {held: readOf(base), again: lacking, free: readOf(same(base))}]) {
    const v = verdictOf(rec, reads, config);
    assert.equal(v.result, 'unproven', v.reason); assert.equal(v.basis, null);
    holds(v, 'the strings of 1 text item were not read beside the census, so they are not compared and not taken as the same', '2 still text items compared (3 still of 3 on the held page');
  }
  assert.equal(verdictOf(rec, {held: readOf(base), again: readOf(same(base)), free: whole}, config).result, 'satisfied');
});

// THE JOINS between the visit, the record and the judge (ACTS.md, rulings 53 and 56), and the figure SHARP.named.
test('sharp, the join: where the free visit read once again, the judge compares the later read and says so; where it did not, the first', async () => {
  const basis = quoteFinder(root), p = played({at: t => t < 950 ? 1 : 0.5}); // the step falls between the last look and the look after the read
  const slow = {...p.io, read: async s => { await p.io.read(s); await p.io.sleep(60); }}, free = await freeVisit(slow, {...SHARP, firstStepMs: 900}, B);
  assert.equal(free.readAgain, true); assert.equal(free.movedTwice, false); assert.deepEqual(p.reads.map(r => r[0]), ['free', 'free-again']);
  const h = played({named: true}), held = await heldVisit(h.io, SHARP, free.E), rec = {schema: 'cardiac-layout-sharp/1', jobs: null, pagesOpen: 1, free, held};
  const base = list('Heart rate', '72', 'Rhythm'), other = same(base); other[1].props.fontSize = '19px';
  const ask = async (record, first, later) => { const files = {'.record.json': record, '.free.json': readOf(first), '.free-again.json': later && readOf(later), '.held.json': readOf(base), '.held-again.json': readOf(same(base))};
    return (await judge({tuple: {id: 'x/wide'}, config, basis, read: s => files[s] ? Buffer.from(JSON.stringify(files[s])) : null}))[0]; };
  const good = await ask(rec, other, same(base)); // the first read differs, the later one is the same: the later one counts
  assert.equal(good.result, 'satisfied', good.reason); holds(good, 'and once again because the ratio moved during the read: the later read is the one compared');
  const bad = await ask(rec, same(base), other);
  assert.equal(bad.result, 'failed', bad.reason); holds(bad, 'has fontSize "20px" on the held page and "19px" in the free visit\'s read');
  const lost = await ask(rec, same(base), null); // read again, and the later read not saved: nothing is taken from the first
  assert.equal(lost.result, 'unproven', lost.reason); holds(lost, 'a read of the text was not saved (the free visit\'s)');
  const once = await passOf(); assert.equal(once.rec.free.readAgain, false);
  const firstCounts = await ask(once.rec, other, same(base));
  assert.equal(firstCounts.result, 'failed', firstCounts.reason); assert.ok(!firstCounts.reason.includes('once again because'), firstCounts.reason);
});
test('sharp, the join: the held visit is read only where the free visit stands on a rung of the basis below it; on no rung, or with no step, the second load is looked at once and nothing waited or read', async () => {
  const onRung = await recordThrough({at: t => t < 3000 ? 1 : 0.75}, {named: true});
  assert.equal(onRung.rec.held.end, 'read'); assert.equal(onRung.held.reads.length, 2);
  const offRung = await recordThrough({at: t => t < 3000 ? 1 : 0.6}, {named: true});
  assert.deepEqual(offRung.rec.free.readAt, {buffer: [600, 360], box}); assert.equal(offRung.loads.length, 1);
  assert.equal(offRung.rec.held.end, 'not read'); assert.equal(offRung.held.now(), 0); assert.deepEqual(offRung.held.reads, []); assert.deepEqual(offRung.rec.held.top, {buffer: [1000, 600], box});
  const noStep = await recordThrough({}, {named: true});
  assert.equal(noStep.rec.held.end, 'not read'); assert.equal(noStep.held.now(), 0); assert.deepEqual(noStep.held.reads, []);
  const higher = await recordThrough({at: t => t < 3000 ? 1 : 0.75}, {named: true, at: () => 0.5});
  assert.equal(higher.rec.held.end, 'not read'); assert.deepEqual(higher.held.reads, []);
});
test('sharp, the join: the held visit is read at the ms the free visit read at, as the record holds it, and once more after that; another free visit, another ms', async () => {
  for (const [page, E] of [[STEPS, 13000], [{at: t => t < 3000 ? 1 : 0.75}, 3000 + B.afterStepMs], [{at: t => t < 700 ? 1 : 0.5}, 700]]) {
    const {rec, held} = await recordThrough(page, {named: true});
    assert.equal(rec.free.E, E); assert.equal(rec.held.end, 'read');
    assert.deepEqual(held.reads, [['held', E], ['held-again', E + SHARP.heldAgainMs]]);
    assert.deepEqual(rec.held.reads, [{suffix: 'held', atMs: E}, {suffix: 'held-again', atMs: E + SHARP.heldAgainMs}]);
  }
});
test('sharp, the figure: a reason names three differences and counts the rest; three are named with no count of more, and two as two', async () => {
  assert.equal(SHARP.named, 3);
  const base = list('a', 'b', 'c', 'd', 'e'), differs = n => { const f = same(base); for (let i = 0; i < n; i++) f[i].props.fontSize = '19px'; return f; }, named = v => v.reason.split(' has fontSize "20px" on the held page and "19px" in the free visit\'s read').length - 1;
  const five = (await passOf({texts: {held: base, again: same(base), free: differs(5)}})).v;
  assert.equal(five.result, 'failed', five.reason); assert.equal(named(five), 3, five.reason); holds(five, '5 differences. the item "a" in p.line', 'the item "c" in p.line has fontSize "20px" on the held page and "19px" in the free visit\'s read; and 2 more. ');
  assert.ok(!five.reason.includes('the item "d" in p.line') && !five.reason.includes('the item "e" in p.line'), five.reason); assert.equal(five.facts.comparison.faultCount, 5);
  const three = (await passOf({texts: {held: base, again: same(base), free: differs(3)}})).v;
  assert.equal(named(three), 3, three.reason); holds(three, '3 differences. '); assert.ok(!/; and \d+ more\. /.test(three.reason), three.reason);
  const two = (await passOf({texts: {held: base, again: same(base), free: differs(2)}})).v;
  assert.equal(named(two), 2, two.reason); holds(two, '2 differences. '); assert.ok(!/; and \d+ more\. /.test(two.reason), two.reason);
});

// THE KIT'S OWN RECORD (ACTS.md, ruling 54). Where the scene's host holds no canvas, the reading hears what the kit's record of
// the view says of a scene (tree.mjs, levelSeen: load.tree.fallback.atStart) and prints it: the two words do not agree, or the
// record says nothing. The live page no-canvas-speaks holds the same words in a real browser.
test('sharp, the kit\'s record: with no canvas of the scene, a record of the visit whose look at the level holds the scene\'s readout with a pixel ratio is heard and printed as not agreeing; a record that says nothing of one is said so', async () => {
  const {kitSpeaksOf} = await import('./sharp.mjs'), basis = quoteFinder(root), {rec} = await passOf({page: {inHost: 0}});
  assert.equal(rec.free.end, 'no canvas');
  const look = over => ({load: {tree: {fallback: {atStart: {atMs: 1, path: '/x', named: false, readout: 'said', pixelRatio: 0.75, ...over}}}}});
  const ask = async visit => (await judge({tuple: {id: 'x/wide'}, config, basis, visit, read: s => s === '.record.json' ? Buffer.from(JSON.stringify(rec)) : null}))[0];
  const speaks = await ask(look({}));
  assert.equal(speaks.result, 'unproven', speaks.reason); assert.equal(speaks.basis, undefined);
  holds(speaks, 'nothing was read: there is no canvas of the scene on this view', 'The kit\'s own record speaks of a scene here: its look at the level when the reading began holds the scene\'s readout with canvas.pixelRatio 0.75; the two words do not agree. ');
  assert.ok(!speaks.reason.includes('says nothing of a scene\'s canvas here'), speaks.reason);
  assert.equal(kitSpeaksOf(look({})), 'its look at the level when the reading began holds the scene\'s readout with canvas.pixelRatio 0.75');
  // Its twins: no readout, a readout that threw (each with no pixel ratio, as the kit writes them, and with one, which the reading
  // must not hear either), a readout with no pixel ratio of a canvas, a record with no look, no record.
  for (const visit of [look({readout: 'no readout', pixelRatio: null}), look({readout: 'the readout threw', pixelRatio: null}), look({readout: 'no readout'}), look({readout: 'the readout threw'}),
    look({pixelRatio: null}), look({pixelRatio: undefined}), look({pixelRatio: '0.75'}), {load: {tree: {}}}, {}, undefined]) {
    assert.equal(kitSpeaksOf(visit), null, JSON.stringify(visit));
    const silent = await ask(visit);
    assert.equal(silent.result, 'unproven', silent.reason);
    holds(silent, 'nothing was read: there is no canvas of the scene on this view', 'The kit\'s own record of the view says nothing of a scene\'s canvas here. ');
    assert.ok(!silent.reason.includes('speaks of a scene here'), silent.reason);
  }
});
