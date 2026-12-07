import {describe, expect, it} from 'vitest';
import config from '../../../config/showcase.json';
import {boxesOverlap, distance, inflate, pointBoxDistance, pointSegmentDistance, segmentDistance, segmentHitsBox, segmentsMeet, type Box, type Pt, type Seg} from './geometry';
import {beat, fixture, inputFor, labelSize, limits, seeded, sizeNames, type SizeName} from './fixtures';
import {attachPoint, audit, follow, replay, resolveSpacing, solve, type Anchor, type Placement, type Rail, type Solution, type SolveInput} from './solver';

const boxes = (s: Solution) => s.shown.map(p => [p.id, p.rail, ...p.box]);
const labelEnds = (s: Solution) => s.shown.map(p => [p.id, ...p.line[1]]);
const ids = (s: Solution) => s.shown.map(p => p.id);
const allRails: Rail[] = ['left', 'right', 'above', 'below'];

/** Anchors spread over the heart's outline box by a seeded generator. */
function scatter(base: SolveInput, random: () => number, count: number, facingShare = 0.8): SolveInput {
  const [l, t, r, b] = base.heart.outline, heartHeight = b - t;
  const anchors: Anchor[] = [], sizes: Record<string, {width: number, height: number}> = {};
  for (let i = 0; i < count; i++) {
    const id = 'a' + i, text = '0'.repeat(3 + Math.floor(random() * 7));
    anchors.push({id, screen: [l + (0.08 + 0.84 * random()) * (r - l), t + (0.08 + 0.84 * random()) * (b - t)], facing: random() < facingShare});
    sizes[id] = labelSize(text, base.viewport.height, heartHeight);
  }
  return {...base, anchors, sizes};
}

describe('the hairline solver on the key screen', () => {
  const f = fixture('wide'), input = inputFor(f), answer = solve(input);

  it('shows K1\'s three labels and breaks no rule', () => {
    expect(ids(answer)).toEqual(['speed-healthy', 'wall-thinnest', 'speed-channel']);
    expect(answer.hidden).toEqual([]);
    expect(audit(input, answer)).toEqual([]);
  });

  it('puts each label on the side of the heart its dot is on, outside the outline, as K1 does', () => {
    expect(answer.shown.map(p => p.rail)).toEqual(['left', 'right', 'right']);
    const [l, , r] = input.heart.outline;
    expect(answer.shown[0].box[2]).toBeLessThan(l);
    expect(answer.shown[1].box[0]).toBeGreaterThan(r);
    expect(answer.shown[2].box[0]).toBeGreaterThan(r);
  });

  it('keeps labels on a rail in the same top-to-bottom order as their dots, each above its dot', () => {
    const [, wall, channel] = answer.shown;
    expect(wall.line[0][1]).toBeLessThan(channel.line[0][1]);
    expect(wall.box[1]).toBeLessThan(channel.box[1]);
    for (const p of answer.shown) expect(p.line[1][1]).toBeLessThan(p.line[0][1]);
  });

  it('ends every line exactly on its anchor and beside its own label', () => {
    const pad = resolveSpacing(input).pad;
    for (const p of answer.shown) {
      expect(p.line[0]).toEqual(input.anchors.find(a => a.id === p.id)!.screen);
      expect(p.line[1]).toEqual(attachPoint(p.rail, p.box, pad));
    }
  });
});

describe('the rules, one at a time', () => {
  const f = fixture('wide'), base = inputFor(f);
  const many = (count: number, facing = true): SolveInput => {
    const [l, t, r, b] = base.heart.outline;
    const anchors = Array.from({length: count}, (_, i): Anchor => ({id: 'n' + i, screen: [i % 2 ? l + 60 + 9 * i : r - 60 - 9 * i, t + 80 + (b - t - 160) * i / count], facing}));
    return {...base, anchors, sizes: Object.fromEntries(anchors.map(a => [a.id, labelSize('0.65 m/s', base.viewport.height, b - t)]))};
  };

  it('never draws more lines than layout.hairlines.max, and leaves out the last in order', () => {
    const input = many(9), answer = solve(input);
    expect(limits.max).toBe(5);
    expect(ids(answer)).toEqual(['n0', 'n1', 'n2', 'n3', 'n4']);
    expect(answer.hidden).toEqual(['n5', 'n6', 'n7', 'n8'].map(id => ({id, reason: 'over-limit'})));
    expect(audit(input, answer)).toEqual([]);
    expect(solve({...input, limits: {...limits, max: 2}}).shown).toHaveLength(2);
    expect(solve({...input, limits: {...limits, max: 0}}).shown).toHaveLength(0);
  });

  it('counts a line someone else draws to the tissue toward the limit and stays clear of it', () => {
    const [l, t, r, b] = base.heart.outline;
    const reserved: Seg[] = [[[r - 40, (t + b) / 2], [1338, 450]]];
    const input = {...many(9), reserved}, answer = solve(input);
    expect(answer.shown).toHaveLength(4);
    expect(audit(input, answer)).toEqual([]);
    for (const p of answer.shown) expect(segmentsMeet(p.line, reserved[0])).toBe(false);
    expect(l).toBeLessThan(r);
  });

  it('shows only anchors that face the visitor', () => {
    const input = many(5);
    const turned = {...input, anchors: input.anchors.map((a, i) => ({...a, facing: i % 2 === 0}))};
    const answer = solve(turned);
    expect(ids(answer)).toEqual(['n0', 'n2', 'n4']);
    expect(answer.hidden).toEqual([{id: 'n1', reason: 'turned-away'}, {id: 'n3', reason: 'turned-away'}]);
    expect(solve(many(5, false)).shown).toEqual([]);
  });

  // The lead, 11:33 AM MT, 5 December 2026: ONE reason. The solver is told whether a site may be pointed at (`facing`) and no more.
  it('knows one reason for a site that may not be pointed at, and takes no second word about it', () => {
    const input = many(5);
    const said = {...input, anchors: input.anchors.map((a, i) => i === 1 ? {...a, seen: false} : i === 3 ? {...a, facing: false} : a)};
    const answer = solve(said as typeof input);
    // A key the solver does not know changes nothing: n1 faces, and stands.
    expect(ids(answer)).toEqual(['n0', 'n1', 'n2', 'n4']);
    expect(answer.hidden).toEqual([{id: 'n3', reason: 'turned-away'}]);
    expect(audit(said as typeof input, answer)).toEqual([]);
  });

  it('leaves out an anchor that is off the screen, under a panel, unmeasured or on another\'s dot', () => {
    const input = many(5);
    const anchors = input.anchors.map(a => ({...a}));
    anchors[0].screen = [-5, 300];
    anchors[1].screen = [1400, 300];
    anchors[3].screen = [anchors[2].screen[0] + 2, anchors[2].screen[1] + 1];
    const {n4: _, ...sizes} = input.sizes;
    const answer = solve({...input, anchors, sizes});
    expect(ids(answer)).toEqual(['n2']);
    expect(answer.hidden).toEqual([{id: 'n0', reason: 'off-screen'}, {id: 'n1', reason: 'covered'}, {id: 'n3', reason: 'shared-dot'}, {id: 'n4', reason: 'no-size'}]);
  });

  it('puts no label under a panel and no line across one, whatever stands beside the heart', () => {
    const [l, t, r, b] = base.heart.outline, mid = (t + b) / 2;
    // A chip beside the heart exactly where the right labels would like to stand.
    const chip = {role: 'chip', box: [r + 10, mid - 60, r + 150, mid + 140] as Box};
    const input = {...base, obstacles: [...base.obstacles, chip]}, answer = solve(input);
    expect(audit(input, answer)).toEqual([]);
    expect(answer.shown.length).toBeGreaterThan(0);
    for (const p of answer.shown) expect(boxesOverlap(p.box, chip.box)).toBe(false);
    // A panel that fills the whole right gap leaves the right rail with no slot: those labels are left out, not drawn badly.
    const wall = {role: 'supporting', box: [r + 4, 64, 1338, 855] as Box};
    const blocked = {...base, obstacles: [...base.obstacles, wall]}, second = solve(blocked);
    expect(audit(blocked, second)).toEqual([]);
    expect(second.shown.every(p => p.rail === 'left')).toBe(true);
    expect(l).toBeLessThan(r);
  });

  it('lets no two labels overlap when their dots are crowded together', () => {
    const [, t, r, b] = base.heart.outline, mid = (t + b) / 2;
    const anchors = Array.from({length: 5}, (_, i): Anchor => ({id: 'c' + i, screen: [r - 30 - 22 * i, mid + 6 * i], facing: true}));
    const input = {...base, anchors, sizes: Object.fromEntries(anchors.map(a => [a.id, labelSize('0.29 m/s', 1080, b - t)]))};
    const answer = solve(input);
    expect(answer.shown).toHaveLength(5);
    expect(audit(input, answer)).toEqual([]);
    answer.shown.forEach((p, i) => answer.shown.slice(0, i).forEach(q => expect(boxesOverlap(p.box, q.box)).toBe(false)));
  });

  it('lets no two lines cross where a plain nearest-slot choice would cross them', () => {
    const [, t, r, b] = base.heart.outline, mid = (t + b) / 2;
    // The lower dot is far from the rail and the upper one close to it, so each one's nearest slot would cross the other's line.
    const anchors: Anchor[] = [{id: 'far-low', screen: [r - 330, mid + 30], facing: true}, {id: 'near-high', screen: [r - 12, mid - 120], facing: true}];
    const input = {...base, anchors, sizes: Object.fromEntries(anchors.map(a => [a.id, labelSize('2.1 mm', 1080, b - t)]))};
    const answer = solve(input);
    expect(answer.shown).toHaveLength(2);
    expect(audit(input, answer)).toEqual([]);
    expect(segmentsMeet(answer.shown[0].line, answer.shown[1].line)).toBe(false);
  });

  it('gives the same answer for the same input, however the input object was built', () => {
    const input = many(7), first = solve(input);
    expect(solve(input)).toEqual(first);
    expect(solve(JSON.parse(JSON.stringify(input)))).toEqual(first);
    const reversedKeys = {...input, sizes: Object.fromEntries(Object.entries(input.sizes).reverse())};
    expect(solve(reversedKeys)).toEqual(first);
    expect(solve(input, first)).toEqual({...first, kept: first.shown.length});
    expect(JSON.stringify(solve(input, first))).toBe(JSON.stringify(solve(input, JSON.parse(JSON.stringify(first)))));
  });

  it('answers with nothing, not an error, when the readout is empty or broken', () => {
    expect(solve({...base, anchors: []})).toEqual({shown: [], hidden: [], kept: 0});
    expect(solve({...base, heart: {outline: [NaN, 0, 0, 0], centre: [0, 0]}}).shown).toEqual([]);
    expect(solve({...base, anchors: [{id: 'x', screen: [NaN, 5], facing: true}], sizes: {x: {width: 50, height: 20}}}).hidden).toEqual([{id: 'x', reason: 'off-screen'}]);
    const twice = solve({...base, anchors: [...base.anchors, base.anchors[0]]});
    expect(ids(twice)).toEqual(ids(solve(base)));
  });
});

