// The labels while the heart is turned by a hand (order N5-TURN of the lead, 6 December 2026), on the stand-in page
// (stand-in-page.ts says what of a real page that is not). No reading of the product in a browser is made here.
//
// The rule: the labels, and the rows' lines to the tissue, let go as the grab's first moved picture comes; they stay away
// through the turn and the coast; they arrive in the ordinary order once the heart has settled. Nothing flashes.
// And the lead's ruling on a picture with no envelope, as amended (3:52 AM MT, 6 December 2026): "On a picture that
// carries no envelope, nothing arrives and nothing stands at full strength. A label that is already leaving may be drawn
// at its last known place for what is left of its leaving time, and no longer."

import {afterEach, describe, expect, it} from 'vitest';
import {config} from '../routes';
import {drawnFor, fixture} from './fixtures';
import {drawnEvent} from './frame';
import {start} from './index';
import {arrivalMs, departureMs, stepMs, timings} from './motion';
import {standIn, type StandIn} from './stand-in-page';
import {wordAttribute} from './word';

const f = fixture('wide'), tick = 1000 / 60;
const fi4 = config.screens.find(s => s.code === 'FI-4')!;
let page: StandIn | null = null, layer: ReturnType<typeof start> | null = null;
const globals = globalThis as {matchMedia?: unknown};

afterEach(() => { layer?.stop(); page?.leave(); layer = page = null; delete globals.matchMedia; });

const mount = () => {
  const p = page = standIn(f.viewport);
  layer = start(p.root as unknown as HTMLDivElement, p.svg as unknown as SVGSVGElement, p.words as unknown as HTMLDivElement);
  layer.show('FI-4', fi4.heartState);
  return p;
};
type Shot = {dx?: number, envelope?: boolean, frozen?: boolean, row?: boolean};
/** One picture of the heart as it rests, turned so that every site stands `dx` px to the right of where the fixture has it; with or without an envelope. */
const shot = (p: StandIn, now: number, {dx = 0, envelope = true, frozen = false, row = false}: Shot = {}) => {
  const raw = drawnFor(f, 0, frozen), over = ([x, y]: readonly [number, number]): [number, number] => [x + dx, y];
  const site = f.readout.anchors.find(a => a.id === 'speed-channel')!.screen, at: [number, number] = [site[0] - 60, site[1] - 120];
  const anchors = [...raw.anchors, ...(row ? [{id: 'row-site', screen: at, rest: at, travel: 0, facing: true, visibleThroughBeat: true}] : [])];
  p.send(drawnEvent, {...raw, envelope: envelope ? [raw.envelope[0] + dx, raw.envelope[1], raw.envelope[2] + dx, raw.envelope[3]] : null, pictureMs: now, frame: {...raw.frame, timeMs: now},
    anchors: anchors.map(a => ({...a, screen: over(a.screen), rest: over(a.rest)}))});
};
const word = (p: StandIn) => p.root.getAttribute(wordAttribute);
const els = (p: StandIn, part: string) => p.root.querySelectorAll('[data-hairline-part]').filter(el => el.getAttribute('data-hairline-part') === part);
const states = (p: StandIn) => [...new Set(p.parts().map(x => x.state))].sort();
const ids = (p: StandIn, part: string) => p.parts().filter(x => x.part === part).map(x => x.id);
/** Where each line ends away from its dot: at its label when the line is whole, nearer the dot while it is drawn out or back. */
const labelEnds = (p: StandIn) => Object.fromEntries(els(p, 'line').map(l => [l.getAttribute('data-hairline-id'), [Number(l.getAttribute('x2')), Number(l.getAttribute('y2'))]]));
const leftToRight = () => ['speed-healthy', 'speed-channel', 'wall-thinnest'].sort((a, b) => f.readout.anchors.find(x => x.id === a)!.screen[0] - f.readout.anchors.find(x => x.id === b)!.screen[0]);
const down = (p: StandIn, target = p.heart) => p.sendToWindow('pointerdown', {target, pointerId: 1, pointerType: 'mouse', clientX: 900, clientY: 500});
const up = (p: StandIn) => p.sendToWindow('pointerup', {target: p.heart, pointerId: 1, pointerType: 'mouse', clientX: 940, clientY: 500});
/** The labels stand, and `now` is the time of the last picture. */
const stood = (p: StandIn, opts: Shot = {}) => { let now = 0; for (; now <= arrivalMs('source') + arrivalMs('draw') + 2 * tick; now += tick) shot(p, now, opts); expect(states(p)).toEqual(['held']); expect(word(p)).toBe('held'); return now - tick; };

