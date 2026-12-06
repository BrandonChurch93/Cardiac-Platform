import {describe, expect, it} from 'vitest';
import {eyeTurnPerPx} from '../../core/heart-drag';
import {PRESS_SLOP_PX, PRESS_SLOP_TOUCH_PX} from '../../core/spot-press';
import {allowancePx, countedPx, grabSources, insetPx, judgeCount, judgeGesture, judgeTurn, lagMs, longestAcross, ownGrab} from './turn-reading';

const deg = (rad: number) => rad * 180 / Math.PI;
/** The azimuth the scene's own rule leaves after a drag from a spot: the travel past the slop, by the eye's radians a pixel. */
const after = (before: number, acrossPx: number, slopPx: number, radiusPx: number) => before + deg((acrossPx - Math.sign(acrossPx) * slopPx) * eyeTurnPerPx(radiusPx));

describe('the grab the page states: is it this gesture\'s own', () => {
  it('is the gesture\'s own where the count rose by one, from no grab or from an earlier one', () => {
    expect(ownGrab(null, {radiusPx: 244.5, by: 'envelope', count: 1})).toEqual({own: true, radiusPx: 244.5, by: 'envelope', count: 1});
    expect(ownGrab({radiusPx: 100, by: 'tissue', count: 4}, {radiusPx: 244.5, by: 'tissue', count: 5})).toEqual({own: true, radiusPx: 244.5, by: 'tissue', count: 5});
  });
  it('is not where the count stands as it was: no hand took hold, and the radius is an earlier gesture\'s', () => {
    const same = ownGrab({radiusPx: 100, by: 'tissue', count: 4}, {radiusPx: 100, by: 'tissue', count: 4});
    expect(same.own).toBe(false);
    expect(same).toMatchObject({why: expect.stringContaining('4 before and 4 after')});
    expect(ownGrab(null, null)).toMatchObject({own: false, why: expect.stringContaining('no grab')});
  });
  it('is not where the count rose by more than one: another hand took hold between', () => {
    expect(ownGrab({radiusPx: 100, by: 'tissue', count: 4}, {radiusPx: 90, by: 'tissue', count: 6})).toMatchObject({own: false, why: expect.stringContaining('4 before and 6 after')});
  });
  it('is not where the page states a radius that is no length, or a source outside the closed list', () => {
    for (const radiusPx of [0, -3, NaN, Infinity, '244' as unknown as number]) expect(ownGrab(null, {radiusPx, by: 'tissue', count: 1})).toMatchObject({own: false, why: expect.stringContaining('radiusPx')});
    expect(ownGrab(null, {radiusPx: 244, by: 'guess', count: 1})).toMatchObject({own: false, why: expect.stringContaining('"guess"')});
    expect(ownGrab(null, {radiusPx: 244, by: 'tissue', count: 1.5})).toMatchObject({own: false, why: expect.stringContaining('count')});
    expect(ownGrab(null, 'a grab')).toMatchObject({own: false});
  });
  it('knows the five sources the scene\'s readout lists, and no other', () => {
    expect([...grabSources]).toEqual(['tissue', 'envelope', 'envelope-kept', 'outline', 'canvas']);
  });
});

describe('the pixels that count: the travel across past the slop', () => {
  it('takes the slop off in the travel\'s own direction, and counts nothing under it', () => {
    expect(countedPx(80, PRESS_SLOP_PX)).toBe(80 - PRESS_SLOP_PX);
    expect(countedPx(-80, PRESS_SLOP_TOUCH_PX)).toBe(-(80 - PRESS_SLOP_TOUCH_PX));
    expect(countedPx(PRESS_SLOP_PX, PRESS_SLOP_PX)).toBe(0);
    expect(countedPx(PRESS_SLOP_PX - 1, PRESS_SLOP_PX)).toBe(0);
    expect(countedPx(-(PRESS_SLOP_TOUCH_PX - 2), PRESS_SLOP_TOUCH_PX)).toBe(0);
    expect(countedPx(0, PRESS_SLOP_PX)).toBe(0);
  });
});

