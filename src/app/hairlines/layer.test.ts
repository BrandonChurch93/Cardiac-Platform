// The layer's own code, run under node on a stand-in page (stand-in-page.ts says what of a real page that is not).
// What is held here is what the layer hands to its word (word.ts) and when it asks the scene for a picture: the places
// that index.test.tsx can only match as source text. No reading of the product in a browser is made here.

import {afterEach, describe, expect, it} from 'vitest';
import {PRESS, PRESS_END} from '../../core/drawn-time';
import {config} from '../routes';
import {drawnFor, fixture} from './fixtures';
import {drawnEvent} from './frame';
import {start} from './index';
import type {LabelSpec} from './labels';
import {arrivalMs, departureMs, stepMs, timings} from './motion';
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
/** One picture of the heart as it rests, at `now` on the page's clock: a wave that is held, or (`frozen`) a page held for study. */
const rested = (p: StandIn, now: number, frozen = false) => { const raw = drawnFor(f, 0, frozen); p.send(drawnEvent, {...raw, pictureMs: now, frame: {...raw.frame, timeMs: now}}); };
const word = (p: StandIn) => p.root.getAttribute(wordAttribute);
/** A screen with one label at rest and one that waits to be asked for, whose spot a pointer can come to. Only the test's own config is changed. */
const oneWaits = () => { hairlines.labels = {'FI-4': [{id: 'speed-healthy', anchor: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle'}, {id: 'wall-thinnest', anchor: 'wall-thinnest', value: 'cases.wren.wall.thinnest', show: 'dwell'}]}; };
/** A mouse's pointer where a site rests. */
const over = (id: string) => { const [clientX, clientY] = f.readout.anchors.find(a => a.id === id)!.screen; return {clientX, clientY, pointerType: 'mouse'}; };
const labelsIn = (p: StandIn) => p.parts().filter(part => part.part === 'label').map(l => [l.id, l.state]);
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

it('asks for a picture for as long as it says pending on a scene that draws nothing by itself: a label that had to wait for another to draw back comes in', () => {
  // Two labels that wait to be asked for, and a pointer that rests on one and then on the other. Only this test's config is changed.
  hairlines.labels = {'FI-4': [{id: 'speed-healthy', anchor: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle', show: 'dwell'}, {id: 'wall-thinnest', anchor: 'wall-thinnest', value: 'cases.wren.wall.thinnest', show: 'dwell'}]};
  const p = mount('FI-4', fi4.heartState);
  // A wave that is held and not frozen: the scene draws one picture for each that is asked for and none besides. Each is a
  // sixtieth of a second after the last, with the heart as it rests.
  let now = 0, served = 0;
  const unasked: [number, string | null][] = [];
  const still = () => rested(p, now);
  const serve = () => {
    let drawn = 0;
    for (; p.asked() > served && drawn < 600; drawn++) {
      served = p.asked(); now += tick; still();
      // A layer that says pending and asks for no picture waits for ever on this scene.
      if (word(p) === 'pending' && p.asked() === served) unasked.push([Math.round(now * 10) / 10, word(p)]);
    }
    // The asking ends (lead, 11:33 AM MT, 5 December 2026): after the last picture nothing more is asked for, and by then every part
    // in the page is held and the word is `held`: nothing owed is still out (a piece that waits has no part in the page; the word tells of it).
    if (unasked.length) return;
    expect({picturesDrawn: drawn < 600 ? 'fewer than 600' : drawn, askedAndNotDrawn: p.asked() - served, partsNotHeld: p.parts().filter(part => part.state !== 'held'), word: word(p)})
      .toEqual({picturesDrawn: 'fewer than 600', askedAndNotDrawn: 0, partsNotHeld: [], word: 'held'});
  };
  const labels = () => labelsIn(p);
  still(); served = p.asked();
  p.sendToWindow('pointermove', over('speed-healthy')); serve();
  expect(labels()).toEqual([['speed-healthy', 'held']]);
  expect(word(p)).toBe('held');
  // To the other spot. The first label draws back (timings.out) while the pointer's rest on the second runs out
  // (timings.dwell, the shorter): the second is wanted before the first has gone, and has to wait for it.
  p.sendToWindow('pointermove', over('wall-thinnest'));
  const before = p.asked(); serve();
  expect(unasked).toEqual([]);
  // And no picture is asked for that nothing needs: the count of pictures asked for is that of the pictures drawn.
  expect(p.asked() - before).toBeGreaterThan(0);
  expect(p.asked()).toBe(served);
  expect(labels()).toEqual([['wall-thinnest', 'held']]);
  expect(word(p)).toBe('held');
});

// The lead, 11:23 AM MT, 5 December 2026: "the layer owes a part only at a site whose visibleThroughBeat is true; a site where it is
// false is as a site turned away." Seen in a browser before the scene said the key (wide, after a turn): a row's site whose `facing`
// changed within every beat made the row's line, and two labels with it, go and come without end, and the word with them.
it('goes by the scene\'s visibleThroughBeat and not by the facing of the moment: a row\'s site that faces for part of each beat gets no line and the word stands', () => {
  const p = mount('FI-4', fi4.heartState);
  // A panel with one row that names a site, on the right as the fixture's main panel stands. The site rests on the heart.
  const panel = p.body.appendChild(p.make('div', {'data-layout-role': 'main'}, [1338, 86, 1849, 769]));
  panel.appendChild(p.make('div', {'data-hairline-source': 'row-site'}, [1360, 300, 1830, 340]));
  const site = f.readout.anchors.find(a => a.id === 'speed-channel')!.screen, at: [number, number] = [site[0] - 60, site[1] - 120];
  /** A second of pictures; in each the row's site faces for the first third of the beat only. What the scene says of the whole beat is `through`. */
  const second = (from: number, through: boolean | undefined) => {
    const said = new Set<string | null>(), lines = new Set<number>();
    for (let n = 1; n <= 60; n++) {
      const now = from + n * tick, raw = drawnFor(f, 0);
      const facing = through === true || n % 60 < 20;
      p.send(drawnEvent, {...raw, pictureMs: now, frame: {...raw.frame, timeMs: now}, anchors: [...raw.anchors, {id: 'row-site', screen: at, rest: at, travel: 0, facing, ...(through === undefined ? {} : {visibleThroughBeat: through})}]});
      if (n > 40) { said.add(word(p)); lines.add(p.parts().filter(part => part.kind === 'source' && part.part === 'line').length); }
    }
    return {said: [...said], lines: [...lines]};
  };
  // Seen through the whole beat: the row's line stands.
  second(0, true);
  expect(second(1000, true)).toEqual({said: ['held'], lines: [1]});
  // Not seen through the whole beat, though it faces now and then: no line at any picture, and the word stands.
  second(2000, false);
  expect(second(3000, false)).toEqual({said: ['held'], lines: [0]});
  expect(second(4000, false)).toEqual({said: ['held'], lines: [0]});
});

// The lead, 10:49 AM MT, 5 December 2026: "`pending` everywhere, the study frame too… One rule, no second case."
// Restated by the lead, 5:43:51 AM MT, 6 December 2026, for a page held for study only: there the layer does not wait (index.test.tsx holds it).
it('says pending from the moment it asks for a picture: when a pointer comes to a spot, leaves it, goes out of the page, or Escape is pressed, on a page whose clock runs', () => {
  for (const frozen of [false]) {
    oneWaits();
    const p = mount('FI-4', fi4.heartState);
    let now = 0;
    // Pictures until the labels stand, the heart as it rests in each (in the fixture's beat a spot goes further than a
    // pointer's reach, and a pointer that stays is left behind by it: that is the fixture's beat and not what is held here).
    // On a page held for study the scene draws no picture for the asking (the scene's own rule, not read here): the word
    // is not left pending there: the layer lays out at once from the picture it holds (index.test.tsx). Here each picture is given by hand.
    const stand = () => { for (let n = 0; n < 60; n++) { now += tick; rested(p, now, frozen); } expect(word(p)).toBe('held'); };
    const does = (act: () => void) => { const before = p.asked(); act(); return [word(p), p.asked() - before]; };
    stand();
    expect(labelsIn(p)).toEqual([['speed-healthy', 'held']]);
    // A move that comes to nothing of the layer's: the word stands and nothing is asked for.
    expect(does(() => p.sendToWindow('pointermove', {clientX: 5, clientY: 5, pointerType: 'mouse'}))).toEqual(['held', 0]);
    // To the spot: its label will come.
    expect(does(() => p.sendToWindow('pointermove', over('wall-thinnest')))).toEqual(['pending', 1]);
    stand();
    expect(labelsIn(p)).toEqual([['speed-healthy', 'held'], ['wall-thinnest', 'held']]);
    // The browser takes the pointer away: the label will go.
    expect(does(() => p.sendToWindow('pointercancel'))).toEqual(['pending', 1]);
    stand();
    expect(labelsIn(p)).toEqual([['speed-healthy', 'held']]);
    // Back, and then out of the page altogether.
    p.sendToWindow('pointermove', over('wall-thinnest'));
    stand();
    expect(does(() => p.sendToWindow('pointerout', {relatedTarget: {}}))).toEqual(['held', 0]);
    expect(does(() => p.sendToWindow('pointerout', {relatedTarget: null}))).toEqual(['pending', 1]);
    stand();
    expect(labelsIn(p)).toEqual([['speed-healthy', 'held']]);
    // Escape: whatever it closes is closed in the next picture.
    expect(does(() => p.sendToWindow('keydown', {key: 'Escape'}))).toEqual(['pending', 1]);
    stand();
    layer!.stop(); p.leave(); layer = page = null;
  }
});

it('asks for nothing and says nothing new at Escape where there is no scene to draw the next picture', () => {
  const p = mount('FI-4', fi4.heartState, false);
  expect(word(p)).toBe('none');
  p.sendToWindow('keydown', {key: 'Escape'});
  expect(word(p)).toBe('none');
});

// The lead, 10:43 AM MT, 5 December 2026: "the word is `pending` from the start of a dwell that will bring a label; a label yet to arrive is not at rest."
it('says pending through a pointer\'s rest that will bring a label: in every picture from the first of the rest until the label stands', () => {
  oneWaits();
  const p = mount('FI-4', fi4.heartState);
  let now = 0;
  for (let n = 0; n < 60; n++) { now += tick; rested(p, now); }
  expect(word(p)).toBe('held');
  p.sendToWindow('pointermove', over('wall-thinnest'));
  const came = now;
  // Every picture in which the layer says its labels stand while the one rested on is not yet in the page and held.
  const early: [number, string | null][] = [];
  for (let n = 0; n < 60; n++) {
    now += tick; rested(p, now);
    if (word(p) !== 'pending' && !labelsIn(p).some(([id, state]) => id === 'wall-thinnest' && state === 'held')) early.push([Math.round(now - came), word(p)]);
  }
  expect(early).toEqual([]);
  expect(labelsIn(p)).toEqual([['speed-healthy', 'held'], ['wall-thinnest', 'held']]);
  expect(word(p)).toBe('held');
});

it('does not say pending for a rest that brings nothing: on the spot of a label that is already open by choice', () => {
  oneWaits();
  const p = mount('FI-4', fi4.heartState);
  let now = 0;
  const pictures = (n: number) => { for (let k = 0; k < n; k++) { now += tick; rested(p, now); } };
  pictures(60);
  // Opened by key (a click the browser makes with no pointer), and stood.
  p.words.querySelectorAll('[data-hairline-spot]')[0].hear('click', {detail: 0});
  pictures(60);
  expect([word(p), labelsIn(p)]).toEqual(['held', [['speed-healthy', 'held'], ['wall-thinnest', 'held']]]);
  // A pointer comes to its spot: the asking says pending, and the picture that answers finds nothing to bring.
  p.sendToWindow('pointermove', over('wall-thinnest'));
  expect(word(p)).toBe('pending');
  pictures(1);
  expect(word(p)).toBe('held');
});

// The lead, 12:30 PM MT, 5 December 2026: "on a page held for study a label takes its new place on the picture that names it."
// Read BUILT before the mend: the window of a study page made smaller, one picture came, the labels left on it and stayed
// out, the word `pending`, for as long as no other picture came.
it('on a page held for study, puts every label at its new place on the one picture that names it: they stand, and the word is held, with no picture after', () => {
  const p = mount('FI-4', fi4.heartState);
  const places = () => p.root.querySelectorAll('[data-hairline-part]').filter(el => el.getAttribute('data-hairline-part') === 'label')
    .map(el => ({id: el.getAttribute('data-hairline-id'), state: el.getAttribute('data-hairline-state'), at: el.style.left + ' ' + el.style.top}));
  for (let n = 1; n <= 3; n++) rested(p, n * tick, true);
  const before = places();
  expect(before.map(l => l.state)).toEqual(['held', 'held', 'held']);
  expect(word(p)).toBe('held');
  // As when the window is made smaller: the heart stands elsewhere in the page, in one picture, and none follows it.
  const raw = drawnFor(f, 0, true), dx = -240, dy = -90;
  const there = ([x, y]: readonly [number, number]): [number, number] => [x + dx, y + dy];
  p.send(drawnEvent, {...raw, pictureMs: 1000, frame: {...raw.frame, timeMs: 1000},
    envelope: [raw.envelope[0] + dx, raw.envelope[1] + dy, raw.envelope[2] + dx, raw.envelope[3] + dy],
    anchors: raw.anchors.map(a => ({...a, screen: there(a.screen), rest: there(a.rest)}))});
  const after = places();
  expect(after.map(l => [l.id, l.state])).toEqual(before.map(l => [l.id, 'held']));
  // Each at a place it did not have.
  expect(after.filter((l, i) => l.at === before[i].at).map(l => l.id)).toEqual([]);
  expect(word(p)).toBe('held');
});

// The lead, 12:30 PM MT, 5 December 2026: "the layer asks for a picture when a pane scrolls… at most one asking a frame
// however many scroll events come." Read BUILT before the mend (1280x520, the wave held by its button): a row scrolled
// 30 px, no picture came, and the row's line stayed where the row had been; scrolled out of sight, the line still stood.
describe('when a pane scrolls on a page whose wave is held', () => {
  /** A panel with one row that names a site seen through the whole beat, and pictures of the heart as it rests. */
  const withRow = () => {
    const p = mount('FI-4', fi4.heartState);
    const panel = p.body.appendChild(p.make('div', {'data-layout-role': 'main'}, [1338, 86, 1849, 769]));
    const row = panel.appendChild(p.make('div', {'data-hairline-source': 'row-site'}, [1360, 300, 1830, 340]));
    const site = f.readout.anchors.find(a => a.id === 'speed-channel')!.screen, at: [number, number] = [site[0] - 60, site[1] - 120];
    const shot = (now: number) => { const raw = drawnFor(f, 0); p.send(drawnEvent, {...raw, pictureMs: now, frame: {...raw.frame, timeMs: now}, anchors: [...raw.anchors, {id: 'row-site', screen: at, rest: at, travel: 0, facing: true, visibleThroughBeat: true}]}); };
    const rowEnd = () => p.root.querySelectorAll('[data-hairline-part]').filter(el => el.getAttribute('data-hairline-kind') === 'source' && el.getAttribute('data-hairline-part') === 'line').map(el => Number(el.getAttribute('y2')));
    return {p, panel, row, shot, rowEnd};
  };

  it('asks for one picture, once however many scrolls come before it, and in that picture the row\'s line is on its row again', () => {
    const {p, panel, row, shot, rowEnd} = withRow();
    let now = 0;
    for (let n = 0; n < 60; n++) shot(now += tick);
    expect(word(p)).toBe('held');
    const [was] = rowEnd(), before = p.asked();
    expect(rowEnd()).toHaveLength(1);
    // The pane scrolls: the row is 30 px higher, and five scroll events come before any picture.
    row.box = [1360, 270, 1830, 310];
    for (let n = 0; n < 5; n++) p.send('scroll', undefined, panel);
    expect(p.asked() - before).toBe(1);
    // Nothing is drawn outside a picture.
    expect(rowEnd()).toEqual([was]);
    shot(now += tick);
    expect(rowEnd()[0]).toBeCloseTo(was - 30, 5);
    expect(word(p)).toBe('held');
    // After that picture the next scroll asks again, once.
    const then = p.asked();
    p.send('scroll', undefined, panel); p.send('scroll', undefined, panel);
    expect(p.asked() - then).toBe(1);
  });

  it('takes the line away when its row is scrolled out of its panel, and asks on until it has gone', () => {
    const {p, panel, row, shot, rowEnd} = withRow();
    let now = 0;
    for (let n = 0; n < 60; n++) shot(now += tick);
    const before = p.asked();
    row.box = [1360, 800, 1830, 840];
    p.send('scroll', undefined, panel);
    expect(p.asked() - before).toBe(1);
    for (let n = 0; n < 60; n++) shot(now += tick);
    expect(rowEnd()).toEqual([]);
    expect(word(p)).toBe('held');
  });

  // The lead, 12:56 PM MT, 5 December 2026: "the word says `pending` from the scroll's asking until the picture it asked
  // for has come; then that picture's layout says the word… a reader that waits for `held` is never handed a line that is
  // off its row, not for one frame."
  it('says pending from the scroll\'s asking until the picture it asked for has come, whatever else has the word said in between', () => {
    const {p, panel, row, shot} = withRow();
    let now = 0;
    for (let n = 0; n < 60; n++) shot(now += tick);
    expect(word(p)).toBe('held');
    row.box = [1360, 270, 1830, 310];
    p.send('scroll', undefined, panel);
    expect(word(p)).toBe('pending');
    // The end of a press that is nobody's has the word said again before the picture: the row's line is still off its row.
    p.send(PRESS_END, {pointerId: 7, spot: '', pageMs: now, why: 'up'});
    expect(word(p)).toBe('pending');
    p.send('scroll', undefined, panel);
    expect(word(p)).toBe('pending');
    shot(now += tick);
    expect(word(p)).toBe('held');
  });

  it('asks for nothing at a scroll where no row names a site', () => {
    const p = mount('FI-4', fi4.heartState);
    let now = 0;
    for (let n = 0; n < 60; n++) rested(p, now += tick);
    expect(word(p)).toBe('held');
    const before = p.asked();
    for (let n = 0; n < 5; n++) p.send('scroll', undefined, p.body);
    expect(p.asked() - before).toBe(0);
    // And the word does not change.
    expect(word(p)).toBe('held');
  });
});

// Order of the lead, 6 December 2026: the labels' arrival at the screen, their step, and their layers of the heart.
const noEnvelope = (p: StandIn, now: number) => { const raw = drawnFor(f, 0, false); p.send(drawnEvent, {...raw, envelope: null, pictureMs: now, frame: {...raw.frame, timeMs: now}}); };
const partsOf = (p: StandIn, part: string) => p.parts().filter(x => x.part === part).map(x => x.id);
const leftToRight = () => ['speed-healthy', 'speed-channel', 'wall-thinnest'].sort((a, b) => f.readout.anchors.find(x => x.id === a)!.screen[0] - f.readout.anchors.find(x => x.id === b)!.screen[0]);

it('draws the labels out at the screen\'s first picture with an envelope, though pictures with none came before it; an envelope that returns after a gap fades them in', () => {
  const p = mount('FI-4', fi4.heartState);
  noEnvelope(p, 0); noEnvelope(p, tick);
  expect(p.parts()).toEqual([]);
  rested(p, 2 * tick); rested(p, 3 * tick);
  // Drawn out: a dot first, and no line and no figure yet.
  expect(partsOf(p, 'dot').length).toBeGreaterThan(0);
  expect(partsOf(p, 'line')).toEqual([]);
  expect(partsOf(p, 'label')).toEqual([]);
  for (let now = 4 * tick; now <= 2 * tick + arrivalMs('draw') + 2 * tick; now += tick) rested(p, now);
  expect(labelsIn(p).map(([, state]) => state)).toEqual(['held', 'held', 'held']);
  expect(word(p)).toBe('held');
  // A gap, and the envelope again: every part is there in the next picture but one, fading.
  const gap = 2000;
  noEnvelope(p, gap);
  expect(p.parts()).toEqual([]);
  rested(p, gap + tick); rested(p, gap + 2 * tick);
  expect(partsOf(p, 'line').length).toBe(3);
  expect(partsOf(p, 'label').length).toBe(3);
  for (let now = gap + 3 * tick; now <= gap + tick + timings.fade + 2 * tick; now += tick) rested(p, now);
  expect(word(p)).toBe('held');
});

it('leads the eye across the heart: the labels are drawn out a step apart from left to right, and the last stands when all three stood before', () => {
  const p = mount('FI-4', fi4.heartState), order = leftToRight(), lines: string[] = [], held: string[] = [], heldAt: number[] = [];
  for (let now = 0; now <= arrivalMs('draw') + 2 * tick; now += tick / 4) {
    rested(p, now);
    for (const id of partsOf(p, 'line')) if (!lines.includes(id)) lines.push(id);
    for (const [id, state] of labelsIn(p)) if (state === 'held' && !held.includes(id!)) { held.push(id!); heldAt.push(now); }
    // In the first picture the two to the left have their dots already and the rightmost has nothing yet.
    if (now === 0) expect(partsOf(p, 'dot').sort()).toEqual(order.slice(0, 2).sort());
  }
  expect(lines).toEqual(order);
  expect(held).toEqual(order);
  // A step apart, to the quarter of a sixtieth these pictures are apart; the last at a label's own arrival time and no later.
  heldAt.forEach((at, k) => { const due = arrivalMs('draw') - (2 - k) * stepMs; expect(at).toBeGreaterThanOrEqual(due); expect(at).toBeLessThan(due + tick / 4); });
});

it('takes a label out when its layer of the heart is switched off, as a label leaves, and brings it back when the layer is on again', () => {
  const p = mount('FI-4', fi4.heartState), stood = arrivalMs('draw') + 2 * tick;
  for (let now = 0; now <= stood; now += tick) rested(p, now);
  expect(word(p)).toBe('held');
  p.heart.setAttribute('data-layers-off', 'Wave');
  let now = stood + tick;
  rested(p, now);
  expect(labelsIn(p).sort()).toEqual([['speed-channel', 'held'], ['speed-healthy', 'returning'], ['wall-thinnest', 'held']]);
  expect(word(p)).toBe('pending');
  for (const until = now + departureMs('draw') + 2 * tick; now <= until; now += tick) rested(p, now);
  expect(labelsIn(p).sort()).toEqual([['speed-channel', 'held'], ['wall-thinnest', 'held']]);
  expect(p.parts().filter(x => x.id === 'speed-healthy')).toEqual([]);
  expect(word(p)).toBe('held');
  // On again: its dot first, then the whole label.
  p.heart.setAttribute('data-layers-off', '');
  rested(p, now); now += tick; rested(p, now);
  expect(p.parts().filter(x => x.id === 'speed-healthy').map(x => [x.part, x.state])).toEqual([['dot', 'drawing']]);
  expect(word(p)).toBe('pending');
  for (const until = now + arrivalMs('draw') + 2 * tick; now <= until; now += tick) rested(p, now);
  expect(labelsIn(p).sort()).toEqual([['speed-channel', 'held'], ['speed-healthy', 'held'], ['wall-thinnest', 'held']]);
  // With every layer off the heart carries no label, and the layer says that nothing is owed.
  p.heart.setAttribute('data-layers-off', 'Wave Scar Channels');
  for (const until = now + departureMs('draw') + 3 * tick; now <= until; now += tick) rested(p, now);
  expect(p.parts()).toEqual([]);
  expect(word(p)).toBe('none');
});

it('moves no label for a layer: those that stay are where they stood, and the one that returns is where it was', () => {
  const p = mount('FI-4', fi4.heartState), stood = arrivalMs('draw') + 2 * tick;
  const places = () => p.words.querySelectorAll('[data-hairline-part]').filter(el => el.getAttribute('data-hairline-part') === 'label').map(el => [el.getAttribute('data-hairline-id'), el.style.left, el.style.top]).sort();
  let now = 0;
  for (; now <= stood; now += tick) rested(p, now);
  const before = places();
  expect(before.length).toBe(3);
  p.heart.setAttribute('data-layers-off', 'Wave');
  for (const until = now + departureMs('draw') + 2 * tick; now <= until; now += tick) rested(p, now);
  expect(places()).toEqual(before.filter(([id]) => id !== 'speed-healthy'));
  p.heart.setAttribute('data-layers-off', '');
  for (const until = now + arrivalMs('draw') + 2 * tick; now <= until; now += tick) rested(p, now);
  expect(places()).toEqual(before);
});
