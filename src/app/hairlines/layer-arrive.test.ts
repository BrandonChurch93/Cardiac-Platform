// The first layout of a screen waits for the panels that are still coming in. The layer's own code, run under node on a
// stand-in page (stand-in-page.ts says what of a real page that is not); the panel's moves are stand-ins too, made by
// hand in this file: an object that answers what the layer asks of the browser's own. No reading of the product in a
// browser is made here.
//
// The lead, 7:14:18 AM MT, 6 December 2026: "A label must not be laid out, and the word "held" must not be said, against
// a wing that is still coming in." And 7:17:53 AM MT: "A fade alone counts as still coming in. A label does not stand
// before the panel its line runs to can be seen." Read in a browser on night-10 (by "Rhythm" in the top bar): a label
// was laid out against the right wing in its start pose, the word said "held", and the label left and came again when
// the wing had turned in.

import {readFileSync} from 'node:fs';
import {afterEach, expect, it} from 'vitest';
import {config} from '../routes';
import {drawnFor, fixture} from './fixtures';
import {drawnEvent} from './frame';
import {start} from './index';
import {arrivalMs} from './motion';
import {standIn, type StandIn, type StandInElement} from './stand-in-page';
import {wordAttribute} from './word';

const f = fixture('wide'), tick = 1000 / 60;
const fi4 = config.screens.find(s => s.code === 'FI-4')!;
const source = readFileSync('src/app/hairlines/index.tsx', 'utf8');
let page: StandIn | null = null, layer: ReturnType<typeof start> | null = null;

afterEach(() => { layer?.stop(); page?.leave(); layer = page = null; });

/** A stand-in for one of the browser's own moves on an element: what the layer reads of it, and a way to end it by hand. */
type Move = {playState: string, effect: {getComputedTiming(): {endTime: number}, getKeyframes(): Record<string, string>[]}, finished: Promise<void>};
const move = (frames: Record<string, string>[], endTime = 550) => {
  let done = () => {};
  const made: Move = {playState: 'running', effect: {getComputedTiming: () => ({endTime}), getKeyframes: () => frames}, finished: new Promise<void>(resolve => { done = resolve; })};
  return {made, end: () => { made.playState = 'finished'; done(); }};
};
const turn = [{transform: 'rotateY(-24deg) scale(0.92)'}, {transform: 'none'}], fade = [{opacity: '0'}, {opacity: '1'}], tint = [{backgroundColor: 'black'}, {backgroundColor: 'white'}];
/** The moves the element answers with, as the browser's `getAnimations` does. */
const moving = (el: StandInElement, moves: Move[]) => { (el as unknown as {getAnimations(): Move[]}).getAnimations = () => moves; };

/** The layer on a stand-in page with a main area, a wrapper in it and the right-hand panel in that, one row in the panel; shown a screen as the component's two effects do it. */
const mount = () => {
  const p = page = standIn(f.viewport);
  const main = p.body.appendChild(p.make('main', {'data-screen': 'FI-4'})), wrapper = main.appendChild(p.make('div'));
  const panel = wrapper.appendChild(p.make('div', {'data-layout-role': 'main'}, [1338, 86, 1849, 769]));
  const row = panel.appendChild(p.make('div', {'data-hairline-source': 'row-site'}, [1360, 300, 1830, 340]));
  layer = start(p.root as unknown as HTMLDivElement, p.svg as unknown as SVGSVGElement, p.words as unknown as HTMLDivElement);
  layer.show('FI-4', fi4.heartState);
  return {p, main, wrapper, panel, row};
};
/** One picture of the fixture's heart as it rests, at `now` on the page's clock: a wave that is held draws one for each asking. */
const picture = (p: StandIn, now: number) => { const raw = drawnFor(f, 0); p.send(drawnEvent, {...raw, pictureMs: now, frame: {...raw.frame, timeMs: now}}); };
const word = (p: StandIn) => p.root.getAttribute(wordAttribute);
/** Pictures a sixtieth of a second apart from `from` until `until`; the word after each. */
const play = (p: StandIn, from: number, until: number) => { const said: (string | null)[] = []; for (let now = from; now <= until; now += tick) { picture(p, now); said.push(word(p)); } return said; };
const labelsIn = (p: StandIn) => p.parts().filter(part => part.part === 'label');
/** Everything that was promised has been kept: the page's turn after a move has ended. */
const settled = () => new Promise<void>(resolve => setTimeout(resolve, 0));
const stood = arrivalMs('draw') + 2 * tick;