describe('a label stays one pixel clear of the heart', () => {
  const f = fixture('wide'), input = inputFor(f), good = solve(input);
  const right = good.shown.find(p => p.rail === 'right')!;
  /** The same frame with the heart's right edge `px` short of that label. */
  const edgeAt = (px: number): SolveInput => ({...input, heart: {...input.heart, outline: [input.heart.outline[0], input.heart.outline[1], right.box[0] - px, input.heart.outline[3]]}});

  it('keeps a label in its slot while the outline is a pixel or more away', () => {
    expect(resolveSpacing(input).outlineClear).toBe(1);
    for (const px of [1, 1.5, 4]) {
      const answer = solve(edgeAt(px), good);
      expect(audit(edgeAt(px), answer)).toEqual([]);
      expect(answer.shown.find(p => p.id === right.id)!.box).toEqual(right.box);
    }
  });
  it('moves or hides a kept label the outline has come nearer than a pixel to, and the audit names one left there', () => {
    for (const px of [0.9, 0.5, 0]) {
      const answer = solve(edgeAt(px), good), now = answer.shown.find(p => p.id === right.id);
      expect(audit(edgeAt(px), answer)).toEqual([]);
      if (now) expect(now.box).not.toEqual(right.box);
      expect(audit(edgeAt(px), good)).toContain('label over the heart: ' + right.id);
    }
  });
});

describe('the audit is a judge of its own', () => {
  const f = fixture('wide'), input = inputFor(f), good = solve(input);
  const change = (i: number, with_: Partial<Placement>): Solution => ({...good, shown: good.shown.map((p, j) => j === i ? {...p, ...with_} : p)});

  it('passes the solver\'s answer and names each rule a spoiled answer breaks', () => {
    expect(audit(input, good)).toEqual([]);
    const [a, b, c] = good.shown;
    expect(audit(input, change(1, {box: c.box}))).toContain('labels overlap: wall-thinnest and speed-channel');
    expect(audit(input, change(1, {line: [b.line[0], c.line[1]]})).some(m => m.startsWith('line'))).toBe(true);
    expect(audit(input, {...good, shown: [a, {...b, line: [b.line[0], [b.line[1][0], c.line[1][1] + 40]]}, {...c, line: [c.line[0], [c.line[1][0], b.line[1][1] - 40]]}]})).toContain('lines cross or touch: wall-thinnest and speed-channel');
    expect(audit(input, change(0, {line: [[a.line[0][0] + 1, a.line[0][1]], a.line[1]]}))).toContain('line does not end on its dot: speed-healthy');
    expect(audit(input, change(0, {box: [700, 300, 840, 338]}))).toContain('label over the heart: speed-healthy');
    expect(audit(input, change(1, {box: [1300, 300, 1440, 338]}))).toContain('label under main: wall-thinnest');
    expect(audit(input, change(1, {line: [b.line[0], [1500, 400]]}))).toContain('line across main: wall-thinnest');
    expect(audit(input, change(0, {box: [-10, 300, 130, 338]}))).toContain('label outside the screen: speed-healthy');
    expect(audit({...input, anchors: input.anchors.map(x => ({...x, facing: false}))}, good)).toContain('label on an anchor that faces away: speed-healthy');
    expect(audit({...input, limits: {...limits, max: 2}}, good)).toContain('more lines than the limit: 3 of 2');
    expect(audit(input, {...good, shown: [a, a]})).toContain('label shown twice: speed-healthy');
    expect(audit(input, change(0, {id: 'nobody'}))).toContain('label with no anchor: nobody');
  });
});

describe.each(sizeNames)('steady and moving at %s', (name: SizeName) => {
  const f = fixture(name), base = inputFor(f, {rails: allRails});

  it('holds every label still through a beat while each dot end follows its anchor', () => {
    let previous: Solution | null = null, first: Solution | null = null;
    for (let frame = 0; frame < 180; frame++) {
      // Two per cent each way about the heart's centre: larger than the beat's own change of size.
      const input = beat(base, 1 + 0.02 * Math.sin(frame / 60 * 2 * Math.PI * 1.2));
      const answer = solve(input, previous);
      expect(audit(input, answer)).toEqual([]);
      first ??= answer;
      expect(boxes(answer)).toEqual(boxes(first));
      expect(labelEnds(answer)).toEqual(labelEnds(first));
      for (const p of answer.shown) expect(p.line[0]).toEqual(input.anchors.find(a => a.id === p.id)!.screen);
      if (frame) expect(answer.kept).toBe(answer.shown.length);
      previous = answer;
    }
    expect(first!.shown.length).toBeGreaterThan(0);
  });

  it('finds new paths as the heart turns: no rule broken on any frame, and labels move seldom', () => {
    const [l, t, r, b] = base.heart.outline, cx = (l + r) / 2, cy = (t + b) / 2, rx = (r - l) * 0.42;
    const count = 5, frames = 360;
    let previous: Solution | null = null, moves = 0, shownFrames = 0, turnedAwaySeen = false;
    for (let frame = 0; frame <= frames; frame++) {
      const turn = frame / frames * 2 * Math.PI;
      const anchors = Array.from({length: count}, (_, i): Anchor => {
        const angle = turn + i * 2 * Math.PI / count, y = cy + (i - 2) * (b - t) * 0.17;
        return {id: 'r' + i, screen: [cx + rx * Math.sin(angle), y], facing: Math.cos(angle) > 0};
      });
      const input = {...base, anchors, sizes: Object.fromEntries(anchors.map(a => [a.id, labelSize('0.65 m/s', base.viewport.height, b - t)]))};
      const answer = solve(input, previous);
      expect(audit(input, answer)).toEqual([]);
      for (const p of answer.shown) expect(anchors.find(a => a.id === p.id)!.facing).toBe(true);
      if (answer.hidden.some(h => h.reason === 'turned-away')) turnedAwaySeen = true;
      for (const p of answer.shown) {
        const before = previous?.shown.find(q => q.id === p.id);
        shownFrames++;
        if (before && (before.box[0] !== p.box[0] || before.box[1] !== p.box[1])) moves++;
      }
      previous = answer;
    }
    expect(turnedAwaySeen).toBe(true);
    expect(shownFrames).toBeGreaterThan(frames);
    // A label changes slot on fewer than one frame in ten of those it is shown on.
    expect(moves / shownFrames).toBeLessThan(0.1);
  });
});

describe.each(sizeNames)('random anchor sets at %s', (name: SizeName) => {
  const f = fixture(name);

  it.each([['side rails', undefined], ['all four rails', allRails]] as const)('breaks no rule on any of 400 seeded sets, %s', (_, rails) => {
    const random = seeded(0xC0FFEE + sizeNames.indexOf(name));
    let shown = 0, facing = 0;
    for (let n = 0; n < 400; n++) {
      const input = scatter(inputFor(f, rails ? {rails: [...rails]} : {}), random, Math.floor(random() * 10));
      const answer = solve(input);
      const problems = audit(input, answer);
      if (problems.length) throw new Error('set ' + n + ' at ' + name + ': ' + problems.join('; ') + '\n' + JSON.stringify(input));
      expect(answer.shown.length).toBeLessThanOrEqual(limits.max);
      expect(answer.shown.length + answer.hidden.length).toBe(input.anchors.length);
      for (const p of answer.shown) expect(input.anchors.find(a => a.id === p.id)!.facing).toBe(true);
      expect(solve(input)).toEqual(answer);
      shown += answer.shown.length;
      facing += Math.min(limits.max, input.anchors.filter(a => a.facing).length);
    }
    expect(shown).toBeGreaterThan(0);
    expect(shown).toBeLessThanOrEqual(facing);
  });

  it('breaks no rule over 60 seeded sets each followed through 40 frames of beat and drift', () => {
    const random = seeded(0xBEA7 + sizeNames.indexOf(name));
    for (let n = 0; n < 60; n++) {
      const start = scatter(inputFor(f, {rails: allRails}), random, 1 + Math.floor(random() * 8), 1);
      const drift = start.anchors.map(() => [(random() - 0.5) * 3, (random() - 0.5) * 3]);
      let previous: Solution | null = null;
      for (let frame = 0; frame < 40; frame++) {
        const moved = {...start, anchors: start.anchors.map((a, i): Anchor => ({...a, screen: [a.screen[0] + drift[i][0] * frame, a.screen[1] + drift[i][1] * frame]}))};
        const input = beat(moved, 1 + 0.02 * Math.sin(frame / 8));
        const answer = solve(input, previous);
        const problems = audit(input, answer);
        if (problems.length) throw new Error('set ' + n + ' frame ' + frame + ' at ' + name + ': ' + problems.join('; '));
        previous = answer;
      }
    }
  });
});

describe.each(sizeNames)('a layout that needs no history at %s', (name: SizeName) => {
  const f = fixture(name), base = inputFor(f, {rails: allRails});

  it('holds every rule wherever each dot is drawn within its travel, from one answer solved at rest', () => {
    const random = seeded(4100 + sizeNames.indexOf(name));
    let shown = 0;
    for (let set = 0; set < 120; set++) {
      const rest = scatter(base, random, Math.floor(random() * 7));
      // A beat that twists as well as swells carries a dot farther than a change of size: up to a twentieth of the heart's height here.
      const far = (rest.heart.outline[3] - rest.heart.outline[1]) / 20;
      const input = {...rest, anchors: rest.anchors.map(a => ({...a, travel: random() * far}))};
      const answer = solve(input);
      expect(audit(input, answer)).toEqual([]);
      shown += answer.shown.length;
      for (let phase = 0; phase < 24; phase++) {
        const moved = {...input, anchors: input.anchors.map((a): Anchor => {
          const angle = random() * 2 * Math.PI, d = a.travel! * (phase % 2 ? 1 : random());
          return {...a, screen: [a.screen[0] + d * Math.cos(angle), a.screen[1] + d * Math.sin(angle)]};
        })};
        const drawn = follow(answer, Object.fromEntries(moved.anchors.map(a => [a.id, a.screen])));
        expect(boxes(drawn)).toEqual(boxes(answer));
        expect(labelEnds(drawn)).toEqual(labelEnds(answer));
        // The outline given to the solver stands for the beat's envelope, which does not move with the dots.
        expect(audit(moved, drawn)).toEqual([]);
      }
    }
    expect(shown).toBeGreaterThan(120);
  });

  it('reproduces any frame of a run by replaying the run from its first frame', () => {
    const random = seeded(5200 + sizeNames.indexOf(name));
    const start = scatter(base, random, 5, 1), frames: SolveInput[] = [];
    for (let frame = 0; frame < 90; frame++) {
      frames.push({...beat(start, 1 + 0.02 * Math.sin(frame / 9)), anchors: beat(start, 1 + 0.02 * Math.sin(frame / 9)).anchors.map((a, i) => ({...a, screen: [a.screen[0] + frame * (i % 2 ? 0.6 : -0.6), a.screen[1]] as [number, number]}))});
    }
    // Stepped once, in order, as a page that has been open all along would.
    const live: Solution[] = [];
    let previous: Solution | null = null;
    for (const input of frames) { previous = solve(input, previous); live.push(previous); }
    // A fresh page asked for one frame: replayed from the first frame to that one.
    for (const n of [0, 1, 17, 44, 89]) expect(replay(frames.slice(0, n + 1))[n]).toEqual(live[n]);
    // History matters in this run, or the test would prove nothing: some frame differs from that frame solved alone.
    expect(frames.some((input, n) => JSON.stringify(boxes(solve(input))) !== JSON.stringify(boxes(live[n])))).toBe(true);
  });
});

