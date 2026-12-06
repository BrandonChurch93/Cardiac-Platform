import {describe, expect, it} from 'vitest';
import {config} from '../routes';
import {drawnFor, fixture, sizeNames, type SizeName} from './fixtures';
import {layOut, layoutKey, linesOn, pageTime, readDrawn, type Drawn, type DrawnLine, type Layout, type Scene} from './frame';
import {boxesOverlap, segmentsMeet, type Pt, type Seg} from './geometry';
import type {Label} from './labels';
import {advance, type Piece, type Wish} from './lives';
import {arrivalMs, gone, stepMs, timings, whole, type Look, type Manner} from './motion';

const label = (id: string, text: string): Label => ({id, anchor: id, show: 'load', text, number: text, unit: '', amount: null, decimals: 0});
const frameMs = 1000 / 60;

/** The fixture's scene on frame `i`: beating, and, when `turn` is set, turning once about the heart's upright axis in `turn` frames. */
function sceneAt(name: SizeName, i: number, turn = 0, frozen = false): Scene {
  const f = fixture(name), raw = drawnFor(f, (i / 60) % 1, frozen), [l, , r] = f.readout.heart.outline, cx = (l + r) / 2, half = (r - l) / 2;
  if (turn) {
    const angle = 2 * Math.PI * Math.min(1, i / turn);
    raw.anchors = raw.anchors.map((a, k) => {
      const base = Math.asin(Math.max(-1, Math.min(1, (a.rest[0] - cx) / half))) + (k % 2 ? 0.6 : 0), x = cx + Math.sin(base + angle) * half * 0.85;
      return {...a, rest: [x, a.rest[1]] as [number, number], screen: [x + a.screen[0] - a.rest[0], a.screen[1]] as [number, number], facing: a.facing && Math.cos(base + angle) > 0.15};
    });
  }
  return {viewport: f.viewport, drawn: readDrawn({...raw, frame: {...raw.frame, index: i, timeMs: i * frameMs}})!, labels: f.labels.map(x => label(x.id, x.text)), sizes: f.sizes, panels: f.panels, rows: []};
}

type Shot = {pieces: Piece[], looks: Look[], left: string[]};
/** What the layer does with a run of frames, start to end, with nothing carried in from outside. */
function play(scenes: Scene[], wish: (scene: Scene) => Wish = () => ({calm: 'draw'})): Shot[] {
  let pieces: Piece[] = [], layout: Layout | null = null, key = '';
  return scenes.map(scene => {
    const frozen = scene.drawn.frame.frozen, next = layoutKey(scene);
    if (next !== key || !layout) { layout = layOut(scene, frozen ? null : layout?.solution ?? null); key = next; }
    const shot = advance(pieces, linesOn(layout, scene.drawn, scene.labels), scene.labels, scene.drawn, scene.drawn.frame.timeMs!, wish(scene));
    pieces = shot.pieces;
    return shot;
  });
}
const visible = (look: Look) => !gone(look);
/** The stretch of line a look paints, from the dot. */
const painted = (piece: Piece, look: Look): Seg | null => {
  if (!piece.shown || !(look.line > 0 && look.stroke > 0)) return null;
  const [dot, end] = piece.shown.line;
  return [dot, [dot[0] + (end[0] - dot[0]) * look.line, dot[1] + (end[1] - dot[1]) * look.line] as Pt];
};