// Line 85 of index.test.tsx ("holds no timing or size of its own") refuses the words in lower case; its pattern does not see the names getAnimations and Animation, which the layer now uses. This holds the meaning in words of its own.
it('reads the browser\'s list of moves and no more: the layer\'s source starts, stops and changes none, and sets no timer', () => {
  expect(source).toMatch(/getAnimations\?\.\(\)/);
  // Starting one, or making one.
  expect(source).not.toMatch(/\.animate\(|new Animation|KeyframeEffect|DocumentTimeline|ScrollTimeline|ViewTimeline/);
  // Stopping, ending or turning one, or keeping what it left.
  expect(source).not.toMatch(/\.play\(|\.pause\(|\.cancel\(|\.finish\(|\.reverse\(|\.persist\(|\.commitStyles\(/);
  // Changing one: its time, its speed, its timing, its frames, its effect or its clock.
  expect(source).not.toMatch(/\.updatePlaybackRate\(|\.updateTiming\(|\.setKeyframes\(/);
  expect(source).not.toMatch(/\b(?:currentTime|playbackRate|startTime|effect|timeline|onfinish|oncancel|onremove)\s*(?:=(?![=>])|\+=|-=|\*=|\/=|\+\+|--)/);
  expect(source).not.toMatch(/\.style\.(?:animation|transition)|setProperty\('(?:animation|transition)/);
  // No timer and no clock of its own.
  expect(source).not.toMatch(/setTimeout|setInterval|requestAnimationFrame|requestIdleCallback|scheduler\.|performance\.now|Date\.now|new Date/);
});

// FAILING FIRST: the three that follow were red on the layer as it stood at 02f1d2d9.
it.each([['a turn', turn], ['a fade alone', fade]])('lays nothing out while a panel is coming in by %s: no part is in the page and the word is pending, however many pictures come', (_, frames) => {
  const {p, panel} = mount();
  moving(panel, [move(frames).made]);
  const said = play(p, 0, stood);
  expect(p.parts()).toEqual([]);
  expect(said.filter(w => w !== 'pending')).toEqual([]);
});

it('asks for one picture when the panels have come in, once: for a move on a parent of the panel as for one on the panel', async () => {
  const {p, wrapper} = mount();
  const coming = move(turn);
  moving(wrapper, [coming.made]);
  // The screen's own asking at its mount, and none while the layer waits.
  play(p, 0, stood);
  expect(p.asked()).toBe(1);
  coming.end();
  await settled();
  expect(p.asked()).toBe(2);
  expect(word(p)).toBe('pending');
  await settled();
  expect(p.asked()).toBe(2);
});

it('draws the screen\'s labels out as an arrival in the picture after the panels have come in, and then says held', async () => {
  const {p, panel} = mount();
  const coming = move(turn);
  moving(panel, [coming.made]);
  play(p, 0, stood);
  coming.end();
  await settled();
  const from = stood + tick;
  picture(p, from);
  // The first picture of the arrival: parts are in the page again and none stands yet.
  expect(p.parts().length).toBeGreaterThan(0);
  expect(p.parts().filter(part => part.state === 'held')).toEqual([]);
  expect(word(p)).toBe('pending');
  // Drawn out, not faded in: they do not stand after the fade's time, and stand after the time of a drawing out.
  const said = play(p, from + tick, from + stood);
  expect(said[Math.ceil(arrivalMs('reduced') / tick)]).toBe('pending');
  expect(said.at(-1)).toBe('held');
  expect(labelsIn(p).map(l => l.id).sort()).toEqual(['speed-channel', 'speed-healthy', 'wall-thinnest']);
  expect(labelsIn(p).every(l => l.state === 'held')).toBe(true);
});

// BY THE SHOWING: each of the four that follow passed on the layer as it stood at 02f1d2d9 and holds one line of the wait.
/** As the layer did before it waited: parts are in the page from the first picture and the labels stand after an arrival's time. */
const asBefore = (p: StandIn) => {
  picture(p, 0);
  expect(p.parts().length).toBeGreaterThan(0);
  expect(play(p, tick, stood).at(-1)).toBe('held');
  expect(labelsIn(p).every(l => l.state === 'held')).toBe(true);
};

it('waits for nothing on a page that cannot list its moves', () => {
  const {p} = mount();
  asBefore(p);
});

it('waits for nothing that never ends: a move without an end brings no panel in', () => {
  const {p, panel} = mount();
  moving(panel, [move(turn, Infinity).made]);
  asBefore(p);
});

it('waits for nothing that moves no panel: a move of colour alone', () => {
  const {p, panel} = mount();
  moving(panel, [move(tint).made]);
  asBefore(p);
});

it('waits only at the first layout of a screen: a panel that moves after the labels stand takes none of them out', () => {
  const {p, panel} = mount();
  asBefore(p);
  const asked = p.asked();
  moving(panel, [move(turn).made]);
  const said = play(p, stood + tick, stood + 10 * tick);
  expect(said.filter(w => w !== 'held')).toEqual([]);
  expect(labelsIn(p).every(l => l.state === 'held')).toBe(true);
  expect(p.asked()).toBe(asked);
});