describe('the turn, judged with the radius the page states', () => {
  const radius = 244.5, perPx = eyeTurnPerPx(radius);
  it('is within the allowance for the turn the scene\'s own rule gives, with a mouse and with a finger, either way', () => {
    for (const [across, slop] of [[80, PRESS_SLOP_PX], [60, PRESS_SLOP_TOUCH_PX], [-60, PRESS_SLOP_TOUCH_PX], [30, PRESS_SLOP_PX]] as const) {
      const read = judgeTurn({acrossPx: across, slopPx: slop, eyeRadPerPx: perPx, azimuthBeforeDeg: 12.5, azimuthAfterDeg: after(12.5, across, slop, radius)});
      expect(read).toMatchObject({judged: true, within: true, countedPx: countedPx(across, slop)});
      if (read.judged) expect(read.offPx).toBeLessThan(1e-9);
    }
  });
  it('fails a turn that is the whole travel with no slop taken off: the heart jumped by the slop', () => {
    const read = judgeTurn({acrossPx: 60, slopPx: PRESS_SLOP_TOUCH_PX, eyeRadPerPx: perPx, azimuthBeforeDeg: 0, azimuthAfterDeg: deg(60 * perPx)});
    expect(read).toMatchObject({judged: true, within: false});
    if (read.judged) expect(read.offPx).toBeCloseTo(PRESS_SLOP_TOUCH_PX, 9);
  });
  it('holds the allowance as it is ruled: half a pixel of the hand, at it and not past it', () => {
    expect(allowancePx).toBe(0.5);
    const off = (px: number) => judgeTurn({acrossPx: 80, slopPx: PRESS_SLOP_PX, eyeRadPerPx: perPx, azimuthBeforeDeg: 0, azimuthAfterDeg: deg((80 - PRESS_SLOP_PX + px) * perPx)});
    expect(off(0.49)).toMatchObject({judged: true, within: true});
    expect(off(0.51)).toMatchObject({judged: true, within: false});
    expect(off(-0.51)).toMatchObject({judged: true, within: false});
  });
  it('fails a turn made with another radius than the one the page states', () => {
    const read = judgeTurn({acrossPx: 80, slopPx: PRESS_SLOP_PX, eyeRadPerPx: perPx, azimuthBeforeDeg: 0, azimuthAfterDeg: after(0, 80, PRESS_SLOP_PX, 200)});
    expect(read).toMatchObject({judged: true, within: false});
  });
  it('fails a heart that turned against the hand', () => {
    const read = judgeTurn({acrossPx: 80, slopPx: PRESS_SLOP_PX, eyeRadPerPx: perPx, azimuthBeforeDeg: 0, azimuthAfterDeg: -after(0, 80, PRESS_SLOP_PX, radius)});
    expect(read).toMatchObject({judged: true, within: false});
  });
  it('wants no turn at all under the slop', () => {
    expect(judgeTurn({acrossPx: PRESS_SLOP_PX - 1, slopPx: PRESS_SLOP_PX, eyeRadPerPx: perPx, azimuthBeforeDeg: 7, azimuthAfterDeg: 7})).toMatchObject({judged: true, within: true, wantDeg: 0});
    expect(judgeTurn({acrossPx: PRESS_SLOP_PX - 1, slopPx: PRESS_SLOP_PX, eyeRadPerPx: perPx, azimuthBeforeDeg: 7, azimuthAfterDeg: 7.5})).toMatchObject({judged: true, within: false});
  });
  it('reads a long drag past half a turn the short way round the angle: the azimuth comes back between -180 and 180', () => {
    // 900 px at a radius of 244.5 px is more than half a turn of the eye.
    const whole = after(0, 900, PRESS_SLOP_PX, radius), read = judgeTurn({acrossPx: 900, slopPx: PRESS_SLOP_PX, eyeRadPerPx: perPx, azimuthBeforeDeg: 0, azimuthAfterDeg: ((whole + 540) % 360 + 360) % 360 - 180});
    expect(Math.abs(whole)).toBeGreaterThan(180);
    expect(read).toMatchObject({judged: true, within: true});
  });
  it('judges nothing where a number is missing, and says which', () => {
    expect(judgeTurn({acrossPx: 80, slopPx: PRESS_SLOP_PX, eyeRadPerPx: perPx, azimuthBeforeDeg: null, azimuthAfterDeg: 3})).toMatchObject({judged: false, why: expect.stringContaining('azimuth')});
    expect(judgeTurn({acrossPx: 80, slopPx: PRESS_SLOP_PX, eyeRadPerPx: 0, azimuthBeforeDeg: 0, azimuthAfterDeg: 3})).toMatchObject({judged: false, why: expect.stringContaining('radians')});
    expect(judgeTurn({acrossPx: 80, slopPx: NaN, eyeRadPerPx: perPx, azimuthBeforeDeg: 0, azimuthAfterDeg: 3})).toMatchObject({judged: false, why: expect.stringContaining('slop')});
  });
});

