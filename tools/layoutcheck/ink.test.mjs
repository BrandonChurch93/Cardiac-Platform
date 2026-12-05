// Runs under `npm test` (Vitest) and under `node --test`. No browser: the ink reading on pictures made here.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {colour, inkOf, sameLayout, witness} from './ink.mjs';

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
