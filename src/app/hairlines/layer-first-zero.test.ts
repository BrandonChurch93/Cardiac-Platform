// The zero of a screen's first labels after a change of screen: the picture after the one that first laid them out.
// The layer's own code, run under node on a stand-in page (stand-in-page.ts says what of a real page that is not); the
// change of screen is made as the workspace makes it: the old layer is stopped and a new one started in the same turn.
// No reading of the product in a browser is made here.
//
// The fault, read on the built preview of d150b02 after a pointer press from the case home to the Rhythm screen: the
// picture that first laid the labels out had its time given 479.5 ms after the press and its work ended at 1,913.3 ms;
// the next picture's time was 1,912.8 ms, and in it every line, dot and label was written for the first time and
// already whole. Their 200 ms, and the row line's 450 + 220 ms, had run from the layout picture's own time and were
// spent before a visitor could see one of them.
// The ruling (lead, 8:39:07 PM MT, 6 December 2026, standing on its substance by 9:14:36 PM MT): "the fade's zero is
// the time of the first picture AFTER the one that first laid the labels out, not that picture's own frame time. A
// visitor cannot see a label before that later picture, so that is when its 200 ms, and the row line's 450 + 220 ms,
// begin. Nothing else moves: same durations, same curve, same manner". And (9:18:37 PM MT): "every piece is first
// written at the start of its draw-in, with the row stagger kept." And (9:36:40 PM MT): "the new zero is kept to the
// arrival that follows a CHANGE OF SCREEN. First opening stays as it is today, to the picture."

import {afterEach, expect, it} from 'vitest';
import {config} from '../routes';
import {drawnFor, fixture} from './fixtures';
import {drawnEvent} from './frame';
import {start} from './index';
import type {LabelSpec} from './labels';
import {arrivalMs, stepMs} from './motion';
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
const picture = (p: StandIn, now: number, frozen = false) => {
  const raw = drawnFor(f, 0), at = site();
  p.send(drawnEvent, {...raw, pictureMs: now, frame: {...raw.frame, timeMs: now, frozen}, anchors: [...raw.anchors, {id: 'row-site', screen: at, rest: at, travel: 0, facing: true, visibleThroughBeat: true}]});
};
const word = (p: StandIn) => p.root.getAttribute(wordAttribute);
const stateOf = (p: StandIn, id: string) => p.parts().find(part => part.id === id && part.part === 'label')?.state ?? null;
const rowLines = (p: StandIn) => p.parts().filter(part => part.kind === 'source');
const whole = (p: StandIn) => p.parts().filter(part => part.state === 'held');

/** A page with one panel and, in it, one row that names a site. */
const onePanel = () => {
  const p = page = standIn(f.viewport);
  const main = p.body.appendChild(p.make('main', {'data-screen': 'FI-4'}));
  const panel = main.appendChild(p.make('div', {'data-layout-role': 'main'}, [1338, 86, 1849, 769]));
  panel.appendChild(p.make('div', {'data-hairline-source': 'row-site'}, [1360, 300, 1830, 340]));
  return p;
};

/** How long the layout picture's own work kept the page, as it was read on the preview: the next picture's time less its own. */
const held = 1912.8 - 479.5;

it('leaves the first opening of a page as it was: its labels are drawn out from the first picture\'s own time, however late the second comes', () => {
  hairlines.labels = {'FI-4': [healthy, channel, wall]};
  const p = onePanel();
  layer = begin(p);
  layer.show('FI-4', fi4.heartState);
  picture(p, 0);
  expect(word(p)).toBe('pending');
  // The second picture comes late, and moves no label's time: the last stands a whole drawing-out after the FIRST picture, each one before it a step earlier.
  const late = 100, stood = new Map<string, number>(), ids = ['speed-healthy', 'speed-channel', 'wall-thinnest'];
  for (let ms = late; ms <= late + arrivalMs('draw') + 2; ms++) {
    picture(p, ms);
    for (const id of ids) if (!stood.has(id) && stateOf(p, id) === 'held') stood.set(id, ms);
  }
  const times = ids.map(id => stood.get(id) ?? NaN).sort((a, b) => a - b);
  expect(times[2]).toBeGreaterThanOrEqual(arrivalMs('draw'));
  expect(times[2]).toBeLessThanOrEqual(arrivalMs('draw') + 1);
  expect([times[1] - times[0], times[2] - times[1]]).toEqual([stepMs, stepMs]);
});