describe('the longest drag: across to one pixel inside the stage\'s box', () => {
  it('goes to the farther side, and stops one pixel inside it', () => {
    expect(insetPx).toBe(1);
    expect(longestAcross(300, [0, 1000])).toBe(1000 - 1 - 300);
    expect(longestAcross(700, [0, 1000])).toBe(-(700 - 1));
    expect(longestAcross(500, [100, 900])).toBe(399);
  });
  it('is nothing where the hand does not begin inside the box, or the box is none', () => {
    expect(longestAcross(1200, [0, 1000])).toBe(null);
    expect(longestAcross(500, [900, 100])).toBe(null);
    expect(longestAcross(NaN, [0, 1000])).toBe(null);
  });
});

describe('the lag: from the hand\'s last move to the first picture that holds its turn', () => {
  const perPx = eyeTurnPerPx(244.5), end = deg(74 * perPx);
  it('is the time to the first picture at or after the move whose azimuth is within the allowance of the turn\'s end', () => {
    const pictures = [{ms: 90, azimuthDeg: deg(40 * perPx)}, {ms: 110, azimuthDeg: deg(70 * perPx)}, {ms: 131.5, azimuthDeg: end}, {ms: 150, azimuthDeg: end}];
    expect(lagMs(pictures, 100, end, perPx)).toBe(31.5);
  });
  it('does not take a picture drawn before the move, though it reads the same', () => {
    expect(lagMs([{ms: 90, azimuthDeg: end}, {ms: 140, azimuthDeg: end}], 100, end, perPx)).toBe(40);
  });
  it('is none where no picture after the move holds the turn', () => {
    expect(lagMs([{ms: 110, azimuthDeg: deg(70 * perPx)}, {ms: 120, azimuthDeg: null}], 100, end, perPx)).toBe(null);
    expect(lagMs([], 100, end, perPx)).toBe(null);
  });
});