describe('a press on the heart that does not move it', () => {
  it('lets nothing go: every label stands and the word is held, however many pictures come', () => {
    const p = mount(); let now = stood(p);
    down(p);
    for (let n = 0; n < 30; n++) { shot(p, now += tick); expect(states(p)).toEqual(['held']); expect(word(p)).toBe('held'); }
    up(p);
    shot(p, now += tick);
    expect(states(p)).toEqual(['held']);
    expect(ids(p, 'label')).toHaveLength(3);
  });
});

describe('a turn by hand', () => {
  it('lets every label go on the grab\'s first moved picture, though that picture carries no envelope: each is drawn back from its last place, and none is taken out in one step', () => {
    const p = mount(); let now = stood(p);
    const ends = labelEnds(p);
    down(p);
    shot(p, now += tick, {dx: 3, envelope: false});
    const grab = now;
    // All three are in the page and leaving; none stands.
    expect(ids(p, 'label')).toHaveLength(3);
    expect(states(p)).toEqual(['returning']);
    expect(word(p)).toBe('pending');
    // The far end of each line is where the label last stood: nothing is laid out afresh on a picture with no envelope.
    expect(labelEnds(p)).toEqual(ends);
    shot(p, now += tick, {dx: 6, envelope: false});
    // Each line is on its way back to its dot: its end has left the label's place.
    expect(Object.keys(labelEnds(p)).sort()).toEqual(Object.keys(ends).sort());
    for (const [id, [x, y]] of Object.entries(labelEnds(p))) expect(Math.hypot(x - ends[id][0], y - ends[id][1])).toBeGreaterThan(0.01);
    expect(states(p)).toEqual(['returning']);
    // For what is left of its leaving time and no longer.
    while (now + tick < grab + departureMs('draw')) { shot(p, now += tick, {dx: now - grab, envelope: false}); expect(p.parts().length).toBeGreaterThan(0); expect(states(p)).toEqual(['returning']); }
    shot(p, now += tick, {dx: 40, envelope: false}); shot(p, now += tick, {dx: 41, envelope: false});
    expect(p.parts()).toEqual([]);
  });

  it('on a picture that carries no envelope nothing arrives and nothing stands: not during the turn, not in the coast, not when the heart has settled', () => {
    const p = mount(); let now = stood(p);
    down(p);
    for (let n = 1; n <= 40; n++) shot(p, now += tick, {dx: 2 * n, envelope: false});
    expect(p.parts()).toEqual([]);
    up(p);
    for (let n = 1; n <= 10; n++) { shot(p, now += tick, {dx: 80 + n, envelope: false}); expect(p.parts()).toEqual([]); }
    // Settled, and still no envelope: nothing comes, and the labels are still owed.
    for (let n = 0; n < 10; n++) { shot(p, now += tick, {dx: 90, envelope: false}); expect(p.parts()).toEqual([]); expect(word(p)).toBe('pending'); }
  });

  it('stays away through the turn and the coast though every picture carries an envelope: nothing flashes back, and the word is pending from the grab', () => {
    const p = mount(); let now = stood(p);
    down(p);
    shot(p, now += tick, {dx: 2});
    const grab = now;
    expect(states(p)).toEqual(['returning']);
    for (let n = 2; n <= 60; n++) {
      shot(p, now += tick, {dx: 2 * n});
      // Nothing arrives: what is in the page is leaving, and after the leaving time nothing is.
      expect(states(p).filter(s => s !== 'returning')).toEqual([]);
      if (now > grab + departureMs('draw')) expect(p.parts()).toEqual([]);
      expect(word(p)).toBe('pending');
    }
    // A hand that holds still is still a turn.
    for (let n = 0; n < 30; n++) { shot(p, now += tick, {dx: 120}); expect(p.parts()).toEqual([]); expect(word(p)).toBe('pending'); }
    up(p);
    // The coast: the hand is up and the view moves on.
    for (let n = 1; n <= 20; n++) { shot(p, now += tick, {dx: 120 + n}); expect(p.parts()).toEqual([]); expect(word(p)).toBe('pending'); }
  });

  it('brings the labels back once the heart has settled, in the ordinary order: drawn out a step apart from left to right, at their new places', () => {
    const p = mount(); let now = stood(p);
    const before = labelEnds(p);
    down(p);
    for (let n = 1; n <= 30; n++) shot(p, now += tick, {dx: n});
    up(p);
    for (let n = 1; n <= 10; n++) shot(p, now += tick, {dx: 30 + n});
    expect(p.parts()).toEqual([]);
    // Settled: the first picture in which nothing has moved.
    const order = leftToRight(), lines: string[] = [], held: string[] = [], heldAt: number[] = [];
    shot(p, now += tick, {dx: 40});
    const settled = now;
    // Drawn out, not faded in: dots first, the rightmost not yet, and no line and no figure.
    expect(ids(p, 'dot').sort()).toEqual(order.slice(0, 2).sort());
    expect(ids(p, 'line')).toEqual([]);
    expect(ids(p, 'label')).toEqual([]);
    for (; now <= settled + arrivalMs('draw') + 2 * tick; now += tick / 4) {
      shot(p, now, {dx: 40});
      for (const id of ids(p, 'line')) if (!lines.includes(id!)) lines.push(id!);
      for (const x of p.parts()) if (x.part === 'label' && x.state === 'held' && !held.includes(x.id!)) { held.push(x.id!); heldAt.push(now); }
    }
    expect(lines).toEqual(order);
    expect(held).toEqual(order);
    heldAt.forEach((at, k) => { const due = settled + arrivalMs('draw') - (2 - k) * stepMs; expect(at).toBeGreaterThanOrEqual(due); expect(at).toBeLessThan(due + tick / 2); });
    expect(states(p)).toEqual(['held']);
    expect(word(p)).toBe('held');
    // Each label is 40 px to the right of where it stood, with its tissue.
    for (const [id, [x, y]] of Object.entries(labelEnds(p))) { expect(x).toBeCloseTo(before[id!][0] + 40, 3); expect(y).toBeCloseTo(before[id!][1], 3); }
  });

  it('asks the scene for the next picture at every picture of the turn, and on until the labels stand: a held wave draws none by itself', () => {
    const p = mount(); let now = stood(p);
    down(p);
    for (let n = 1; n <= 30; n++) shot(p, now += tick, {dx: n});
    expect(p.parts()).toEqual([]);
    // The hand holds still, the labels are gone: one asking for each picture.
    let asked = p.asked();
    for (let n = 0; n < 3; n++) { shot(p, now += tick, {dx: 30}); expect(p.asked()).toBe(++asked); }
    up(p);
    // The coast, then the picture in which the heart has settled and the labels begin to arrive.
    shot(p, now += tick, {dx: 31}); expect(p.asked()).toBe(++asked);
    shot(p, now += tick, {dx: 31}); expect(p.asked()).toBe(++asked);
    expect(ids(p, 'dot').length).toBeGreaterThan(0);
    // Asked on through the arrival, and no more once they stand.
    for (; states(p).join() !== 'held'; now += tick) { expect(now).toBeLessThan(20000); const was = p.asked(); shot(p, now, {dx: 31}); if (states(p).join() !== 'held') expect(p.asked()).toBe(was + 1); }
    const stoodAt = p.asked();
    shot(p, now += tick, {dx: 31});
    expect(p.asked()).toBe(stoodAt);
  });

  // The lead, 5:29:21 AM MT, 6 December 2026: "GO on the bound… hand up and view unmoved: ask only while a piece is leaving."
  // Before it the layer asked at every picture of a turn until one carried an envelope: where none came, without end.
  it('with the hand up and the view unmoved asks for the next picture only while a piece is still leaving: a heart that has settled with no envelope is asked nothing more, and the picture that carries one brings the labels', () => {
    const p = mount(); let now = stood(p);
    down(p);
    shot(p, now += tick, {dx: 5, envelope: false});
    const grab = now;
    expect(p.parts().length).toBeGreaterThan(0);
    up(p);
    // The heart does not move again and no picture carries an envelope: one asking for each picture that still has a piece in it, and none after.
    const asking: boolean[] = [];
    for (let n = 0; n < 40; n++) {
      const before = p.asked();
      shot(p, now += tick, {dx: 5, envelope: false});
      const leaving = p.parts().length > 0;
      expect({picture: n, leaving, asked: p.asked() - before}).toEqual({picture: n, leaving, asked: leaving ? 1 : 0});
      asking.push(leaving);
      expect(word(p)).toBe('pending');
    }
    expect(asking[0]).toBe(true);
    expect(asking.at(-1)).toBe(false);
    // Once it has stopped it does not begin again, and it stopped within the leaving time of the grab's picture and one picture more.
    expect(asking.slice(asking.indexOf(false)).filter(Boolean)).toEqual([]);
    expect(asking.filter(Boolean).length * tick).toBeLessThanOrEqual(departureMs('draw') + tick);
    expect(grab + departureMs('draw')).toBeLessThan(now);
    // The envelope comes in a picture the scene sends by itself: the labels begin to arrive, and the layer asks on for its own motion.
    const before = p.asked();
    shot(p, now += tick, {dx: 5});
    expect(ids(p, 'dot').length).toBeGreaterThan(0);
    expect(p.asked() - before).toBe(1);
  });

  it('asks at every picture while the hand is down, though it is still and nothing of the layer is left in the page, and through the coast', () => {
    const p = mount(); let now = stood(p);
    down(p);
    for (let n = 1; n <= 30; n++) shot(p, now += tick, {dx: n, envelope: false});
    expect(p.parts()).toEqual([]);
    for (let n = 0; n < 5; n++) { const before = p.asked(); shot(p, now += tick, {dx: 30, envelope: false}); expect(p.asked() - before).toBe(1); }
    up(p);
    for (let n = 1; n <= 5; n++) { const before = p.asked(); shot(p, now += tick, {dx: 30 + n, envelope: false}); expect(p.asked() - before).toBe(1); }
    // Settled with no envelope: nothing more is asked.
    for (let n = 0; n < 5; n++) { const before = p.asked(); shot(p, now += tick, {dx: 35, envelope: false}); expect(p.asked() - before).toBe(0); }
  });

  it('takes the rows\' lines to the tissue with the labels, and brings them back with them', () => {
    const p = mount();
    const panel = p.body.appendChild(p.make('div', {'data-layout-role': 'main'}, [1338, 86, 1849, 769]));
    panel.appendChild(p.make('div', {'data-hairline-source': 'row-site'}, [1360, 300, 1830, 340]));
    const sources = () => p.parts().filter(x => x.kind === 'source');
    let now = stood(p, {row: true});
    expect(sources().map(x => x.part).sort()).toEqual(['dot', 'line']);
    down(p);
    shot(p, now += tick, {dx: 2, row: true, envelope: false});
    const grab = now;
    expect(sources().map(x => x.state)).toEqual(['returning', 'returning']);
    for (let n = 2; n <= 40; n++) shot(p, now += tick, {dx: 2 * n, row: true, envelope: n % 3 > 0});
    expect(now).toBeGreaterThan(grab + departureMs('draw'));
    expect(p.parts()).toEqual([]);
    up(p);
    for (; !(sources().length === 2 && states(p).join() === 'held'); now += tick) { expect(now).toBeLessThan(grab + 5000); shot(p, now, {dx: 80, row: true}); }
    expect(sources().map(x => x.part).sort()).toEqual(['dot', 'line']);
    expect(ids(p, 'label')).toHaveLength(3);
    expect(word(p)).toBe('held');
  });

  it('is no turn on a page held for study: each picture is laid out from itself and the labels stand in it', () => {
    const p = mount();
    shot(p, 0, {frozen: true});
    expect(states(p)).toEqual(['held']);
    down(p);
    shot(p, tick, {frozen: true, dx: 5});
    expect(ids(p, 'label')).toHaveLength(3);
    expect(states(p)).toEqual(['held']);
  });

  it('leaves a view that moves with no hand on the heart as it was: the labels stay and follow', () => {
    const p = mount(); let now = stood(p);
    // As before this order: a label may find a new slot as its tissue moves, one at a time; they are never all sent away.
    for (let n = 1; n <= 30; n++) { shot(p, now += tick, {dx: n / 4}); expect(p.parts().length).toBeGreaterThan(0); expect(states(p).includes('held')).toBe(true); }
    for (let n = 0; n < 60; n++) shot(p, now += tick, {dx: 7.5});
    expect(ids(p, 'label')).toHaveLength(3);
    expect(states(p)).toEqual(['held']);
  });
});