// Rulings of the lead, 5 December 2026, 1:16 AM MT (and 3:13 AM MT for the pair nearer than the least distance).
// (i) A spot's own words stand no nearer to it than half the least touch size, the spot's travel counted.
// (ii) The same distance keeps every label's words and line from every OTHER spot. Where two spots stand nearer to
//      each other than that, a line keeps as far from the other spot as its own dot is (PROVISIONAL).
// (iii) At a touch size no words stand below the heart while a slot on another rail is free.
// The least distance is no number of the solver's: the caller gives it from the key that holds the least touch size.
describe('two things that ride the heart together', () => {
  // Where the scene says where each dot is drawn at each frame of the beat (`places`, the same frames in the same order
  // for every dot), the rules between two such things are held with both where that frame puts them, and at rest. The
  // sum of both travels is for a thing whose path is not known.
  const f = fixture('wide'), base = inputFor(f, {rails: allRails}), [l, t, r, b] = base.heart.outline;
  const sp = resolveSpacing(base), size = base.sizes[base.anchors[0].id];
  const frames = 24, far = 40;
  /** The whole wall's swing: every dot on it is carried by the same step at the same frame. */
  const swing = (k: number): Pt => [far * Math.cos(k / frames * 2 * Math.PI), far * Math.sin(k / frames * 2 * Math.PI)];
  const path = (rest: Pt, own: (k: number) => Pt = () => [0, 0]): Pt[] => Array.from({length: frames}, (_, k): Pt => [rest[0] + swing(k)[0] + own(k)[0], rest[1] + swing(k)[1] + own(k)[1]]);
  const reachOf = (rest: Pt, places: readonly Pt[]) => Math.max(...places.map(p => distance(p, rest)));
  /** The greatest step a dot takes from one frame to the next, the last frame to the first among them: the beat comes round. */
  const stepOf = (places: readonly Pt[]) => Math.max(...places.map((p, k) => distance(p, places[(k + 1) % places.length])));
  const swingStep = stepOf(path([0, 0]));
  const dot = (id: string, rest: Pt, own?: (k: number) => Pt): Anchor => { const places = path(rest, own); return {id, screen: rest, facing: true, travel: reachOf(rest, places), places}; };
  const two = (first: Anchor, second: Anchor, more: Partial<SolveInput> = {}): SolveInput => ({...base, anchors: [first, second], sizes: {[first.id]: size, [second.id]: size}, reserved: [], reservedTravel: [], ...more});
  const mid: Pt = [(l + r) / 2, (t + b) / 2];
  /** The input as it would be with every dot where frame `k` puts it, and the answer with its lines' dot ends there. */
  const at = (input: SolveInput, answer: Solution, k: number): [SolveInput, Solution] => {
    const moved = {...input, anchors: input.anchors.map(a => ({...a, screen: a.places![k], travel: 0, places: undefined})),
      reserved: (input.reserved ?? []).map((line, i): Seg => [input.reservedPlaces?.[i]?.[k] ?? line[0], line[1]]), reservedTravel: [], reservedPlaces: undefined};
    return [moved, follow(answer, Object.fromEntries(moved.anchors.map(a => [a.id, a.screen])))];
  };

  it('shows both of two dots that never come nearer than the least distance, though each travels far', () => {
    const apart = 3 * sp.dotSeparation, input = two(dot('a', mid), dot('b', [mid[0] + apart, mid[1]]));
    expect(apart).toBeGreaterThan(sp.dotSeparation + swingStep);
    // By rest and both travels they would share: the rule for dots whose paths are not known.
    expect(apart).toBeLessThan(sp.dotSeparation + 2 * far);
    expect(solve({...input, anchors: input.anchors.map(a => ({...a, places: undefined}))}).hidden).toEqual([{id: 'b', reason: 'shared-dot'}]);
    const answer = solve(input);
    expect(ids(answer)).toEqual(['a', 'b']);
    expect(answer.hidden).toEqual([]);
    expect(audit(input, answer)).toEqual([]);
    for (let k = 0; k < frames; k++) {
      const [moved, drawn] = at(input, answer, k);
      expect(audit(moved, drawn)).toEqual([]);
      expect(segmentDistance(drawn.shown[0].line, drawn.shown[1].line)).toBeGreaterThanOrEqual(sp.lineClearance + swingStep);
    }
  });

  it('keeps in hand the greatest step either takes between two neighbouring frames: a picture may fall between them', () => {
    // The dots stand the same way apart at every frame and at rest: the least distance and half a step more.
    const near = sp.dotSeparation + swingStep / 2, enough = sp.dotSeparation + swingStep + 1e-6;
    expect(swingStep).toBeGreaterThan(1);
    expect(solve(two(dot('a', mid), dot('b', [mid[0] + near, mid[1]]))).hidden).toEqual([{id: 'b', reason: 'shared-dot'}]);
    expect(solve(two(dot('a', mid), dot('b', [mid[0] + enough, mid[1]]))).hidden).toEqual([]);
    // The step is the greater of the two dots' own: a dot that also takes a step of its own is asked for that much.
    const hop = (k: number): Pt => k % 2 ? [3 * swingStep, 0] : [0, 0], hopping = dot('b', [mid[0] + sp.dotSeparation + 1.5 * swingStep, mid[1]], hop);
    expect(stepOf(hopping.places!)).toBeGreaterThan(1.5 * swingStep);
    expect(Math.min(...hopping.places!.map((p, k) => distance(p, path(mid)[k])))).toBeGreaterThan(enough);
    expect(solve(two(dot('a', mid), hopping)).hidden).toEqual([{id: 'b', reason: 'shared-dot'}]);
    // And no more than that (ruling of the lead, 6 December 2026): what some other site of the scene steps is no rule for these two.
    const stand = two(dot('a', mid), dot('b', [mid[0] + enough, mid[1]]));
    expect(solve({...stand, stepInHand: 2 * swingStep} as SolveInput).hidden).toEqual([]);
    // It is asked of two paths only: with a path missing the sum of travels is the rule, and that is not added to.
    const wide = sp.dotSeparation + 2 * far + 1e-6, plain = (a: Anchor): Anchor => ({...a, places: undefined});
    expect(solve(two(plain(dot('a', mid)), plain(dot('b', [mid[0] + wide, mid[1]])))).hidden).toEqual([]);
    // A path of one frame has no step.
    const one = (a: Anchor): Anchor => ({...a, places: a.places!.slice(0, 1)});
    expect(solve(two(one(dot('a', mid)), one(dot('b', [mid[0] + near, mid[1]])))).hidden).toEqual([]);
  });

  it('hides the later of two dots that one frame of the beat brings nearer than the least distance', () => {
    const apart = 3 * sp.dotSeparation;
    // At one frame alone the second dot closes on the first to half the least distance.
    const closing = (k: number): Pt => k === 7 ? [-(apart - sp.dotSeparation / 2), 0] : [0, 0];
    const answer = solve(two(dot('a', mid), dot('b', [mid[0] + apart, mid[1]], closing)));
    expect(ids(answer)).toEqual(['a']);
    expect(answer.hidden).toEqual([{id: 'b', reason: 'shared-dot'}]);
  });

  it('keeps the sum of both travels where either path is missing, has no frame, or the two have not the same frames', () => {
    const apart = 3 * sp.dotSeparation, a = dot('a', mid), other = dot('b', [mid[0] + apart, mid[1]]);
    for (const places of [undefined, [], other.places!.slice(1)]) expect(solve(two(a, {...other, places})).hidden).toEqual([{id: 'b', reason: 'shared-dot'}]);
    expect(solve(two({...a, places: undefined}, other)).hidden).toEqual([{id: 'b', reason: 'shared-dot'}]);
  });

  describe('beside a line someone else draws to the same wall', () => {
    // A panel row's line: its dot rides the wall with the label's dot, its far end stands on the panel's edge.
    const wall = base.obstacles.find(o => o.role === 'main')!.box, end: Pt = [wall[0], (wall[1] + wall[3]) / 2];
    const sourceRest: Pt = [r - 260, end[1] + 60], along = distance(sourceRest, end), u: Pt = [(end[0] - sourceRest[0]) / along, (end[1] - sourceRest[1]) / along];
    // The label's dot: farther from the other dot than two dots that travel so far must be, and 45 px above the line.
    const labelRest: Pt = [sourceRest[0] + 120 * u[0] + 45 * u[1], sourceRest[1] + 120 * u[1] - 45 * u[0]];
    const withLine = (own?: (k: number) => Pt): SolveInput => {
      const places = path(sourceRest, own), a = dot('a', labelRest);
      return {...base, anchors: [a], sizes: {a: size}, reserved: [[sourceRest, end]], reservedTravel: [reachOf(sourceRest, places)], reservedPlaces: [places]};
    };

    it('has no room by rest and both travels, the rule where the paths are not known', () => {
      const input = withLine();
      expect(distance(labelRest, sourceRest)).toBeGreaterThan(sp.dotSeparation + 2 * far);
      expect(pointSegmentDistance(labelRest, input.reserved![0])).toBeLessThan(sp.lineClearance + 2 * far);
      expect(solve({...input, reservedPlaces: undefined}).hidden).toEqual([{id: 'a', reason: 'no-room'}]);
      expect(solve({...input, anchors: input.anchors.map(a => ({...a, places: undefined}))}).hidden).toEqual([{id: 'a', reason: 'no-room'}]);
    });

    it('stands where its line keeps clear of that line at every frame, both drawn where the frame puts them', () => {
      const input = withLine(), answer = solve(input);
      expect(ids(answer)).toEqual(['a']);
      expect(audit(input, answer)).toEqual([]);
      for (let k = 0; k < frames; k++) {
        const [moved, drawn] = at(input, answer, k);
        expect(audit(moved, drawn)).toEqual([]);
        expect(segmentDistance(drawn.shown[0].line, moved.reserved![0])).toBeGreaterThanOrEqual(sp.lineClearance + swingStep);
        expect(segmentHitsBox(moved.reserved![0], inflate(drawn.shown[0].box, sp.lineClearance + swingStep))).toBe(false);
      }
    });

    it('takes no slot whose line that line would come nearer than the clearance at any one frame', () => {
      // At one frame alone the other line's dot swings up past the label's dot, so the line sweeps over where it stood.
      const sweep = (k: number): Pt => k === 5 ? [0, -12 * sp.dotSeparation] : [0, 0];
      const input = withLine(sweep), answer = solve(input), still = solve(withLine());
      for (let k = 0; k < frames; k++) {
        const [moved, drawn] = at(input, answer, k);
        expect(audit(moved, drawn)).toEqual([]);
        for (const p of drawn.shown) expect(segmentDistance(p.line, moved.reserved![0])).toBeGreaterThanOrEqual(sp.lineClearance + swingStep);
      }
      // The slot it takes beside a line that does not sweep is not allowed here.
      const [moved] = at(input, still, 5);
      expect(segmentDistance([moved.anchors[0].screen, still.shown[0].line[1]], moved.reserved![0])).toBeLessThan(sp.lineClearance);
      expect(boxes(answer)).not.toEqual(boxes(still));
    });
  });

  it('breaks no rule at any frame over 120 seeded sets that swell, twist and shift as one, and shows more than the sum of travels does', () => {
    const random = seeded(5200);
    let shown = 0, bySum = 0;
    for (let set = 0; set < 120; set++) {
      const rest = scatter(base, random, 2 + Math.floor(random() * 5), 1);
      const swell = 0.02 + 0.04 * random(), twist = 0.03 * random(), shift = 20 * random();
      // One motion for the whole wall: about the heart's centre, and each dot a little way of its own besides.
      const carried = (p: Pt, k: number, own: number): Pt => {
        const phase = k / frames * 2 * Math.PI, s = 1 - swell * Math.sin(phase) ** 2, turn = twist * Math.sin(phase), x = (p[0] - mid[0]) * s, y = (p[1] - mid[1]) * s;
        return [mid[0] + x * Math.cos(turn) - y * Math.sin(turn) + shift * Math.sin(phase) + own * Math.cos(3 * phase), mid[1] + x * Math.sin(turn) + y * Math.cos(turn) + own * Math.sin(3 * phase)];
      };
      const moving = (p: Pt): Pt[] => { const own = 2 * random(); return Array.from({length: frames}, (_, k) => carried(p, k, own)); };
      const anchors = rest.anchors.map((a): Anchor => { const places = moving(a.screen); return {...a, travel: reachOf(a.screen, places), places}; });
      const wall = base.obstacles.find(o => o.role === 'main')!.box, sourceRest: Pt = [l + (0.3 + 0.5 * random()) * (r - l), t + (0.2 + 0.6 * random()) * (b - t)], sourcePlaces = moving(sourceRest);
      const input: SolveInput = {...rest, anchors, reserved: [[sourceRest, [wall[0], t + random() * (b - t)]]], reservedTravel: [reachOf(sourceRest, sourcePlaces)], reservedPlaces: [sourcePlaces]};
      const answer = solve(input);
      expect(audit(input, answer)).toEqual([]);
      shown += answer.shown.length;
      bySum += solve({...input, anchors: anchors.map(a => ({...a, places: undefined})), reservedPlaces: undefined}).shown.length;
      for (let k = 0; k < frames; k++) {
        const [moved, drawn] = at(input, answer, k);
        expect(boxes(drawn)).toEqual(boxes(answer));
        expect(labelEnds(drawn)).toEqual(labelEnds(answer));
        expect(audit(moved, drawn)).toEqual([]);
        // What stands, the other line among it: no two dots nearer than the least distance and no two lines nearer than
        // their clearance, each with the greater of the pair's own steps between neighbouring frames in hand.
        const own = (id: string) => stepOf(anchors.find(a => a.id === id)!.places!);
        const lines = [...drawn.shown.map(p => ({line: p.line, step: own(p.id)})), {line: moved.reserved![0], step: stepOf(sourcePlaces)}];
        for (let i = 0; i < lines.length; i++) for (let j = 0; j < i; j++) {
          const inHand = Math.max(lines[i].step, lines[j].step);
          expect(distance(lines[i].line[0], lines[j].line[0])).toBeGreaterThanOrEqual(resolveSpacing(input).dotSeparation + inHand);
          expect(segmentDistance(lines[i].line, lines[j].line)).toBeGreaterThanOrEqual(resolveSpacing(input).lineClearance + inHand);
        }
        // No line across another's words, with its own step in hand.
        for (const p of drawn.shown) for (const other of lines) if (other.line !== p.line) expect(segmentHitsBox(other.line, inflate(p.box, resolveSpacing(input).lineClearance + other.step))).toBe(false);
      }
    }
    expect(shown).toBeGreaterThan(bySum);
    expect(bySum).toBeGreaterThan(0);
  });
});

