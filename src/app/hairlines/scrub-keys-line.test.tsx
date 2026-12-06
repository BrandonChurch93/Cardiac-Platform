import {renderToStaticMarkup as render} from 'react-dom/server';
import {afterEach, expect, it, vi} from 'vitest';
import {demo} from '../routes';
import {beatSetup, createBeat, type Beat} from '../beat';
import {schematic} from '../Wave';
import {BeatLine} from '../BeatLine';
import type {ScrubKey} from './scrub-keys';

// The bottom line's scrubber (src/app/BeatLine.tsx) and the keys that leave it where it stands. No browser here: the line is
// drawn as the server draws it, the scrubber's own props are taken as React was handed them, and a key is played to its
// keydown handler with the scrubber's own value, min and max. What the scene is sent is read from a double of the heart's host.
// The props are caught where the line's own code hands them to React: the two entries its compiled JSX calls.
const made = vi.hoisted(() => {
  const calls: [unknown, unknown][] = [];
  type Maker = (type: unknown, props: unknown, ...rest: unknown[]) => unknown;
  const caught = (make: Maker | undefined) => make && ((type: unknown, props: unknown, ...rest: unknown[]) => { calls.push([type, props]); return make(type, props, ...rest); });
  const through = async (load: () => Promise<Record<string, Maker | undefined>>) => { const real = await load(); return {...real, jsx: caught(real.jsx), jsxs: caught(real.jsxs), jsxDEV: caught(real.jsxDEV)}; };
  return {calls, through};
});
vi.mock('react/jsx-runtime', made.through);
vi.mock('react/jsx-dev-runtime', made.through);
type Range = {type: string, value: number | string, min: number | string, max: number | string, onKeyDown?: (e: ScrubKey) => void, onChange: (e: {target: {value: string}}) => void};

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

/** A line whose beat stands at `ms`, playing or paused, and what it has sent the scene since. */
function lineAt(ms: number, playing: boolean) {
  const sent: unknown[] = [];
  vi.stubGlobal('document', {getElementById: (id: string) => id === 'priorbeat-heart' ? {dispatchEvent: (e: CustomEvent) => { sent.push(e.detail); return true; }} : null});
  vi.stubGlobal('requestAnimationFrame', () => 1); vi.stubGlobal('cancelAnimationFrame', () => {});
  const beat: Beat = createBeat(beatSetup(demo), false);
  beat.seek(ms); if (playing) beat.play(true);
  sent.length = 0;
  return {beat, sent, scrubber: () => scrubber(beat)};
}
/** The scrubber as the line draws it now: the props React was handed for its one range input. */
function scrubber(beat: Beat): Range {
  made.calls.length = 0;
  render(<BeatLine beat={beat} trace={schematic}/>);
  const ranges = made.calls.filter(([type, props]) => type === 'input' && (props as {type?: string} | null)?.type === 'range').map(([, props]) => props as Range);
  expect(ranges).toHaveLength(1);
  return ranges[0]!;
}
/** A key pressed on that scrubber: the element's own words for where it stands. */
const press = (range: Range, key: string) => range.onKeyDown?.({key, currentTarget: {value: String(range.value), min: String(range.min), max: String(range.max)}});
const duration = beatSetup(demo).duration, speed = beatSetup(demo).speed;

it('Home on a line playing at its start sends the scene one pause at the start, and the line stops there', () => {
  const {beat, sent, scrubber} = lineAt(0, true), range = scrubber();
  expect([Number(range.value), Number(range.min), beat.read().playing]).toEqual([0, 0, true]);
  press(range, 'Home');
  expect(sent).toEqual([{transport: 'pause', positionMs: 0, speed}]);
  expect(beat.read()).toEqual({position: 0, speed, playing: false});
  // The line is paused now: the same key again names the same place and sends nothing.
  press(scrubber(), 'Home');
  expect(sent).toHaveLength(1);
});

it('End on a line playing at its end sends one pause at the end', () => {
  const {beat, sent, scrubber} = lineAt(duration, true), range = scrubber();
  expect(Number(range.value)).toBe(Number(range.max));
  press(range, 'End');
  expect(sent).toEqual([{transport: 'pause', positionMs: Math.round(duration), speed}]);
  expect(beat.read().playing).toBe(false);
});

it('every key that leaves the scrubber where it stands does the same, at the end it goes toward', () => {
  for (const key of ['Home', 'ArrowLeft', 'ArrowDown', 'PageDown']) {
    const {sent, scrubber} = lineAt(0, true);
    press(scrubber(), key);
    expect(sent, key).toEqual([{transport: 'pause', positionMs: 0, speed}]);
  }
  for (const key of ['End', 'ArrowRight', 'ArrowUp', 'PageUp']) {
    const {sent, scrubber} = lineAt(duration, true);
    press(scrubber(), key);
    expect(sent, key).toEqual([{transport: 'pause', positionMs: Math.round(duration), speed}]);
  }
});

it('a key that moves the scrubber sends nothing from the keydown: the change sends the one message, never two', () => {
  const {beat, sent, scrubber} = lineAt(400, true), range = scrubber();
  expect(Number(range.value)).toBe(400);
  for (const key of ['Home', 'End', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown']) press(range, key);
  expect(sent).toEqual([]);
  expect(beat.read().playing).toBe(true);
  // The browser's own change for Home from 400, as the line hears it.
  range.onChange({target: {value: '0'}});
  expect(sent).toEqual([{transport: 'pause', positionMs: 0, speed}]);
});

it('on a paused line a key that leaves the scrubber where it stands sends nothing', () => {
  for (const [ms, key] of [[0, 'Home'], [0, 'ArrowLeft'], [duration, 'End'], [duration, 'PageUp']] as const) {
    const {sent, scrubber} = lineAt(ms, false);
    press(scrubber(), key);
    expect(sent, key).toEqual([]);
  }
});
