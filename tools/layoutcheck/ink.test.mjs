// Runs under `npm test` (Vitest) and under `node --test`. No browser: the ink reading on pictures made here.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {colour, inkOf, sameLayout, witness} from './ink.mjs';
import {followsTimeSentence} from './judge.mjs';

const W = 40, H = 30, ground = [20, 19, 17];
const picture = (paint = () => null) => {
  const data = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = paint(x, y) ?? ground; data.set(c, (y * W + x) * 3); }
  return {data, width: W, height: H};
};
const style = {color: 'rgb(243, 240, 233)'};
const census = chars => ({runs: [{text: chars.map(c => c[0]).join(''), parentDesc: 'p', style, opacity: 1, visible: [0, 0, W, H], chars}]});
const letter = (x, y) => x >= 5 && x < 12 && y >= 8 && y < 20 ? [243, 240, 233] : null; // a 12 px tall block in the box of 'E'
const E = ['E', 4, 4, 10, 20];

test('ink is the difference between the page as shown and the page with its text hidden', () => {
  const b = picture(), shown = picture(letter);
  const [row] = inkOf({a1: shown, a2: shown, b, census: census([E])});
  assert.deepEqual([row.characters, row.noInk, row.witnesses, row.paintedCapPx, row.smallestWitness], [1, 0, 1, 12, 'E']);
});
test('a character that changes nothing has no ink, whatever its box says', () => {
  const b = picture();
  const [row] = inkOf({a1: b, a2: b, b, census: census([E])});
  assert.deepEqual([row.noInk, row.paintedCapPx], [1, 0]);
});
test('faint ink under a quarter of the declared contrast is not ink', () => {
  const b = picture(), faint = picture((x, y) => letter(x, y) && [60, 59, 57]); // 40 of 223 levels
  assert.equal(inkOf({a1: faint, a2: faint, b, census: census([E])})[0].noInk, 1);
  const enough = picture((x, y) => letter(x, y) && [80, 79, 77]); // 60 of 223 levels
  assert.equal(inkOf({a1: enough, a2: enough, b, census: census([E])})[0].noInk, 0);
});
test('pixels that differ between the two still pictures are counted as moving and prove nothing', () => {
  const b = picture(), a1 = picture(letter), a2 = picture();
  const [row] = inkOf({a1, a2, b, census: census([E])});
  assert.equal(row.moving, 7 * 12); assert.equal(row.noInk, 1);
});
test('a character partly outside what the window lets through is cut, not judged', () => {
  const b = picture(), shown = picture(letter), c = census([E]); c.runs[0].visible = [0, 0, W, 15];
  const [row] = inkOf({a1: shown, a2: shown, b, census: c});
  assert.deepEqual([row.cut, row.characters, row.noInk], [1, 0, 0]);
});
test('the smallest capital or digit of a node is its painted capital height; lower-case letters are not witnesses', () => {
  const b = picture(), shown = picture((x, y) => letter(x, y) ?? (x >= 25 && x < 30 && y >= 14 && y < 20 ? [243, 240, 233] : null));
  const [row] = inkOf({a1: shown, a2: shown, b, census: census([E, ['7', 24, 4, 8, 20], ['a', 14, 4, 8, 20]])});
  assert.deepEqual([row.witnesses, row.paintedCapPx, row.smallestWitness, row.noInk], [2, 6, '7', 1]);
  assert.equal(witness('Q'), false); assert.equal(witness('J'), false); assert.equal(witness('x'), false); assert.equal(witness('0'), true);
});
test('pictures of different sizes are refused', () => {
  const small = {data: Buffer.alloc(3), width: 1, height: 1};
  assert.throws(() => inkOf({a1: picture(), a2: picture(), b: small, census: census([E])}), /not one size/);
});
test('colours are read in the forms the browser gives', () => {
  assert.deepEqual(colour('rgb(243, 240, 233)'), [243, 240, 233, 1]);
  assert.deepEqual(colour('rgba(0, 0, 0, 0)'), [0, 0, 0, 0]);
  assert.deepEqual(colour('color(srgb 1 0.5 0 / 0.5)'), [255, 127.5, 0, 0.5]);
  assert.equal(colour('oklch(0.7 0.1 30)'), null);
});
test('the still page must lay out as the plain page, item for item', () => {
  const page = dx => ({elements: [{desc: 'section.panel', rect: [10 + dx, 20, 300, 200]}], runs: [{text: 'Rate 72', rect: [20, 30, 60, 20]}]});
  assert.equal(sameLayout(page(0), page(0)).equal, true);
  assert.equal(sameLayout(page(0), page(1)).equal, false);
  assert.equal(sameLayout(page(0), {...page(0), runs: []}).equal, false);
});