describe('a label at rest on a beating heart', () => {
  const shots = play(Array.from({length: 150}, (_, i) => sceneAt('wide', i)));
  const first = (test: (look: Look) => boolean) => shots.findIndex(s => s.looks.length > 0 && test(s.looks[0]));

  it('draws out in the order the kit gives: the dot, then the line, then the number', () => {
    const dot = first(l => l.dot > 0), line = first(l => l.line > 0), number = first(l => l.number > 0), held = shots.findIndex(s => s.pieces[0]?.life.phase === 'held');
    expect(dot).toBeGreaterThan(0);
    expect(line).toBeGreaterThan(dot);
    expect(number).toBeGreaterThan(line);
    expect(held).toBeGreaterThanOrEqual(number);
    expect((line - dot) * frameMs).toBeGreaterThanOrEqual(timings.dot - frameMs);
    expect((number - line) * frameMs).toBeGreaterThanOrEqual(timings.line - frameMs);
    // Held one frame after the three times have run, and not before.
    expect(held * frameMs).toBeGreaterThanOrEqual(timings.dot + timings.line + timings.number);
    expect(held * frameMs).toBeLessThan(timings.dot + timings.line + timings.number + 2 * frameMs);
  });

  it('then holds the label and the line\'s label end still while the dot follows the tissue', () => {
    const from = shots.findIndex(s => s.pieces.length > 0 && s.pieces.every(p => p.life.phase === 'held'));
    expect(from).toBeGreaterThan(0);
    const rest = shots[from].pieces;
    expect(rest.length).toBeGreaterThan(1);
    let travelled = 0;
    for (let i = from; i < shots.length; i++) {
      const scene = sceneAt('wide', i);
      shots[i].pieces.forEach((p, k) => {
        expect(p.life.phase).toBe('held');
        expect(p.shown!.box).toEqual(rest[k].shown!.box);
        expect(p.shown!.line[1]).toEqual(rest[k].shown!.line[1]);
        expect(p.shown!.line[0]).toEqual(scene.drawn.anchors.find(a => a.id === p.shown!.anchor)!.screen);
        travelled = Math.max(travelled, Math.hypot(p.shown!.line[0][0] - rest[k].shown!.line[0][0], p.shown!.line[0][1] - rest[k].shown!.line[0][1]));
      });
    }
    // The fixture's beat really does move the dots.
    expect(travelled).toBeGreaterThan(1);
  });

  it('is whole at once on a frame held for study, and the same on a second look', () => {
    const scene = sceneAt('wide', 19, 0, true), [a, b] = play([scene, scene], () => ({calm: 'instant'}));
    expect(a.pieces.length).toBeGreaterThan(1);
    for (const shot of [a, b]) { expect(shot.pieces.every(p => p.life.phase === 'held')).toBe(true); expect(shot.looks.every(l => l.dot === 1 && l.line === 1 && l.number === 1 && l.unit === 1 && l.count === 1)).toBe(true); }
    expect(b.pieces.map(p => p.shown)).toEqual(a.pieces.map(p => p.shown));
  });

  it('fades every part together for a visitor who asked for less motion, and still follows the beat', () => {
    const reduced = play(Array.from({length: 60}, (_, i) => sceneAt('wide', i)), () => ({calm: 'reduced'}));
    const start = reduced.findIndex(s => s.looks.some(visible)), held = reduced.findIndex(s => s.pieces[0]?.life.phase === 'held');
    for (const look of reduced[start].looks) { expect(look.line).toBe(1); expect(look.grow).toBe(1); expect(look.count).toBe(1); expect(look.dot).toBe(look.stroke); expect(look.number).toBe(look.stroke); }
    expect((held - start + 1) * frameMs).toBeGreaterThanOrEqual(timings.fade);
    expect((held - start) * frameMs).toBeLessThan(timings.fade + frameMs);
    expect(reduced[59].pieces[0].shown!.line[0]).toEqual(sceneAt('wide', 59).drawn.anchors.find(a => a.id === reduced[59].pieces[0].shown!.anchor)!.screen);
  });
});

