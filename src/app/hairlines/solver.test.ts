import {describe, expect, it} from 'vitest';
import config from '../../../config/showcase.json';
import {boxesOverlap, distance, pointBoxDistance, pointSegmentDistance, segmentsMeet, type Box, type Pt, type Seg} from './geometry';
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

  it('shows no anchor that faces the visitor behind nearer tissue, and says behind-tissue, not turned-away', () => {
    const input = many(5);
    const behind = {...input, anchors: input.anchors.map((a, i) => i === 1 ? {...a, seen: false} : i === 3 ? {...a, facing: false, seen: false} : i === 4 ? {...a, seen: true} : a)};
    const answer = solve(behind);
    expect(ids(answer)).toEqual(['n0', 'n2', 'n4']);
    expect(answer.hidden).toEqual([{id: 'n1', reason: 'behind-tissue'}, {id: 'n3', reason: 'turned-away'}]);
    expect(audit(behind, answer)).toEqual([]);
    // A label on a site behind tissue is a fault of the answer, as one on a site turned away is.
    const forged = {...answer, shown: [...answer.shown, {...answer.shown[0], id: 'n1'}]};
    expect(audit(behind, forged)).toContain('label on an anchor behind nearer tissue: n1');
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
  const low: Pt = [(l + r) / 2, b - 12];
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
