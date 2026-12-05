// Runs under `npm test` (Vitest) and under `node --test`. No browser.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {centreFaults, pastWindow, NO_RULED_CENTRE_AT_WIDE, STAGE_RULE} from './judge.mjs';

const W = 1920, H = 1080, small = [815, 375, 1105, 750], big = [686, 104, 1234, 810]; // the two hearts measured on 5f8f38c at wide

test('a screen with no ruled centre at wide is not failed for where its heart stands, and is flagged', () => {
  const a = centreFaults({screen: 'IN-1', band: 'wide', box: small, W, H, topShare: 0.55});
  assert.equal(a.unruled, true); assert.deepEqual(a.bad, []); assert.equal(a.cy.toFixed(4), '0.5208');
});
test('the same heart on a screen with a ruled centre fails at wide', () => {
  const a = centreFaults({screen: 'FI-4', band: 'wide', box: small, W, H, topShare: 0.55});
  assert.equal(a.unruled, false); assert.equal(a.bad.length, 1); assert.match(a.bad[0], /0\.5208 of the height, outside 0\.411/);
  assert.deepEqual(centreFaults({screen: 'FI-4', band: 'wide', box: big, W, H, topShare: 0.55}).bad, []);
});
test('no ruled centre excuses nothing else, and nothing below wide', () => {
  assert.match(centreFaults({screen: 'IN-1', band: 'wide', box: [0, 375, 290, 750], W, H, topShare: 0.55}).bad.join(), /touches the edge/);
  const m = centreFaults({screen: 'IN-1', band: 'medium', box: [495, 500, 785, 790], W: 1280, H: 800, topShare: 0.55});
  assert.equal(m.unruled, false); assert.match(m.bad.join(), /outside 0\.361 to 0\.55/);
  const p = centreFaults({screen: 'IN-1', band: 'sheets', box: [77, 300, 312, 600], W: 390, H: 844, topShare: 0.55});
  assert.equal(p.unruled, false); assert.match(p.bad.join(), /below the top 0\.55/);
});
test('the list is the eighteen screens the lead named and the range is not widened', () => {
  assert.equal(NO_RULED_CENTRE_AT_WIDE.length, 18); assert.equal(new Set(NO_RULED_CENTRE_AT_WIDE).size, 18);
  for (const s of ['FI-1', 'FI-11', 'PL-1', 'PL-7', 'IN-2', 'IN-3']) assert.equal(NO_RULED_CENTRE_AT_WIDE.includes(s), false);
  assert.deepEqual(STAGE_RULE, {middleX: 0.5, toleranceX: 0.05, wideY: 0.411, toleranceY: 0.05, mediumY: [0.361, 0.55]});
});

test('a box out of view inside a clipping box that stands inside the window is not past the window', () => {
  // TW-4 at 1280 x 800 on 5f8f38c: the figure's own box ends at 924.4, the scrolling pane that holds it ends at 500.
  const pane = {scrolls: true, box: [864, 220, 1210, 500], clips: [true, true]};
  assert.deepEqual(pastWindow([864.125, 506.703, 345.781, 417.719], [pane], 1280, 800), [0, 0, 0, 0]);
  // partly in view in the pane: still nothing past the window
  assert.deepEqual(pastWindow([864.125, 400, 345.781, 600], [pane], 1280, 800), [0, 0, 0, 0]);
});
test('a scrolling box whose edge lies on the window\'s edge is the cutter: a row out of view inside it is not past the window', () => {
  // Lead's ruling of 5 December 2026, 1:16 AM MT. 390 x 844: the sheet's own body ends on the window's bottom edge and the census lists it.
  const row = [17, 857.4, 356, 46], body = bottom => ({scrolls: true, onWindowEdge: true, box: [17, 577, 373, bottom], clips: [true, true]});
  assert.deepEqual(pastWindow(row, [body(844)], 390, 844), [0, 0, 0, 0]);
  assert.deepEqual(pastWindow(row, [body(843.6)], 390, 844), [0, 0, 0, 0]);
  assert.equal(pastWindow(row, [body(844.4)], 390, 844).every(x => x <= 0.5), true); // within half a pixel
  // the same row with the body not listed (a box that does not lie on the edge, or cannot scroll, is not): cut by the window as before
  assert.deepEqual(pastWindow(row, [], 390, 844).map(x => Math.round(x * 10) / 10), [0, 0, 0, 59.4]);
  // a scrolling body whose own edge lies 28 px past the window: what it holds is past the window by that much
  assert.deepEqual(pastWindow(row, [body(872)], 390, 844), [0, 0, 0, 28]);
});
test('a box really painted past the window is, with or without a clipping box', () => {
  assert.deepEqual(pastWindow([100, 700, 200, 150], [], 1280, 800), [0, 0, 0, 50]);
  assert.deepEqual(pastWindow([100, 700, 200, 150], undefined, 1280, 800), [0, 0, 0, 50]);
  const tall = {scrolls: false, box: [0, 600, 1280, 900], clips: [true, true]}; // a clipping box that itself passes the window
  assert.deepEqual(pastWindow([100, 700, 200, 250], [tall], 1280, 800), [0, 0, 0, 100]);
  const acrossOnly = {scrolls: true, box: [0, 0, 390, 300], clips: [true, false]}; // clips across, not down
  assert.deepEqual(pastWindow([0, 100, 453, 800], [acrossOnly], 390, 844), [0, 0, 0, 56]);
});
test('a census saved without the clipping boxes is read against the box\'s own edges', () => {
  assert.deepEqual(pastWindow([864.125, 506.703, 345.781, 417.719], [{i: 42, desc: 'section', scrolls: true}], 1280, 800).map(v => Math.round(v * 10) / 10), [0, 0, 0, 124.4]);
});