describe.each(sizeNames)('labels on a heart that turns once round, at %s', (name: SizeName) => {
  const turn = 360, scenes = Array.from({length: 420}, (_, i) => sceneAt(name, i, turn)), shots = play(scenes);

  it('never slides a label: its place changes only while nothing of it but its dot is showing', () => {
    let moves = 0;
    for (let i = 1; i < shots.length; i++) for (const p of shots[i].pieces) {
      const k = shots[i - 1].pieces.findIndex(q => q.id === p.id);
      if (k < 0 || !p.shown?.box || !shots[i - 1].pieces[k].shown?.box) continue;
      // The frame on which the place is new: the label has finished drawing back, and nothing of it but its dot is painted.
      const before = shots[i - 1].pieces[k], look = shots[i].looks[shots[i].pieces.indexOf(p)];
      if (before.shown!.box!.some((v, j) => Math.abs(v - p.shown!.box![j]) > 0.01)) { moves++; expect(look.line > 0 || look.number > 0 || look.unit > 0).toBe(false); }
    }
    // The turn really did send labels to new places.
    expect(moves).toBeGreaterThan(0);
  });

  it('keeps every dot on its tissue on every frame', () => {
    shots.forEach((shot, i) => shot.pieces.forEach((p, k) => {
      if (!p.shown || !visible(shot.looks[k])) return;
      expect(p.shown.line[0]).toEqual(scenes[i].drawn.anchors.find(a => a.id === p.shown!.anchor)!.screen);
    }));
  });

  it('draws no more lines than the maximum, crosses none and overlaps no labels, on any frame, moving or not', () => {
    let most = 0, crossings = 0, overlaps = 0;
    shots.forEach(shot => {
      const lines = shot.pieces.map((p, k) => painted(p, shot.looks[k])).filter((s): s is Seg => !!s);
      const boxes = shot.pieces.filter((p, k) => p.shown?.box && (shot.looks[k].number > 0 || shot.looks[k].unit > 0)).map(p => p.shown!.box!);
      most = Math.max(most, lines.length);
      lines.forEach((a, j) => lines.forEach((b, k) => { if (k > j && segmentsMeet(a, b)) crossings++; }));
      boxes.forEach((a, j) => boxes.forEach((b, k) => { if (k > j && boxesOverlap(a, b)) overlaps++; }));
    });
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThanOrEqual(fixture(name).labels.length);
    expect({crossings, overlaps}).toEqual({crossings: 0, overlaps: 0});
  });

  it('lets nothing new draw out while something is still drawing back', () => {
    for (let i = 1; i < shots.length; i++) {
      const returning = shots[i - 1].pieces.some(p => p.life.phase === 'returning');
      if (!returning) continue;
      for (const p of shots[i].pieces) {
        const before = shots[i - 1].pieces.find(q => q.id === p.id);
        if (p.life.phase === 'drawing' && p.life.since === scenes[i].drawn.frame.timeMs) expect(before?.life.phase === 'returning' && shots[i - 1].pieces.filter(q => q.life.phase === 'returning').every(q => shots[i].pieces.find(x => x.id === q.id)?.life.phase !== 'returning')).toBe(true);
      }
    }
  });

  it.each(['draw', 'reduced'] as const)('starts no arrival on a frame where anything is leaving or begins to leave, so no label meets another, when the manner is %s', calm => {
    const run = calm === 'draw' ? shots : play(scenes, () => ({calm}));
    let together = 0, overlaps = 0, crossings = 0, arrivals = 0;
    run.forEach((shot, i) => {
      const now = scenes[i].drawn.frame.timeMs, arriving = shot.pieces.filter(p => p.life.phase === 'drawing' && p.life.since === now).length;
      arrivals += arriving;
      if (arriving && shot.pieces.some(p => p.life.phase === 'returning')) together++;
      const lines = shot.pieces.map((p, k) => painted(p, shot.looks[k])).filter((s): s is Seg => !!s);
      // Every label with any ink at all, however faint.
      const boxes = shot.pieces.filter((p, k) => p.shown?.box && (shot.looks[k].number > 0 || shot.looks[k].unit > 0)).map(p => p.shown!.box!);
      lines.forEach((a, j) => lines.forEach((b, k) => { if (k > j && segmentsMeet(a, b)) crossings++; }));
      boxes.forEach((a, j) => boxes.forEach((b, k) => { if (k > j && boxesOverlap(a, b)) overlaps++; }));
    });
    expect(arrivals).toBeGreaterThan(0);
    expect({together, overlaps, crossings}).toEqual({together: 0, overlaps: 0, crossings: 0});
  });

  it('puts a label away when its spot turns from the visitor, within the leaving time, and forgets it', () => {
    const hiddenAt = scenes.findIndex((s, i) => i > 60 && s.drawn.anchors.some(a => !a.facing && scenes[i - 1].drawn.anchors.find(b => b.id === a.id)!.facing));
    expect(hiddenAt).toBeGreaterThan(0);
    const id = scenes[hiddenAt].drawn.anchors.find(a => !a.facing && scenes[hiddenAt - 1].drawn.anchors.find(b => b.id === a.id)!.facing)!.id;
    const still = Math.ceil(timings.out / frameMs) + 2;
    const after = shots[Math.min(shots.length - 1, hiddenAt + still)], k = after.pieces.findIndex(p => p.id === id);
    // Gone, unless the turn has already brought it back to face the visitor.
    if (scenes.slice(hiddenAt, hiddenAt + still + 1).every(s => !s.drawn.anchors.find(a => a.id === id)!.facing)) expect(k).toBe(-1);
  });

  it('reaches any frame again when played from the first frame, with nothing kept between plays', () => {
    const again = play(scenes);
    for (const i of [0, 1, 59, 137, 200, 299, 419]) expect(again[i]).toEqual(shots[i]);
    // A play that stops early is the same as far as it goes: no frame looks ahead.
    const short = play(scenes.slice(0, 138));
    expect(short[137]).toEqual(shots[137]);
  });
});