// Elements that follow time. Each page: a panel with its words, a bar in the bottom line (element 1) and, in some, a clock (element 2).
const timed = ({mark = null, left = 300, width = 40, holdsText = false, clock = null, clockLeft = 500, words = '0.0 s', child = null} = {}) => ({
  elements: [{i: 4, desc: 'section.panel', rect: [10, 20, 300, 200]},
    {i: 7, desc: 'div.bar', rect: [left, 700, width, 4], ...(mark !== null ? {followsTime: mark, holdsText} : {})},
    ...(child !== null ? [{i: 8, desc: 'i', rect: [left + child, 700, 8, 4]}] : []),
    ...(clock !== null ? [{i: 9, desc: 'div.clock', rect: [clockLeft, 690, 96, 20], ...(clock ? {followsTime: clock, holdsText: true} : {})}] : [])],
  runs: [{text: 'Rate 72', rect: [20, 30, 60, 20], ancestors: [4]},
    ...(holdsText ? [{text: 'Now', rect: [left, 698, 30, 8], ancestors: [7]}] : []),
    ...(clock !== null ? [{text: words, rect: [clockLeft, 690, words.length * 8, 20], ancestors: [9]}] : [])]});
test('a screen with no element that follows time lets off none, and says zero', () => {
  const r = sameLayout(timed(), timed());
  assert.equal(r.equal, true); assert.deepEqual(r.followsTime, {place: 0, words: 0, named: [], broken: []});
  assert.match(followsTimeSentence(r), /^elements let off as following time: 0$/);
});
test('an unmarked element that stands elsewhere at the still address fails as it always did', () => {
  const r = sameLayout(timed({left: 360}), timed({left: 300}));
  assert.equal(r.equal, false); assert.match(r.why, /div\.bar 360,700,40,4 \| still: div\.bar 300,700,40,4/);
  assert.equal(r.followsTime.place + r.followsTime.words, 0); assert.deepEqual(r.followsTime.broken, []);
});
test('marked place: its place may differ; it is counted and named', () => {
  const r = sameLayout(timed({mark: 'place', left: 360}), timed({mark: 'place', left: 300}));
  assert.equal(r.equal, true); assert.equal(r.followsTime.place, 1);
  assert.deepEqual(r.followsTime.named, [{element: 'div.bar', value: 'place', placeDiffers: true, plain: [360, 700, 40, 4], still: [300, 700, 40, 4]}]);
  assert.equal(followsTimeSentence(r), 'elements let off as following time: 1 (1 marked place: div.bar)');
});
test('marked place with text in it is not let off, and the finding names the condition', () => {
  const r = sameLayout(timed({mark: 'place', left: 360, holdsText: true}), timed({mark: 'place', left: 300, holdsText: true}));
  assert.equal(r.equal, false); assert.equal(r.followsTime.place, 0); assert.equal(r.followsTime.broken.length, 1);
  assert.match(r.why, /div\.bar carries data-follows-time="place" and breaks its own condition: an element marked "place" holds no text/);
  // Standing still does not save it: the mark's own condition is broken, and that alone is a finding.
  const stood = sameLayout(timed({mark: 'place', holdsText: true}), timed({mark: 'place', holdsText: true}));
  assert.equal(stood.equal, false); assert.match(stood.why, /holds no text/);
  // Text at one address only is text.
  assert.equal(sameLayout({...timed({mark: 'place', holdsText: true}), runs: timed().runs}, timed({mark: 'place'})).equal, false);
});
test('marked place whose size differs is not let off, and the finding names the condition', () => {
  for (const [a, b] of [[{width: 64}, {width: 40}], [{}, {}]]) {
    const plain = timed({mark: 'place', left: 360, ...a}), still = timed({mark: 'place', left: 300, ...b});
    if (a.width === undefined) still.elements[1].rect[3] = 6; // the height alone
    const r = sameLayout(plain, still);
    assert.equal(r.equal, false); assert.equal(r.followsTime.place, 0);
    assert.match(r.why, /breaks its own condition: an element marked "place" keeps its width and height; this one is (64 x 4|40 x 4) px at the plain address and (40 x 4|40 x 6) px at the still one/);
  }
});
test('the mark lets off the element that carries it and nothing inside it', () => {
  const r = sameLayout(timed({mark: 'place', child: 12}), timed({mark: 'place', child: 4}));
  assert.equal(r.equal, false); assert.equal(r.followsTime.place, 1); assert.match(r.why, /plain: i 312,700,8,4 \| still: i 304,700,8,4/);
});
test('marked words: its words may differ, their number too; its box may not', () => {
  const r = sameLayout(timed({clock: 'words', words: '1.4 s'}), timed({clock: 'words', words: '0.0 s'}));
  assert.equal(r.equal, true); assert.equal(r.followsTime.words, 1); assert.equal(r.followsTime.named[0].wordsDiffer, true);
  assert.equal(followsTimeSentence(r), 'elements let off as following time: 1 (1 marked words: div.clock)');
  const more = timed({clock: 'words', words: '1.4 s'}); more.runs.push({text: 'held', rect: [560, 690, 32, 20], ancestors: [9]});
  assert.equal(sameLayout(more, timed({clock: 'words'})).equal, true);
  const moved = sameLayout(timed({clock: 'words', words: '1.4 s', clockLeft: 520}), timed({clock: 'words', words: '0.0 s'}));
  assert.equal(moved.equal, false); assert.equal(moved.followsTime.words, 0);
  assert.match(moved.why, /div\.clock carries data-follows-time="words" and breaks its own condition: an element marked "words" keeps its box \(left, top, width, height\); this one is 520, 690, 96, 20 at the plain address and 500, 690, 96, 20 at the still one/);
  // Unmarked, the same words fail as they always did; and words outside the marked box are compared as ever.
  assert.equal(sameLayout(timed({clock: false, words: '1.4 s'}), timed({clock: false, words: '0.0 s'})).equal, false);
  const other = timed({clock: 'words'}); other.runs[0].text = 'Rate 73';
  assert.equal(sameLayout(other, timed({clock: 'words'})).equal, false);
});
test('a mark with another value, or at one address only, is a finding and lets nothing off', () => {
  const odd = sameLayout(timed({mark: 'time', left: 360}), timed({mark: 'time', left: 300}));
  assert.equal(odd.equal, false); assert.match(odd.why, /the value "time" is not one of "place" and "words"/);
  const one = sameLayout(timed({left: 360}), timed({mark: 'place', left: 300}));
  assert.equal(one.equal, false); assert.match(one.why, /carries the mark at one address only \(plain null, still "place"\)/);
  const both = sameLayout(timed({mark: 'place', left: 360, clock: 'words', words: '1.4 s', clockLeft: 520}), timed({mark: 'place', clock: 'words'}));
  assert.equal(both.followsTime.place, 1); assert.equal(both.followsTime.broken.length, 1);
  assert.equal(followsTimeSentence(both), 'elements let off as following time: 1 (1 marked place: div.bar); marked but not let off: 1 (div.clock, marked words: an element marked "words" keeps its box (left, top, width, height); this one is 520, 690, 96, 20 at the plain address and 500, 690, 96, 20 at the still one)');
});
test('where the two addresses do not hold the same elements, no mark is read', () => {
  const r = sameLayout(timed({mark: 'place', left: 360, child: 4}), timed({mark: 'place', left: 300}));
  assert.equal(r.equal, false); assert.equal(r.followsTime.place, 0); assert.match(r.followsTime.notRead, /no mark was read/);
  assert.equal(followsTimeSentence(null), 'elements let off as following time: not read');
});
