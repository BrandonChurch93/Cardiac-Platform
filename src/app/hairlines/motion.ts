// How a hairline label arrives and leaves, as pure functions of time. Every
// duration and curve is read from config (`motion.interactions`, `motion.tokens`,
// `motion.reduced`); nothing here is a number of this module's own.
//
// Row 16, Hairline label: "A dot pulses on the tissue, a thin line draws from it,
// the number counts up and its unit fades in. Leaving, the label fades and the
// line draws back." The three arriving parts play one after another (the row's
// frames are "the dot", "half a line", "the label"), each for its own ms, on the
// row's `in` token. Leaving takes `ms.out` in all, on the row's `out` token.
// Row 23, View switch: "the labels swap", over `ms.interface` on the row's token.
// Rows 1 and 2: a panel's line to its source "draws last" and "draws back last".
// Reduced motion: every one of these becomes a fade of `motion.reduced.fadeMs`.

import {config} from '../routes';

type Row = {n: number, ms: Record<string, number | undefined>, tokens: Record<string, string | undefined>};
const row = (n: number) => config.motion.interactions.find(i => i.n === n) as unknown as Row;
const curve = (name: string) => (config.motion.tokens as unknown as Record<string, {type: string, values?: number[]}>)[name].values as [number, number, number, number];

/** A cubic-bezier easing as CSS defines it: x is time, y is progress. */
export function bezier([x1, y1, x2, y2]: readonly [number, number, number, number]): (t: number) => number {
  const at = (a: number, b: number, s: number) => ((1 - 3 * b + 3 * a) * s + (3 * b - 6 * a)) * s * s + 3 * a * s;
  const slope = (a: number, b: number, s: number) => 3 * (1 - 3 * b + 3 * a) * s * s + 2 * (3 * b - 6 * a) * s + 3 * a;
  return t => {
    if (!(t > 0)) return 0;
    if (t >= 1) return 1;
    let lo = 0, hi = 1, s = t;
    for (let i = 0; i < 8; i++) {
      const x = at(x1, x2, s) - t, d = slope(x1, x2, s);
      if (Math.abs(x) < 1e-7) break;
      if (x > 0) hi = s; else lo = s;
      const next = d > 1e-6 ? s - x / d : NaN;
      s = next > lo && next < hi ? next : (lo + hi) / 2;
    }
    for (let i = 0; i < 40 && hi - lo > 1e-7; i++) {
      if (at(x1, x2, s) > t) hi = s; else lo = s;
      s = (lo + hi) / 2;
    }
    return at(y1, y2, s);
  };
}

const label = row(16), panelOpen = row(1), panelClose = row(2), viewSwitch = row(23), pin = row(17);

/** The durations in milliseconds, each named for the config value it is. */
export const timings = {
  dwell: label.ms.dwell!, dot: label.ms.dot!, line: label.ms.line!, number: label.ms.number!, out: label.ms.out!,
  swap: viewSwitch.ms.interface!, panelOpen: panelOpen.ms.open!, panelClose: panelClose.ms.close!, fade: config.motion.reduced.fadeMs, unpin: pin.ms.unpin!,
} as const;

/**
 * The step by which labels that begin to be drawn out together follow one another: row 1's `rowStagger`, the kit's one
 * figure for things that come in one after another (ruling of the lead, 6 December 2026; the kit names none for labels).
 */
export const stepMs = panelOpen.ms.rowStagger!;

const easeIn = bezier(curve(label.tokens.in!)), easeOut = bezier(curve(label.tokens.out!));
const easeSwap = bezier(curve(viewSwitch.tokens.change!));
const easeSourceIn = bezier(curve(panelOpen.tokens.fade!)), easeSourceOut = bezier(curve(panelClose.tokens.move!));

/** How a label is drawn at one moment. Every value runs from 0 (absent) to 1 (whole). */
export type Look = {
  /** The dot: how strong it is, and how large. */
  dot: number, grow: number,
  /** The line: how much of it is drawn, from the dot, and how strong it is. */
  line: number, stroke: number,
  /** How far the number has counted, and the strength of the number and of the unit after it. */
  count: number, number: number, unit: number,
};
export const absent: Look = {dot: 0, grow: 1, line: 0, stroke: 1, count: 1, number: 0, unit: 0};
export const whole: Look = {dot: 1, grow: 1, line: 1, stroke: 1, count: 1, number: 1, unit: 1};
const faded = (look: Look, by: number, keepDot = false): Look =>
  ({...look, dot: keepDot ? look.dot : look.dot * by, stroke: look.stroke * by, number: look.number * by, unit: look.unit * by});