describe('a turn by hand for a visitor who asked for less motion', () => {
  it('fades the labels out where they stand, in the short fade, and fades them in whole when the heart has settled: no line is drawn back or out', () => {
    // Test-only: the stand-in page has no media queries. Every question is answered yes here but the one for a finger.
    globals.matchMedia = (query: string) => ({matches: !query.includes('coarse')});
    const p = mount(); let now = 0;
    for (; now <= arrivalMs('source') + arrivalMs('draw') + 2 * tick; now += tick) shot(p, now);
    expect(states(p)).toEqual(['held']);
    const ends = labelEnds(p);
    down(p);
    shot(p, now += tick, {dx: 0.5, envelope: false});
    const grab = now;
    expect(states(p)).toEqual(['returning']);
    while (now + tick < grab + timings.fade) {
      shot(p, now += tick, {dx: 0.5, envelope: false});
      expect(ids(p, 'label')).toHaveLength(3);
      // Whole lines, fading: nothing is drawn back.
      expect(labelEnds(p)).toEqual(ends);
      els(p, 'line').forEach(l => expect(Number(l.getAttribute('stroke-opacity'))).toBeLessThan(1));
    }
    shot(p, now += tick, {dx: 0.5, envelope: false}); shot(p, now += tick, {dx: 0.5, envelope: false});
    expect(p.parts()).toEqual([]);
    up(p);
    shot(p, now += tick, {dx: 0.5}); shot(p, now += tick, {dx: 0.5});
    // All three at once, whole in length, fading in.
    expect(ids(p, 'line')).toHaveLength(3);
    expect(ids(p, 'label')).toHaveLength(3);
    // Whole lines to the slots the labels had (half a pixel's turn moves no label from its slot).
    for (const [id, [x, y]] of Object.entries(labelEnds(p))) { expect(x).toBeCloseTo(ends[id][0], 3); expect(y).toBeCloseTo(ends[id][1], 3); }
    els(p, 'line').forEach(l => expect(Number(l.getAttribute('stroke-opacity'))).toBeLessThan(1));
    const arrived = now;
    for (; now <= arrived + timings.fade + 2 * tick; now += tick) shot(p, now, {dx: 0.5});
    expect(states(p)).toEqual(['held']);
    expect(word(p)).toBe('held');
  });
});

