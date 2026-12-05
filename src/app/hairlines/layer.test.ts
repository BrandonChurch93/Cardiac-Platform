// The layer's own code, run under node on a stand-in page (stand-in-page.ts says what of a real page that is not).
// What is held here is what the layer hands to its word (word.ts) and when it asks the scene for a picture: the places
// that index.test.tsx can only match as source text. No reading of the product in a browser is made here.

import {afterEach, expect, it} from 'vitest';
import {PRESS, PRESS_END} from '../../core/drawn-time';
import {config} from '../routes';
import {drawnFor, fixture} from './fixtures';
import {drawnEvent} from './frame';
import {start} from './index';
import type {LabelSpec} from './labels';
import {arrivalMs} from './motion';
import {pressRow} from './press';
import {standIn, type StandIn} from './stand-in-page';
import {wordAttribute} from './word';

const f = fixture('wide'), tick = 1000 / 60;
const fi4 = config.screens.find(s => s.code === 'FI-4')!;
const hairlines = config.layout.hairlines as {labels?: Record<string, LabelSpec[]>};
let page: StandIn | null = null, layer: ReturnType<typeof start> | null = null;

afterEach(() => { layer?.stop(); page?.leave(); layer = page = null; delete hairlines.labels; });

/** The layer mounted on a stand-in page and shown a screen, as the component's two effects do it. */
const mount = (code: string, state: string, withHeart = true) => {
  const p = page = standIn(f.viewport, withHeart);
  layer = start(p.root as unknown as HTMLDivElement, p.svg as unknown as SVGSVGElement, p.words as unknown as HTMLDivElement);
  layer.show(code, state);
  return p;
};
/** One picture of the fixture's beating heart at `now` on the page's clock, as the scene's event carries it. */
const picture = (p: StandIn, now: number, frozen = false) => {
  const raw = drawnFor(f, (now / 1000) % 1, frozen);
  p.send(drawnEvent, {...raw, pictureMs: now, frame: {...raw.frame, timeMs: now}});
};
const word = (p: StandIn) => p.root.getAttribute(wordAttribute);
/** Pictures a sixtieth of a second apart from `from` until `until`; the word after each. */
const play = (p: StandIn, from: number, until: number) => { const said: [number, string | null][] = []; for (let now = from; now <= until; now += tick) { picture(p, now); said.push([now, word(p)]); } return said; };

it('stands on the stand-in page: the screen\'s three labels come into the page and stand', () => {
  const p = mount('FI-4', fi4.heartState);
  play(p, 0, arrivalMs('draw') + 2 * tick);
  const labels = p.parts().filter(part => part.part === 'label');
  expect(labels.map(l => l.id).sort()).toEqual(['speed-channel', 'speed-healthy', 'wall-thinnest']);
  expect(labels.every(l => l.state === 'held')).toBe(true);
});

it('hands its word the phase of every piece it keeps: pending in every picture of an arrival, held from the picture the labels stand', () => {
  const p = mount('FI-4', fi4.heartState);
  // Something is owed and no picture has come.
  expect(word(p)).toBe('pending');
  const said = play(p, 0, arrivalMs('draw') + 2 * tick);
  expect(said.filter(([now]) => now < arrivalMs('draw')).map(([, w]) => w).filter(w => w !== 'pending')).toEqual([]);
  expect(said.filter(([now]) => now >= arrivalMs('draw')).map(([, w]) => w).filter(w => w !== 'held')).toEqual([]);
  expect(said.filter(([now]) => now >= arrivalMs('draw')).length).toBeGreaterThan(0);
});

it('hands its word what the screen owes: none on a screen that shows no label and has no row, picture or no picture', () => {
  const p = mount('ZZ-0', '');
  expect(word(p)).toBe('none');
  expect(play(p, 0, 10 * tick).map(([, w]) => w).filter(w => w !== 'none')).toEqual([]);
  expect(p.parts()).toEqual([]);
});

it('hands its word a press that is being answered: pending from the press itself, before any picture, and held when its dot stands', () => {
  // One label at load and one that waits to be asked for, so that its spot can be pressed. Only this test's config is changed.
  hairlines.labels = {'FI-4': [{id: 'speed-healthy', anchor: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle'}, {id: 'wall-thinnest', anchor: 'wall-thinnest', value: 'cases.wren.wall.thinnest', show: 'dwell'}]};
  const p = mount('FI-4', fi4.heartState), stood = arrivalMs('draw') + 2 * tick;
  expect(play(p, 0, stood).at(-1)![1]).toBe('held');
  expect(p.words.querySelectorAll('[data-hairline-spot]').map(b => b.getAttribute('data-hairline-spot'))).toEqual(['wall-thinnest']);
  const down = stood + tick;
  p.send(PRESS, {version: 1, pointerId: 1, spot: 'wall-thinnest', pointer: 'mouse', pageMs: down});
  // No picture has come since the press: every piece is held, and the word is pending for the press alone.
  expect(p.parts().every(part => part.state === 'held')).toBe(true);
  expect(word(p)).toBe('pending');
  const whileDown = play(p, down + tick, down + pressRow.downMs + 3 * tick);
  expect(whileDown.filter(([now]) => now - down < pressRow.downMs).map(([, w]) => w).filter(w => w !== 'pending')).toEqual([]);
  expect(whileDown.at(-1)![1]).toBe('held');
  // Its end: the dot will look different in the next picture.
  p.send(PRESS_END, {version: 1, pointerId: 1, spot: 'wall-thinnest', pointer: 'mouse', pageMs: whileDown.at(-1)![0] + 1, why: 'left'});
  expect(word(p)).toBe('pending');
});