describe('a change of view', () => {
  const scenes = Array.from({length: 120}, (_, i) => sceneAt('wide', i));
  it('fades the old labels over the view switch time when the new view has none, and at once by key', () => {
    for (const [by, ms] of [['swap', timings.swap], ['instant', 0]] as [Manner, number][]) {
      let pieces: Piece[] = play(scenes.slice(0, 60))[59].pieces.map(p => ({...p, by}));
      expect(pieces.every(p => p.life.phase === 'held')).toBe(true);
      let frames = 0;
      for (let i = 60; pieces.length && i < 120; i++, frames++) pieces = advance(pieces, [], [], scenes[i].drawn, scenes[i].drawn.frame.timeMs!, {calm: 'draw'}).pieces;
      expect(pieces).toEqual([]);
      expect((frames - 1) * frameMs).toBeLessThan(ms + frameMs + 0.001);
      expect(frames * frameMs).toBeGreaterThanOrEqual(ms);
    }
  });
});

describe('a selected label whose tissue turns away', () => {
  const scenes = Array.from({length: 200}, (_, i) => sceneAt('wide', i)), id = scenes[0].labels[0].id;
  // The first label's tissue is turned away from frame 80 to frame 139 and faces again from frame 140.
  const turnedAt = 80, backAt = 140;
  const turned = scenes.map((s, i) => i >= turnedAt && i < backAt ? {...s, drawn: {...s.drawn, anchors: s.drawn.anchors.map(a => a.id === id ? {...a, facing: false} : a)}} : s);
  /** The layer's own steps: a piece whose label is away is marked to leave as an unpinned label does. */
  const shots = (() => {
    let pieces: Piece[] = [], layout: Layout | null = null, key = '';
    return turned.map(scene => {
      const next = layoutKey(scene);
      if (next !== key || !layout) { layout = layOut(scene, layout?.solution ?? null); key = next; }
      const gone = layout.solution.hidden.filter(h => h.reason === 'turned-away').map(h => h.id);
      pieces = pieces.map(p => gone.includes(p.id) && p.by !== 'unpin' ? {...p, by: 'unpin' as Manner} : p);
      const shot = advance(pieces, linesOn(layout, scene.drawn, scene.labels), scene.labels, scene.drawn, scene.drawn.frame.timeMs!, {calm: 'draw'});
      pieces = shot.pieces;
      return shot;
    });
  })();
  const at = (i: number) => { const k = shots[i].pieces.findIndex(p => p.id === id); return k < 0 ? null : {piece: shots[i].pieces[k], look: shots[i].looks[k]}; };

  it('leaves in the unpin time and not the leaving time of a label that was only rested on', () => {
    expect(timings.unpin).toBeLessThan(timings.out);
    expect(at(turnedAt - 1)!.piece.life.phase).toBe('held');
    expect(at(turnedAt)!.piece.life).toMatchObject({phase: 'returning', manner: 'unpin'});
    const goneAt = shots.findIndex((_, i) => i >= turnedAt && !at(i));
    expect((goneAt - turnedAt) * frameMs).toBeGreaterThanOrEqual(timings.unpin);
    expect((goneAt - turnedAt - 1) * frameMs).toBeLessThan(timings.unpin + frameMs);
    // No part of it is drawn from then until its tissue faces again.
    for (let i = goneAt; i < backAt; i++) expect(at(i)).toBeNull();
  });
  it('comes back when its tissue faces again, drawn out as a label is, to the place it had', () => {
    const before = at(turnedAt - 1)!.piece.shown!.box;
    expect(at(backAt)!.piece.life.phase).toBe('drawing');
    const heldAt = shots.findIndex((_, i) => i >= backAt && at(i)?.piece.life.phase === 'held');
    expect((heldAt - backAt) * frameMs).toBeGreaterThanOrEqual(timings.dot + timings.line + timings.number);
    expect((heldAt - backAt - 1) * frameMs).toBeLessThan(timings.dot + timings.line + timings.number + frameMs);
    expect(at(heldAt)!.piece.shown!.box).toEqual(before);
    expect(at(heldAt)!.piece.by).toBeNull();
  });
  it('is no line while it is away', () => {
    const lines = (i: number) => shots[i].pieces.filter((p, k) => painted(p, shots[i].looks[k])).length;
    expect(lines(turnedAt - 1)).toBe(scenes[0].labels.length);
    expect(lines(backAt - 1)).toBe(scenes[0].labels.length - 1);
  });
});

