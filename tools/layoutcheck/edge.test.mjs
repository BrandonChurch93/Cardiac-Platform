// Runs under `npm test` (Vitest) and under `node --test`. No browser: pictures made here.
//
// Lead's ruling (4 December 2026, 9:43 PM MT, point 5): "the ink decides, not the font's box. A row whose character box stands
// over the scrolling box's edge by no more than the font box exceeds the line, and whose ink lies whole inside, is whole; the
// judge prints both numbers. A row whose ink is cut, even by 1 px, still fails. If the judge cannot read the ink of that row it
// says unproven, not failed."
// And at 10:41 PM MT: "the picture with the text hidden is taken twice. If the two hidden pictures differ anywhere in the edge row,
// the page is not still there, and the cell reads UNPROVEN and says so ("the page changes without the text"); it does not fail. The
// cell fails only when the two hidden pictures agree and the shown one differs in the edge row. ... the failure says what the
// picture shows, "ink reaches the edge row; the picture cannot tell cut from touching", and never "cut"."
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {inkOf} from './ink.mjs';
import {mergeStops, textAfterScroll} from './scroll.mjs';

const W = 40, H = 30, ground = [20, 19, 17], white = [243, 240, 233];
const picture = (paint = () => null) => { const data = Buffer.alloc(W * H * 3); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) data.set(paint(x, y) ?? ground, (y * W + x) * 3); return {data, width: W, height: H}; };
const style = {color: 'rgb(243, 240, 233)'};
// One character whose box is 20 px tall, from y 4 to 24. The scrolling box lets through y 6 to 30: the box stands 2 px over its top.
// What the census calls visible is the row's own box as far as it shows: here y 6 to 24, not down to the box's far edge.
const E = ['E', 4, 4, 10, 20];
const census = (chars, lineHeightPx, visible = [0, 6, W, 18]) => ({runs: [{text: chars.map(c => c[0]).join(''), parentDesc: 'p', style, opacity: 1, visible, chars, lineHeightPx}]});
const block = (from, to) => (x, y) => x >= 5 && x < 12 && y >= from && y < to ? white : null;
const read = (paint, c, edge = [6, 30], hidden = () => null, hiddenAgain = hidden) => inkOf({a1: picture((x, y) => paint(x, y) ?? hidden(x, y)), a2: picture(paint), a3: picture(paint), b: picture(hidden), b2: picture(hiddenAgain), census: c, perChar: true, edge})[0];