describe('spots and the words and lines around them', () => {
  const least = config.layout.minTouchPx / 2;
  const f = fixture('wide'), base = inputFor(f), [l, t, r, b] = base.heart.outline;
  const size = labelSize('0.29 m/s', base.viewport.height, b - t);
  const one = (id: string, screen: Pt, travel?: number): SolveInput => ({...base, anchors: [{id, screen, facing: true, ...(travel === undefined ? {} : {travel})}], sizes: {[id]: size}});

  it('takes the least distance from the caller and holds no number of its own', () => {
    expect(least).toBe(22);
    const near: Pt = [r - 4, (t + b) / 2], input = one('a', near);
    // With no least distance given, or no spot, nothing changes: the words stand where they always did.
    const plain = solve(input);
    expect(solve({...input, spots: [{id: 'a', screen: near}]})).toEqual(plain);
    expect(solve({...input, spotClear: least})).toEqual(plain);
  });

  it('(i) keeps a spot\'s own words half the least touch size from it, and its whole travel more', () => {
    // A dot just inside the heart's right edge: the nearest slot on the right rail is nearer than the least distance.
    const near: Pt = [r - 4, (t + b) / 2], input = one('a', near);
    const plain = solve(input).shown[0];
    expect(pointBoxDistance(near, plain.box)).toBeLessThan(least);
    const spotted = {...input, spots: [{id: 'a', screen: near}], spotClear: least}, answer = solve(spotted);
    expect(ids(answer)).toEqual(['a']);
    expect(pointBoxDistance(near, answer.shown[0].box)).toBeGreaterThanOrEqual(least);
    expect(audit(spotted, answer)).toEqual([]);
    // The audit says so of the answer that was found without the rule.
    expect(audit(spotted, solve(input))).toEqual(['words nearer than ' + least + ' px to their own spot: a']);
    // The dot's travel through the beat: the nearest of its places counts.
    for (const travel of [3, 9]) {
      const moving = {...one('a', near, travel), spots: [{id: 'a', screen: near, travel}], spotClear: least}, there = solve(moving);
      expect(ids(there)).toEqual(['a']);
      expect(pointBoxDistance(near, there.shown[0].box)).toBeGreaterThanOrEqual(least + travel);
      expect(audit(moving, there)).toEqual([]);
    }
  });

  it('(ii) keeps a label\'s words and its line the same distance from every other spot', () => {
    const dot: Pt = [r - 90, (t + b) / 2], input = one('a', dot), plain = solve(input).shown[0];
    // A spot that waits, standing on the line the label would draw; and one beside the words it would show.
    const onLine: Pt = [(plain.line[0][0] + plain.line[1][0]) / 2, (plain.line[0][1] + plain.line[1][1]) / 2 + 3];
    const byWords: Pt = [plain.box[0] - 6, plain.box[3] + 6];
    for (const [other, fault] of [[onLine, 'line nearer than ' + least + ' px to another spot: a to w'], [byWords, 'words nearer than ' + least + ' px to another spot: a to w']] as const) {
      const spotted = {...input, spots: [{id: 'w', screen: other}], spotClear: least}, answer = solve(spotted);
      expect(audit(spotted, solve(input))).toContain(fault);
      expect(ids(answer)).toEqual(['a']);
      expect(pointBoxDistance(other, answer.shown[0].box)).toBeGreaterThanOrEqual(least);
      expect(pointSegmentDistance(other, answer.shown[0].line)).toBeGreaterThanOrEqual(least);
      expect(audit(spotted, answer)).toEqual([]);
    }
    // The other spot's travel counts, and the line's own.
    const moving = {...one('a', dot, 4), spots: [{id: 'w', screen: onLine, travel: 5}], spotClear: least}, there = solve(moving);
    expect(ids(there)).toEqual(['a']);
    expect(pointSegmentDistance(onLine, there.shown[0].line)).toBeGreaterThanOrEqual(least + 5 + 4);
    expect(pointBoxDistance(onLine, there.shown[0].box)).toBeGreaterThanOrEqual(least + 5);
    expect(audit(moving, there)).toEqual([]);
  });

  it('(ii) for two spots nearer than the least distance: each line keeps as far from the other spot as its own dot is', () => {
    // 16.8 px apart, as two of the surveyor's sites stand at the phone size (STATED by the lead; no place is tuned to them).
    const a: Pt = [r - 120, (t + b) / 2], c: Pt = [a[0] + 11, a[1] + 12.7], apart = distance(a, c);
    expect(apart).toBeLessThan(least);
    const input: SolveInput = {...base, anchors: [{id: 'a', screen: a, facing: true}, {id: 'c', screen: c, facing: true}], sizes: {a: size, c: size},
      spots: [{id: 'a', screen: a}, {id: 'c', screen: c}], spotClear: least, spacing: {dotSeparation: 4}};
    const answer = solve(input);
    expect(ids(answer)).toEqual(['a', 'c']);
    const [pa, pc] = answer.shown;
    expect(pointSegmentDistance(c, pa.line)).toBeGreaterThanOrEqual(apart - 1e-6);
    expect(pointSegmentDistance(a, pc.line)).toBeGreaterThanOrEqual(apart - 1e-6);
    for (const p of answer.shown) for (const s of [a, c]) expect(pointBoxDistance(s, p.box)).toBeGreaterThanOrEqual(least);
    expect(audit(input, answer)).toEqual([]);
    // A line that leaves its dot toward the other spot is a fault, and the audit names it.
    const toward: Solution = {...answer, shown: [{...pa, line: [a, [c[0] + (c[0] - a[0]), c[1] + (c[1] - a[1]) - 3]]}, pc]};
    expect(audit(input, toward).some(x => x.startsWith('line nearer than its own dot to another spot: a to c'))).toBe(true);
  });

  it.each(sizeNames)('holds the rules for scattered dots and scattered spots at %s', (name: SizeName) => {
    const start = inputFor(fixture(name), {rails: allRails}), random = seeded(7300 + sizeNames.indexOf(name));
    const [hl, ht, hr, hb] = start.heart.outline;
    let shown = 0, bitten = 0;
    for (let run = 0; run < 60; run++) {
      const input = scatter(start, random, 5, 1);
      // Every scattered dot is a spot, and three more wait with no label asked for.
      const waiting = Array.from({length: 3}, (_, i) => ({id: 'w' + i, screen: [hl + (0.1 + 0.8 * random()) * (hr - hl), ht + (0.1 + 0.8 * random()) * (hb - ht)] as Pt}));
      const spotted: SolveInput = {...input, spots: [...input.anchors.map(a => ({id: a.id, screen: a.screen})), ...waiting], spotClear: least};
      const answer = solve(spotted);
      expect(audit(spotted, answer)).toEqual([]);
      for (const p of answer.shown) for (const s of spotted.spots!) {
        expect(pointBoxDistance(s.screen, p.box)).toBeGreaterThanOrEqual(least);
        if (s.id !== p.id) expect(pointSegmentDistance(s.screen, p.line)).toBeGreaterThanOrEqual(Math.min(least, distance(s.screen, p.line[0])) - 1e-6);
      }
      shown += answer.shown.length;
      if (audit(spotted, solve(input)).length) bitten++;
    }
    // Labels are still shown, and the rules bite: the answer found without them breaks them in some runs.
    expect(shown).toBeGreaterThan(60);
    expect(bitten).toBeGreaterThan(0);
  });
});