// The lead, 5:29:21 AM MT, 6 December 2026, on kit row 16 "Hairline label" (ms.number 200): "way (i), once per label per
// visit to a screen, on its first standing; not again when a switch brings the label back."
describe('the count of a label\'s number', () => {
  type Seen = {figure: string, number: number, unit: number, state: string | null};
  /** Each label's words in the page: the figure as it is written, the strength of the figure and of the unit, its state. */
  const figures = (p: StandIn): Record<string, Seen> => Object.fromEntries(els(p, 'label').map(el => [el.getAttribute('data-hairline-id'),
    {figure: el.children[0].textContent, number: Number(el.children[0].style.opacity), unit: Number(el.children[1].style.opacity), state: el.getAttribute('data-hairline-state')}]));
  /** Pictures, one a sixtieth after another, until every label stands; what each showed of each label's words. */
  const until = (p: StandIn, from: number, opts: Shot = {}) => {
    const seen: Record<string, Seen[]> = {}; let now = from;
    for (let n = 0; n < 200; n++) {
      shot(p, now += tick, opts);
      for (const [id, s] of Object.entries(figures(p))) (seen[id] ??= []).push(s);
      if (ids(p, 'label').length === 3 && states(p).join() === 'held') return {seen, now};
    }
    throw new Error('the labels did not come to stand');
  };
  const finals = (p: StandIn) => Object.fromEntries(Object.entries(figures(p)).map(([id, s]) => [id, s.figure]));
  /** The unit's strength through an arrival, to the millionth: the times of an arrival, read from the page. */
  const units = (rows: Seen[]) => rows.map(r => Math.round(r.unit * 1e6) / 1e6);
  /** Whether the figure was seen on its way up: written, and not yet the number it ends at. */
  const counted = (rows: Seen[], final: string) => rows.some(r => r.number > 0 && r.figure !== final);

  it('counts up as each label first comes to stand; after a turn by hand each returns with its whole figure from the first picture of its words, the unit coming as before, in the same time', () => {
    const p = mount();
    const first = until(p, -tick), final = finals(p);
    expect(Object.keys(final).sort()).toEqual(['speed-channel', 'speed-healthy', 'wall-thinnest']);
    for (const id of Object.keys(final)) expect({id, counted: counted(first.seen[id], final[id])}).toEqual({id, counted: true});
    let now = first.now;
    down(p);
    for (let n = 1; n <= 30; n++) shot(p, now += tick, {dx: n, envelope: false});
    expect(p.parts()).toEqual([]);
    up(p);
    shot(p, now += tick, {dx: 30, envelope: false});
    const back = until(p, now, {dx: 30});
    for (const id of Object.keys(final)) {
      // The whole figure in every picture that has the words, the first among them.
      expect({id, figures: [...new Set(back.seen[id].map(r => r.figure))]}).toEqual({id, figures: [final[id]]});
      // The unit still comes: it is not whole in the first picture of the words, and it comes as it came the first time.
      expect(back.seen[id][0].unit).toBeLessThan(1);
      expect(units(back.seen[id])).toEqual(units(first.seen[id]));
      expect(back.seen[id].map(r => r.number)).toEqual(first.seen[id].map(r => r.number));
    }
  });

  it('does not count again when a switch brings the label back, nor the others that stayed', () => {
    const p = mount();
    const first = until(p, -tick), final = finals(p);
    let now = first.now;
    p.heart.setAttribute('data-layers-off', 'Wave');
    for (const end = now + departureMs('draw') + 3 * tick; now < end;) shot(p, now += tick);
    expect(ids(p, 'label').sort()).toEqual(['speed-channel', 'wall-thinnest']);
    p.heart.setAttribute('data-layers-off', '');
    const back = until(p, now);
    expect([...new Set(back.seen['speed-healthy'].map(r => r.figure))]).toEqual([final['speed-healthy']]);
    expect(back.seen['speed-healthy'][0].unit).toBeLessThan(1);
    expect(back.seen['speed-healthy'].length).toBeGreaterThan(3);
    for (const id of ['speed-channel', 'wall-thinnest']) expect([...new Set(back.seen[id].map(r => r.figure))]).toEqual([final[id]]);
  });

  it('counts for a label that was taken away before it had stood: its first standing is the one it comes to', () => {
    const p = mount(); let now = -tick;
    // Until the figure of the label that goes with the wave is on its way up.
    for (let n = 0; n < 200 && !(figures(p)['speed-healthy']?.number > 0); n++) shot(p, now += tick);
    const midway = figures(p)['speed-healthy'];
    expect(midway.state).toBe('drawing');
    p.heart.setAttribute('data-layers-off', 'Wave');
    for (const end = now + departureMs('draw') + 3 * tick; now < end;) shot(p, now += tick);
    expect(ids(p, 'label').includes('speed-healthy')).toBe(false);
    p.heart.setAttribute('data-layers-off', '');
    const back = until(p, now), final = finals(p);
    expect(midway.figure).not.toBe(final['speed-healthy']);
    expect(counted(back.seen['speed-healthy'], final['speed-healthy'])).toBe(true);
  });

  it('counts again on another visit to the screen: a label that stood in an earlier visit and first stands late in this one', () => {
    const p = mount();
    const first = until(p, -tick), final = finals(p);
    let now = first.now;
    // Away to another screen and back, the wave's layer off: its label has no place in this visit yet.
    p.heart.setAttribute('data-layers-off', 'Wave');
    layer!.show('PL-5', config.screens.find(s => s.code === 'PL-5')!.heartState);
    for (let n = 0; n < 40; n++) shot(p, now += tick);
    layer!.show('FI-4', fi4.heartState);
    for (let n = 0; n < 40; n++) shot(p, now += tick);
    expect(ids(p, 'label').includes('speed-healthy')).toBe(false);
    p.heart.setAttribute('data-layers-off', '');
    const back = until(p, now);
    expect(counted(back.seen['speed-healthy'], final['speed-healthy'])).toBe(true);
  });
});