/**
 * `draw`: row 16, the full arrival and departure. `swap`: row 23, labels changing with the view. `source`: rows 1 and 2,
 * a panel's line to its source. `reduced`: a fade for a visitor who asked for less motion. `instant`: no motion at all
 * (a change made by key, or a frame held still for study). `unpin`: row 17, a selected label let go to keep within the
 * limit of lines; it comes as `draw` does and leaves the same way in the unpin time.
 */
export type Manner = 'draw' | 'swap' | 'source' | 'reduced' | 'instant' | 'unpin';

/** How long an arrival takes in a manner. */
export function arrivalMs(manner: Manner): number {
  switch (manner) {
    case 'draw': case 'unpin': return timings.dot + timings.line + timings.number;
    case 'swap': return timings.swap;
    // The panel grows for its open time first; the line then draws for as long as a label's line does.
    case 'source': return timings.panelOpen + timings.line;
    case 'reduced': return timings.fade;
    case 'instant': return 0;
  }
}
/** How long a departure takes in a manner. */
export function departureMs(manner: Manner): number {
  switch (manner) {
    case 'draw': return timings.out;
    case 'unpin': return timings.unpin;
    case 'swap': return timings.swap;
    case 'source': return timings.panelClose;
    case 'reduced': return timings.fade;
    case 'instant': return 0;
  }
}

const share = (ms: number, start: number, length: number) => length > 0 ? Math.min(1, Math.max(0, (ms - start) / length)) : ms >= start ? 1 : 0;

/** The look `ms` after an arrival began. */
export function arriving(ms: number, manner: Manner): Look {
  if (!(ms < arrivalMs(manner))) return whole;
  switch (manner) {
    case 'draw': case 'unpin': {
      const dot = easeIn(share(ms, 0, timings.dot)), count = easeIn(share(ms, timings.dot + timings.line, timings.number));
      return {dot, grow: dot, line: easeIn(share(ms, timings.dot, timings.line)), stroke: 1, count, number: ms >= timings.dot + timings.line ? 1 : 0, unit: count};
    }
    case 'source': {
      const drawn = easeSourceIn(share(ms, timings.panelOpen, timings.line));
      return {...whole, dot: drawn, grow: drawn, line: drawn};
    }
    case 'swap': return faded(whole, easeSwap(share(ms, 0, timings.swap)));
    case 'reduced': return faded(whole, easeIn(share(ms, 0, timings.fade)));
    case 'instant': return whole;
  }
}

/**
 * The look `ms` after a departure began from the look `from`. With `keepDot` the dot stays where it is: the label is
 * only finding a new path. Drawn manners take the line back to the dot; fades move nothing.
 */
export function departing(ms: number, manner: Manner, from: Look = whole, keepDot = false): Look {
  const length = departureMs(manner);
  const left = ms < length ? 1 - (manner === 'swap' ? easeSwap : manner === 'source' ? easeSourceOut : easeOut)(share(ms, 0, length)) : 0;
  const out = faded(from, left, keepDot);
  return manner === 'draw' || manner === 'unpin' || manner === 'source' ? {...out, stroke: from.stroke, line: from.line * left} : left > 0 ? out : {...out, line: 0};
}

/** How long the dot's own part of an arrival takes: the dot's time where the label is drawn out, the whole fade where it fades. */
export const dotMs = (manner: Manner) => manner === 'draw' || manner === 'unpin' ? timings.dot : arrivalMs(manner);

/** Whether nothing of a label is left to paint. */
export const gone = (look: Look) => look.dot <= 0 && (look.line <= 0 || look.stroke <= 0) && look.number <= 0 && look.unit <= 0;

// The life of one label, stepped by the frame clock. A pure state machine: the
// same wishes at the same times give the same states.