describe('words below the heart at a touch size', () => {
  const least = config.layout.minTouchPx / 2;
  const f = fixture('phone'), base = inputFor(f, {rails: allRails}), [l, t, r, b] = base.heart.outline;
  const size = labelSize('0.29 m/s', base.viewport.height, b - t);
  // A dot low in the middle of the heart: the slot below it is the cheapest by far.
  const low: Pt = [(l + r) / 2, b - least];
  const input: SolveInput = {...base, anchors: [{id: 'a', screen: low, facing: true}], sizes: {a: size}, obstacles: [], spots: [{id: 'a', screen: low}], spotClear: least};

  // Surfaces that fill the room left of, right of and above the heart, the whole height of the window.
  const walls = [{role: 'chrome', box: [l - 2, 0, r + 2, t - 2] as Box}, {role: 'card', box: [0, 0, l - 2, base.viewport.height] as Box}, {role: 'card', box: [r + 2, 0, base.viewport.width, base.viewport.height] as Box}];

  it('(iii) is the rail of last resort: with a slot free on another rail the words do not stand below', () => {
    expect(solve(input).shown[0].rail).toBe('below');
    const touch = {...input, touch: true}, answer = solve(touch);
    expect(ids(answer)).toEqual(['a']);
    expect(answer.shown[0].rail).not.toBe('below');
    expect(audit(touch, answer)).toEqual([]);
    // The audit names words below at a touch size while another rail is free, and says nothing of them elsewhere.
    expect(audit(touch, solve(input))).toEqual(['words below the heart at a touch size while another rail is free: a']);
    expect(audit(input, solve(input))).toEqual([]);
  });

  it('(iii) still stands below when no slot on another rail is free', () => {
    const touch = {...input, obstacles: walls, touch: true}, answer = solve(touch);
    expect(ids(answer)).toEqual(['a']);
    expect(answer.shown[0].rail).toBe('below');
    expect(audit(touch, answer)).toEqual([]);
  });

  it('(iii) leaves the rail below as soon as another is free, and keeps it elsewhere', () => {
    const before = solve(input);
    expect(before.shown[0].rail).toBe('below');
    // Not a touch size: the label keeps its slot, as every kept label does.
    expect(solve(input, before).shown[0]).toEqual(before.shown[0]);
    expect(solve(input, before).kept).toBe(1);
    // A touch size: it moves.
    const touch = {...input, touch: true}, after = solve(touch, before);
    expect(after.shown[0].rail).not.toBe('below');
    expect(audit(touch, after)).toEqual([]);
    // And at a touch size a label that had to stand below keeps its slot there while no other rail is free.
    const held = {...touch, obstacles: walls}, first = solve(held), again = solve(held, first);
    expect(again.shown[0]).toEqual(first.shown[0]);
    expect(again.kept).toBe(1);
  });

  it.each(sizeNames)('(iii) holds for scattered dots at %s, and the same input gives the same answer', (name: SizeName) => {
    const start = inputFor(fixture(name), {rails: allRails, touch: true}), random = seeded(7400 + sizeNames.indexOf(name));
    let below = 0, moved = 0;
    for (let run = 0; run < 60; run++) {
      const scattered = scatter(start, random, 5, 1);
      const spotted: SolveInput = {...scattered, spots: scattered.anchors.map(a => ({id: a.id, screen: a.screen})), spotClear: least};
      const answer = solve(spotted);
      expect(audit(spotted, answer)).toEqual([]);
      expect(solve(spotted)).toEqual(answer);
      below += answer.shown.filter(p => p.rail === 'below').length;
      moved += solve({...spotted, touch: false}).shown.filter(p => p.rail === 'below').length;
    }
    // Never more words below than where touch is not said; and at the phone size, where the rail below is used, fewer.
    expect(below).toBeLessThanOrEqual(moved);
    if (name === 'phone') expect(moved).toBeGreaterThan(below);
  });
});

// Ruling of the lead, 6 December 2026, 12:46 PM MT: words below or above the heart stand only where their own dot's
// resting x lies within their width. A place that is not so is not offered, and a label with no other place free is
// hidden as no-room: a line across the heart is worse than a hidden label, whose figure is still in the panel's row.
describe('words below or above the heart stand over or under their own dot', () => {
  const f = fixture('wide'), base = inputFor(f, {rails: allRails}), [l, t, r, b] = base.heart.outline, {width: W, height: H} = base.viewport;
  const sp = resolveSpacing(base), size = labelSize('0.29 m/s', H, b - t);
  // A dot on the right of the heart, and the room right of it, left of it and above it filled the whole way.
  const dot: Pt = [r - 40, (t + b) / 2];
  const sides = [{role: 'chrome', box: [0, 0, W, t - 2] as Box}, {role: 'card', box: [0, 0, l - 2, H] as Box}, {role: 'card', box: [r + 2, 0, W, H] as Box}];
  const one = (obstacles = sides): SolveInput => ({...base, anchors: [{id: 'a', screen: dot, facing: true}], sizes: {a: size}, obstacles});
  const over = (p: Placement, x: number) => p.box[0] <= x && x <= p.box[2];
  // A surface under the heart from well left of the dot to the right edge: what is left below is far to the left.
  const under = {role: 'card', box: [dot[0] - size.width - 4 * sp.pitch, b + 1, W, H] as Box};

  it('is hidden as no-room rather than stand below to one side with its line across the heart', () => {
    // With room under its dot it stands there.
    const open = solve(one());
    expect(boxes(open).map(x => x.slice(0, 2))).toEqual([['a', 'below']]);
    expect(over(open.shown[0], dot[0])).toBe(true);
    expect(audit(one(), open)).toEqual([]);
    // With the surface under it there is still room below, clear of every surface: a label whose dot is over that room takes it.
    const beside: Pt = [under.box[0] - sp.clearance - size.width / 2 - sp.pitch, dot[1]];
    expect(beside[0]).toBeGreaterThan(l + sp.pitch);
    const there = solve({...one([...sides, under]), anchors: [{id: 'a', screen: beside, facing: true}]});
    expect(boxes(there).map(x => x.slice(0, 2))).toEqual([['a', 'below']]);
    // The dot on the right has none of it.
    const answer = solve(one([...sides, under]));
    expect(answer.shown).toEqual([]);
    expect(answer.hidden).toEqual([{id: 'a', reason: 'no-room'}]);
    // And goes to another rail that is free before it is hidden.
    expect(boxes(solve(one([sides[0], sides[1], under]))).map(x => x.slice(0, 2))).toEqual([['a', 'right']]);
  });

  it('does not keep such a place from the answer before, however near', () => {
    // The answer before held the words below, their right edge one pixel short of the dot's x: as cheap a place as any.
    const box: Box = [dot[0] - 1 - size.width, b + sp.gap, dot[0] - 1, b + sp.gap + size.height];
    const before: Solution = {shown: [{id: 'a', rail: 'below', box, line: [dot, attachPoint('below', box, sp.pad)]}], hidden: [], kept: 0};
    const answer = solve(one(), before);
    expect(answer.kept).toBe(0);
    expect(ids(answer)).toEqual(['a']);
    expect(over(answer.shown[0], dot[0])).toBe(true);
    // One pixel further right it is under its dot, and is kept as ever.
    const under1: Box = [box[0] + 1, box[1], box[2] + 1, box[3]];
    const kept = solve(one(), {...before, shown: [{...before.shown[0], box: under1, line: [dot, attachPoint('below', under1, sp.pad)]}]});
    expect(kept.kept).toBe(1);
    expect(kept.shown[0].box).toEqual(under1);
  });

  // The corner where this ruling meets ruling (i) of 5 December (a spot's own words keep half the least touch size from
  // it). A dot with a spot, nearer the heart's lower edge than that clearance: straight under the dot the words would be
  // too near their own spot, and the only places below that clear it are aside, with the line across the heart. Ruled by
  // the lead, 6 December 2026: such a label is hidden rather than drawn so. The 12 is the figure the touch-size fixture
  // above stood on until that day, kept here because it is less than the clearance. As of 6 December 2026 no label of
  // the product has a spot.
  describe('a spotted dot nearer the lower edge than its spot\'s clearance', () => {
    const least = config.layout.minTouchPx / 2, nearerThanTheClearance = 12;
    const phone = inputFor(fixture('phone'), {rails: allRails}), [pl, pt, pr, pb] = phone.heart.outline;
    const words = labelSize('0.29 m/s', phone.viewport.height, pb - pt), low: Pt = [(pl + pr) / 2, pb - nearerThanTheClearance];
    const spotted: SolveInput = {...phone, anchors: [{id: 'a', screen: low, facing: true}], sizes: {a: words}, obstacles: [], spots: [{id: 'a', screen: low}], spotClear: least};
    // Surfaces that fill the room left of, right of and above the heart, the whole height of the window.
    const walls = [{role: 'chrome', box: [pl - 2, 0, pr + 2, pt - 2] as Box}, {role: 'card', box: [0, 0, pl - 2, phone.viewport.height] as Box}, {role: 'card', box: [pr + 2, 0, phone.viewport.width, phone.viewport.height] as Box}];

    it('is the corner: the dot is nearer the lower edge than the clearance, and the words straight under it would be too near', () => {
      expect(nearerThanTheClearance).toBeLessThan(least);
      expect(nearerThanTheClearance + resolveSpacing(spotted).gap).toBeLessThan(least);
    });

    it('with no walls is shown, not on the rail below, and the audit is clean', () => {
      const answer = solve(spotted);
      expect(ids(answer)).toEqual(['a']);
      expect(answer.shown[0].rail).not.toBe('below');
      expect(audit(spotted, answer)).toEqual([]);
    });

    it('with the walls is hidden as no-room, and nothing is placed below and aside', () => {
      const walled = {...spotted, obstacles: walls}, answer = solve(walled);
      expect(answer.shown).toEqual([]);
      expect(answer.hidden).toEqual([{id: 'a', reason: 'no-room'}]);
      // Nor is such a place kept from an answer before: the one the solver gave there until this ruling.
      const aside: Box = [low[0] - 16 - words.width, pb + resolveSpacing(walled).gap, low[0] - 16, pb + resolveSpacing(walled).gap + words.height];
      const before: Solution = {shown: [{id: 'a', rail: 'below', box: aside, line: [low, attachPoint('below', aside, resolveSpacing(walled).pad)]}], hidden: [], kept: 0};
      const again = solve(walled, before);
      expect(again.shown).toEqual([]);
      expect(again.hidden).toEqual([{id: 'a', reason: 'no-room'}]);
    });
  });
});

