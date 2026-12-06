import {describe, expect, it} from 'vitest';
import config from '../../../config/showcase.json';
import {absent, arrivalMs, arriving, bezier, departing, departureMs, gone, lookAt, step, stepMs, timings, unborn, whole, type Life, type Look, type Manner} from './motion';

const row = (n: number) => config.motion.interactions.find(i => i.n === n)!;
const manners: Manner[] = ['draw', 'swap', 'source', 'reduced', 'instant'];
const inRange = (look: Look) => Object.values(look).every(v => v >= 0 && v <= 1);

describe('the easing curve', () => {
  it('agrees with the definition of a cubic bezier at points worked out by hand', () => {
    expect(bezier([0, 0, 1, 1])(0.3)).toBeCloseTo(0.3, 6);
    // On the curve (0.25, 0.1, 0.25, 1) the parameter 0.5 gives time 0.3125 and progress 0.5375.
    expect(bezier([0.25, 0.1, 0.25, 1])(0.3125)).toBeCloseTo(0.5375, 5);
    for (const name of ['E-out', 'E-in', 'E-std'] as const) {
      const ease = bezier(config.motion.tokens[name].values as [number, number, number, number]);
      expect(ease(0)).toBe(0);
      expect(ease(1)).toBe(1);
      for (let i = 1; i <= 100; i++) expect(ease(i / 100)).toBeGreaterThanOrEqual(ease((i - 1) / 100));
    }
  });
});

describe('the timings', () => {
  it('are the config values and nothing else', () => {
    expect(timings).toEqual({
      dwell: row(16).ms.dwell, dot: row(16).ms.dot, line: row(16).ms.line, number: row(16).ms.number, out: row(16).ms.out,
      swap: row(23).ms.interface, panelOpen: row(1).ms.open, panelClose: row(2).ms.close, fade: config.motion.reduced.fadeMs, unpin: row(17).ms.unpin,
    });
    expect(arrivalMs('draw')).toBe(row(16).ms.dot! + row(16).ms.line! + row(16).ms.number!);
    expect(departureMs('draw')).toBe(row(16).ms.out);
    expect([arrivalMs('reduced'), departureMs('reduced')]).toEqual([config.motion.reduced.fadeMs, config.motion.reduced.fadeMs]);
    expect([arrivalMs('swap'), departureMs('swap')]).toEqual([row(23).ms.interface, row(23).ms.interface]);
    expect(departureMs('source')).toBe(row(2).ms.close);
    expect([arrivalMs('instant'), departureMs('instant')]).toEqual([0, 0]);
    // A selected label let go to keep within the limit comes as any label does and leaves in row 17's unpin time.
    expect([arrivalMs('unpin'), departureMs('unpin')]).toEqual([arrivalMs('draw'), row(17).ms.unpin]);
  });
});

