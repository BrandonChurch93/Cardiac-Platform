// A change between two screens that both carry labels, while the new screen's panels are still coming in: what the
// layer keeps of the screen that was left. The layer's own code, run under node on a stand-in page (stand-in-page.ts
// says what of a real page that is not); the panel's move is a stand-in too, as in layer-arrive.test.ts. The change is
// made as the workspace makes it: the old layer is stopped and a new one started in the same turn, which takes over
// what the old one kept. No reading of the product in a browser is made here.
//
// The lead, 7:38:19 AM MT, 6 December 2026: "labels of the screen left leave in their own time on a change between two
// screens that both carry labels; labels that stay on both do not arrive anew if their text and site are the same,
// unless the panel their line runs to is itself coming in, in which case they wait for it as 1b says."

import {afterEach, expect, it} from 'vitest';
import {config} from '../routes';
import {drawnFor, fixture} from './fixtures';
import {drawnEvent} from './frame';
import {start} from './index';
import type {LabelSpec} from './labels';
import {arrivalMs, departureMs} from './motion';
import {standIn, type StandIn, type StandInElement} from './stand-in-page';
import {wordAttribute} from './word';

const f = fixture('wide'), tick = 1000 / 60;
const fi4 = config.screens.find(s => s.code === 'FI-4')!, pl5 = config.screens.find(s => s.code === 'PL-5')!;
const hairlines = config.layout.hairlines as {labels?: Record<string, LabelSpec[]>};
let page: StandIn | null = null, layer: ReturnType<typeof start> | null = null;

afterEach(() => { layer?.stop(); page?.leave(); layer = page = null; delete hairlines.labels; });