describe('the first frame with an envelope after frames that had none', () => {
  const scenes = Array.from({length: 60}, (_, i) => sceneAt('wide', i));
  // The layer hands `reduced` to that one frame (frame.ts, calmFor) and `draw` to every frame after it.
  const shots = play(scenes, scene => ({calm: scene.drawn.frame.index === 0 ? 'reduced' : 'draw'}));

  it('fades every label in together over the fade time, with its line whole from the first frame', () => {
    expect(shots[0].pieces.map(p => p.life)).toEqual(scenes[0].labels.map(() => expect.objectContaining({phase: 'drawing', manner: 'reduced'})));
    for (const look of shots[1].looks) { expect(look.line).toBe(1); expect(look.count).toBe(1); expect(look.number).toBeGreaterThan(0); expect(look.number).toBeLessThan(1); }
    const heldAt = shots.findIndex(s => s.pieces.every(p => p.life.phase === 'held'));
    expect(heldAt * frameMs).toBeGreaterThanOrEqual(timings.fade);
    expect((heldAt - 1) * frameMs).toBeLessThan(timings.fade + frameMs);
    expect(timings.fade).toBe(config.motion.reduced.fadeMs);
  });
});

describe('a pressed spot while another label is leaving', () => {
  const line = (id: string, x: number): DrawnLine => ({id, kind: 'label', anchor: id, line: [[x, 300], [x + 80, 200]], box: [x + 80, 190, x + 140, 210], rail: 'right'});
  const drawn = {anchors: [{id: 'a', screen: [100, 300]}, {id: 'b', screen: [300, 300]}, {id: 'c', screen: [500, 300]}]} as unknown as Drawn;
  const labels = ['a', 'b', 'c'].map(id => ({...label(id, id + ' 1'), show: 'dwell' as const}));
  const wish = (pressed: string[]): Wish => ({calm: 'draw', pressed});
  /** `a` stands whole, then is let go at 1000 while `b` (pressed) and `c` (rested on) are first asked for. */
  const run = (times: number[]) => {
    let pieces = advance([], [line('a', 100)], labels, drawn, 0, {calm: 'instant'}).pieces;
    return times.map(t => {
      const shot = advance(pieces, [line('b', 300), line('c', 500)], labels, drawn, t, wish(['b']));
      pieces = shot.pieces;
      const look = (id: string) => shot.looks[shot.pieces.findIndex(p => p.id === id)] ?? null;
      return {t, a: look('a'), b: look('b'), c: look('c'), phase: (id: string) => shot.pieces.find(p => p.id === id)?.life.phase ?? null};
    });
  };

  it('shows the pressed spot\'s dot from the picture after the press, while the leaving label is still there', () => {
    const shots = run([1000, 1000 + frameMs, 1000 + timings.dot]);
    expect(shots[0].phase('b')).toBe('drawing');
    expect(shots[1].b!.dot).toBeGreaterThan(0);
    expect(shots[1].a!.line).toBeGreaterThan(0);
    expect(shots[2].b).toMatchObject({dot: 1, line: 0, number: 0});
  });

  it('never has the pressed label\'s line or number in the page with the leaving label\'s', () => {
    const times = Array.from({length: 60}, (_, i) => 1000 + i * frameMs);
    for (const s of run(times)) {
      const leaving = !!s.a && !gone(s.a);
      if (leaving) expect([s.t, s.b!.line, s.b!.number]).toEqual([s.t, 0, 0]);
    }
  });

  it('holds a label that is only rested on wholly back, as before', () => {
    const shots = run([1000, 1000 + frameMs, 1000 + timings.out / 2]);
    for (const s of shots) expect(s.c === null || gone(s.c)).toBe(true);
  });

  it('draws the pressed label\'s line as soon as the other has left, and ends whole', () => {
    const times = Array.from({length: 80}, (_, i) => 1000 + i * frameMs), shots = run(times);
    const free = shots.find(s => !s.a || gone(s.a))!, first = shots.find(s => s.b!.line > 0)!;
    expect(first.t - free.t).toBeLessThanOrEqual(2 * frameMs);
    expect(shots.at(-1)!.phase('b')).toBe('held');
  });
});

