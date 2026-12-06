// Runs under `npm test` (Vitest) and under `node --test`. No browser.
// The room's own paint (lead's ruling of 5 December 2026, 3:14 PM MT): "An element whose nearest mark is the stage, which holds no
// text node and no control other than a canvas whose nearest mark is the stage, is the room's own paint: not a panel, not counted
// under count." "A painted element in the stage that holds a button, a link or any control but that canvas still counts as unmarked,
// as today. Text in it: unmarked, as today." "It is not dropped silently. The audit names each such element".
// The census rows here are written by hand, as the census writes them (census.mjs: `stage`, `layerBoxes`, `ancestors` on hidden
// text). What a real browser puts in those rows is held by the three stage-room-paint pages (fixtures/index.mjs).
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {measure, roomPaint, sayRoom} from './judge.mjs';

const none = {background: false, image: false, backdrop: false, border: false, shadow: false};
const row = (i, desc, over = {}) => ({i, desc, tag: desc.split(/[.#]/)[0], rect: [576, 64, 768, 522], laid: [768, 522], visible: [576, 64, 768, 522], role: null, opened: null, markedBy: -1, parent: -1,
  paint: none, transforms: [], opacity: 1, pointerEvents: 'auto', position: 'static', inTarget: false, ancestors: [], ...over});
const control = name => ({disabled: false, pointerEvents: 'auto', name, inline: false, reached: true});
// main 1 > stage 2 > slot 3 (two painted layers) > canvas 4, a control. The product's IN-1 at the trial join, in small.
const main = row(1, 'main', {rect: [0, 0, 1920, 1080], visible: [0, 0, 1920, 1080]});
const stage = row(2, 'figure.stage', {role: 'stage', markedBy: 2, parent: 1, ancestors: [1]});
const slot = (over = {}) => row(3, 'div.room', {stage: 2, parent: 2, ancestors: [2, 1], position: 'relative', paint: {...none, image: true, border: true, shadow: true},
  paintFromLayers: {'::before': ['image'], '::after': ['border', 'shadow']}, paintsOfItsOwn: false, layerBoxes: {'::before': [584, 104, 752, 482], '::after': [720, 524, 480, 42]}, ...over});
const canvas = (over = {}) => row(4, 'canvas', {stage: 2, parent: 3, ancestors: [3, 2, 1], target: control('Heart. Drag to turn.'), ...over});
const text = (parent, ancestors, over = {}) => ({text: 'Loose words', rect: [584, 72, 100, 26], visible: [584, 72, 100, 26], parent, parentDesc: 'p', markedBy: -1, inTarget: false, transforms: 0, ancestors, order: 9, heading: false, ...over});
const page = (elements, over = {}) => ({viewport: [1920, 1080], devicePixelRatio: 1, scroll: [0, 0], document: [1920, 1080], host: null, elements, runs: [], clippedToNothing: [], outOfView: [], scrollers: [], ...over});
const wide = {screen: 'FX-1', size: 'wide', width: 1920, height: 1080, band: 'wide'};
const names = (census, surfaces = census.elements.filter(e => e.i === 3)) => roomPaint(census, surfaces).map(e => e.desc);

test('a painted element in the stage that holds only the stage\'s canvas is the room\'s own paint', () => {
  assert.deepEqual(names(page([main, stage, slot(), canvas()])), ['div.room']);
  // the same with no control in it at all, and with paint of its own and no layers: the ruling asks nothing of where the paint comes from
  assert.deepEqual(names(page([main, stage, slot()])), ['div.room']);
  assert.deepEqual(names(page([main, stage, slot({paint: {...none, background: true}, paintFromLayers: undefined, layerBoxes: undefined}), canvas()])), ['div.room']);
});
test('text in it, painted or hidden, leaves it unmarked as before', () => {
  const p = row(5, 'p', {stage: 2, parent: 3, ancestors: [3, 2, 1]});
  assert.deepEqual(names(page([main, stage, slot(), canvas(), p], {runs: [text(5, [5, 3, 2, 1])]})), []);
  assert.deepEqual(names(page([main, stage, slot(), canvas()], {runs: [text(3, [3, 2, 1])]})), [], 'words put straight into it');
  assert.deepEqual(names(page([main, stage, slot(), canvas(), p], {outOfView: [text(5, [5, 3, 2, 1], {by: 'window'})]})), [], 'words with no part in view');
  assert.deepEqual(names(page([main, stage, slot(), canvas(), p], {clippedToNothing: [{text: 'Loose words', in: 'p', ancestors: [5, 3, 2, 1]}]})), [], 'words clipped to nothing');
  // text that stands elsewhere takes nothing from it
  assert.deepEqual(names(page([main, stage, slot(), canvas()], {runs: [text(1, [1], {markedBy: -1})], clippedToNothing: [{text: 'x', in: 'span', ancestors: [1]}]})), ['div.room']);
  // a census that does not say where its hidden text stands (made before the rule) names no room paint
  assert.deepEqual(names(page([main, stage, slot(), canvas()], {clippedToNothing: [{text: 'x', in: 'span'}]})), []);
});
test('a button, a link or any control but the stage\'s canvas in it leaves it unmarked as before', () => {
  for (const [desc, name] of [['button', 'Reset the view'], ['a', 'Cases'], ['input', 'Speed']])
    assert.deepEqual(names(page([main, stage, slot(), canvas(), row(5, desc, {stage: 2, parent: 3, ancestors: [3, 2, 1], target: control(name)})])), [], desc);
  // a second canvas that is a control and has a mark of its own is not the stage's canvas
  assert.deepEqual(names(page([main, stage, slot(), canvas(), row(5, 'canvas.chart', {role: 'card', markedBy: 5, parent: 3, ancestors: [3, 2, 1], target: control('Chart')})])), []);
  // a control that stands in the stage beside it, not in it, takes nothing from it
  assert.deepEqual(names(page([main, stage, slot(), canvas(), row(5, 'button', {stage: 2, parent: 2, ancestors: [2, 1], target: control('Reset the view')})])), ['div.room']);
});
test('only an element whose nearest mark is the stage: none above it, or a nearer mark, is read as before', () => {
  assert.deepEqual(names(page([main, row(2, 'figure', {parent: 1, ancestors: [1]}), slot({stage: undefined}), canvas({stage: undefined})])), [], 'no stage above it');
  assert.deepEqual(names(page([main, stage, slot({markedBy: 3, role: 'card'}), canvas({stage: undefined, markedBy: 3})])), [], 'a mark of its own');
  // each of the two alone, with nothing else to speak against it (two breaks read green before these lines: the control in it spoke first)
  assert.deepEqual(names(page([main, row(2, 'figure', {parent: 1, ancestors: [1]}), slot({stage: undefined})])), [], 'no stage above it, and nothing in it');
  assert.deepEqual(names(page([main, stage, slot({markedBy: 3, role: 'card'})])), [], 'a mark of its own, and nothing in it');
  assert.deepEqual(names(page([main, stage, slot(), canvas({markedBy: 4, role: 'card'})])), [], 'the canvas in it has a mark of its own');
  // the canvas inside it must itself stand in the stage: one under a nearer mark is another thing's control
  assert.deepEqual(names(page([main, stage, slot(), row(5, 'div.card', {role: 'card', markedBy: 5, parent: 3, ancestors: [3, 2, 1]}), canvas({stage: undefined, markedBy: 5, parent: 5, ancestors: [5, 3, 2, 1]})])), []);
});
test('the audit names each such element: the element, its box, its layers\' kinds and each layer\'s own box, or the words that the box is the element\'s', () => {
  const m = measure(page([main, stage, slot(), canvas()]), wide);
  assert.deepEqual(m.brief.roomPaint, [{element: 'div.room', i: 3, stage: 2, box: [576, 64, 768, 522], paintOfItsOwn: false, layers: {'::before': ['image'], '::after': ['border', 'shadow']},
    layerBoxes: {'::before': [584, 104, 752, 482], '::after': [720, 524, 480, 42]},
    says: 'div.room at 576,64,768,522 px (no paint of its own; ::before image, its own box 584,104,752,482 px; ::after border, shadow, its own box 720,524,480,42 px)'}]);
  assert.equal(m.brief.roomPaintCount, 1);
  assert.equal(sayRoom(m.brief.roomPaint), "1 element(s) in the stage are the room's own paint, no panel, and are not counted: " + m.brief.roomPaint[0].says);
  assert.equal(sayRoom([]), '');
  // a layer whose box the census could not read: said in words, never the element's box under the layer's name
  const unread = measure(page([main, stage, slot({layerBoxes: {'::before': [584, 104, 752, 482], '::after': null}}), canvas()]), wide).brief.roomPaint[0];
  assert.equal(unread.says, "div.room at 576,64,768,522 px (no paint of its own; ::before image, its own box 584,104,752,482 px; ::after border, shadow, its own box not read: the box printed is the element's, not the layer's)");
  assert.deepEqual(unread.layerBoxes, {'::before': [584, 104, 752, 482], '::after': null});
  const own = measure(page([main, stage, slot({paint: {...none, background: true, border: true}, paintFromLayers: undefined, paintsOfItsOwn: undefined, layerBoxes: undefined}), canvas()]), wide).brief.roomPaint[0];
  assert.equal(own.says, 'div.room at 576,64,768,522 px (its own paint: background, border)'); assert.equal(own.paintOfItsOwn, true); assert.equal(own.layerBoxes, null);
});
test('it is no unmarked surface, and it stays a surface for every other check; with text or a button in it the cover is incomplete as before', () => {
  const m = measure(page([main, stage, slot(), canvas()]), wide);
  assert.deepEqual([m.surfaces.map(e => e.desc), m.unmarkedSurfaces.length, m.unmarkedText.length, m.complete, m.brief.unmarkedSurfaceCount], [['div.room'], 0, 0, true, 0]);
  assert.equal(m.containment.surfacesChecked >= 1, true, 'the cut-surface check still goes over it');
  const p = row(5, 'p', {stage: 2, parent: 3, ancestors: [3, 2, 1]});
  const words = measure(page([main, stage, slot(), canvas(), p], {runs: [text(5, [5, 3, 2, 1])]}), wide);
  assert.deepEqual([words.unmarkedSurfaces.map(e => e.desc), words.unmarkedText.length, words.complete, words.brief.roomPaint], [['div.room'], 1, false, undefined]);
  const button = measure(page([main, stage, slot(), canvas(), row(5, 'button', {stage: 2, parent: 3, ancestors: [3, 2, 1], target: control('Reset the view')})]), wide);
  assert.deepEqual([button.unmarkedSurfaces.map(e => e.desc), button.unmarkedText.length, button.complete, button.brief.roomPaint], [['div.room'], 0, false, undefined]);
  // a page with no stage reads as it did: no key is added to its facts
  const bare = measure(page([main]), wide);
  assert.equal('roomPaint' in bare.brief, false); assert.equal('roomPaintCount' in bare.brief, false);
});