export type Phase = 'out' | 'drawing' | 'held' | 'returning';
export type Life = {
  phase: Phase,
  /** When the phase began, on the frame clock, in ms. */
  since: number,
  /** The manner of the motion in progress. */
  manner: Manner,
  /** The look a departure began from. */
  from: Look,
  /** Whether the dot stays through a departure. */
  keepDot: boolean,
  /** An arrival that has only its dot so far: the spot was pressed while another label was leaving, and its line waits. */
  waits?: true,
};
export const unborn: Life = {phase: 'out', since: 0, manner: 'instant', from: absent, keepDot: false};

/** The look of a life at a time. */
export function lookAt(life: Life, now: number): Look {
  switch (life.phase) {
    case 'out': return life.keepDot ? {...absent, dot: life.from.dot} : absent;
    case 'held': return whole;
    case 'drawing': {
      // Only the dot of a pressed spot whose line waits: it comes as far as a dot does and stays.
      if (life.waits) { const dot = arriving(Math.min(now - life.since, dotMs(life.manner)), life.manner); return {...absent, dot: dot.dot, grow: dot.grow}; }
      const look = arriving(now - life.since, life.manner);
      // A label that kept its dot while it found a new path draws from a whole dot.
      return life.keepDot ? {...look, dot: Math.max(look.dot, life.from.dot), grow: 1} : look;
    }
    case 'returning': return departing(now - life.since, life.manner, life.from, life.keepDot);
  }
}

/**
 * One step of a label's life. `wanted`: the label should be showing. `mayEnter`: an arrival may begin now (the layer
 * holds arrivals back while any label is still drawing back, so an old line and a new one are never on screen together).
 * `keepDot`: a departure that begins now leaves the dot, because the label will come back on a new path.
 * `dotFirst`: the spot was pressed. Its dot begins on this frame even while arrivals are held back, so the press is
 * answered at once; its line and number wait, and begin on the frame arrivals are let in.
 * `dotStands`: the press itself has already put the dot there whole (press.ts). Where a label is drawn out, its arrival
 * then begins with the dot's time spent: the line draws from the first picture. Where it fades, nothing changes here.
 */
export function step(life: Life, now: number, wish: {wanted: boolean, manner: Manner, mayEnter?: boolean, keepDot?: boolean, dotFirst?: boolean, dotStands?: boolean}): Life {
  const {wanted, manner} = wish;
  switch (life.phase) {
    case 'out': {
      const since = wish.dotStands && (manner === 'draw' || manner === 'unpin') ? now - dotMs(manner) : now;
      if (wanted && wish.mayEnter !== false) return manner === 'instant' ? {...life, phase: 'held', since: now, manner, keepDot: false} : {...life, phase: 'drawing', since, manner};
      if (wanted && wish.dotFirst && !life.keepDot) return {...life, phase: 'drawing', since, manner, waits: true};
      return wanted || !life.keepDot ? life : {...unborn, since: now};
    }
    case 'drawing':
      if (!wanted) return leave(life, now, manner, wish.keepDot);
      if (life.waits) {
        if (wish.mayEnter === false) return life;
        // Let in. Where a label is drawn out, the dot's time is spent as far as it has run and the line follows it. Where
        // it fades, the rest fades in from now beside the dot as it stands.
        const {waits: _, ...rest} = life, drawnOut = life.manner === 'draw' || life.manner === 'unpin';
        life = drawnOut ? {...rest, since: now - Math.min(now - life.since, dotMs(life.manner))} : {...rest, since: now, keepDot: true, from: {...absent, dot: lookAt(life, now).dot}};
      }
      return now - life.since >= arrivalMs(life.manner) ? {...life, phase: 'held', since: now, keepDot: false, from: absent} : life;
    case 'held':
      return wanted ? life : leave(life, now, manner, wish.keepDot);
    case 'returning':
      if (now - life.since >= departureMs(life.manner)) return step({...life, phase: 'out', since: now, from: lookAt(life, now)}, now, wish);
      return life;
  }
}

function leave(life: Life, now: number, manner: Manner, keepDot = false): Life {
  const from = lookAt(life, now);
  return manner === 'instant' ? {...unborn, since: now, keepDot, from: keepDot ? from : absent} : {phase: 'returning', since: now, manner, from, keepDot};
}