describe('a gesture, judged whole: the grab that is its own, and the turn with that grab\'s radius', () => {
  const grab = {radiusPx: 125.6, by: 'tissue', count: 1};
  it('passes a finger\'s and a mouse\'s drag whose turn is the rule\'s with the radius the page states', () => {
    const finger = judgeGesture({acrossPx: 60, slopPx: PRESS_SLOP_TOUCH_PX, eyeTurnPerPx, grabBefore: null, grabAfter: grab, azimuthBeforeDeg: 0, azimuthAfterDeg: after(0, 60, PRESS_SLOP_TOUCH_PX, 125.6)});
    expect(finger).toMatchObject({verdict: 'PASS', grab: {own: true, radiusPx: 125.6, by: 'tissue', count: 1}, countedPx: 50});
    expect(judgeGesture({acrossPx: -30, slopPx: PRESS_SLOP_PX, eyeTurnPerPx, grabBefore: grab, grabAfter: {...grab, radiusPx: 200, count: 2}, azimuthBeforeDeg: 12, azimuthAfterDeg: after(12, -30, PRESS_SLOP_PX, 200)})).toMatchObject({verdict: 'PASS', countedPx: -24});
  });
  it('fails a turn that is not the rule\'s with that radius, and says by how many px of the hand', () => {
    const read = judgeGesture({acrossPx: 60, slopPx: PRESS_SLOP_TOUCH_PX, eyeTurnPerPx, grabBefore: null, grabAfter: grab, azimuthBeforeDeg: 0, azimuthAfterDeg: after(0, 60, 0, 125.6)});
    expect(read.verdict).toBe('FAIL');
    expect(read.offPx).toBeCloseTo(PRESS_SLOP_TOUCH_PX, 6);
  });
  it('fails a travel past the slop where the page states no grab of this gesture: the radius is not taken from an earlier one', () => {
    expect(judgeGesture({acrossPx: 60, slopPx: PRESS_SLOP_TOUCH_PX, eyeTurnPerPx, grabBefore: grab, grabAfter: grab, azimuthBeforeDeg: 0, azimuthAfterDeg: after(0, 60, PRESS_SLOP_TOUCH_PX, 125.6)})).toMatchObject({verdict: 'FAIL', grab: {own: false}, why: expect.stringContaining('1 before and 1 after')});
    expect(judgeGesture({acrossPx: 60, slopPx: PRESS_SLOP_TOUCH_PX, eyeTurnPerPx, grabBefore: null, grabAfter: null, azimuthBeforeDeg: 0, azimuthAfterDeg: 0})).toMatchObject({verdict: 'FAIL', why: expect.stringContaining('no grab')});
  });
  it('passes a travel under the slop where no hand took hold and the heart stands exactly where it stood', () => {
    expect(judgeGesture({acrossPx: 9, slopPx: PRESS_SLOP_TOUCH_PX, eyeTurnPerPx, grabBefore: null, grabAfter: null, azimuthBeforeDeg: 33.25, azimuthAfterDeg: 33.25})).toMatchObject({verdict: 'PASS', grab: {own: false}, countedPx: 0, gotDeg: 0});
    expect(judgeGesture({acrossPx: 0, slopPx: PRESS_SLOP_PX, eyeTurnPerPx, grabBefore: grab, grabAfter: grab, azimuthBeforeDeg: -8, azimuthAfterDeg: -8})).toMatchObject({verdict: 'PASS', countedPx: 0});
  });
  it('fails a heart that turned under the slop with no grab stated, by however little', () => {
    expect(judgeGesture({acrossPx: 9, slopPx: PRESS_SLOP_TOUCH_PX, eyeTurnPerPx, grabBefore: null, grabAfter: null, azimuthBeforeDeg: 33.25, azimuthAfterDeg: 33.2501})).toMatchObject({verdict: 'FAIL', why: expect.stringContaining('turned')});
    expect(judgeGesture({acrossPx: 9, slopPx: PRESS_SLOP_TOUCH_PX, eyeTurnPerPx, grabBefore: null, grabAfter: null, azimuthBeforeDeg: null, azimuthAfterDeg: 0})).toMatchObject({verdict: 'FAIL', why: expect.stringContaining('azimuth')});
  });
  it('judges a hand that took hold at the slop itself with its own radius: no turn is wanted', () => {
    expect(judgeGesture({acrossPx: PRESS_SLOP_PX, slopPx: PRESS_SLOP_PX, eyeTurnPerPx, grabBefore: null, grabAfter: grab, azimuthBeforeDeg: 5, azimuthAfterDeg: 5})).toMatchObject({verdict: 'PASS', grab: {own: true}, countedPx: 0, wantDeg: 0});
    expect(judgeGesture({acrossPx: PRESS_SLOP_PX, slopPx: PRESS_SLOP_PX, eyeTurnPerPx, grabBefore: null, grabAfter: grab, azimuthBeforeDeg: 5, azimuthAfterDeg: 5 + deg(PRESS_SLOP_PX * eyeTurnPerPx(125.6))})).toMatchObject({verdict: 'FAIL'});
  });
});

describe('a flick, judged by the count alone', () => {
  it('passes where the page states one grab more, and fails where it does not', () => {
    expect(judgeCount(null, {radiusPx: 244.5, by: 'envelope', count: 1})).toEqual({verdict: 'PASS', grab: {own: true, radiusPx: 244.5, by: 'envelope', count: 1}});
    expect(judgeCount({radiusPx: 244.5, by: 'envelope', count: 1}, {radiusPx: 244.5, by: 'envelope', count: 1})).toMatchObject({verdict: 'FAIL', grab: {own: false}, why: expect.stringContaining('1 before and 1 after')});
    expect(judgeCount({radiusPx: 244.5, by: 'envelope', count: 1}, {radiusPx: 244.5, by: 'envelope', count: 3})).toMatchObject({verdict: 'FAIL'});
  });
});