test('box over the edge by no more than the font box exceeds the line, ink whole inside: read, and both numbers kept', () => {
  // Line 16 px, font box 20 px: the font box exceeds its line by 2 px a side. Ink from y 8 to 19: two clear rows under the edge.
  const row = read(block(8, 20), census([E], 16));
  assert.equal(row.states, 'k'); assert.deepEqual(row.caps, [[0, 12]]);
  assert.deepEqual(row.edges, [[0, {side: 'top', boxOverEdgePx: 2, fontOverLinePx: 4, allowedPx: 2, inkClearPx: 2}]]);
});
test('ink that reaches the edge row fails, even by 1 px: the picture cannot tell cut from touching', () => {
  assert.equal(read(block(6, 20), census([E], 16)).states, 'x');
  // One pixel in the edge row a single level off, far under the ink threshold, is still a change the text made there.
  const faint = (x, y) => block(8, 20)(x, y) ?? (x === 7 && y === 6 ? [21, 19, 17] : null);
  assert.equal(read(faint, census([E], 16)).states, 'x');
  assert.deepEqual(read(block(7, 20), census([E], 16)).edges, [[0, {side: 'top', boxOverEdgePx: 2, fontOverLinePx: 4, allowedPx: 2, inkClearPx: 1}]]);
});
test('box over the edge by more than the font box exceeds the line: cut as before, whatever the ink', () => {
  assert.equal(read(block(8, 20), census([E], 18)).states, 'c');   // exceeds its line by 2 px, 1 px on a side; over by 2
  // The browser sets the box on whole pixels: 3 px in all can stand 2 px on one side and 1 px on the other.
  assert.equal(read(block(8, 20), census([E], 17)).states, 'k'); assert.equal(read(block(8, 20), census([E], 17)).edges[0][1].allowedPx, 2);
  assert.equal(read(block(8, 20), census([E], 20)).states, 'c');   // does not exceed its line
  assert.equal(read(block(8, 20), census([E], null)).states, 'c'); // line height not a number of px ("normal")
  assert.equal(read(block(8, 20), census([E])).states, 'c');       // not recorded
});
test('no edge of a scrolling box given, no second hidden picture, or the cut is made by something else, or sideways: cut as before', () => {
  assert.equal(inkOf({a1: picture(block(8, 20)), a2: picture(block(8, 20)), b: picture(), b2: picture(), census: census([E], 16), perChar: true})[0].states, 'c');
  assert.equal(inkOf({a1: picture(block(8, 20)), a2: picture(block(8, 20)), b: picture(), census: census([E], 16), perChar: true, edge: [6, 30]})[0].states, 'c');
  assert.equal(read(block(9, 20), census([E], 16, [0, 7, W, 17]), [5, 30]).states, 'c'); // what cuts it at y 7 is not the scrolling box (edge at 5)
  assert.equal(read(block(8, 20), census([E], 16, [6, 6, W - 6, 18])).states, 'c');      // cut on its left as well
});
test('a character that is not a plain letter, digit or sign is not read at the edge: a mark of its own could lie beyond it', () => {
  assert.equal(read(block(8, 20), census([['É', 4, 4, 10, 20]], 16)).states, 'u');
});
test('the bottom edge the same; a box that is the border wide: the edge is where the box stops showing, inside its border', () => {
  const g = ['g', 4, 4, 10, 20], low = census([g], 16, [0, 4, W, 18]);
  assert.equal(read(block(10, 21), low, [0, 22]).states, 'k');
  assert.deepEqual(read(block(10, 21), low, [0, 22]).edges, [[0, {side: 'bottom', boxOverEdgePx: 2, fontOverLinePx: 4, allowedPx: 2, inkClearPx: 1}]]);
  assert.equal(read(block(10, 22), low, [0, 22]).states, 'x');
  // A 1 px border: the census lets the row through from y 5, the box shows from y 6. Ink at y 6 reaches the edge.
  assert.equal(read(block(6, 20), census([E], 16, [0, 5, W, 19])).states, 'x');
  assert.equal(read(block(8, 20), census([E], 16, [0, 5, W, 19])).states, 'k');
});
test('the two hidden pictures differ in the edge row: the page changes without the text; neither whole nor failed', () => {
  const blink = (x, y) => x === 9 && y === 6 ? [21, 19, 17] : null; // one pixel of the edge row, one level, in the second hidden picture only
  assert.equal(read(block(8, 20), census([E], 16), [6, 30], () => null, blink).states, 'w');   // ink clear of the edge: still not whole
  assert.equal(read(block(6, 20), census([E], 16), [6, 30], () => null, blink).states, 'w');   // ink at the edge: still not failed
  // A change outside the edge row, or outside the character's width, does not unsettle the edge.
  assert.equal(read(block(8, 20), census([E], 16), [6, 30], () => null, (x, y) => x === 9 && y === 12 ? [90, 90, 90] : null).states, 'k');
  assert.equal(read(block(8, 20), census([E], 16), [6, 30], () => null, (x, y) => x === 30 && y === 6 ? [90, 90, 90] : null).states, 'k');
});
test('a character at the edge that paints nothing in view has no ink', () => {
  assert.equal(read(() => null, census([E], 16)).states, 'n');
});
test('an edge that falls inside a pixel row: that row and the next must both be clear', () => {
  const c = census([E], 15, [0, 6.4, W, 17.6]); // exceeds its line by 5 px, 3 px on a side; over by 2.4
  assert.equal(read(block(8, 20), c, [6.4, 30]).states, 'k');
  assert.equal(read(block(7, 20), c, [6.4, 30]).states, 'x');
  assert.equal(read(block(8, 20), c, [6.4, 30]).edges[0][1].inkClearPx, 1.6);
});

// The same through the stops of a scrolling box.
const run = (text, n) => ({order: 3, text, parentDesc: 'p', parent: 7, style: {fontSize: 16}, chars: Array(n).fill(['A', 0, 0, 8, 12])});
const box = stops => ({n: 0, i: 5, desc: 'div.scroller', role: null, markedBy: 2, started: [0, 0], putBack: [0, 0], stopsWanted: stops.length, bothWays: false,
  stops: stops.map((s, k) => ({k, sameBoxAsBefore: true, shown: 'a', hidden: 'b', outOfView: [], elements: [], ...s}))});