describe('a label arriving and leaving', () => {
  it('plays the dot, then the line, then the number and its unit (row 16)', () => {
    const {dot, line, number} = timings;
    expect(arriving(0, 'draw')).toMatchObject({dot: 0, line: 0, number: 0, unit: 0});
    // The row's first frame: the dot.
    expect(arriving(dot, 'draw')).toMatchObject({dot: 1, grow: 1, line: 0, number: 0});
    // Its second: half a line. No number yet.
    const half = arriving(dot + line / 2, 'draw');
    expect(half.line).toBeGreaterThan(0);
    expect(half.line).toBeLessThan(1);
    expect(half.number).toBe(0);
    // Its third: the label. The number is counting and the unit is fading in.
    const counting = arriving(dot + line + number / 2, 'draw');
    expect(counting).toMatchObject({dot: 1, line: 1, number: 1});
    expect(counting.count).toBeGreaterThan(0);
    expect(counting.count).toBeLessThan(1);
    expect(counting.unit).toBe(counting.count);
    expect(arriving(dot + line + number, 'draw')).toEqual(whole);
  });

  it('never runs backwards, stays between nothing and whole, and ends whole on time in every manner', () => {
    for (const manner of manners) {
      let before = arriving(0, manner);
      for (let ms = 0; ms <= arrivalMs(manner) + 20; ms += 4) {
        const look = arriving(ms, manner);
        expect(inRange(look)).toBe(true);
        for (const key of ['dot', 'line', 'count', 'number', 'unit'] as const) expect(look[key]).toBeGreaterThanOrEqual(before[key]);
        before = look;
      }
      expect(arriving(arrivalMs(manner), manner)).toEqual(whole);
      expect(gone(departing(departureMs(manner), manner))).toBe(true);
    }
  });

  it('leaves by fading the words and drawing the line back to the dot, in the out time (row 16)', () => {
    const mid = departing(timings.out / 2, 'draw');
    expect(mid.line).toBeGreaterThan(0);
    expect(mid.line).toBeLessThan(1);
    expect(mid.number).toBeLessThan(1);
    expect(mid.stroke).toBe(1);
    expect(gone(departing(timings.out - 1, 'draw'))).toBe(false);
    expect(gone(departing(timings.out, 'draw'))).toBe(true);
    // Leaving half-way through an arrival starts from what was on screen, with no jump.
    const from = arriving(timings.dot + timings.line / 2, 'draw');
    expect(departing(0, 'draw', from)).toEqual(from);
  });

  it('moves nothing for a visitor who asked for less motion: a fade of the configured length', () => {
    for (let ms = 0; ms < timings.fade; ms += 10) {
      const a = arriving(ms, 'reduced'), d = departing(ms, 'reduced');
      // The line is whole and the number is the finished number from the first frame; only strength changes.
      expect([a.line, a.count, a.grow]).toEqual([1, 1, 1]);
      expect([d.line, d.count, d.grow]).toEqual([1, 1, 1]);
      expect(a.stroke).toBe(a.number);
      expect(d.stroke).toBe(d.number);
    }
    expect(arriving(timings.fade, 'reduced')).toEqual(whole);
  });

  it('keeps the dot while a label finds a new path', () => {
    for (const manner of ['draw', 'reduced'] as const) {
      for (let ms = 0; ms <= departureMs(manner); ms += 20) expect(departing(ms, manner, whole, true).dot).toBe(1);
      const end = departing(departureMs(manner), manner, whole, true);
      expect([end.line * end.stroke, end.number, end.unit]).toEqual([0, 0, 0]);
    }
  });

  it('draws a panel\'s line to its source last, after the panel has opened (row 1), and back in the close time (row 2)', () => {
    expect(arriving(timings.panelOpen, 'source')).toMatchObject({line: 0, dot: 0});
    expect(arriving(timings.panelOpen + timings.line / 2, 'source').line).toBeGreaterThan(0);
    expect(arriving(timings.panelOpen + timings.line, 'source')).toEqual(whole);
    expect(gone(departing(timings.panelClose, 'source'))).toBe(true);
  });
});