// Ruling of the lead, 6 December 2026, 1:14 PM MT: words left or right of the heart stand only on the side of the heart
// their dot rests on; where that side has no room the label is hidden as no-room. A line across the heart is never an
// answer. The case it was ruled on, measured on the built page that day: FI-4 at 1440 by 900 on the visitor's beat, the
// room right of the heart 107.9 px for 110 px of words, and "0.29 m/s", its dot on the right, sent to the left rail with
// a line of 468.6 px across the heart.
//
// How the side is decided: by the dot's resting x against the middle of the heart's outline box, the mean of its left
// and right edges, which is the box the rails stand off. Left of the middle, the left rail only; right of it, the right
// rail only. A dot exactly on the middle is on both sides and may stand on either. There is no band about the middle:
// the ruling gives no width for one, so a dot one pixel off the middle is on its side like any other.
describe('words left or right of the heart stand on the side their dot rests on', () => {
  const f = fixture('wide'), base = inputFor(f, {rails: allRails}), [l, t, r, b] = base.heart.outline, {width: W, height: H} = base.viewport;
  const sp = resolveSpacing(base), size = labelSize('0.29 m/s', H, b - t), middle = (l + r) / 2, y = (t + b) / 2;
  // The room above the heart filled, and a surface under it the whole width: the two sides are all there is.
  const above = {role: 'chrome', box: [0, 0, W, t - 2] as Box}, under = {role: 'card', box: [0, b + 1, W, H] as Box};
  const onTheRight = {role: 'main', box: [r + 2, 0, W, H] as Box}, onTheLeft = {role: 'card', box: [0, 0, l - 2, H] as Box};
  const one = (dot: Pt, obstacles: SolveInput['obstacles']): SolveInput => ({...base, anchors: [{id: 'a', screen: dot, facing: true}], sizes: {a: size}, obstacles});
  const rail = (answer: Solution) => boxes(answer).map(x => x.slice(0, 2));
  const right: Pt = [r - 40, y], left: Pt = [l + 40, y];

  it('is hidden as no-room where its own side has none, though the other side is free', () => {
    // The case: the dot on the right, the right filled, the left open.
    const answer = solve(one(right, [above, under, onTheRight]));
    expect(answer.shown).toEqual([]);
    expect(answer.hidden).toEqual([{id: 'a', reason: 'no-room'}]);
    // And its mirror.
    expect(solve(one(left, [above, under, onTheLeft])).hidden).toEqual([{id: 'a', reason: 'no-room'}]);
    // With its own side open it stands there, whatever the other side has.
    for (const [dot, walls, side] of [[right, [above, under], 'right'], [right, [above, under, onTheLeft], 'right'], [left, [above, under], 'left'], [left, [above, under, onTheRight], 'left']] as const) {
      const input = one(dot, [...walls]), stands = solve(input);
      expect(rail(stands)).toEqual([['a', side]]);
      expect(audit(input, stands)).toEqual([]);
    }
  });

  it('decides the side by the middle of the outline box: a dot on the middle may take either, a dot one pixel off it only its own', () => {
    expect(rail(solve(one([middle, y], [above, under, onTheRight])))).toEqual([['a', 'left']]);
    expect(rail(solve(one([middle, y], [above, under, onTheLeft])))).toEqual([['a', 'right']]);
    expect(solve(one([middle + 1, y], [above, under, onTheRight])).hidden).toEqual([{id: 'a', reason: 'no-room'}]);
    expect(solve(one([middle - 1, y], [above, under, onTheLeft])).hidden).toEqual([{id: 'a', reason: 'no-room'}]);
    expect(rail(solve(one([middle + 1, y], [above, under, onTheLeft])))).toEqual([['a', 'right']]);
    expect(rail(solve(one([middle - 1, y], [above, under, onTheRight])))).toEqual([['a', 'left']]);
  });

  it('does not keep a place on the other side from the answer before', () => {
    const box: Box = [l - sp.gap - size.width, y - size.height / 2, l - sp.gap, y + size.height / 2];
    const before: Solution = {shown: [{id: 'a', rail: 'left', box, line: [right, attachPoint('left', box, sp.pad)]}], hidden: [], kept: 0};
    // Its own side free: it goes there.
    const moved = solve(one(right, [above, under]), before);
    expect(moved.kept).toBe(0);
    expect(rail(moved)).toEqual([['a', 'right']]);
    // Its own side filled: it is hidden, not left across the heart.
    const hidden = solve(one(right, [above, under, onTheRight]), before);
    expect(hidden.shown).toEqual([]);
    expect(hidden.hidden).toEqual([{id: 'a', reason: 'no-room'}]);
    // The same place is kept for a dot that rests on that side.
    const kept = solve(one(left, [above, under]), {...before, shown: [{...before.shown[0], line: [left, attachPoint('left', box, sp.pad)]}]});
    expect(kept.kept).toBe(1);
    expect(kept.shown[0].box).toEqual(box);
  });
});

// Ruling of the lead, 6 December 2026, 1:20 PM MT: a label with no place of its own is hidden alone, and the less
// important are still solved. Hiding a label that has a free place because a more important one has none helps nobody:
// the dropped label gains nothing by it. Found on the turning heart above and on the built page (FI-4, 1440 by 900, the
// visitor's beat): "0.29 m/s" had no place, and "2.1 mm", less important, was hidden with it though its place was free.
describe('a label with no place of its own is hidden alone', () => {
  const f = fixture('wide'), base = inputFor(f, {rails: allRails}), [l, t, r, b] = base.heart.outline, {width: W, height: H} = base.viewport;
  const size = labelSize('0.29 m/s', H, b - t), y = (t + b) / 2;
  // The room above and below the heart filled, and the room on the right: only the left is open.
  const walls = [{role: 'chrome', box: [0, 0, W, t - 2] as Box}, {role: 'card', box: [0, b + 1, W, H] as Box}, {role: 'main', box: [r + 2, 0, W, H] as Box}];
  const dot = (id: string, x: number, dy = 0): Anchor => ({id, screen: [x, y + dy], facing: true});
  // In order of importance. The first and third rest on the right, where there is no room; the second and fourth on the left.
  const anchors = [dot('none-1', r - 40, -60), dot('left-1', l + 40, -20), dot('none-2', r - 60, 20), dot('left-2', l + 60, 60)];
  const input: SolveInput = {...base, anchors, sizes: Object.fromEntries(anchors.map(a => [a.id, size])), obstacles: walls};

  it('the less important labels after it still stand where they have room', () => {
    const answer = solve(input);
    expect(ids(answer)).toEqual(['left-1', 'left-2']);
    expect(answer.shown.map(p => p.rail)).toEqual(['left', 'left']);
    expect(answer.hidden).toEqual([{id: 'none-1', reason: 'no-room'}, {id: 'none-2', reason: 'no-room'}]);
    expect(audit(input, answer)).toEqual([]);
    // Each of the two that stand is where it stands when the two with no place are not asked for at all.
    const without = solve({...input, anchors: [anchors[1], anchors[3]]});
    expect(answer.shown).toEqual(without.shown);
  });

  it('and they keep their places from the answer before, as ever', () => {
    const first = solve(input), again = solve(input, first);
    expect(again.shown).toEqual(first.shown);
    expect(again.kept).toBe(2);
    expect(again.hidden).toEqual(first.hidden);
  });

  it('where the labels that have places cannot all stand together, the least important of them is still the one left out', () => {
    // The left filled but for a strip twice the words' height: room for one label there, not for two.
    const strip = [{role: 'card', box: [0, 0, l - 2, y - size.height] as Box}, {role: 'card', box: [0, y + size.height, l - 2, H] as Box}];
    const three = [dot('none-1', r - 40, -60), dot('first', l + 40, -10), dot('second', l + 80, 10)];
    const crowded: SolveInput = {...input, anchors: three, sizes: Object.fromEntries(three.map(a => [a.id, size])), obstacles: [...walls, ...strip]};
    expect(ids(solve({...crowded, anchors: [three[1]]}))).toEqual(['first']);
    expect(ids(solve({...crowded, anchors: [three[2]]}))).toEqual(['second']);
    const answer = solve(crowded);
    expect(ids(answer)).toEqual(['first']);
    expect(answer.hidden).toEqual([{id: 'none-1', reason: 'no-room'}, {id: 'second', reason: 'no-room'}]);
    expect(audit(crowded, answer)).toEqual([]);
  });
});

