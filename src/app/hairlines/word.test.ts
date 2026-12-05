import {expect, it} from 'vitest';
import {drawnFor, fixture} from './fixtures';
import {layOut, layoutKey, linesOn, readDrawn, type Layout, type Scene} from './frame';
import type {Label} from './labels';
import {advance, type Piece} from './lives';
import {arrivalMs, departureMs, step, timings, unborn, type Life} from './motion';
import {firstWord, wordAttribute, wordFor, words, type Standing} from './word';

const rest: Standing = {scene: true, laidOut: true, owed: true, phases: ['held', 'held'], answering: false, resting: false};
const bare: Standing = {scene: true, laidOut: true, owed: false, phases: [], answering: false, resting: false};

it('has one attribute and three words, and no fourth', () => {
  expect(wordAttribute).toBe('data-hairlines');
  expect([...words]).toEqual(['none', 'pending', 'held']);
  expect(words).toContain(firstWord);
});

it('says pending before the layer has read anything: a reader that waits for held or none is never let in early', () => {
  expect(firstWord).toBe('pending');
});

it('says none where the screen owes nothing at rest and nothing of the layer is in the page, envelope or no envelope', () => {
  expect(wordFor({...bare, laidOut: false})).toBe('none');
  expect(wordFor(bare)).toBe('none');
});

// The lead, 9:10 AM MT, 5 December 2026: "Where there is no scene (WebGL refused, or no heart on the page), nothing is owed: none, not pending."
it('says none where there is no scene, whatever the screen would show at rest: nothing is owed', () => {
  expect(wordFor({scene: false, laidOut: false, owed: true, phases: [], answering: false, resting: false})).toBe('none');
  // Pieces kept for a picture that will not come, and a press that cannot be answered, do not make it pending.
  expect(wordFor({scene: false, laidOut: false, owed: true, phases: ['out', 'held'], answering: true, resting: true})).toBe('none');
  expect(wordFor({scene: true, laidOut: false, owed: true, phases: [], answering: false, resting: false})).toBe('pending');
});

it('says of parts a picture once laid out what is so of them, scene or no scene', () => {
  expect(wordFor({...rest, scene: false})).toBe('held');
  expect(wordFor({...rest, scene: false, phases: ['held', 'drawing']})).toBe('pending');
  expect(wordFor({...bare, scene: false, owed: true})).toBe('none');
});

// The lead, 9:10 AM MT: "`held` STAYS while the dots' ends only follow the tissue on a playing page."
it('stays held while the dots\' ends follow the tissue through three beats: following is not drawing', () => {
  // The labels' real lives (lives.ts) over the fixture's beating heart, as the layer plays them: the layout once, then a
  // picture sixty times a second. From the picture every label stands, each dot's end moves with the tissue and no part
  // returns or draws, so the word the layer would say is `held` in every one of them.
  const f = fixture('wide'), labels: Label[] = f.labels.map(x => ({id: x.id, anchor: x.id, show: 'load', text: x.text, number: x.text, unit: '', amount: null, decimals: 0}));
  let pieces: Piece[] = [], layout: Layout | null = null, key = '';
  const said: string[] = [], ends = new Set<string>();
  for (let i = 0; i < 180; i++) {
    const raw = drawnFor(f, (i / 60) % 1, false), now = i * 1000 / 60, drawn = readDrawn({...raw, frame: {...raw.frame, index: i, timeMs: now}})!;
    const scene: Scene = {viewport: f.viewport, drawn, labels, sizes: f.sizes, panels: f.panels, rows: []}, next = layoutKey(scene);
    if (next !== key || !layout) { layout = layOut(scene, layout?.solution ?? null); key = next; }
    pieces = advance(pieces, linesOn(layout, drawn, labels), labels, drawn, now, {calm: 'draw'}).pieces;
    const word = wordFor({scene: true, laidOut: true, owed: true, phases: pieces.map(p => p.life.phase), answering: false, resting: false});
    // A layer that kept no piece would say `held` too (owed, and no place given): the count below is then the red line, not an error here.
    const end = pieces[0]?.shown?.line[0];
    if (said.length || word === 'held') { said.push(word); if (end) ends.add(end.map(n => n.toFixed(2)).join(',')); }
  }
  expect(pieces.length).toBeGreaterThan(0);
  // It stood within the first beat, and the dot's end was in many places after that.
  expect(said.length).toBeGreaterThan(120);
  expect(ends.size).toBeGreaterThan(10);
  expect(said.filter(word => word !== 'held')).toEqual([]);
});

it('says pending while something is owed and no picture with an envelope has been laid out', () => {
  // No envelope has come yet, or a picture came without one: the layer has taken every part out.
  expect(wordFor({...rest, laidOut: false, phases: []})).toBe('pending');
  // Laid out before, and then a picture without an envelope: what stood then does not count.
  expect(wordFor({...rest, laidOut: false})).toBe('pending');
});

