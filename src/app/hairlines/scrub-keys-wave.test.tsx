import {renderToStaticMarkup as render} from 'react-dom/server';
import {afterEach, expect, it, vi} from 'vitest';
import {config} from '../routes';
import {WaveTransport} from '../Wave';
import type {ScrubKey} from './scrub-keys';

// The wave transport's scrubber (src/app/Wave.tsx, from the medium breakpoint up) and the keys that leave it where it stands.
// No browser here: the transport is drawn as the server draws it, the scrubber's own props are taken as React was handed them,
// and a key is played to its keydown handler. The transport opens on the recorded playhead and takes a new time only from a
// drawn heart, so a scrubber standing at its start or its end is stated to the handler as the element would word it (its value
// equal to its own min, or to its own max): the handler reads where the scrubber stands from the scrubber, nowhere else.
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

afterEach(() => { vi.unstubAllGlobals(); });

const w = config.cases.wren, speed = Number(w.playhead.speed.value), start = Number(w.playhead.position.value);

/** The transport drawn once, playing (an ordinary visit) or held (a study frame): its scrubber, and what the scene is sent after. */
function transport(playing: boolean) {
  if (!playing) vi.stubGlobal('location', {search: '?studyFrame=3'});
  made.calls.length = 0;
  const html = render(<WaveTransport/>);
  expect(html).toContain(playing ? 'aria-label="Pause wave"' : 'aria-label="Play wave"');
  const ranges = made.calls.filter(([type, props]) => type === 'input' && (props as {type?: string} | null)?.type === 'range').map(([, props]) => props as Range);
  expect(ranges).toHaveLength(1);
  const sent: unknown[] = [];
  vi.stubGlobal('document', {getElementById: (id: string) => id === 'priorbeat-heart' ? {dispatchEvent: (e: CustomEvent) => { sent.push(e.detail); return true; }} : null});
  return {range: ranges[0]!, sent};
}
/** A key pressed on the scrubber where it stands at `value`: the element's own words. */
const press = (range: Range, key: string, value: number | string) => range.onKeyDown?.({key, currentTarget: {value: String(value), min: String(range.min), max: String(range.max)}});

it('Home on a transport playing at its start sends the scene one pause at the start', () => {
  const {range, sent} = transport(true);
  expect(Number(range.min)).toBe(0);
  press(range, 'Home', range.min);
  expect(sent).toEqual([{transport: 'pause', positionMs: 0, speed}]);
});

it('End on a transport playing at its end sends one pause at the end', () => {
  const {range, sent} = transport(true);
  expect(Number(range.max)).toBe(w.patient.beatLength.value);
  press(range, 'End', range.max);
  expect(sent).toEqual([{transport: 'pause', positionMs: w.patient.beatLength.value, speed}]);
});

it('every key that leaves the scrubber where it stands does the same, at the end it goes toward', () => {
  for (const key of ['Home', 'ArrowLeft', 'ArrowDown', 'PageDown']) {
    const {range, sent} = transport(true);
    press(range, key, range.min);
    expect(sent, key).toEqual([{transport: 'pause', positionMs: Number(range.min), speed}]);
  }
  for (const key of ['End', 'ArrowRight', 'ArrowUp', 'PageUp']) {
    const {range, sent} = transport(true);
    press(range, key, range.max);
    expect(sent, key).toEqual([{transport: 'pause', positionMs: Number(range.max), speed}]);
  }
});

it('a key that moves the scrubber sends nothing from the keydown: the change sends the one message, never two', () => {
  const {range, sent} = transport(true);
  // As drawn, the scrubber stands at the recorded playhead, at neither end.
  expect(Number(range.value)).toBe(start);
  expect(start).toBeGreaterThan(Number(range.min)); expect(start).toBeLessThan(Number(range.max));
  for (const key of ['Home', 'End', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown']) press(range, key, range.value);
  expect(sent).toEqual([]);
  // The browser's own change for Home from there, as the transport hears it.
  range.onChange({target: {value: '0'}});
  expect(sent).toEqual([{transport: 'pause', positionMs: 0, speed}]);
});

it('on a held transport a key that leaves the scrubber where it stands sends nothing', () => {
  for (const [key, end] of [['Home', 'min'], ['ArrowLeft', 'min'], ['End', 'max'], ['PageUp', 'max']] as const) {
    const {range, sent} = transport(false);
    press(range, key, range[end]);
    expect(sent, key).toEqual([]);
    vi.unstubAllGlobals();
  }
});
