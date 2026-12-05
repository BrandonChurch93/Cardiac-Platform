import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {config} from '../routes';
import {springPath} from '../phoneMotion';
import {lookAt, step, timings, unborn} from './motion';
import {answerLook, began, ended, mixed, pressRow, seenAt, selects, springBack, standsWhole, still, type Answer} from './press';

const row6 = config.motion.interactions.find(i => i.n === 6)!;
const down = (at = 1000, calm = false): Answer => began({version: 1, pointerId: 7, spot: 'b', pointer: 'touch', pageMs: at}, calm)!;
const lift = (a: Answer, at: number, why = 'lifted') => ended(a, {version: 1, pointerId: a.pointerId, spot: a.id, pointer: 'touch', pageMs: at, why});
const none = {opens: false, own: 0}, pictureMs = 1000 / 60;

describe('the one place that reads row 6, "Press"', () => {
  it('takes the down time, the release time, the scale and both curves from config by name', () => {
    expect(row6.name).toBe('Press');
    expect(pressRow).toEqual({downMs: row6.ms.down, releaseMs: row6.ms.release, down: row6.tokens.down, release: row6.tokens.release, values: row6.values});
    expect(pressRow.values.scale).toBe(row6.values.scale);
  });
  it('holds no number of the row in its own text, so a new key in the row drops in', () => {
    const text = readFileSync('src/app/hairlines/press.ts', 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const n of [row6.ms.down, row6.ms.release, row6.values.scale, config.motion.feedbackMs, config.motion.reduced.fadeMs]) expect(text).not.toMatch(new RegExp('(?<![\\w.])' + String(n).replace('.', '\\.') + '(?![\\w.])'));
    expect(text.match(/\.n === 6\b|row\(6\)/g)).toHaveLength(1);
  });
  it('springs back on the same path the product\'s other springs take', () => {
    const path = springPath(config.motion.tokens['S-snap'], 32);
    path.forEach((v, i) => expect(springBack(i / 32)).toBeCloseTo(v, 9));
    expect(springBack(0)).toBe(0);
    expect(springBack(1)).toBe(1);
  });
});

describe('reading the scene\'s press and its end', () => {
  it('takes the spot, the pointer and the down\'s time on the page\'s clock', () => {
    expect(down(1234.5)).toEqual({id: 'b', pointerId: 7, downAt: 1234.5, endAt: null, why: null, calm: false});
    expect(down(10, true).calm).toBe(true);
  });
  it('takes nothing from a detail that is not a press', () => {
    for (const bad of [null, 3, {}, {spot: 'b'}, {spot: '', pointerId: 1, pageMs: 2}, {spot: 'b', pointerId: 1, pageMs: NaN}, {spot: 'b', pointerId: 'x', pageMs: 2}]) expect(began(bad, false)).toBeNull();
  });
  it('ends only with its own pointer\'s end, and keeps why', () => {
    const a = down();
    expect(ended(a, {pointerId: 8, spot: 'b', pageMs: 1100, why: 'lifted'})).toBe(a);
    expect(ended(a, {pointerId: 7, spot: 'b', pageMs: 1100})).toBe(a);
    expect(lift(a, 1100, 'turned')).toEqual({...a, endAt: 1100, why: 'turned'});
    // An end that is already there is not moved by a second one.
    const once = lift(a, 1100, 'left');
    expect(lift(once, 1300, 'lifted')).toBe(once);
  });
  it('never lets a picture stand earlier than the down or the end it answers', () => {
    // A picture's time is read at the start of its drawing; the press is stamped by the browser. On one clock a picture drawn
    // after the down cannot be earlier than it, so if it reads earlier the down counts from that picture.
    expect(seenAt(down(1000), 990)).toEqual({...down(1000), downAt: 990});
    expect(seenAt(down(1000), 1010)).toEqual(down(1000));
    expect(seenAt(lift(down(1000), 1200), 1190)).toEqual({...lift(down(1000), 1200), endAt: 1190});
    expect(seenAt(lift(down(1000), 1200), 900)).toEqual({...lift(down(1000), 1200), downAt: 900, endAt: 900});
  });
});

