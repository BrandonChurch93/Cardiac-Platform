// Runs under `npm test` (Vitest) and under `node --test`. No browser: the pictures are made here.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {outlineOf, STAGE} from './outline.mjs';

const picture = (w, h, fill) => { const data = Buffer.alloc(w * h * 3); for (let i = 0; i < w * h; i++) data.set(fill, i * 3); return {data, width: w, height: h}; };
const paint = (p, [l, t, r, b], rgb) => { for (let y = t; y < b; y++) for (let x = l; x < r; x++) p.data.set(rgb, (y * p.width + x) * 3); };

test('the heart is the largest body that changes when the canvases are hidden', () => {
  const b = picture(40, 30, [7, 6, 5]), c = picture(40, 30, [20, 19, 17]);
  paint(b, [10, 5, 22, 20], [122, 44, 34]);   // tissue: 12 x 15
  paint(b, [30, 2, 33, 4], [200, 200, 200]);  // a small bright body elsewhere in a canvas
  paint(b, [10, 22, 22, 28], [30, 20, 12]);   // reflection: sum 62, changed, but not over 80
  paint(b, [0, 28, 6, 30], [30, 22, 18]);     // sum 70: between
  paint(b, [34, 20, 40, 30], [240, 240, 240]); paint(c, [34, 20, 40, 30], [240, 240, 240]); // a bright panel edge: does not change, so no body
  const o = outlineOf({b, c});
  assert.deepEqual(o.heart, {pixels: 180, box: [10, 5, 22, 20]});
  assert.equal(o.bodies, 2);
  assert.deepEqual(o.nextBodies, [{pixels: 6, box: [30, 2, 33, 4]}]);
  assert.equal(o.pixelsOutsideHeart, 6);
  assert.equal(o.betweenPixels, 12);
  assert.equal(o.bodySum, STAGE.bodySum);
});

test('bodies that touch only at a corner are one body; no body gives no heart', () => {
  const b = picture(10, 10, [7, 6, 5]), c = picture(10, 10, [7, 6, 5]);
  assert.equal(outlineOf({b, c}).heart, null);
  paint(b, [1, 1, 3, 3], [150, 60, 50]); paint(b, [3, 3, 5, 5], [150, 60, 50]);
  assert.deepEqual(outlineOf({b, c}).heart, {pixels: 8, box: [1, 1, 5, 5]});
});

test('pictures of different sizes are refused', () => {
  assert.throws(() => outlineOf({b: picture(4, 4, [0, 0, 0]), c: picture(4, 5, [0, 0, 0])}), /not one size/);
});

test('a pixel that changed outside every canvas joins no body and is counted apart', () => {
  const b = picture(12, 8, [20, 19, 17]), c = picture(12, 8, [20, 19, 17]);
  for (const [x, y] of [[2, 2], [3, 2], [2, 3], [3, 3]]) b.data.set([200, 90, 80], (y * 12 + x) * 3);   // inside the canvas
  for (const [x, y] of [[9, 5], [10, 5], [9, 6], [10, 6], [8, 5]]) b.data.set([120, 110, 90], (y * 12 + x) * 3); // outside it
  const o = outlineOf({b, c, canvases: [[1, 1, 5, 5]]});
  assert.deepEqual(o.heart, {pixels: 4, box: [2, 2, 4, 4]});
  assert.equal(o.bodies, 1);
  assert.equal(o.changedOutsideEveryCanvas, 5);
  assert.equal(outlineOf({b, c}).bodies, 2);
});