describe('the life of a label', () => {
  const run = (wishes: (ms: number) => Parameters<typeof step>[2], until: number, every = 1000 / 60) => {
    let life: Life = unborn;
    const seen: [number, Life][] = [];
    for (let now = 0; now <= until; now += every) { life = step(life, now, wishes(now)); seen.push([now, life]); }
    return seen;
  };

  it('goes out, drawing, held, returning, out', () => {
    const total = arrivalMs('draw');
    const seen = run(ms => ({wanted: ms < total + 300, manner: 'draw'}), total + 300 + timings.out + 100);
    const phases = seen.map(([, l]) => l.phase).filter((p, i, a) => p !== a[i - 1]);
    expect(phases).toEqual(['drawing', 'held', 'returning', 'out']);
    for (const [now, life] of seen) if (life.phase === 'held') expect(lookAt(life, now)).toEqual(whole);
    const [end, last] = seen.at(-1)!;
    expect(lookAt(last, end)).toEqual(absent);
  });

  it('is whole at once when nothing may move: a frame held for study, or a change made by key', () => {
    const life = step(unborn, 0, {wanted: true, manner: 'instant'});
    expect(life.phase).toBe('held');
    expect(lookAt(life, 0)).toEqual(whole);
    expect(step(life, 16, {wanted: false, manner: 'instant'}).phase).toBe('out');
  });

  it('waits to arrive while arrivals are held back, and starts its clock when let in', () => {
    let life = step(unborn, 0, {wanted: true, manner: 'draw', mayEnter: false});
    expect(life.phase).toBe('out');
    life = step(life, 500, {wanted: true, manner: 'draw', mayEnter: true});
    expect([life.phase, life.since]).toEqual(['drawing', 500]);
  });

  it('keeps its dot from one path to the next', () => {
    let life = step(unborn, 0, {wanted: true, manner: 'instant'});
    life = step(life, 100, {wanted: false, manner: 'draw', keepDot: true});
    expect(life.phase).toBe('returning');
    for (let now = 100; now <= 100 + timings.out; now += 16) expect(lookAt(life, now).dot).toBe(1);
    life = step(life, 100 + timings.out, {wanted: true, manner: 'draw'});
    expect(life.phase).toBe('drawing');
    for (let now = life.since; now <= life.since + arrivalMs('draw'); now += 16) expect(lookAt(life, now).dot).toBe(1);
    life = step(life, life.since + arrivalMs('draw'), {wanted: true, manner: 'draw'});
    expect([life.phase, life.keepDot]).toEqual(['held', false]);
  });

  it('gives the same lives for the same wishes at the same times', () => {
    const wishes = (ms: number) => ({wanted: Math.floor(ms / 400) % 2 === 0, manner: 'draw' as const});
    expect(run(wishes, 3000)).toEqual(run(wishes, 3000));
  });
});

describe('a pressed spot whose label must wait for one that is leaving', () => {
  const held = {wanted: true, manner: 'draw', mayEnter: false, dotFirst: true} as const;

  it('begins its dot on the frame of the press and holds its line and number back', () => {
    let life = step(unborn, 1000, held);
    expect([life.phase, life.since]).toEqual(['drawing', 1000]);
    life = step(life, 1000 + timings.dot / 2, held);
    const half = lookAt(life, 1000 + timings.dot / 2);
    expect(half.dot).toBeGreaterThan(0);
    expect(half.dot).toBeLessThan(1);
    expect([half.line, half.number, half.unit]).toEqual([0, 0, 0]);
    // However long the wait, the dot is whole and nothing else has begun.
    for (const t of [timings.dot, timings.dot + timings.line, 5000]) {
      life = step(life, 1000 + t, held);
      expect(life.phase).toBe('drawing');
      expect(lookAt(life, 1000 + t)).toEqual({...absent, dot: 1, grow: 1});
    }
  });

  it('draws its line from the frame it is let in, the dot\'s time already spent', () => {
    let life = step(unborn, 0, held);
    life = step(life, 400, held);
    life = step(life, 400, {...held, mayEnter: true});
    expect(lookAt(life, 400)).toMatchObject({dot: 1, grow: 1, line: 0, number: 0, unit: 0});
    const soon = lookAt(life, 400 + timings.line / 2);
    expect(soon.line).toBeGreaterThan(0);
    expect(soon.number).toBe(0);
    life = step(life, 400 + timings.line + timings.number, {...held, mayEnter: true});
    expect(life.phase).toBe('held');
    expect(lookAt(life, 400 + timings.line + timings.number)).toEqual(whole);
  });

  it('let in before its dot is whole, arrives as any label does from the press', () => {
    let life = step(unborn, 0, held);
    life = step(life, timings.dot / 2, {...held, mayEnter: true});
    expect(life.since).toBe(0);
    expect(lookAt(life, timings.dot + timings.line / 2)).toEqual(arriving(timings.dot + timings.line / 2, 'draw'));
    expect(step(life, arrivalMs('draw'), {...held, mayEnter: true}).phase).toBe('held');
  });

  it('with less motion fades its dot in at once and the rest when let in, the dot never falling', () => {
    const calm = {...held, manner: 'reduced'} as const;
    let life = step(unborn, 0, calm);
    expect(lookAt(step(life, timings.fade, calm), timings.fade)).toEqual({...absent, dot: 1, grow: 1});
    life = step(step(life, 300, calm), 300, {...calm, mayEnter: true});
    const mid = lookAt(life, 300 + timings.fade / 2);
    expect(mid.dot).toBe(1);
    expect(mid.number).toBeGreaterThan(0);
    expect(mid.number).toBeLessThan(1);
    expect(step(life, 300 + timings.fade, {...calm, mayEnter: true}).phase).toBe('held');
  });

  it('pressed again while it waits, leaves from its dot alone', () => {
    let life = step(unborn, 0, held);
    life = step(life, 200, {...held, wanted: false, manner: 'unpin'});
    expect(life.phase).toBe('returning');
    expect(life.from).toEqual({...absent, dot: 1, grow: 1});
    expect(gone(lookAt(life, 200 + timings.unpin))).toBe(true);
  });

  it('is not what a label that is only rested on does: that one stays out', () => {
    expect(step(unborn, 0, {wanted: true, manner: 'draw', mayEnter: false}).phase).toBe('out');
    expect(step(unborn, 0, {wanted: true, manner: 'draw', mayEnter: false, dotFirst: false}).phase).toBe('out');
  });
});

