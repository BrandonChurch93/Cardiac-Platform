// The turn of the heart under a hand, judged with what the page states of the grab.
//
// The scene turns the heart by the hand's pixels over a radius it finds once, as the hand takes hold (src/core/heart-drag.ts),
// and the page states that radius: the readout's `grab` gives `radiusPx`, `by` and `count` for the last taking of hold
// (src/core/README.md, "WHAT THE PAGE SAYS OF IT"). "A reading takes the radius from there and does not work it back from
// the turn it is judging; it reads `count` before and after its own gesture to know the grab is its own."
//
// This module is that reading, as pure functions: numbers in, a reading out. It holds no page, no clock and no rule of the
// scene: the radians a pixel are handed in (the scene's own `eyeTurnPerPx` of the stated radius), and so is the slop (the
// scene's own PRESS_SLOP_PX or PRESS_SLOP_TOUCH_PX). The smokes that make the gestures load it through the build tool.
//
// The lead's rulings (5 December 2026): a finger's turn is judged with its slop taken off, as a mouse's is; a flick is
// judged by `count` alone (it coasts, and the coast is not this module's); the longest drag goes across to one pixel inside
// the box of `[data-layout-role="stage"]`; the lag from the hand to the picture is printed and judges nothing.

/** THE ALLOWANCE: how far the turn may stand from the rule's, in CSS px of the hand. PROVISIONAL (the lead); it is not widened here. */
export const allowancePx = 0.5;
/** How far inside the stage's box the longest drag ends, in CSS px (the lead). */
export const insetPx = 1;
/** Where the scene may have read the radius from: the readout's closed list (src/core/scene-readout.ts, ReadoutGrab). */
export const grabSources = ['tissue', 'envelope', 'envelope-kept', 'outline', 'canvas'] as const;
export type GrabSource = typeof grabSources[number];

export type OwnGrab = {own: true, radiusPx: number, by: GrabSource, count: number} | {own: false, why: string};

/** Whether the grab the page states after a gesture is that gesture's own: `before` and `after` are the readout's `grab` read before and after it. */
export function ownGrab(before: unknown, after: unknown): OwnGrab {
  const was = countOf(before), is = countOf(after);
  if (before !== null && was === null) return {own: false, why: 'the grab read before the gesture states no count: ' + JSON.stringify(before)};
  if (after === null) return {own: false, why: 'the page states no grab after the gesture: no hand took hold'};
  if (is === null) return {own: false, why: 'the grab read after the gesture states no count that is a whole number from 1: ' + JSON.stringify(after)};
  if (is !== (was ?? 0) + 1) return {own: false, why: 'the count is ' + (was ?? 0) + ' before and ' + is + ' after: ' + (is === (was ?? 0) ? 'no hand took hold, and the radius stated is not this gesture\'s' : 'not one grab more, so the radius stated may not be this gesture\'s')};
  const {radiusPx, by} = after as {radiusPx?: unknown, by?: unknown};
  if (typeof radiusPx !== 'number' || !Number.isFinite(radiusPx) || !(radiusPx > 0)) return {own: false, why: 'the radiusPx stated is no length: ' + JSON.stringify(radiusPx ?? null)};
  if (!grabSources.includes(by as GrabSource)) return {own: false, why: 'the source stated is not one of the five: ' + JSON.stringify(by ?? null)};
  return {own: true, radiusPx, by: by as GrabSource, count: is};
}
/** The count a stated grab carries: a whole number from 1. Null where there is none. */
function countOf(grab: unknown): number | null {
  const count = grab && typeof grab === 'object' ? (grab as {count?: unknown}).count : null;
  return typeof count === 'number' && Number.isInteger(count) && count >= 1 ? count : null;
}

/** The pixels of a travel across that turn the heart: what lies past the slop, signed with the hand; none under it (src/core/spot-press.ts). */
export function countedPx(acrossPx: number, slopPx: number): number {
  return Math.abs(acrossPx) < slopPx ? 0 : acrossPx - Math.sign(acrossPx) * slopPx;
}
/** An angle in degrees the short way round: from -180 to 180. */
const short = (deg: number) => ((deg + 180) % 360 + 360) % 360 - 180;

export type TurnRead = {judged: true, within: boolean, countedPx: number, wantDeg: number, gotDeg: number, offPx: number} | {judged: false, why: string};

/**
 * The turn against the rule's. `acrossPx`: the hand's travel across, signed. `eyeRadPerPx`: the scene's `eyeTurnPerPx` of
 * the radius the page states. The azimuths are the readout's `camera.azimuth`, in degrees, before the hand came down and
 * with the hand at its end. `offPx`: how far the turn stands from the rule's, in px of the hand; the two are compared the
 * short way round the angle, since the readout's azimuth comes back within one turn.
 */