describe('a label that takes a new place', () => {
  const at = (rail: 'left' | 'right'): DrawnLine => rail === 'right'
    ? {id: 'a', kind: 'label', anchor: 'a', line: [[300, 300], [380, 200]], box: [380, 190, 440, 210], rail}
    : {id: 'a', kind: 'label', anchor: 'a', line: [[300, 300], [220, 200]], box: [160, 190, 220, 210], rail};
  const drawn = {anchors: [{id: 'a', screen: [300, 300]}]} as unknown as Drawn;
  const labels = [{...label('a', 'a 1'), show: 'dwell' as const}];
  /** `a` stands whole on the right, and from 1000 its place is on the left. */
  const run = (pressed: string[]) => {
    let pieces = advance([], [at('right')], labels, drawn, 0, {calm: 'instant'}).pieces;
    return Array.from({length: 80}, (_, i) => 1000 + i * frameMs).map(t => {
      const shot = advance(pieces, [at('left')], labels, drawn, t, {calm: 'draw', pressed});
      pieces = shot.pieces;
      return {t, look: shot.looks[0], piece: shot.pieces[0]};
    });
  };

  it.each([['selected', ['a']], ['only shown', []]] as const)('keeps its dot on every frame while the line draws back and out again, when it is %s', (_, pressed) => {
    const shots = run([...pressed]);
    expect(shots.filter(s => !(s.look.dot > 0)).map(s => Math.round(s.t))).toEqual([]);
    expect(shots.some(s => s.piece.life.phase === 'returning')).toBe(true);
    expect(shots.at(-1)!.piece.life.phase).toBe('held');
    expect(shots.at(-1)!.piece.shown!.rail).toBe('left');
  });

  // The lead, 12:30 PM MT, 5 December 2026: "on a page held for study a label takes its new place on the picture that names it."
  // No picture follows one on a page held for study: a label that left there and waited for the next would stay out.
  it('on a frame held for study stands whole at the new place on the picture that names it, and the same on a second look', () => {
    const pieces = advance([], [at('right')], labels, drawn, 0, {calm: 'instant'}).pieces;
    const shot = advance(pieces, [at('left')], labels, drawn, 1000, {calm: 'instant'});
    expect(shot.pieces.map(p => [p.life.phase, p.shown!.rail, p.shown!.box])).toEqual([['held', 'left', at('left').box]]);
    expect(shot.looks.map(l => [l.dot, l.line, l.number, l.unit])).toEqual([[1, 1, 1, 1]]);
    const again = advance(shot.pieces, [at('left')], labels, drawn, 1000, {calm: 'instant'});
    expect(again.pieces).toEqual(shot.pieces);
    expect(again.looks).toEqual(shot.looks);
  });

  it('still leaves first and arrives after for a visitor who asked for less motion: only a frame held for study is one picture', () => {
    let pieces = advance([], [at('right')], labels, drawn, 0, {calm: 'instant'}).pieces;
    const shot = advance(pieces, [at('left')], labels, drawn, 1000, {calm: 'reduced'});
    pieces = shot.pieces;
    expect(pieces.map(p => [p.life.phase, p.shown!.rail])).toEqual([['returning', 'right']]);
  });
});