// Ruling of the lead, 6 December 2026, 2:14 PM MT, which narrows the ruling of 12:46 PM that day and does not withdraw
// it: words above the heart stand only for a dot that rests in the upper half of the heart's outline box, words below
// only for one that rests in the lower half; where that leaves a label no place it is hidden as no-room. A line that runs
// up the heart is never the answer. The case it was ruled on, measured on the built page that day: FI-4 at 1440 by 1200,
// 95.6 px beside the main wall for 110 px of words, and "0.29 m/s" stood above the heart, straight over its dot as the
// 12:46 ruling asks, with a line of about 396 px up the heart from a dot that rests in its lower half.
//
// How the half is decided: by the dot's resting y against the middle of the heart's outline box, the mean of its upper
// and lower edges, as the side is decided by its resting x. Above the middle, the rail above only; below it, the rail
// below only. A dot exactly on the middle is in both halves and may stand above or below. There is no band about the
// middle: the ruling gives no height for one, so a dot one pixel off the middle is in its half like any other.
describe('words above or below the heart stand in the half their dot rests in', () => {
  const f = fixture('wide'), base = inputFor(f, {rails: allRails}), [l, t, r, b] = base.heart.outline, {width: W, height: H} = base.viewport;
  const sp = resolveSpacing(base), size = labelSize('0.29 m/s', H, b - t), x = (l + r) / 2, middle = (t + b) / 2;
  // The room left and right of the heart filled the whole height: above and below are all there is.
  const sides = [{role: 'card', box: [0, 0, l - 2, H] as Box}, {role: 'main', box: [r + 2, 0, W, H] as Box}];
  const over = {role: 'chrome', box: [0, 0, W, t - 2] as Box}, under = {role: 'card', box: [0, b + 1, W, H] as Box};
  const one = (dot: Pt, obstacles: SolveInput['obstacles']): SolveInput => ({...base, anchors: [{id: 'a', screen: dot, facing: true}], sizes: {a: size}, obstacles});
  const rail = (answer: Solution) => boxes(answer).map(p => p.slice(0, 2));
  const upper: Pt = [x, middle - 40], lower: Pt = [x, middle + 40];

  it('is hidden as no-room where its own half has none, though the other is free straight over or under its dot', () => {
    // The case: the dot in the lower half, the room under the heart filled, the room above it open.
    const answer = solve(one(lower, [...sides, under]));
    expect(answer.shown).toEqual([]);
    expect(answer.hidden).toEqual([{id: 'a', reason: 'no-room'}]);
    // And its mirror.
    expect(solve(one(upper, [...sides, over])).hidden).toEqual([{id: 'a', reason: 'no-room'}]);
    // With its own half open it stands there, over or under its dot, whatever the other half has.
    for (const [dot, walls, half] of [[upper, sides, 'above'], [upper, [...sides, under], 'above'], [lower, sides, 'below'], [lower, [...sides, over], 'below']] as const) {
      const input = one(dot, [...walls]), stands = solve(input);
      expect(rail(stands)).toEqual([['a', half]]);
      expect(stands.shown[0].box[0] <= dot[0] && dot[0] <= stands.shown[0].box[2]).toBe(true);
      expect(audit(input, stands)).toEqual([]);
    }
  });

  it('decides the half by the middle of the outline box: a dot on the middle may take either, a dot one pixel off it only its own', () => {
    expect(rail(solve(one([x, middle], [...sides, under])))).toEqual([['a', 'above']]);
    expect(rail(solve(one([x, middle], [...sides, over])))).toEqual([['a', 'below']]);
    expect(solve(one([x, middle + 1], [...sides, under])).hidden).toEqual([{id: 'a', reason: 'no-room'}]);
    expect(solve(one([x, middle - 1], [...sides, over])).hidden).toEqual([{id: 'a', reason: 'no-room'}]);
    expect(rail(solve(one([x, middle + 1], [...sides, over])))).toEqual([['a', 'below']]);
    expect(rail(solve(one([x, middle - 1], [...sides, under])))).toEqual([['a', 'above']]);
  });

  it('does not keep a place in the other half from the answer before', () => {
    const box: Box = [x - size.width / 2, t - sp.gap - size.height, x + size.width / 2, t - sp.gap];
    const before: Solution = {shown: [{id: 'a', rail: 'above', box, line: [lower, attachPoint('above', box, sp.pad)]}], hidden: [], kept: 0};
    // Its own half free: it goes there.
    const moved = solve(one(lower, sides), before);
    expect(moved.kept).toBe(0);
    expect(rail(moved)).toEqual([['a', 'below']]);
    // Its own half filled: it is hidden, not left with its line up the heart.
    const hidden = solve(one(lower, [...sides, under]), before);
    expect(hidden.shown).toEqual([]);
    expect(hidden.hidden).toEqual([{id: 'a', reason: 'no-room'}]);
    // The same place is kept for a dot that rests in that half.
    const kept = solve(one(upper, sides), {...before, shown: [{...before.shown[0], line: [upper, attachPoint('above', box, sp.pad)]}]});
    expect(kept.kept).toBe(1);
    expect(kept.shown[0].box).toEqual(box);
  });
});

// The audit is given one frame at a time, often with the dots where that frame draws them, and judges without the
// solver. The three rulings of 6 December 2026 about where words may stand about the heart (below or above only over or
// under their own dot; left or right only on the side their dot rests on; above or below only in the half it rests in)
// are all asked of the dot at REST. So `follow`, which moves a line's dot end to where the dot is drawn, notes on the
// placement where that dot rested, and the audit asks the rules of that place; of an answer that has not been through
// `follow` it asks them of the anchor it is given, which is then the dot at rest.
describe('the audit knows where words may stand about the heart, without the solver', () => {
  const f = fixture('wide'), base = inputFor(f, {rails: allRails}), [l, t, r, b] = base.heart.outline, {height: H} = base.viewport;
  const sp = resolveSpacing(base), size = labelSize('0.29 m/s', H, b - t), {width: w, height: h} = size, across = (l + r) / 2, up = (t + b) / 2;
  // One label and no surface, so that a place a hand puts it in breaks no rule but the one in question.
  const one = (dot: Pt): SolveInput => ({...base, anchors: [{id: 'a', screen: dot, facing: true}], sizes: {a: size}, obstacles: []});
  const put = (dot: Pt, rail: Rail, box: Box): Solution => ({shown: [{id: 'a', rail, box, line: [dot, attachPoint(rail, box, sp.pad)]}], hidden: [], kept: 0});
  const below = (x: number): Box => [x, b + sp.gap, x + w, b + sp.gap + h], above = (x: number): Box => [x, t - sp.gap - h, x + w, t - sp.gap];
  const right = (y: number): Box => [r + sp.gap, y, r + sp.gap + w, y + h], left = (y: number): Box => [l - sp.gap - w, y, l - sp.gap, y + h];
  const low: Pt = [across + 60, up + 60], high: Pt = [across - 60, up - 60];

  it('names words below or above the heart that are not under or over their own dot', () => {
    expect(audit(one(low), put(low, 'below', below(low[0] - w / 2)))).toEqual([]);
    expect(audit(one(low), put(low, 'below', below(low[0] + 1)))).toEqual(['words below the heart not under their own dot: a']);
    expect(audit(one(high), put(high, 'above', above(high[0] - w / 2)))).toEqual([]);
    expect(audit(one(high), put(high, 'above', above(high[0] - w - 1)))).toEqual(['words above the heart not over their own dot: a']);
  });

  it('names words left or right of the heart on the far side from their dot', () => {
    expect(audit(one(low), put(low, 'right', right(low[1] - h / 2)))).toEqual([]);
    expect(audit(one(low), put(low, 'left', left(low[1] - h / 2)))).toEqual(['words left of the heart for a dot that rests on its right: a']);
    expect(audit(one(high), put(high, 'left', left(high[1] - h / 2)))).toEqual([]);
    expect(audit(one(high), put(high, 'right', right(high[1] - h / 2)))).toEqual(['words right of the heart for a dot that rests on its left: a']);
    // A dot exactly on the middle is on both sides.
    expect(audit(one([across, up + 60]), put([across, up + 60], 'left', left(up + 60 - h / 2)))).toEqual([]);
    expect(audit(one([across, up + 60]), put([across, up + 60], 'right', right(up + 60 - h / 2)))).toEqual([]);
  });

  it('names words above or below the heart in the other half from their dot, though straight over or under it', () => {
    expect(audit(one(low), put(low, 'above', above(low[0] - w / 2)))).toEqual(['words above the heart for a dot that rests in its lower half: a']);
    expect(audit(one(high), put(high, 'below', below(high[0] - w / 2)))).toEqual(['words below the heart for a dot that rests in its upper half: a']);
    // A dot exactly on the middle is in both halves.
    expect(audit(one([across + 60, up]), put([across + 60, up], 'above', above(across + 60 - w / 2)))).toEqual([]);
    expect(audit(one([across + 60, up]), put([across + 60, up], 'below', below(across + 60 - w / 2)))).toEqual([]);
  });

  it('asks all three of the dot at rest when the answer has been through follow, wherever the frame draws the dot', () => {
    // A dot that rests two pixels right of the middle and two under it, and is drawn on this frame ten pixels up and to the left.
    const rest: Pt = [across + 2, up + 2], drawn: Pt = [across - 8, up - 8];
    const asDrawn = (input: SolveInput): SolveInput => ({...input, anchors: input.anchors.map(a => ({...a, screen: drawn}))});
    // Its own places, right and below, are still its own on that frame, though the drawn dot is on the other side and in the other half.
    for (const good of [put(rest, 'right', right(rest[1] - h / 2)), put(rest, 'below', below(rest[0] - w / 2))]) {
      const followed = follow(good, {a: drawn});
      expect(followed.shown[0].line[0]).toEqual(drawn);
      expect(followed.shown[0].rest).toEqual(rest);
      expect(audit(asDrawn(one(rest)), followed)).toEqual([]);
      // And followed again to another frame, the place noted is still where the dot rested.
      expect(follow(followed, {a: [across - 3, up - 3]}).shown[0].rest).toEqual(rest);
    }
    // And a place that was never its own is still named on that frame, though it would suit the dot as drawn.
    expect(audit(asDrawn(one(rest)), follow(put(rest, 'left', left(rest[1] - h / 2)), {a: drawn}))).toEqual(['words left of the heart for a dot that rests on its right: a']);
    expect(audit(asDrawn(one(rest)), follow(put(rest, 'above', above(rest[0] - w / 2)), {a: drawn}))).toEqual(['words above the heart for a dot that rests in its lower half: a']);
    expect(audit(asDrawn(one(rest)), follow(put(rest, 'below', below(across - 8 - w + 4)), {a: drawn}))).toEqual(['words below the heart not under their own dot: a']);
  });

  it('passes what the solver answers on every rail', () => {
    for (const dot of [low, high, [across + 60, up - 60] as Pt, [across - 60, up + 60] as Pt]) for (const rails of [['left', 'right'], ['above', 'below'], allRails] as Rail[][]) {
      const input = {...one(dot), rails}, answer = solve(input);
      expect(ids(answer)).toEqual(['a']);
      expect(audit(input, answer)).toEqual([]);
    }
  });
});

