// A change of screen made by a key: the new screen's labels and its row's line stand at once.
// The layer's own code, run under node on a stand-in page (stand-in-page.ts says what of a real page that is not); the
// change of screen is made as the workspace makes it: the old layer is stopped and a new one started in the same turn.
// No reading of the product in a browser is made here.
//
// Read on the ordinary build of d150b02 with 796d2e66 (case home to the Rhythm screen, Enter on the focused link): the
// panels came at once, since src/app/arrive.ts takes any key as by key; the layer took only the keys of row 23, held
// that change as made by pointer and gave the labels the swap's 200 ms.
// The ruling (lead, 9:25:12 PM MT, 6 December 2026): "On a change of screen the layer holds a change made by any key
// as by key, as arrive.ts does: the labels stand at once, nothing fades and nothing is drawn out. Row 23 governs."
// And: "The keys the layer already takes inside a screen stay as they are."

import {afterEach, expect, it} from 'vitest';
import {config} from '../routes';
import {drawnFor, fixture} from './fixtures';
import {drawnEvent} from './frame';
import {start} from './index';
import type {LabelSpec} from './labels';
import {arrivalMs} from './motion';
import {standIn, type StandIn} from './stand-in-page';
import {wordAttribute} from './word';

const f = fixture('wide'), tick = 1000 / 60;
const fi4 = config.screens.find(s => s.code === 'FI-4')!, pl5 = config.screens.find(s => s.code === 'PL-5')!;
const hairlines = config.layout.hairlines as {labels?: Record<string, LabelSpec[]>};
let page: StandIn | null = null, layer: ReturnType<typeof start> | null = null;

afterEach(() => { layer?.stop(); page?.leave(); layer = page = null; delete hairlines.labels; });

const healthy: LabelSpec = {id: 'speed-healthy', anchor: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle'};
const channel: LabelSpec = {id: 'speed-channel', anchor: 'speed-channel', value: 'cases.wren.speeds.channel1'};
const wall: LabelSpec = {id: 'wall-thinnest', anchor: 'wall-thinnest', value: 'cases.wren.wall.thinnest'};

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
const rowLines = (p: StandIn) => p.parts().filter(part => part.kind === 'source' && part.part === 'line');

/**
 * FI-4 stands (two labels, one row that names a site in its panel) and is held. `input` is what the visitor then does;
 * the screen is changed to PL-5, on a new layer as the workspace changes it or on the same one, and ONE picture comes.
 */
const changedThenOnePicture = (input: (p: StandIn) => void, replaced = true) => {
  hairlines.labels = {'FI-4': [healthy, channel], 'PL-5': [healthy, wall]};
  const p = page = standIn(f.viewport);
  const main = p.body.appendChild(p.make('main', {'data-screen': 'FI-4'}));
  const panel = main.appendChild(p.make('div', {'data-layout-role': 'main'}, [1338, 86, 1849, 769]));
  panel.appendChild(p.make('div', {'data-hairline-source': 'row-site'}, [1360, 300, 1830, 340]));
  layer = begin(p);
  layer.show('FI-4', fi4.heartState);
  let now = 0;
  for (; now <= arrivalMs('source') + arrivalMs('draw') + 4 * tick; now += tick) picture(p, now);
  expect(word(p)).toBe('held');
  input(p);
  if (replaced) { layer.stop(); layer = begin(p); }
  layer.show('PL-5', pl5.heartState);
  picture(p, now);
  return p;
};
const enter = (p: StandIn) => p.sendToWindow('keydown', {key: 'Enter'});
const press = (p: StandIn) => p.sendToWindow('pointerdown', {target: p.body, pointerId: 1, pointerType: 'mouse', clientX: 600, clientY: 900});

it('stands at once after a change of screen made by a key that is not one of row 23\'s: the first picture writes the new label and the row\'s line whole', () => {
  const p = changedThenOnePicture(enter);
  expect(stateOf(p, 'wall-thinnest')).toBe('held');
  expect(rowLines(p).map(part => part.state)).toEqual(['held']);
  expect(stateOf(p, 'speed-healthy')).toBe('held');
  expect(word(p)).toBe('held');
});

it('does not stand at once when a pointer went down after the key: that change is made by pointer', () => {
  const p = changedThenOnePicture(q => { enter(q); press(q); });
  expect(stateOf(p, 'wall-thinnest')).not.toBe('held');
  expect(rowLines(p).filter(part => part.state === 'held')).toEqual([]);
  expect(word(p)).toBe('pending');
});

it('leaves a change on a layer that is not replaced as it was: after a key that is not one of row 23\'s the old label still swaps out', () => {
  const p = changedThenOnePicture(enter, false);
  expect(stateOf(p, 'speed-channel')).toBe('returning');
  expect(word(p)).toBe('pending');
});