describe('label motion runs on the picture\'s own time on the page\'s clock, never on the wave\'s', () => {
  /** The wide fixture drawn once each sixtieth of a second on the page's clock, while the wave runs at `speed` times its own pace. */
  const run = (speed: number, frames = 90): Scene[] => Array.from({length: frames}, (_, i) => {
    const f = fixture('wide'), raw = drawnFor(f, 0, false);
    return {viewport: f.viewport, drawn: readDrawn({...raw, frame: {...raw.frame, index: i, timeMs: 400 + i * frameMs * speed}, pictureMs: 9000 + i * frameMs})!, labels: f.labels.map(x => label(x.id, x.text)), sizes: f.sizes, panels: f.panels, rows: []};
  });
  /** Each picture's looks, played on the time the layer reads from a drawn frame. */
  const played = (speed: number) => { let pieces: Piece[] = [], layout: Layout | null = null;
    return run(speed).map(scene => { layout ??= layOut(scene, null); const shot = advance(pieces, linesOn(layout, scene.drawn, scene.labels), scene.labels, scene.drawn, pageTime(scene.drawn)!, {calm: 'draw'}); pieces = shot.pieces; return shot; }); };
  const firstWhole = (shots: Shot[]) => shots.findIndex(s => s.pieces.length > 0 && s.pieces.every(p => p.life.phase === 'held'));

  it('with the wave paused, a label still arrives, picture by picture', () => {
    const shots = played(0);
    expect(run(0).every(s => s.drawn.frame.timeMs === 400)).toBe(true);
    expect(shots[0].looks.some(l => l.dot > 0 && l.dot < 1) || shots[1].looks.some(l => l.dot > 0 && l.dot < 1)).toBe(true);
    expect(firstWhole(shots)).toBeGreaterThan(0);
  });
  it('with the wave at double speed, at its own speed and paused, a label\'s motion takes the same pictures and looks the same in each', () => {
    const [paused, own, doubled] = [0, 1, 2].map(played);
    expect(firstWhole(own)).toBeGreaterThan(0);
    expect(firstWhole(doubled)).toBe(firstWhole(own));
    expect(firstWhole(paused)).toBe(firstWhole(own));
    expect(doubled.map(s => s.looks)).toEqual(own.map(s => s.looks));
    expect(paused.map(s => s.looks)).toEqual(own.map(s => s.looks));
    // And the time it takes is the config's, on the page's clock: the first label's arrival, to the picture.
    expect(firstWhole(own)).toBeGreaterThanOrEqual(Math.ceil((timings.dot + timings.line + timings.number) / frameMs));
  });
});

describe('a label opened by a press whose dot already stands', () => {
  it('draws its line from the first picture, the dot whole, when the layer says the dot stands', () => {
    const f = fixture('wide'), scene = sceneAt('wide', 0), layout = layOut(scene, null), targets = linesOn(layout, scene.drawn, scene.labels), id = targets[0].id;
    const plain = advance([], targets, scene.labels, scene.drawn, 1000, {calm: 'draw'}), stood = advance([], targets, scene.labels, scene.drawn, 1000, {calm: 'draw', stands: [id]});
    const of = (shot: Shot, which: string) => shot.looks[shot.pieces.findIndex(p => p.id === which)];
    expect(of(plain, id).dot).toBe(0);
    expect(of(stood, id)).toMatchObject({dot: 1, grow: 1, line: 0});
    expect(stood.pieces.find(p => p.id === id)!.life.since).toBe(1000 - timings.dot);
    // No other label is hurried.
    for (const p of stood.pieces) if (p.id !== id) expect(p.life.since).toBe(1000);
    expect(f.labels.length).toBeGreaterThan(1);
  });
});

