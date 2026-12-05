// The first answer to a press on a spot, as pure functions of time.
//
// A spot is a control (ruling of the lead), so at the down it answers with row 6, "Press": "The control shrinks a touch
// and darkens, then springs back on release." Tonight the body that answers is the dot, with no ring and no darkening:
// under full motion the dot stands at full strength in the first picture after the down, with no fade in, and the down
// time carries the scale alone. "A press opens nothing": the label still opens at the release, and only when the press
// ended "lifted". Where no label can stand after the lift, or the press ended any other way, the dot springs back and
// leaves, with no selection.
// For a visitor who asked for less motion there is no shrink and no spring: the dot comes by the reduced fade, begun at
// the down, and leaves by the same fade.
//
// The scene reports the press and its end (`priorbeat:press`, `priorbeat:press-end`, core/drawn-time.ts). The layer
// (index.tsx) keeps one `Answer` for a spot and asks this module how its dot looks in each picture.
//
// ROW 6 IS READ HERE AND NOWHERE ELSE in the hairline layer. A new key in the row's `values` (a darkening, say) is
// already in `pressRow.values`: give it a line in `pressedBy` and it is drawn.

import type {PressEndWhy} from '../../core/drawn-time';
import {config} from '../routes';
import {absent, arriving, bezier, departing, timings} from './motion';

type Spring = {mass: number, stiffness: number, damping: number};
type Token = {type: string, values?: number[]} & Partial<Spring>;
const tokens = config.motion.tokens as unknown as Record<string, Token>;
const row = config.motion.interactions.find(i => i.n === 6)! as unknown as {ms: {down: number, release: number}, values: {scale: number} & Record<string, number>, tokens: {down: string, release: string}};

/** Row 6 by name: the time of the down, the time of the release, their two curves, and every value the row gives. */
export const pressRow = {downMs: row.ms.down, releaseMs: row.ms.release, down: row.tokens.down, release: row.tokens.release, values: row.values} as const;

const easeDown = bezier(tokens[pressRow.down].values as [number, number, number, number]);

/**
 * A spring's path from 0 to 1 over a share of its time, 0 to 1. The spring counts as settled when a thousandth of the
 * change is left, and its path up to that moment is laid over the row's time, as the product's other springs are
 * (phoneMotion.ts, `springPath`); the same arithmetic, so the two agree.
 */
function springOf({mass, stiffness, damping}: Spring): (share: number) => number {
  const settledWithin = 1 / 1000;
  const w0 = Math.sqrt(stiffness / mass), zeta = damping / (2 * Math.sqrt(stiffness * mass));
  const at = (t: number) => {
    if (zeta < 1) { const wd = w0 * Math.sqrt(1 - zeta * zeta); return 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + zeta * w0 / wd * Math.sin(wd * t)); }
    if (zeta === 1) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
    const root = Math.sqrt(zeta * zeta - 1), a = w0 * (zeta - root), b = w0 * (zeta + root);
    return 1 - (b * Math.exp(-a * t) - a * Math.exp(-b * t)) / (b - a);
  };
  const rate = zeta < 1 ? zeta * w0 : w0 * (zeta - Math.sqrt(Math.max(0, zeta * zeta - 1)));
  const scale = zeta < 1 ? 1 / Math.sqrt(1 - zeta * zeta) : zeta === 1 ? 1 : (zeta + Math.sqrt(zeta * zeta - 1)) / (2 * Math.sqrt(zeta * zeta - 1));
  const end = Math.log(scale / settledWithin) / rate;
  return share => !(share > 0) ? 0 : share >= 1 ? 1 : at(end * share);
}
/** The release's own curve, from 0 (as pressed) to 1 (as before the press), over a share of the release time. */
export const springBack = springOf(tokens[pressRow.release] as Spring);

/** How the answer's dot is drawn in one picture: its strength, and its size against a dot at rest. */
export type DotLook = {dot: number, grow: number};

/** The dot `pressed` of the way into a press, 0 (untouched) to 1 (fully pressed). Every value of row 6 that is drawn has its line here. */
const pressedBy = (pressed: number): DotLook => ({dot: 1, grow: 1 + (pressRow.values.scale - 1) * pressed});

/** One press on one spot, from the scene's report of the down to the last picture of its answer. Times are on the page's clock, in ms. */
export type Answer = {
  /** The spot: the label's id. */
  id: string, pointerId: number,
  downAt: number, endAt: number | null, why: PressEndWhy | null,
  /** The visitor asked for less motion when the press came down. */
  calm: boolean,
};

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
type Reported = {pointerId?: unknown, spot?: unknown, pageMs?: unknown, why?: unknown};