describe('the answer at the down, under full motion', () => {
  it('stands at full strength in the first picture after the down, with no fade in', () => {
    for (const ms of [0, 0.1, pictureMs, pressRow.downMs, 5000]) expect(answerLook(down(), 1000 + ms, none)!.dot).toBe(1);
  });
  it('carries the scale alone over the down time, to row 6\'s scale, and holds it', () => {
    const at = (ms: number) => answerLook(down(), 1000 + ms, none)!.grow;
    expect(at(0)).toBe(1);
    let before = 1;
    for (let ms = pictureMs; ms < pressRow.downMs; ms += pictureMs) { expect(at(ms)).toBeLessThan(before); before = at(ms); }
    expect(at(pressRow.downMs)).toBe(pressRow.values.scale);
    expect(at(pressRow.downMs + 5000)).toBe(pressRow.values.scale);
  });
  it('springs back over the release time, whole all the while, from where the scale stood at the end', () => {
    const a = lift(down(), 1000 + pressRow.downMs + 40), end = a.endAt!;
    expect(answerLook(a, end, none)).toEqual({dot: 1, grow: pressRow.values.scale});
    let before = pressRow.values.scale;
    for (let ms = pictureMs; ms < pressRow.releaseMs; ms += pictureMs) { const look = answerLook(a, end + ms, none)!; expect(look.dot).toBe(1); expect(look.grow).toBeGreaterThan(before); expect(look.grow).toBeLessThanOrEqual(1); before = look.grow; }
    // A press let go before the down time has run springs back from where it had got to.
    const early = lift(down(), 1000 + pressRow.downMs / 4), from = answerLook(down(), early.endAt!, none)!.grow;
    expect(from).toBeGreaterThan(pressRow.values.scale);
    expect(answerLook(early, early.endAt!, none)!.grow).toBe(from);
  });
  it.each(['lifted', 'turned', 'left', 'cancelled'] as const)('where no label opens after an end by "%s", the dot springs back and then leaves in the label\'s own leaving time', why => {
    const a = lift(down(), 1200, why), end = 1200 + pressRow.releaseMs;
    expect(answerLook(a, end, none)).toEqual({dot: 1, grow: 1});
    let before = 1;
    for (let ms = pictureMs; ms < timings.out; ms += pictureMs) { const look = answerLook(a, end + ms, none)!; expect(look.grow).toBe(1); expect(look.dot).toBeLessThan(before); before = look.dot; }
    expect(answerLook(a, end + timings.out, none)).toBeNull();
  });
  it('where the label opens, the dot is handed to the label when the spring is done, and not before', () => {
    const a = lift(down(), 1200), end = 1200 + pressRow.releaseMs;
    expect(answerLook(a, end - 1, {opens: true, own: 1})!.dot).toBe(1);
    expect(answerLook(a, end, {opens: true, own: 1})).toBeNull();
    // A label that has not yet a whole dot of its own leaves the answer's dot standing.
    expect(answerLook(a, end + 5000, {opens: true, own: 0.4})).toEqual({dot: 1, grow: 1});
  });
});

describe('the answer at the down, for a visitor who asked for less motion', () => {
  it('never shrinks and never springs', () => {
    const a = down(1000, true), b = lift(a, 1300);
    for (let ms = 0; ms < 300; ms += pictureMs) expect(answerLook(a, 1000 + ms, none)!.grow).toBe(1);
    for (let ms = 0; ms < timings.fade; ms += pictureMs) expect(answerLook(b, 1300 + ms, none)!.grow).toBe(1);
  });
  it('comes by the reduced fade begun at the down, and is seen in the first picture after it', () => {
    const at = (ms: number) => answerLook(down(1000, true), 1000 + ms, none)!.dot;
    expect(at(0)).toBe(0);
    expect(at(pictureMs)).toBeGreaterThan(0);
    // Well inside the time an answer is owed in.
    expect(config.motion.feedbackMs).toBeGreaterThan(2 * pictureMs);
    let before = 0;
    for (let ms = pictureMs; ms < timings.fade; ms += pictureMs) { expect(at(ms)).toBeGreaterThan(before); before = at(ms); }
    expect(at(timings.fade)).toBe(1);
  });
  it('leaves by the same fade from where it stood, with no selection', () => {
    const a = lift(down(1000, true), 1000 + timings.fade / 3, 'left'), from = answerLook(down(1000, true), a.endAt!, none)!.dot;
    expect(answerLook(a, a.endAt!, none)!.dot).toBe(from);
    let before = from;
    for (let ms = pictureMs; ms < timings.fade; ms += pictureMs) { const d = answerLook(a, a.endAt! + ms, none)!.dot; expect(d).toBeLessThan(before); before = d; }
    expect(answerLook(a, a.endAt! + timings.fade, none)).toBeNull();
  });
  it('where the label opens, goes on coming until the label has a whole dot of its own', () => {
    const a = lift(down(1000, true), 1000 + timings.fade / 3);
    expect(answerLook(a, a.endAt! + pictureMs, {opens: true, own: 0.1})!.dot).toBeGreaterThan(answerLook(a, a.endAt!, {opens: true, own: 0})!.dot);
    expect(answerLook(a, 1000 + timings.fade, {opens: true, own: 0.8})).toEqual({dot: 1, grow: 1});
    expect(answerLook(a, 1000 + timings.fade, {opens: true, own: 1})).toBeNull();
  });
});