export function judgeTurn(q: {acrossPx: number, slopPx: number, eyeRadPerPx: number, azimuthBeforeDeg: number | null, azimuthAfterDeg: number | null}): TurnRead {
  const number = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  if (!number(q.azimuthBeforeDeg) || !number(q.azimuthAfterDeg)) return {judged: false, why: 'the page states no azimuth: ' + JSON.stringify([q.azimuthBeforeDeg ?? null, q.azimuthAfterDeg ?? null])};
  if (!number(q.eyeRadPerPx) || q.eyeRadPerPx === 0) return {judged: false, why: 'the radians a pixel are none: ' + JSON.stringify(q.eyeRadPerPx ?? null)};
  if (!number(q.acrossPx) || !number(q.slopPx) || q.slopPx < 0) return {judged: false, why: 'the travel or the slop is no length: ' + JSON.stringify([q.acrossPx ?? null, q.slopPx ?? null])};
  const counted = countedPx(q.acrossPx, q.slopPx), wantDeg = counted === 0 ? 0 : counted * q.eyeRadPerPx * 180 / Math.PI, gotDeg = short(q.azimuthAfterDeg - q.azimuthBeforeDeg);
  const offPx = Math.abs(short(gotDeg - wantDeg)) * Math.PI / 180 / Math.abs(q.eyeRadPerPx);
  return {judged: true, within: offPx <= allowancePx, countedPx: counted, wantDeg, gotDeg, offPx};
}

export type GestureRead = {verdict: 'PASS' | 'FAIL', grab: OwnGrab, countedPx: number | null, wantDeg: number | null, gotDeg: number | null, offPx: number | null, why?: string};

/**
 * A gesture judged whole. `grabBefore`, `grabAfter`: the readout's `grab` before the hand came down and with the hand at
 * its end. `eyeTurnPerPx`: the scene's own function (src/core/heart-drag.ts), handed in and asked with the radius stated.
 * Where the grab is the gesture's own, the turn is judged with its radius. Where no hand took hold and the travel across
 * is under the slop, the rule has no turn and no grab (src/core/spot-press.ts), and there is no radius to count px with:
 * the heart must stand exactly where it stood. Anything else fails, and says why.
 */
export function judgeGesture(q: {acrossPx: number, slopPx: number, eyeTurnPerPx: (radiusPx: number) => number, grabBefore: unknown, grabAfter: unknown, azimuthBeforeDeg: number | null, azimuthAfterDeg: number | null}): GestureRead {
  const grab = ownGrab(q.grabBefore, q.grabAfter), none = {countedPx: null, wantDeg: null, gotDeg: null, offPx: null};
  if (grab.own) {
    const read = judgeTurn({acrossPx: q.acrossPx, slopPx: q.slopPx, eyeRadPerPx: q.eyeTurnPerPx(grab.radiusPx), azimuthBeforeDeg: q.azimuthBeforeDeg, azimuthAfterDeg: q.azimuthAfterDeg});
    if (!read.judged) return {verdict: 'FAIL', grab, ...none, why: read.why};
    return {verdict: read.within ? 'PASS' : 'FAIL', grab, countedPx: read.countedPx, wantDeg: read.wantDeg, gotDeg: read.gotDeg, offPx: read.offPx,
      ...(read.within ? {} : {why: 'the turn stands ' + read.offPx + ' px of the hand from the rule\'s with the radius stated; the allowance is ' + allowancePx})};
  }
  const counted = Number.isFinite(q.acrossPx) && Number.isFinite(q.slopPx) ? countedPx(q.acrossPx, q.slopPx) : null;
  if (counted !== 0 || countOf(q.grabAfter) !== countOf(q.grabBefore)) return {verdict: 'FAIL', grab, ...none, countedPx: counted, why: grab.why};
  const number = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  if (!number(q.azimuthBeforeDeg) || !number(q.azimuthAfterDeg)) return {verdict: 'FAIL', grab, ...none, countedPx: 0, why: 'the page states no azimuth: ' + JSON.stringify([q.azimuthBeforeDeg ?? null, q.azimuthAfterDeg ?? null])};
  const gotDeg = short(q.azimuthAfterDeg - q.azimuthBeforeDeg);
  return gotDeg === 0 ? {verdict: 'PASS', grab, countedPx: 0, wantDeg: 0, gotDeg: 0, offPx: null}
    : {verdict: 'FAIL', grab, countedPx: 0, wantDeg: 0, gotDeg, offPx: null, why: 'the heart turned ' + gotDeg + ' degrees under the slop, with no grab stated'};
}

/** A flick, judged by the count alone (it coasts): whether the page states one grab more after it. */
export function judgeCount(grabBefore: unknown, grabAfter: unknown): {verdict: 'PASS' | 'FAIL', grab: OwnGrab, why?: string} {
  const grab = ownGrab(grabBefore, grabAfter);
  return grab.own ? {verdict: 'PASS', grab} : {verdict: 'FAIL', grab, why: grab.why};
}

/** The longest travel across from `fromX` inside a box whose sides are at `box[0]` and `box[1]`: to the farther side, `insetPx` inside it; signed. Null where the hand does not begin inside the box. */
export function longestAcross(fromX: number, box: readonly [number, number]): number | null {
  const [left, right] = box;
  if (!(right > left) || !(fromX >= left && fromX <= right)) return null;
  const toRight = right - insetPx - fromX, toLeft = left + insetPx - fromX;
  return toRight >= -toLeft ? toRight : toLeft;
}

/**
 * The lag, printed and not judged: ms from the hand's last move (`moveMs`, on the page's clock) to the first picture at or
 * after it whose azimuth is within the allowance of the turn's end. Null where no such picture came.
 */
export function lagMs(pictures: readonly {ms: number, azimuthDeg: number | null}[], moveMs: number, endDeg: number, eyeRadPerPx: number): number | null {
  const first = pictures.find(p => p.ms >= moveMs && p.azimuthDeg !== null && Math.abs(short(p.azimuthDeg - endDeg)) * Math.PI / 180 <= allowancePx * Math.abs(eyeRadPerPx));
  return first ? first.ms - moveMs : null;
}