/** The answer a reported press begins; null when the detail is not a press. */
export function began(detail: unknown, calm: boolean): Answer | null {
  const d = detail as Reported | null;
  if (!d || typeof d !== 'object' || typeof d.spot !== 'string' || !d.spot || !finite(d.pointerId) || !finite(d.pageMs)) return null;
  return {id: d.spot, pointerId: d.pointerId, downAt: d.pageMs, endAt: null, why: null, calm};
}

/** The answer after a reported end. Only its own pointer's end ends it, and only once. */
export function ended(answer: Answer, detail: unknown): Answer {
  const d = detail as Reported | null;
  if (!d || typeof d !== 'object' || answer.endAt !== null || d.pointerId !== answer.pointerId || !finite(d.pageMs)) return answer;
  if (d.why !== 'lifted' && d.why !== 'turned' && d.why !== 'left' && d.why !== 'cancelled') return answer;
  return {...answer, endAt: Math.max(d.pageMs, answer.downAt), why: d.why};
}

/**
 * The answer as a picture of time `now` finds it. A picture drawn after the down cannot be earlier than the down, nor
 * one drawn after the end earlier than the end; if its time reads earlier, the down or the end counts from that picture.
 */
export function seenAt(answer: Answer, now: number): Answer {
  const downAt = Math.min(answer.downAt, now), endAt = answer.endAt === null ? null : Math.min(answer.endAt, now);
  return downAt === answer.downAt && endAt === answer.endAt ? answer : {...answer, downAt, endAt};
}

/** The dot as the press holds it, `ms` after the down. */
function down(answer: Answer, ms: number): DotLook {
  if (answer.calm) return {dot: arriving(ms, 'reduced').dot, grow: 1};
  return pressedBy(pressRow.downMs > 0 ? easeDown(Math.min(1, Math.max(0, ms / pressRow.downMs))) : 1);
}

/**
 * The answer's dot at `now`; null when the answer is over and the layer forgets it.
 * `label.opens`: the spot is selected and its label has a place. `label.own`: how strong the label's own dot is drawn.
 */
export function answerLook(answer: Answer, now: number, label: {opens: boolean, own: number}): DotLook | null {
  if (answer.endAt === null) return down(answer, now - answer.downAt);
  const from = down(answer, answer.endAt - answer.downAt), since = now - answer.endAt;
  if (answer.calm) {
    // No spring. Opening, the dot goes on coming until the label has a whole dot of its own; else it leaves by the same fade.
    if (label.opens) { const coming = down(answer, now - answer.downAt); return coming.dot >= 1 && label.own >= 1 ? null : coming; }
    return since < timings.fade ? {dot: departing(since, 'reduced', {...absent, dot: from.dot}).dot, grow: 1} : null;
  }
  if (since < pressRow.releaseMs) return {dot: 1, grow: from.grow + (1 - from.grow) * springBack(since / pressRow.releaseMs)};
  // Sprung back. The label takes the dot from here; where none opens the dot leaves as a label's dot does (row 16, `out`).
  if (label.opens) return label.own >= 1 ? null : {dot: 1, grow: 1};
  const leaving = since - pressRow.releaseMs;
  return leaving < timings.out ? {dot: departing(leaving, 'draw', {...absent, dot: 1}).dot, grow: 1} : null;
}

/**
 * Whether the press has put a whole dot where a label that opens in this picture would draw its own, so that the label
 * may begin with the dot's time spent. `opening`: the spot is selected. Asked of the dot as it will be drawn in this
 * picture: where the label opens the dot stands on after the spring, however late the picture comes; where none opens
 * it is leaving by then, and is not whole.
 */
export function standsWhole(answer: Answer, now: number, opening: boolean): boolean {
  return answerLook(answer, now, {opens: opening, own: 0})?.dot === 1;
}

/** Whether the answer will look the same in the next picture: the finger rests and the down has run. From the end it moves until it is over. */
export function still(answer: Answer, now: number): boolean {
  return answer.endAt === null && now - answer.downAt >= (answer.calm ? timings.fade : pressRow.downMs);
}

/** The dot a visitor sees where a label's own dot and the answer's are the same dot: the stronger of the two, at the answer's scale. */
export function mixed(own: DotLook | null, answer: DotLook): DotLook {
  if (!own || answer.dot >= own.dot) return {dot: answer.dot, grow: answer.grow};
  return {dot: own.dot, grow: own.grow * answer.grow};
}

/**
 * Whether a click on a spot selects. `made` is the click's own count (`UIEvent.detail`): 0 for a click no pointer made,
 * which is Enter or Space on a focused spot, and that selects. A pointer's click selects only when the last press that
 * ended was on this spot and ended "lifted": after a press that ended any other way the browser may still send a click,
 * and it opens nothing.
 */
export function selects(made: number, last: {id: string, why: PressEndWhy} | null, id: string): boolean {
  return made === 0 || (!!last && last.id === id && last.why === 'lifted');
}
