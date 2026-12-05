import {expect, it} from 'vitest';
import {zoomAfterWheel} from '../../core/heart-zoom';
import {passWheel, wheelFields, type WheelLike} from './wheel';

const wheel = (over: Partial<WheelLike> = {}) => {
  const e = {deltaX: 0, deltaY: -120, deltaZ: 0, deltaMode: 0, clientX: 300, clientY: 200, screenX: 310, screenY: 290, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, cancelable: true,
    prevented: 0, preventDefault() { e.prevented++; }, ...over};
  return e;
};
/** A canvas whose one listener does what the scene's does: it may prevent the wheel it is handed. */
const canvas = (prevents: boolean) => {
  const got: unknown[] = [];
  return {got, dispatchEvent(event: unknown) { got.push(event); return !prevents; }};
};
const make = (init: object) => ({made: true, ...init});

it('copies what the scene reads of a wheel, and where it was, as they stand', () => {
  for (const e of [wheel(), wheel({deltaY: 3, deltaMode: 1}), wheel({deltaY: -1, deltaMode: 2}), wheel({deltaY: -40, ctrlKey: true}), wheel({deltaY: 25, metaKey: true, shiftKey: true, altKey: true, deltaX: 4, deltaZ: 1})]) {
    const f = wheelFields(e);
    for (const k of ['deltaX', 'deltaY', 'deltaZ', 'deltaMode', 'clientX', 'clientY', 'screenX', 'screenY', 'ctrlKey', 'metaKey', 'shiftKey', 'altKey'] as const) expect(f[k]).toBe(e[k]);
  }
});

it('makes a copy the heart\'s canvas can refuse and that goes up the page from the canvas as a wheel there does', () => {
  expect(wheelFields(wheel())).toMatchObject({bubbles: true, cancelable: true, composed: true});
  // A wheel the browser will not let be refused (a scroll already under way) is handed on as one.
  expect(wheelFields(wheel({cancelable: false})).cancelable).toBe(false);
});

it('gives the scene the same zoom as the wheel over the canvas would: every unit, with and without the pinch key', () => {
  for (const e of [wheel(), wheel({deltaY: 240}), wheel({deltaY: 3, deltaMode: 1}), wheel({deltaY: -1, deltaMode: 2}), wheel({deltaY: -40, ctrlKey: true}), wheel({deltaY: -40, metaKey: true})]) {
    for (const from of [1, 1.3]) expect(zoomAfterWheel(from, wheelFields(e))).toBe(zoomAfterWheel(from, e));
    expect(zoomAfterWheel(1.3, wheelFields(e))).not.toBe(1.3);
  }
});

it('hands one copy to the heart\'s canvas, and the wheel over the spot is taken where the canvas took its copy', () => {
  const e = wheel(), c = canvas(true);
  expect(passWheel(e, c, make)).toBe('taken');
  expect(c.got).toHaveLength(1);
  expect(c.got[0]).toMatchObject({made: true, deltaY: -120, clientX: 300, clientY: 200});
  // The page does not scroll under a wheel that zoomed the heart.
  expect(e.prevented).toBe(1);
});

it('leaves the wheel to the page where the canvas left its copy alone', () => {
  const e = wheel(), c = canvas(false);
  expect(passWheel(e, c, make)).toBe('passed');
  expect(c.got).toHaveLength(1);
  expect(e.prevented).toBe(0);
});

it('does nothing where there is no canvas to hand it to', () => {
  const e = wheel();
  expect(passWheel(e, null, make)).toBe('none');
  expect(passWheel(e, undefined, make)).toBe('none');
  expect(e.prevented).toBe(0);
});
