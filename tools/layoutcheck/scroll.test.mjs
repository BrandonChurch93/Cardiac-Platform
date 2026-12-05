// Unit tests of the reading of the judge's own scrolling (scroll.mjs). No browser.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {mergeStops, textAfterScroll, elementAfterScroll} from './scroll.mjs';

const run = (order, text, n) => ({order, text, parentDesc: 'p', parent: 7, style: {fontSize: 16}, chars: Array(n).fill(['A', 0, 0, 8, 12])});
const ink = (states, cap = 11) => ({colourRead: true, states, caps: [...states].map((s, k) => [k, cap]).filter((x, k) => states[k] === 'i')});
const box = (stops, extra = {}) => ({n: 0, i: 5, desc: 'div.scroller', role: null, markedBy: 2, started: [0, 0], putBack: [0, 0], stopsWanted: stops.length, bothWays: false,
  stops: stops.map((s, k) => ({k, sameBoxAsBefore: true, shown: 'a', hidden: 'b', runs: [], ink: [], outOfView: [], elements: [], ...s})), ...extra});

test('a text node is whole when each character was inked at some stop, not needing one stop to show all', () => {
  const b = mergeStops(box([{runs: [run(3, 'ABCD', 4)], ink: [ink('iicc')]}, {runs: [run(3, 'ABCD', 4)], ink: [ink('ooii', 12)]}]));
  const r = textAfterScroll([b], 3, [7, 5, 2]);
  assert.equal(r.reading, 'whole'); assert.equal(r.text.paintedCapPx, 11);
});
test('a character never whole in view at any stop leaves the node not reached', () => {
  const b = mergeStops(box([{runs: [run(3, 'ABCD', 4)], ink: [ink('iicc')]}, {runs: [run(3, 'ABCD', 4)], ink: [ink('ooic')]}]));
  const r = textAfterScroll([b], 3, [5]);
  assert.equal(r.reading, 'not reached'); assert.match(r.why, /1 of 4 character/);
});
test('a character whole in view that paints no ink at every stop is no ink; inked at another stop it is whole', () => {
  assert.equal(textAfterScroll([mergeStops(box([{runs: [run(3, 'AB', 2)], ink: [ink('in')]}]))], 3, [5]).reading, 'no ink');
  assert.equal(textAfterScroll([mergeStops(box([{runs: [run(3, 'AB', 2)], ink: [ink('in')]}, {runs: [run(3, 'AB', 2)], ink: [ink('ii')]}]))], 3, [5]).reading, 'whole');
});
test('a text node that no stop brought into view is not reached; it is listed as never in view', () => {
  const b = mergeStops(box([{outOfView: [{order: 9, text: 'Far', in: 'p'}]}, {outOfView: [{order: 9, text: 'Far', in: 'p'}]}]));
  assert.equal(b.neverInView.length, 1); assert.equal(textAfterScroll([b], 9, [5]).reading, 'not reached');
});
test('unproven: stops cut short, a box that scrolls both ways, a box inside a box, a box the judge did not scroll, text that changed', () => {
  const full = [{runs: [run(3, 'AB', 2)], ink: [ink('ii')]}];
  assert.equal(textAfterScroll([mergeStops(box(full, {stopsWanted: 90}))], 3, [5]).reading, 'unproven');
  assert.equal(textAfterScroll([mergeStops(box(full, {bothWays: true}))], 3, [5]).reading, 'unproven');
  assert.equal(textAfterScroll([mergeStops(box(full)), mergeStops(box(full, {i: 6}))], 3, [6, 5]).reading, 'unproven');
  assert.equal(textAfterScroll([mergeStops(box(full))], 3, [44]).reading, 'unproven');
  assert.equal(textAfterScroll([mergeStops(box([full[0], {runs: [run(3, 'ABC', 3)], ink: [ink('iii')]}]))], 3, [5]).reading, 'unproven');
  assert.equal(textAfterScroll([mergeStops(box([{runs: [run(3, 'AB', 2)], ink: [{colourRead: false, states: 'ii', caps: []}]}]))], 3, [5]).reading, 'unproven');
});
test('a figure must be whole at one stop; rows need every part reached', () => {
  const el = (visible, rect = [0, 100, 200, 80]) => ({i: 12, desc: 'figure', tag: 'figure', rect, visible});
  const halves = mergeStops(box([{elements: [el([0, 100, 200, 40])]}, {elements: [el([0, 100, 200, 40], [0, 60, 200, 80])]}]));
  assert.equal(elementAfterScroll([halves], 12, [5], true).reading, 'not reached');
  assert.equal(elementAfterScroll([halves], 12, [5], false).reading, 'whole');
  const gap = mergeStops(box([{elements: [el([0, 100, 200, 30])]}, {elements: [el([0, 100, 200, 40], [0, 60, 200, 80])]}]));
  assert.equal(elementAfterScroll([gap], 12, [5], false).reading, 'not reached');
  const whole = mergeStops(box([{elements: [el(null)]}, {elements: [el([0, 100, 200, 80])]}]));
  assert.equal(elementAfterScroll([whole], 12, [5], true).reading, 'whole');
  assert.equal(elementAfterScroll([whole], 99, [5], true).reading, 'not reached');
});
test('a character never whole in view carries how little it was cut at its best stop', () => {
  // The box lets through y 10 to 50. At the first stop the character's box starts 1 px above it; at the second, 30 px above.
  const at = y => ({...run(3, 'A', 1), chars: [['A', 0, y, 8, 12]], visible: [0, 10, 100, 40]});
  const b = mergeStops(box([{runs: [at(9)], ink: [ink('c')]}, {runs: [at(-20)], ink: [ink('o')]}]));
  const r = textAfterScroll([b], 3, [5]);
  assert.equal(r.reading, 'not reached'); assert.equal(r.text.leastCutPx, 1); assert.match(r.why, /cut by 1 px or less at its best stop/);
  // Never touching what the box lets through at any stop: no such figure.
  const far = textAfterScroll([mergeStops(box([{runs: [at(-20)], ink: [ink('o')]}]))], 3, [5]);
  assert.equal(far.reading, 'not reached'); assert.equal(far.text.leastCutPx, null); assert.doesNotMatch(far.why, /best stop/);
});