const at = (side, clear, over = 4) => ({side, boxOverEdgePx: over, fontOverLinePx: 7, allowedPx: 4, inkClearPx: clear});
const ink = (states, edges = []) => ({colourRead: true, states, caps: [...states].map((s, k) => [k, 11]).filter((x, k) => 'ik'.includes(states[k])), edges});
const rowOf = (text, states, edges) => [{runs: [run(text, states.length)], ink: [ink(states, edges)]}];
const after = stops => textAfterScroll([mergeStops(box(stops))], 3, [5]);

test('a row is whole when its ink lay whole inside at the edge, and the reading carries both numbers', () => {
  const r = after([{runs: [run('Row', 3)], ink: [ink('kki', [[0, at('top', 3)], [1, at('top', 2)]])]}]);
  assert.equal(r.reading, 'whole'); assert.equal(r.text.paintedCapPx, 11);
  assert.deepEqual(r.text.overEdge, {characters: 2, boxOverEdgePx: 4, fontOverLinePx: 7, allowedPx: 4, inkClearPx: 2});
  assert.match(r.why, /2 character box\(es\) stood over the edge of div\.scroller by 4 px or less/); assert.match(r.why, /exceeds its line \(7 px, 4 px on a side\)/); assert.match(r.why, /clear of the edge by 2 px or more/);
});
test('a character whole in view at another stop needs no edge reading', () => {
  const r = after([{runs: [run('Row', 3)], ink: [ink('xki', [[0, at('top', 0)], [1, at('top', 2)]])]}, {runs: [run('Row', 3)], ink: [ink('iio')]}]);
  assert.equal(r.reading, 'whole'); assert.equal(r.text.overEdge, undefined);
});
test('ink in the edge row at every stop fails, in the words of the ruling, and says by how much the box stood over and what the font allows', () => {
  const r = after([{runs: [run('Row', 3)], ink: [ink('xki', [[0, at('top', 0)], [1, at('top', 2)]])]}, {runs: [run('Row', 3)], ink: [ink('ooo')]}]);
  assert.equal(r.reading, 'ink at the edge'); assert.deepEqual(r.text.inkAtEdge, {characters: 1, boxOverEdgePx: 4, fontOverLinePx: 7, allowedPx: 4});
  assert.match(r.why, /^ink reaches the edge row; the picture cannot tell cut from touching: 1 of 3 character\(s\) at the edge of div\.scroller/);
  assert.doesNotMatch(r.why.replace('cannot tell cut from touching', ''), /\bcut\b/);
});
test('a character the judge could not read at the edge leaves the row unproven, not failed; a character cut by more still fails', () => {
  const u = after([{runs: [run('Été', 3)], ink: [ink('uii', [[0, at('top', null)]])]}]);
  assert.equal(u.reading, 'unproven'); assert.match(u.why, /1 character\(s\) stand over the edge/);
  assert.equal(after([{runs: [run('Été', 3)], ink: [ink('uic', [[0, at('top', null)]])]}]).reading, 'not reached');
  assert.equal(after([{runs: [run('Été', 3)], ink: [ink('uix', [[0, at('top', null)], [2, at('top', 0)]])]}]).reading, 'ink at the edge');
});
test('a page that changes without the text at the edge row leaves the row unproven, and says so', () => {
  const w = after(rowOf('Row', 'wki', [[0, at('top', null)], [1, at('top', 2)]]));
  assert.equal(w.reading, 'unproven'); assert.match(w.why, /the page changes without the text/);
  assert.equal(after(rowOf('Row', 'wxi', [[0, at('top', null)], [1, at('top', 0)]])).reading, 'ink at the edge');
});
test('the stop that stands where the box stood on arrival is kept, character by character, for the rule of the first row', () => {
  const b = mergeStops({...box([{at: [0, 0], runs: [run('Row', 3)], ink: [ink('kki')]}, {at: [0, 20], runs: [run('Row', 3)], ink: [ink('ooc')]}]), started: [0, 0]});
  assert.equal(b.arrival.get(3), 'kki');
  assert.equal(mergeStops({...box([{at: [0, 20], runs: [run('Row', 3)], ink: [ink('kki')]}]), started: [0, 0]}).arrival.size, 0);
});