describe('labels that begin to be drawn out on one frame (order of the lead, 6 December 2026)', () => {
  const scenes = Array.from({length: 60}, (_, i) => sceneAt('wide', i));
  const led = play(scenes, () => ({calm: 'draw', stepMs})), together = play(scenes);
  const byDot = (pieces: Piece[]) => [...pieces].sort((a, b) => a.shown!.line[0][0] - b.shown!.line[0][0]);

  it('follow one another by the step, in the order of their dots from left to right', () => {
    const first = byDot(led[0].pieces);
    expect(first.length).toBeGreaterThan(1);
    expect(first.every(p => p.life.phase === 'drawing' && p.life.manner === 'draw')).toBe(true);
    // Frame 0 is at time 0: the rightmost begins on it, and each one to its left is a step further along than the one after it.
    expect(first.map(p => p.life.since)).toEqual(first.map((_, k) => (k - (first.length - 1)) * stepMs));
    expect(first.at(-1)!.life.since).toBe(0);
    // The dot is the first thing painted in each, and each to the left is ahead of the one after it until both stand.
    const order = first.map(p => p.id);
    led.forEach((shot, i) => {
      const looks = order.map(id => shot.looks[shot.pieces.findIndex(p => p.id === id)]);
      looks.forEach((look, k) => {
        const ms = i * frameMs + (order.length - 1 - k) * stepMs;
        if (ms <= 0) expect(gone(look)).toBe(true);
        else if (ms < timings.dot) { expect(look.dot).toBeGreaterThan(0); expect(look.line).toBe(0); expect(look.number).toBe(0); }
        if (k > 0) { expect(looks[k - 1].dot).toBeGreaterThanOrEqual(look.dot); expect(looks[k - 1].line).toBeGreaterThanOrEqual(look.line); expect(looks[k - 1].count).toBeGreaterThanOrEqual(look.count); }
      });
    });
    // The lead is real: on the first frame the leftmost dot is further along than the rightmost.
    expect(led[0].looks[led[0].pieces.findIndex(p => p.id === order[0])].dot).toBeGreaterThan(led[0].looks[led[0].pieces.findIndex(p => p.id === order.at(-1))].dot);
  });

  it('the last of them stands when it would have stood alone, and each one before it a step earlier: none stands later for the step', () => {
    const order = byDot(led[0].pieces).map(p => p.id);
    const heldAt = (shots: Shot[], id: string) => shots.findIndex(s => s.pieces.find(p => p.id === id)!.life.phase === 'held');
    order.forEach((id, k) => {
      const ahead = (order.length - 1 - k) * stepMs, at = heldAt(led, id);
      expect(at * frameMs).toBeGreaterThanOrEqual(arrivalMs('draw') - ahead);
      expect((at - 1) * frameMs).toBeLessThan(arrivalMs('draw') - ahead);
      expect(at).toBeLessThanOrEqual(heldAt(together, id));
    });
    expect(heldAt(led, order.at(-1)!)).toBe(heldAt(together, order.at(-1)!));
  });

  it('begin together where no step is given, and where they fade', () => {
    expect(together[0].pieces.map(p => p.life.since)).toEqual(together[0].pieces.map(() => 0));
    const faded = play(scenes, () => ({calm: 'reduced', stepMs}));
    expect(faded[0].pieces.map(p => [p.life.since, p.life.manner])).toEqual(faded[0].pieces.map(() => [0, 'reduced']));
  });

  it('stand where they would have stood: the step moves no label, no line and no dot', () => {
    const last = led.length - 1;
    expect(led[last].pieces.every(p => p.life.phase === 'held')).toBe(true);
    expect(led[last].pieces.map(p => [p.id, p.shown])).toEqual(together[last].pieces.map(p => [p.id, p.shown]));
    expect(led[last].looks).toEqual(together[last].looks);
    // In every frame on the way the geometry is the same too: only the look differs.
    led.forEach((shot, i) => expect(shot.pieces.map(p => [p.id, p.shown])).toEqual(together[i].pieces.map(p => [p.id, p.shown])));
  });

  it('one that begins alone begins at once', () => {
    const scene = {...scenes[0], labels: scenes[0].labels.slice(0, 1)};
    const [shot] = play([scene], () => ({calm: 'draw', stepMs}));
    expect(shot.pieces.map(p => p.life.since)).toEqual([0]);
  });
});

describe('a panel row\'s line whose layer of the heart is switched (order of the lead, 6 December 2026)', () => {
  const drawn = sceneAt('wide', 0).drawn, at = drawn.anchors[0];
  const line: DrawnLine = {id: 'row', kind: 'source', anchor: at.id, line: [at.screen, [at.screen[0] + 200, at.screen[1]]], box: null, rail: null};
  const standing: Piece = {id: 'row', kind: 'source', label: null, life: {phase: 'held', since: 0, manner: 'source', from: whole, keepDot: false}, shown: line, by: null};

  it('leaves as a label leaves, and not as a panel that closes', () => {
    const off = advance([standing], [], [], drawn, 1000, {calm: 'draw', switched: ['row']});
    expect(off.pieces[0].life).toMatchObject({phase: 'returning', manner: 'draw'});
    const closed = advance([standing], [], [], drawn, 1000, {calm: 'draw'});
    expect(closed.pieces[0].life).toMatchObject({phase: 'returning', manner: 'source'});
  });
  it('returns as a label arrives, and not after a panel\'s opening time', () => {
    const on = advance([], [line], [], drawn, 1000, {calm: 'draw', switched: ['row']});
    expect(on.pieces[0].life).toMatchObject({phase: 'drawing', manner: 'draw'});
    const opened = advance([], [line], [], drawn, 1000, {calm: 'draw'});
    expect(opened.pieces[0].life).toMatchObject({phase: 'drawing', manner: 'source'});
  });
  it('fades where the visitor asked for less motion', () => {
    const off = advance([standing], [], [], drawn, 1000, {calm: 'reduced', switched: ['row']});
    expect(off.pieces[0].life).toMatchObject({phase: 'returning', manner: 'reduced'});
  });
});
