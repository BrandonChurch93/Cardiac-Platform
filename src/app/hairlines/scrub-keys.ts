// The keys that leave a scrubber where it stands. A scrubber here is a native range input, and it sends the scene its one
// message from its change: a move of the scrubber is one message, the stop and the new place together (the lead's law of
// 4 December 2026, 9:57 PM MT). A key that names the place the scrubber already stands at changes no value, so the browser
// makes no change and nothing was sent: Home on a line playing at its start played on. The lead's ruling of 8:32 PM MT,
// 5 December 2026: "every key the scrubber answers that names the place it already stands at (Home, End, the four arrows,
// PageUp, PageDown, each at the end where it changes nothing). While the line plays, such a key sends one pause at the place
// the scrubber stands: the same message a move sends, nothing new in its form." Paused, with the value unchanged: nothing.
// A key that does change the value sends its one message by the change, as before, and none from here: never two.
//
// No number of the look and no element here: the value, the min and the max are read from the scrubber the key was pressed on.

/** The keys a range input answers, by the end each goes toward, on a page read left to right (index.html states no other
 * direction): toward its min, and toward its max. */
export const scrubKeys = {
  toStart: ['Home', 'ArrowLeft', 'ArrowDown', 'PageDown'],
  toEnd: ['End', 'ArrowRight', 'ArrowUp', 'PageUp'],
} as const;

const among = (keys: readonly string[], key: string) => keys.includes(key);

/** True where `key` leaves a scrubber at `value` where it stands: a key toward the start with the scrubber at its `min`, a key
 * toward the end with it at its `max`. False for any other key, and where one of the three is no number. */
export function keepsItsPlace(key: string, value: number, min: number, max: number): boolean {
  if (![value, min, max].every(Number.isFinite)) return false;
  return (among(scrubKeys.toStart, key) && value === min) || (among(scrubKeys.toEnd, key) && value === max);
}

/** A key as the handler meets it: its name, and the scrubber it was pressed on with its own value, min and max as the element
 * words them. */
export type ScrubKey = {key: string, currentTarget: {value: string, min: string, max: string}};

/** A number an element's word states; no number for an empty word. */
const stated = (word: string): number => (word.trim() === '' ? Number.NaN : Number(word));

/** The scrubber's keydown handler. `playing`: whether the line plays, asked at each key. `pause`: sends the one pause at a
 * place, the message a move of the scrubber sends. A key that keeps the scrubber where it stands, while the line plays, sends
 * that one pause at the place the scrubber stands; every other key, and every key on a paused line, sends nothing from here. */
export const pauseWhereItStands = (playing: () => boolean, pause: (ms: number) => void) => (e: ScrubKey): void => {
  const {value, min, max} = e.currentTarget, at = stated(value);
  if (playing() && keepsItsPlace(e.key, at, stated(min), stated(max))) pause(at);
};