it('says pending while the labels of a screen that was left are still to leave', () => {
  expect(wordFor({...bare, laidOut: false, phases: ['held']})).toBe('pending');
  expect(wordFor({...bare, phases: ['returning']})).toBe('pending');
});

it('says pending while any part is drawing or returning, whatever else stands', () => {
  expect(wordFor({...rest, phases: ['held', 'drawing']})).toBe('pending');
  expect(wordFor({...rest, phases: ['returning', 'held']})).toBe('pending');
});

it('says pending while a piece is kept and not in: it is owed and held back', () => {
  expect(wordFor({...rest, phases: ['held', 'out']})).toBe('pending');
});

it('says pending while the dot that answers a press will look different in the next picture', () => {
  expect(wordFor({...rest, answering: true})).toBe('pending');
  expect(wordFor({...bare, answering: true})).toBe('pending');
  expect(wordFor({...bare, laidOut: false, answering: true})).toBe('pending');
});

it('says held when a picture with an envelope is laid out, every piece stands and nothing moves', () => {
  expect(wordFor(rest)).toBe('held');
});

it('says held, not none, where something is owed and the layout gives it no place in this picture', () => {
  // A label whose site is turned away, or a row whose anchor is not seen: nothing is in the page and nothing will come by itself.
  expect(wordFor({...rest, phases: []})).toBe('held');
});

it('says held for a label opened on a screen that owes none at rest, by a rest or by a press, and none again when it has gone', () => {
  // By a pointer's rest: nothing is owed, and the piece that stands is all the layer has.
  expect(wordFor({...bare, phases: ['held']})).toBe('held');
  // By a press: the selection is owed for as long as it lasts (the layer hands `selected.size > 0` in as owed).
  expect(wordFor({...bare, owed: true, phases: ['held']})).toBe('held');
  expect(wordFor(bare)).toBe('none');
});

/** The words over a label's real life (motion.ts), a picture every `every` ms from the picture it is first wanted on. */
const lifeOf = (manner: Life['manner'], wantedUntil: number, until: number, every = 10) => {
  let life = unborn; const said: [number, string][] = [];
  for (let now = 0; now <= until; now += every) {
    const wanted = now < wantedUntil;
    life = step(life, now, {wanted, manner, mayEnter: true});
    // What the layer keeps: a piece that is out and no longer wanted has left.
    const phases = life.phase === 'out' && !wanted ? [] : [life.phase];
    said.push([now, wordFor({scene: true, laidOut: true, owed: wanted, phases, answering: false, resting: false})]);
  }
  return said;
};

it('says pending for the whole of a drawn arrival and held from the picture the label stands', () => {
  const length = arrivalMs('draw'), said = lifeOf('draw', Infinity, length + 50);
  expect(length).toBe(timings.dot + timings.line + timings.number);
  expect(said.filter(([now]) => now < length).every(([, word]) => word === 'pending')).toBe(true);
  expect(said.filter(([now]) => now >= length).every(([, word]) => word === 'held')).toBe(true);
});

it('says pending for the whole of the fade and held from the picture it has run', () => {
  const said = lifeOf('reduced', Infinity, timings.fade + 50);
  expect(said.filter(([now]) => now < timings.fade).every(([, word]) => word === 'pending')).toBe(true);
  expect(said.filter(([now]) => now >= timings.fade).every(([, word]) => word === 'held')).toBe(true);
});

it('says held in the very picture of a frame held for study: nothing moves there', () => {
  expect(lifeOf('instant', Infinity, 20).map(([, word]) => word)).toEqual(['held', 'held', 'held']);
});

it('says pending while a label that was let go draws back, and none when it has gone', () => {
  const opened = arrivalMs('draw'), closedAt = opened + 100, gone = closedAt + departureMs('draw');
  const said = lifeOf('draw', closedAt, gone + 50);
  expect(said.filter(([now]) => now >= opened && now < closedAt).every(([, word]) => word === 'held')).toBe(true);
  expect(said.filter(([now]) => now >= closedAt && now < gone).every(([, word]) => word === 'pending')).toBe(true);
  expect(said.filter(([now]) => now >= gone).every(([, word]) => word === 'none')).toBe(true);
});

// The lead, 10:43 AM MT, 5 December 2026: "the word is `pending` from the start of a dwell that will bring a label; a label yet to arrive is not at rest."
it('says pending while a pointer rests on a spot whose label that rest will bring, on a screen that owes something at rest and on one that owes nothing', () => {
  expect(wordFor({...rest, resting: true})).toBe('pending');
  expect(wordFor({...bare, resting: true})).toBe('pending');
  // Where there is no scene no spot can be rested on: what the layer last knew of a rest is not counted.
  expect(wordFor({...rest, scene: false, resting: true})).toBe('held');
  expect(wordFor({...bare, scene: false, resting: true})).toBe('none');
});