const healthy: LabelSpec = {id: 'speed-healthy', anchor: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle'};
const channel: LabelSpec = {id: 'speed-channel', anchor: 'speed-channel', value: 'cases.wren.speeds.channel1'};
const wall: LabelSpec = {id: 'wall-thinnest', anchor: 'wall-thinnest', value: 'cases.wren.wall.thinnest'};

/** A stand-in for one of the browser's own moves on an element: what the layer reads of it, and a way to end it by hand. */
type Move = {playState: string, effect: {getComputedTiming(): {endTime: number}, getKeyframes(): Record<string, string>[]}, finished: Promise<void>};
const turnIn = () => {
  let done = () => {};
  const made: Move = {playState: 'running', effect: {getComputedTiming: () => ({endTime: 550}), getKeyframes: () => [{transform: 'rotateY(-24deg) scale(0.92)'}, {transform: 'none'}]}, finished: new Promise<void>(resolve => { done = resolve; })};
  return {made, end: () => { made.playState = 'finished'; done(); }};
};
const begin = (p: StandIn) => start(p.root as unknown as HTMLDivElement, p.svg as unknown as SVGSVGElement, p.words as unknown as HTMLDivElement);
/** The row's site, where the fixture's channel rests, a little off it. */
const site = (): [number, number] => { const at = f.readout.anchors.find(a => a.id === 'speed-channel')!.screen; return [at[0] - 60, at[1] - 120]; };
/** One picture of the fixture's heart as it rests, at `now` on the page's clock, the row's site seen in it. */
const picture = (p: StandIn, now: number) => {
  const raw = drawnFor(f, 0), at = site();
  p.send(drawnEvent, {...raw, pictureMs: now, frame: {...raw.frame, timeMs: now}, anchors: [...raw.anchors, {id: 'row-site', screen: at, rest: at, travel: 0, facing: true, visibleThroughBeat: true}]});
};
const word = (p: StandIn) => p.root.getAttribute(wordAttribute);
const stateOf = (p: StandIn, id: string) => p.parts().find(part => part.id === id && part.part === 'label')?.state ?? null;
const rowLines = (p: StandIn) => p.parts().filter(part => part.kind === 'source');
const settled = () => new Promise<void>(resolve => setTimeout(resolve, 0));
const stood = arrivalMs('source') + arrivalMs('draw') + 4 * tick;

/**
 * The first screen stands (FI-4, with the labels given and one row that names a site in its panel); then the screen is
 * changed to PL-5, whose panel is coming in from the change on. `now` is the time of the last picture before the change.
 */
const changed = (first: LabelSpec[], second: LabelSpec[]) => {
  hairlines.labels = {'FI-4': first, 'PL-5': second};
  const p = page = standIn(f.viewport);
  const main = p.body.appendChild(p.make('main', {'data-screen': 'FI-4'}));
  const panel = main.appendChild(p.make('div', {'data-layout-role': 'main'}, [1338, 86, 1849, 769]));
  panel.appendChild(p.make('div', {'data-hairline-source': 'row-site'}, [1360, 300, 1830, 340]));
  layer = begin(p);
  layer.show('FI-4', fi4.heartState);
  let now = 0;
  for (; now <= stood; now += tick) picture(p, now);
  expect(word(p)).toBe('held');
  // The change, as the workspace makes it: one unmount and one mount in the same turn; the new panel is coming in.
  const coming = turnIn();
  layer.stop();
  (panel as unknown as StandInElement & {getAnimations(): Move[]}).getAnimations = () => [coming.made];
  layer = begin(p);
  layer.show('PL-5', pl5.heartState);
  return {p, now, coming};
};
/** Pictures a sixtieth of a second apart for `ms`, from the one after `from`: what `read` says after each, and the time of the last. */
const play = <T,>(p: StandIn, from: number, ms: number, read: () => T) => { const seen: T[] = []; let now = from; for (const until = from + ms; now < until;) { now += tick; picture(p, now); seen.push(read()); } return {seen, now}; };

// FAILING FIRST: the three that follow were red on the layer as it stood at 9cfa2db6, which took every part out at the wait.
it('lets a label of the screen that was left leave in its own time while the new panel is coming in, and asks for pictures only for as long as it is leaving', async () => {
  const {p, now, coming} = changed([healthy, channel], [healthy, wall]);
  // The first picture of the new screen: the label that is not on it is still in the page, leaving.
  const first = play(p, now, tick, () => stateOf(p, 'speed-channel'));
  expect(first.seen).toEqual(['returning']);
  expect(word(p)).toBe('pending');
  // Its own time is the view switch's: it is in the page for less than that time from the first picture, and then gone.
  const leaving = play(p, first.now, departureMs('swap') + 2 * tick, () => [stateOf(p, 'speed-channel'), stateOf(p, 'wall-thinnest'), word(p)]);
  expect(leaving.seen.at(-1)).toEqual([null, null, 'pending']);
  expect(leaving.seen.filter(([was]) => was !== null).length).toBeGreaterThan(0);
  expect(leaving.seen.filter(([was]) => was !== null && was !== 'returning')).toEqual([]);
  // Nothing of the new screen arrives while its panel is coming in, and the word is pending throughout.
  expect(leaving.seen.filter(([, arrived, said]) => arrived !== null || said !== 'pending')).toEqual([]);
  // Once it has left the layer asks for nothing more, until the panel is in: then one picture, once.
  const asked = p.asked();
  const quiet = play(p, leaving.now, 10 * tick, () => p.asked());
  expect(quiet.seen.filter(n => n !== asked)).toEqual([]);
  coming.end();
  await settled();
  expect(p.asked()).toBe(asked + 1);
  // The new screen's own label arrives in the picture after, and stands.
  const after = play(p, quiet.now, arrivalMs('draw') + arrivalMs('swap') + 4 * tick, () => [stateOf(p, 'wall-thinnest'), word(p)]);
  expect(after.seen[0][0]).not.toBe('held');
  expect(after.seen.at(-1)).toEqual(['held', 'held']);
});

it('keeps a label that is on both screens with the same text and site standing: it is held in every picture of the wait and after it, and does not arrive anew', async () => {
  const {p, now, coming} = changed([healthy, channel], [healthy, wall]);
  const waiting = play(p, now, departureMs('swap') + 10 * tick, () => stateOf(p, 'speed-healthy'));
  expect(waiting.seen.filter(was => was !== 'held')).toEqual([]);
  coming.end();
  await settled();
  const after = play(p, waiting.now, arrivalMs('draw') + arrivalMs('swap') + 4 * tick, () => stateOf(p, 'speed-healthy'));
  expect(after.seen.filter(was => was !== 'held')).toEqual([]);
  expect(word(p)).toBe('held');
});

it('lets a label leave that keeps its name and text and goes to another site: it is not the same label', () => {
  const {p, now} = changed([healthy, channel], [healthy, {...channel, anchor: 'wall-thinnest'}]);
  const first = play(p, now, tick, () => stateOf(p, 'speed-channel'));
  expect(first.seen).toEqual(['returning']);
  const leaving = play(p, first.now, departureMs('draw') + departureMs('swap') + 2 * tick, () => stateOf(p, 'speed-channel'));
  expect(leaving.seen.at(-1)).toBe(null);
});

// BY THE SHOWING: this one passed on the layer as it stood at 9cfa2db6 and holds one line of what stays at the wait.
it('keeps no row\'s line standing while its panel is coming in, though the new screen has the same row: it leaves, and comes again when the panel is in', async () => {
  const {p, now, coming} = changed([healthy, channel], [healthy, wall]);
  const waiting = play(p, now, departureMs('source') + departureMs('swap') + 4 * tick, () => rowLines(p).filter(part => part.state === 'held').length);
  expect(waiting.seen.filter(n => n !== 0)).toEqual([]);
  expect(rowLines(p)).toEqual([]);
  coming.end();
  await settled();
  play(p, waiting.now, stood, () => null);
  expect(rowLines(p).length).toBeGreaterThan(0);
  expect(rowLines(p).every(part => part.state === 'held')).toBe(true);
});