/**
 * FI-4 stands and is held; the screen is changed to PL-5 as the workspace changes it, by pointer; no panel is moving,
 * so the first picture lays the new screen out. The picture after it comes `gap` ms later. Gives the page and that
 * later picture's time.
 */
const changedThenNextPicture = (gap: number) => {
  hairlines.labels = {'FI-4': [healthy, channel], 'PL-5': [healthy, wall]};
  const p = onePanel();
  layer = begin(p);
  layer.show('FI-4', fi4.heartState);
  let now = 0;
  for (; now <= arrivalMs('source') + arrivalMs('draw') + 4 * tick; now += tick) picture(p, now);
  expect(word(p)).toBe('held');
  layer.stop();
  layer = begin(p);
  layer.show('PL-5', pl5.heartState);
  picture(p, now);
  picture(p, now + gap);
  return {p, zero: now + gap};
};
/** What of the new screen stands whole: the label that is on both screens stood before and is left out. */
const newWhole = (p: StandIn) => whole(p).map(part => part.id).filter(id => id !== 'speed-healthy');

it('begins the swap of a new screen\'s label, and the drawing of its row\'s line, at the picture after the one that first laid the screen out, when that picture comes about 17 ms on', () => {
  const {p, zero} = changedThenNextPicture(tick);
  expect(newWhole(p)).toEqual([]);
  expect(word(p)).toBe('pending');
  picture(p, zero + tick);
  expect(stateOf(p, 'wall-thinnest')).toBe('drawing');
  picture(p, zero + arrivalMs('swap') - 1);
  expect(stateOf(p, 'wall-thinnest')).toBe('drawing');
  picture(p, zero + arrivalMs('swap'));
  expect(stateOf(p, 'wall-thinnest')).toBe('held');
  picture(p, zero + arrivalMs('source') - 1);
  expect(rowLines(p).filter(part => part.state === 'held')).toEqual([]);
  expect(word(p)).toBe('pending');
  picture(p, zero + arrivalMs('source'));
  expect(rowLines(p).some(part => part.state === 'held')).toBe(true);
  expect(word(p)).toBe('held');
});

// The ruling (lead, 9:42:53 PM MT, 6 December 2026): "On a change of screen, look at the first picture after the
// layout picture, and judge the whole screen as one, never piece by piece. a. If that picture comes later after the
// layout picture than the arrival time of the manner in use, everything is written whole in it, as today. Nothing is
// then later than today. b. Otherwise that picture is the zero and every piece is drawn in from its start." The line
// between them (placed by the builder, taken by the lead): a holds when that picture comes at or after the latest end
// of any piece that began in the layout picture.
it('writes the whole new screen whole in the picture after its layout when that picture comes as late as it did on the preview: nothing is left part-drawn', () => {
  const {p} = changedThenNextPicture(held);
  expect(stateOf(p, 'wall-thinnest')).toBe('held');
  expect(rowLines(p).length).toBeGreaterThan(0);
  expect(p.parts().filter(part => part.state !== 'held')).toEqual([]);
  expect(word(p)).toBe('held');
});

it('judges the screen as one at the latest end of its pieces: a millisecond short of the row line\'s end nothing new is whole, at that end everything is', () => {
  const short = changedThenNextPicture(arrivalMs('source') - 1);
  expect(newWhole(short.p)).toEqual([]);
  expect(word(short.p)).toBe('pending');
  layer!.stop(); short.p.leave(); layer = page = null;
  const at = changedThenNextPicture(arrivalMs('source'));
  expect(at.p.parts().filter(part => part.state !== 'held')).toEqual([]);
  expect(word(at.p)).toBe('held');
});

it('still stands at once on a frame held for study: the first picture writes every label whole', () => {
  hairlines.labels = {'FI-4': [healthy, channel, wall]};
  const p = onePanel();
  layer = begin(p);
  layer.show('FI-4', fi4.heartState);
  picture(p, 0, true);
  expect([stateOf(p, 'speed-healthy'), stateOf(p, 'speed-channel'), stateOf(p, 'wall-thinnest')]).toEqual(['held', 'held', 'held']);
  expect(word(p)).toBe('held');
});