describe('whether the press has left a whole dot for a label that opens in this picture', () => {
  it('says so while the finger is down and through the spring back', () => {
    const a = down();
    expect(standsWhole(a, 1000 + pictureMs, false)).toBe(true);
    const b = lift(a, 1200);
    for (const opening of [false, true]) expect(standsWhole(b, 1200 + pressRow.releaseMs / 2, opening)).toBe(true);
  });
  it('still says so when the first picture after the lift comes late, where the label opens: that dot is the one in the page', () => {
    const a = lift(down(), 1200);
    for (const late of [pressRow.releaseMs, pressRow.releaseMs + timings.out / 2, pressRow.releaseMs + timings.out, 5000]) {
      expect(standsWhole(a, 1200 + late, true)).toBe(true);
      // And the label's line is then in the very next picture, with the dot's time spent.
      const life = step(unborn, 1200 + late, {wanted: true, manner: 'draw', mayEnter: true, dotStands: standsWhole(a, 1200 + late, true)});
      expect(lookAt(life, 1200 + late + pictureMs).line).toBeGreaterThan(0);
    }
  });
  it('does not say so for a dot that is leaving or gone, where no label opens', () => {
    const a = lift(down(), 1200);
    expect(standsWhole(a, 1200 + pressRow.releaseMs + timings.out / 2, false)).toBe(false);
    expect(standsWhole(a, 1200 + pressRow.releaseMs + timings.out, false)).toBe(false);
  });
  it('for a visitor who asked for less motion, says so only once the fade has brought the dot whole', () => {
    const a = down(1000, true);
    expect(standsWhole(a, 1000 + timings.fade / 2, true)).toBe(false);
    expect(standsWhole(a, 1000 + timings.fade, true)).toBe(true);
  });
});

describe('whether the answer needs another picture', () => {
  it('needs one until the down has run, none while the finger rests, and again from the end', () => {
    expect(still(down(), 1000)).toBe(false);
    expect(still(down(), 1000 + pressRow.downMs - 1)).toBe(false);
    expect(still(down(), 1000 + pressRow.downMs)).toBe(true);
    expect(still(down(1000, true), 1000 + pressRow.downMs)).toBe(false);
    expect(still(down(1000, true), 1000 + timings.fade)).toBe(true);
    expect(still(lift(down(), 5000), 5001)).toBe(false);
  });
});

describe('the dot a visitor sees where a label\'s own dot and the answer meet', () => {
  it('is the stronger of the two, at the answer\'s scale', () => {
    expect(mixed(null, {dot: 1, grow: 0.98})).toEqual({dot: 1, grow: 0.98});
    // A whole label pressed to let it go: its dot shrinks with the press.
    expect(mixed({dot: 1, grow: 1}, {dot: 1, grow: 0.97})).toEqual({dot: 1, grow: 0.97});
    // A label still growing its own dot under the answer's whole one does not shrink the answer's.
    expect(mixed({dot: 0.3, grow: 0.3}, {dot: 1, grow: 1})).toEqual({dot: 1, grow: 1});
    // A fading answer under a whole label changes nothing.
    expect(mixed({dot: 1, grow: 1}, {dot: 0.2, grow: 1})).toEqual({dot: 1, grow: 1});
  });
});

describe('what a click on a spot does', () => {
  const end = (why: 'lifted' | 'turned' | 'left' | 'cancelled', id = 'b') => ({id, why});
  it('selects by key: Enter or Space on a focused spot is a click that no pointer made', () => {
    expect(selects(0, null, 'b')).toBe(true);
    expect(selects(0, end('left'), 'b')).toBe(true);
  });
  it('selects by pointer only after a press on that spot that ended "lifted"', () => {
    expect(selects(1, end('lifted'), 'b')).toBe(true);
    expect(selects(2, end('lifted'), 'b')).toBe(true);
  });
  it.each(['left', 'turned', 'cancelled'] as const)('opens nothing when the browser sends a click after a press that ended "%s"', why => {
    expect(selects(1, end(why), 'b')).toBe(false);
  });
  it('opens nothing for a pointer\'s click that no press came before, or whose press was on another spot', () => {
    expect(selects(1, null, 'b')).toBe(false);
    expect(selects(1, end('lifted', 'a'), 'b')).toBe(false);
  });
});
