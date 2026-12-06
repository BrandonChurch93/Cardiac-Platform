import {expect, it} from 'vitest';
import {keepsItsPlace, pauseWhereItStands, scrubKeys} from './scrub-keys';

// A key as the handler meets it: the key's name and the scrubber itself, whose value, min and max are the element's own words.
const key = (name: string, value: number | string, min: number | string = 0, max: number | string = 833) =>
  ({key: name, currentTarget: {value: String(value), min: String(min), max: String(max)}});
const toStart = ['Home', 'ArrowLeft', 'ArrowDown', 'PageDown'], toEnd = ['End', 'ArrowRight', 'ArrowUp', 'PageUp'];

it('knows the eight keys a scrubber answers, and which end each goes toward', () => {
  expect([...scrubKeys.toStart]).toEqual(toStart);
  expect([...scrubKeys.toEnd]).toEqual(toEnd);
});

it('says a key keeps the scrubber where it stands only at the end that key goes toward', () => {
  for (const k of toStart) {
    expect(keepsItsPlace(k, 0, 0, 833), k + ' at the start').toBe(true);
    expect(keepsItsPlace(k, 1, 0, 833), k + ' one step in').toBe(false);
    expect(keepsItsPlace(k, 833, 0, 833), k + ' at the end').toBe(false);
  }
  for (const k of toEnd) {
    expect(keepsItsPlace(k, 833, 0, 833), k + ' at the end').toBe(true);
    expect(keepsItsPlace(k, 832, 0, 833), k + ' one step short').toBe(false);
    expect(keepsItsPlace(k, 0, 0, 833), k + ' at the start').toBe(false);
  }
  // A start that is not nought: the scrubber's own min is the place, not a number written here.
  expect(keepsItsPlace('Home', 40, 40, 90)).toBe(true);
  expect(keepsItsPlace('Home', 0, -5, 90)).toBe(false);
  expect(keepsItsPlace('End', 90, 40, 90)).toBe(true);
});

it('says so of no other key, and of no scrubber whose place is no number', () => {
  for (const k of ['Enter', ' ', 'Tab', 'Escape', 'a', 'Shift', 'home', 'end', ''])
    for (const at of [0, 400, 833]) expect(keepsItsPlace(k, at, 0, 833), JSON.stringify(k) + ' at ' + at).toBe(false);
  for (const bad of [Number.NaN, Number.POSITIVE_INFINITY]) {
    expect(keepsItsPlace('Home', bad, 0, 833)).toBe(false);
    expect(keepsItsPlace('Home', 0, bad, 833)).toBe(false);
    expect(keepsItsPlace('End', 833, 0, bad)).toBe(false);
  }
});

it('while the line plays, sends one pause at the place the scrubber stands for a key that keeps it there', () => {
  const sent: number[] = [], held = pauseWhereItStands(() => true, ms => sent.push(ms));
  held(key('Home', 0));
  expect(sent).toEqual([0]);
  held(key('End', 833));
  expect(sent).toEqual([0, 833]);
  for (const k of toStart) held(key(k, 0));
  for (const k of toEnd) held(key(k, 833));
  expect(sent).toEqual([0, 833, 0, 0, 0, 0, 833, 833, 833, 833]);
});

it('sends nothing for a key that moves the scrubber: that move sends its own one message', () => {
  const sent: number[] = [], held = pauseWhereItStands(() => true, ms => sent.push(ms));
  for (const k of [...toStart, ...toEnd]) held(key(k, 400));
  for (const k of toStart) held(key(k, 833));
  for (const k of toEnd) held(key(k, 0));
  expect(sent).toEqual([]);
});

it('sends nothing while the line is paused', () => {
  const sent: number[] = [], held = pauseWhereItStands(() => false, ms => sent.push(ms));
  for (const k of toStart) held(key(k, 0));
  for (const k of toEnd) held(key(k, 833));
  expect(sent).toEqual([]);
});

it('asks whether the line plays at the key, not when the handler was made', () => {
  let playing = true;
  const sent: number[] = [], held = pauseWhereItStands(() => playing, ms => { sent.push(ms); playing = false; });
  held(key('Home', 0)); held(key('Home', 0));
  expect(sent).toEqual([0]);
});

it('sends nothing for a scrubber that does not state its value, its min or its max', () => {
  const sent: number[] = [], held = pauseWhereItStands(() => true, ms => sent.push(ms));
  held(key('Home', '', 0, 833)); held(key('Home', 0, '', 833)); held(key('End', 833, 0, '')); held(key('Home', 'none'));
  expect(sent).toEqual([]);
});
