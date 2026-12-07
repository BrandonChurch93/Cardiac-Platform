// A change of screen, and what the new layer paints of the screen that was left: nothing that does not stay.
// The layer's own code, run under node on a stand-in page (stand-in-page.ts says what of a real page that is not); the
// panel's move is a stand-in too, as in layer-arrive-change.test.ts, and the change is made as the workspace makes it:
// the old layer is stopped and a new one started in the same turn. No reading of the product in a browser is made here.
//
// The fault (lead, 7:46:34 PM MT, 6 December 2026): "held outlives its screen. The readings a line points to have
// left; the line must leave with them." Read on the built preview of 4146a155 after a pointer press from the case home
// to the Rhythm screen: the first picture after the press painted a line of the case home again, whole, at the place
// its term had stood, and it stood there until the next picture came, seconds later where the page's thread was held.
// The ruling (lead, 8:04:45 PM MT, 6 December 2026): "The old screen's lines, dots and labels leave in arrive.ts's
// copy, on the panels' time and curve." So the layer paints none of them again: its half is to drop them at the change.
// "In that same picture a staying label (same text, same site) must still stand".

import {afterEach, expect, it} from 'vitest';
import {config} from '../routes';
import {drawnFor, fixture} from './fixtures';
import {drawnEvent} from './frame';
import {start} from './index';
import type {LabelSpec} from './labels';
import {arrivalMs} from './motion';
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

/** A stand-in for one of the browser's own moves on a panel that is coming in: what the layer reads of it. It never ends here. */
const comingIn = () => ({playState: 'running', effect: {getComputedTiming: () => ({endTime: 550}), getKeyframes: () => [{transform: 'rotateY(-24deg) scale(0.92)'}, {transform: 'none'}]}, finished: new Promise<void>(() => {})});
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
const stood = arrivalMs('source') + arrivalMs('draw') + 4 * tick;

/**
 * The first screen stands (FI-4, with the labels given and one row that names a site in its panel) and is held; then
 * the screen is changed to PL-5 as the workspace changes it, and ONE picture comes. `moving`: the new screen's panel is
 * coming in from the change on. The same row is in the page of the new screen.
 */
const changedThenOnePicture = (first: LabelSpec[], second: LabelSpec[], moving: boolean) => {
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
  expect([stateOf(p, 'speed-healthy'), stateOf(p, 'speed-channel')]).toEqual(['held', 'held']);
  expect(rowLines(p).some(part => part.state === 'held')).toBe(true);
  layer.stop();
  if (moving) (panel as unknown as StandInElement & {getAnimations(): unknown[]}).getAnimations = () => [comingIn()];
  layer = begin(p);
  layer.show('PL-5', pl5.heartState);
  // Taken down and not yet painted again: nothing is in the page before a picture comes.
  expect(p.parts()).toEqual([]);
  picture(p, now);
  return p;
};

it.each([['while the new screen\'s panel is coming in', true], ['where no panel is moving', false]])(
  'paints no label of the screen that was left in the first picture after a change of screen, %s; a label on both screens with the same text and site still stands', (_, moving) => {
    const p = changedThenOnePicture([healthy, channel], [healthy, wall], moving);
    expect(p.parts().filter(part => part.id === 'speed-channel')).toEqual([]);
    expect(stateOf(p, 'speed-healthy')).toBe('held');
    expect(word(p)).toBe('pending');
  });

it.each([['while the new screen\'s panel is coming in', true], ['where no panel is moving', false]])(
  'paints no row\'s line of the screen that was left standing in the first picture after a change of screen, %s, though the new screen has the same row', (_, moving) => {
    const p = changedThenOnePicture([healthy, channel], [healthy, wall], moving);
    expect(rowLines(p).filter(part => part.state === 'held' || part.state === 'returning')).toEqual([]);
    expect(stateOf(p, 'speed-healthy')).toBe('held');
  });

it('paints no label again that keeps its name and text and goes to another site: it is not the same label', () => {
  const p = changedThenOnePicture([healthy, channel], [healthy, {...channel, anchor: 'wall-thinnest'}], true);
  expect(p.parts().filter(part => part.id === 'speed-channel')).toEqual([]);
  expect(stateOf(p, 'speed-healthy')).toBe('held');
});