// Ruling of the lead, 3:00 PM MT, 6 December 2026, after the sweep found words right of the heart standing over the main
// wall's upper edge with their line running up the heart: the place over a wall's upper edge is closed to a dot that
// rests in the lower half of the heart's outline box, and the place under its lower edge to a dot that rests in the
// upper half; the same halves as the ruling for words above and below. "A hidden label is better than a line up the
// heart." The wall is the one the words have gone round: a surface in their column that stands level with their dot.
describe('words beside the heart go round a wall only on the half their dot rests in', () => {
  const f = fixture('wide'), base = inputFor(f), [l, t, r, b] = base.heart.outline, {width: W, height: H} = base.viewport;
  const sp = resolveSpacing(base), size = labelSize('0.29 m/s', H, b - t), {width: w, height: h} = size, middle = (t + b) / 2;
  // Nothing may stand left of the heart, and the wall on its right leaves less than the words' width beside it.
  const left = {role: 'card', box: [0, 0, l - 2, H] as Box}, edge = r + sp.gap + w / 2;
  const wall = (top: number, bottom: number) => ({role: 'main', box: [edge, top, W, bottom] as Box});
  const one = (dot: Pt, obstacles: SolveInput['obstacles']): SolveInput => ({...base, anchors: [{id: 'a', screen: dot, facing: true}], sizes: {a: size}, obstacles});
  const upper: Pt = [r - 40, middle - 100], lower: Pt = [r - 40, middle + 100];
  const top = middle - 200, bottom = middle + 200;
  const hiddenAlone = [{id: 'a', reason: 'no-room'}];

  it('is hidden as no-room where the only room is past the wall on the other half', () => {
    // The dot in the lower half, the wall down to the foot of the screen: the only room is over its upper edge.
    const over = solve(one(lower, [left, wall(top, H)]));
    expect(over.shown).toEqual([]);
    expect(over.hidden).toEqual(hiddenAlone);
    // And its mirror: the dot in the upper half, the wall from the head of the screen, the only room under its lower edge.
    expect(solve(one(upper, [left, wall(0, bottom)])).hidden).toEqual(hiddenAlone);
  });

  it('stands past the wall on its own half, and the audit passes it', () => {
    for (const [dot, obstacles, over] of [[upper, [left, wall(top, H)], true], [upper, [left, wall(top, bottom)], true], [lower, [left, wall(0, bottom)], false], [lower, [left, wall(top, bottom)], false]] as const) {
      const input = one(dot, [...obstacles]), answer = solve(input);
      expect(boxes(answer).map(p => p.slice(0, 2))).toEqual([['a', 'right']]);
      const box = answer.shown[0].box;
      expect(over ? box[3] <= top - sp.clearance : box[1] >= bottom + sp.clearance).toBe(true);
      expect(audit(input, answer)).toEqual([]);
    }
  });

  it('decides the half by the middle of the outline box: a dot on the middle may go either way, a dot one pixel off it only its own', () => {
    const on: Pt = [r - 40, middle];
    expect(ids(solve(one(on, [left, wall(top, H)])))).toEqual(['a']);
    expect(ids(solve(one(on, [left, wall(0, bottom)])))).toEqual(['a']);
    expect(solve(one([r - 40, middle + 1], [left, wall(top, H)])).hidden).toEqual(hiddenAlone);
    expect(solve(one([r - 40, middle - 1], [left, wall(0, bottom)])).hidden).toEqual(hiddenAlone);
    expect(ids(solve(one([r - 40, middle + 1], [left, wall(0, bottom)])))).toEqual(['a']);
    expect(ids(solve(one([r - 40, middle - 1], [left, wall(top, H)])))).toEqual(['a']);
  });

  it('asks nothing about a surface that is not level with the dot: the foot of the screen is under every place beside the heart', () => {
    // A strip across the foot, as the screen's bottom line is, and a wall that begins under the dot: the words stand
    // beside their dot, over both, and no line runs up the heart for it.
    for (const obstacles of [[left, {role: 'chrome', box: [0, b + 40, W, H] as Box}], [left, wall(lower[1] + 60, H)]]) {
      const input = one(lower, obstacles), answer = solve(input);
      expect(boxes(answer).map(p => p.slice(0, 2))).toEqual([['a', 'right']]);
      expect(audit(input, answer)).toEqual([]);
    }
    // And the mirror, a wall that ends over the dot.
    const input = one(upper, [left, wall(0, upper[1] - 60)]), answer = solve(input);
    expect(ids(answer)).toEqual(['a']);
    expect(audit(input, answer)).toEqual([]);
  });

  it('does not keep a place past the wall on the other half from the answer before', () => {
    const box: Box = [r + sp.gap, top - sp.clearance - h - 20, r + sp.gap + w, top - sp.clearance - 20];
    const before = (dot: Pt): Solution => ({shown: [{id: 'a', rail: 'right', box, line: [dot, attachPoint('right', box, sp.pad)]}], hidden: [], kept: 0});
    // Its own half open: it goes there.
    const moved = solve(one(lower, [left, wall(top, bottom)]), before(lower));
    expect(moved.kept).toBe(0);
    expect(moved.shown[0].box[1] >= bottom + sp.clearance).toBe(true);
    // Its own half filled: it is hidden, not left with its line up the heart.
    const hidden = solve(one(lower, [left, wall(top, H)]), before(lower));
    expect(hidden.shown).toEqual([]);
    expect(hidden.hidden).toEqual(hiddenAlone);
    // The same place is kept for a dot that rests in the upper half.
    const kept = solve(one(upper, [left, wall(top, H)]), before(upper));
    expect(kept.kept).toBe(1);
    expect(kept.shown[0].box).toEqual(box);
  });

  it('is named by the audit, without the solver, and asked of the dot at rest', () => {
    const put = (dot: Pt, box: Box): Solution => ({shown: [{id: 'a', rail: 'right', box, line: [dot, attachPoint('right', box, sp.pad)]}], hidden: [], kept: 0});
    const over: Box = [r + sp.gap, top - sp.clearance - h, r + sp.gap + w, top - sp.clearance], under: Box = [r + sp.gap, bottom + sp.clearance, r + sp.gap + w, bottom + sp.clearance + h];
    const input = (dot: Pt) => one(dot, [wall(top, bottom)]);
    expect(audit(input(lower), put(lower, over))).toEqual(['words over main for a dot that rests in the heart\'s lower half: a']);
    expect(audit(input(upper), put(upper, under))).toEqual(['words under main for a dot that rests in the heart\'s upper half: a']);
    expect(audit(input(upper), put(upper, over))).toEqual([]);
    expect(audit(input(lower), put(lower, under))).toEqual([]);
    // A dot exactly on the middle may go either way.
    expect(audit(input([r - 40, middle]), put([r - 40, middle], over))).toEqual([]);
    expect(audit(input([r - 40, middle]), put([r - 40, middle], under))).toEqual([]);
    // Through `follow`: a dot that rests two pixels under the middle and is drawn on this frame ten pixels higher.
    const rest: Pt = [r - 40, middle + 2], drawn: Pt = [r - 40, middle - 8];
    const asDrawn = (i: SolveInput): SolveInput => ({...i, anchors: i.anchors.map(a => ({...a, screen: drawn}))});
    expect(audit(asDrawn(input(rest)), follow(put(rest, under), {a: drawn}))).toEqual([]);
    expect(audit(asDrawn(input(rest)), follow(put(rest, over), {a: drawn}))).toEqual(['words over main for a dot that rests in the heart\'s lower half: a']);
  });
});

// Ruling of the lead, 4:32 PM MT, 6 December 2026, after the read of 59 windows under the visitor's beat found the words
// of one label ending under a pixel left of their own dot's resting x at five of them: "The solver asks the rule of the
// width as painted, not the rounded one." A label's box is its words measured and rounded up to whole pixels; the words
// are painted from the box's left edge and are narrower than it by a part of a pixel. Under-its-own-dot is a rule about
// what the eye sees, so it is asked of the painted width where the caller gives one (`Size.painted`). Every other rule
// keeps the box. No limit is widened: the rule only closes places it used to leave open.
describe('words below or above the heart are under or over their own dot as painted, not as rounded up', () => {
  const f = fixture('wide'), base = inputFor(f, {rails: allRails}), [l, t, r, b] = base.heart.outline, {width: W, height: H} = base.viewport;
  const sp = resolveSpacing(base), size = labelSize('0.29 m/s', H, b - t), {width: w, height: h} = size, across = (l + r) / 2, up = (t + b) / 2;
  // The words as painted end most of a pixel short of the box's right edge.
  const painted = w - 0.97;
  const put = (dot: Pt, rail: Rail, box: Box): Solution => ({shown: [{id: 'a', rail, box, line: [dot, attachPoint(rail, box, sp.pad)]}], hidden: [], kept: 0});
  const below = (x: number): Box => [x, b + sp.gap, x + w, b + sp.gap + h], above = (x: number): Box => [x, t - sp.gap - h, x + w, t - sp.gap];

  describe('the audit', () => {
    const one = (dot: Pt, words = size): SolveInput => ({...base, anchors: [{id: 'a', screen: dot, facing: true}], sizes: {a: words}, obstacles: []});
    const low: Pt = [across + 60, up + 60], high: Pt = [across - 60, up - 60];

    it('names words whose box reaches their dot and whose painted words end short of it', () => {
      // The box's right edge is a quarter of a pixel right of the dot; the painted words end 0.72 px left of it.
      const short = low[0] - w + 0.25;
      expect(audit(one(low), put(low, 'below', below(short)))).toEqual([]);
      expect(audit(one(low, {...size, painted}), put(low, 'below', below(short)))).toEqual(['words below the heart not under their own dot: a']);
      expect(audit(one(high, {...size, painted}), put(high, 'above', above(high[0] - w + 0.25)))).toEqual(['words above the heart not over their own dot: a']);
      // Painted words that reach the dot pass, and so does the left edge, where painted and box are one.
      expect(audit(one(low, {...size, painted}), put(low, 'below', below(low[0] - painted)))).toEqual([]);
      expect(audit(one(low, {...size, painted}), put(low, 'below', below(low[0])))).toEqual([]);
      expect(audit(one(low, {...size, painted}), put(low, 'below', below(low[0] + 0.25)))).toEqual(['words below the heart not under their own dot: a']);
    });

    it('asks it of the dot at rest when the answer has been through follow', () => {
      const short = put(low, 'below', below(low[0] - w + 0.25)), drawn: Pt = [low[0] - 6, low[1] - 6];
      const asDrawn: SolveInput = {...one(drawn, {...size, painted})};
      // The drawn dot is well within the painted words; the dot at rest is not.
      expect(audit(asDrawn, follow(short, {a: drawn}))).toEqual(['words below the heart not under their own dot: a']);
    });

    it('takes a painted width that is no width, or wider than the box, as not given', () => {
      const short = put(low, 'below', below(low[0] - w + 0.25));
      for (const none of [NaN, 0, -1, Infinity, w + 3]) expect(audit(one(low, {...size, painted: none}), short), String(none)).toEqual([]);
    });
  });

  describe('the solver', () => {
    // One slot of the row below the heart whose box reaches the dot by a quarter of a pixel, and a surface that closes
    // every slot right of it: the row's slots stand `pitch` apart from the screen's left edge.
    const k = Math.ceil((across + 40 - w) / sp.pitch), slot = k * sp.pitch, dot: Pt = [slot + w - 0.25, up + 60];
    const wall = {role: 'card', box: [slot + w + sp.clearance + 0.1, b + 1, W, H] as Box};
    const one = (words = size): SolveInput => ({...base, rails: ['below'], anchors: [{id: 'a', screen: dot, facing: true}], sizes: {a: words}, obstacles: [wall]});

    it('has that one slot, and takes it for words that fill their box', () => {
      const answer = solve(one());
      expect(boxes(answer)).toEqual([['a', 'below', ...below(slot)]]);
      expect(audit(one(), answer)).toEqual([]);
      // Words painted a fifth of a pixel short of the box still reach the dot.
      expect(boxes(solve(one({...size, painted: w - 0.2})))).toEqual([['a', 'below', ...below(slot)]]);
    });

    it('gives no place whose painted words end short of the dot: the label is hidden, not stood beside its dot', () => {
      const input = one({...size, painted}), answer = solve(input);
      expect(answer.shown).toEqual([]);
      expect(answer.hidden).toEqual([{id: 'a', reason: 'no-room'}]);
      expect(audit(input, answer)).toEqual([]);
    });

    it('does not keep such a place from the frame before', () => {
      const before = solve(one());
      expect(ids(before)).toEqual(['a']);
      expect(solve(one({...size, painted}), before).shown).toEqual([]);
    });

    it('still stands the words under their dot where a slot lets the painted words reach it', () => {
      // No surface: the slots right of that one are open, and each of them is under the dot as painted.
      const input = {...one({...size, painted}), obstacles: []}, answer = solve(input);
      expect(ids(answer)).toEqual(['a']);
      const [p] = answer.shown;
      expect(p.box[0] <= dot[0] && dot[0] <= p.box[0] + painted).toBe(true);
      expect(audit(input, answer)).toEqual([]);
    });
  });
});