describe('a label opened by a press, whose dot the press has already put there whole', () => {
  it('begins with the dot\'s time spent: the dot whole at once and the line drawing from the first picture', () => {
    const life = step(unborn, 1000, {wanted: true, manner: 'draw', mayEnter: true, dotStands: true});
    expect(life).toMatchObject({phase: 'drawing', since: 1000 - timings.dot});
    expect(lookAt(life, 1000)).toMatchObject({dot: 1, grow: 1, line: 0, number: 0});
    expect(lookAt(life, 1000 + 1000 / 60).line).toBeGreaterThan(0);
    // The whole arrival is then the line's time and the number's, and no more.
    expect(step(life, 1000 + timings.line + timings.number - 1, {wanted: true, manner: 'draw'}).phase).toBe('drawing');
    expect(step(life, 1000 + timings.line + timings.number, {wanted: true, manner: 'draw'}).phase).toBe('held');
  });
  it('shows that whole dot at once while its line must wait for a label that is leaving, and draws the line as soon as it is let in', () => {
    const waiting = step(unborn, 1000, {wanted: true, manner: 'draw', mayEnter: false, dotFirst: true, dotStands: true});
    expect(waiting.waits).toBe(true);
    expect(lookAt(waiting, 1000)).toMatchObject({dot: 1, grow: 1, line: 0, number: 0});
    const letIn = step(waiting, 1100, {wanted: true, manner: 'draw', mayEnter: true, dotFirst: true, dotStands: true});
    expect(letIn).toMatchObject({phase: 'drawing', since: 1100 - timings.dot});
  });
  it('changes nothing for a label no press opened', () => {
    expect(step(unborn, 1000, {wanted: true, manner: 'draw', mayEnter: true}).since).toBe(1000);
    expect(step(unborn, 1000, {wanted: true, manner: 'draw', mayEnter: true, dotStands: false}).since).toBe(1000);
  });
  it('fades in as it always does for a visitor who asked for less motion: the answer\'s own dot stands meanwhile', () => {
    expect(step(unborn, 1000, {wanted: true, manner: 'reduced', mayEnter: true, dotStands: true})).toMatchObject({phase: 'drawing', since: 1000, manner: 'reduced'});
  });
});

describe('the step by which labels follow one another', () => {
  it('is row 1\'s rowStagger, read from config and no number of this module', () => {
    expect(stepMs).toBe(row(1).ms.rowStagger);
    expect(stepMs).toBeGreaterThan(0);
    // Small beside a label's own arrival: the eye is led, the labels are not made to wait.
    expect(stepMs).toBeLessThan(timings.dot);
  });
});
