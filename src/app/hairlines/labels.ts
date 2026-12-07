// Which hairline labels a screen shows, and their words. A pure selector:
// screen code, heart state and config in; id, anchor and text out. Nothing here
// reads the page, and no number is typed here: every value is a path into config,
// read with the same `metricAt` and `display` the panels use
// (kit/02A-SCREENS.md: "Anything that can be counted is drawn by code from the
// config, never copied from a drawing").

import {config} from '../routes';
import {display, metricAt} from '../../copy/record';

export type LabelSpec = {
  id: string,
  /** The tissue anchor the scene reports for this label. */
  anchor: string,
  /** A path into config to an object with `value` and, usually, `unit`. */
  value: string,
  /** `load`: shown when the screen opens. `dwell`: shown when the pointer rests on its spot or the spot is selected. Default `load`. */
  show?: 'load' | 'dwell',
};
export type Label = {
  id: string, anchor: string, show: 'load' | 'dwell',
  /** The whole label, as the panels would write the same value: "0.65 m/s". */
  text: string,
  /** The part that counts up, and the part that fades in after it. Together they are `text`. */
  number: string, unit: string,
  /** The value as a number and how many decimals it is written with; null when the value is not a number. */
  amount: number | null, decimals: number,
};

/**
 * The labels of the screens that show any, in order of importance (the first is kept longest when room runs out).
 * FI-4: kit/02A-SCREENS.md:146 "The speed labels read the tissue under them", and the wall figure the key picture K1 shows.
 * PL-5: kit/02A-SCREENS.md:32 "Thin lines show the nearest artery and the nerve with their distances".
 * FI-5: the kit names no label for it; its drawing (references/drafts, Round 6 FI-5) shows one line to the thin wall.
 * Ruling of the lead, 10:15:02 PM MT, 6 December 2026: "One label on FI-5 as on the key screen: dot, line and the value,
 * for the site wall-thinnest."
 * These are the lines proposed for `layout.hairlines.labels` in config; when config carries that key it is used instead.
 */
export const defaultLabels: Readonly<Record<string, readonly LabelSpec[]>> = {
  'FI-4': [
    {id: 'speed-healthy', anchor: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle'},
    {id: 'speed-channel', anchor: 'speed-channel', value: 'cases.wren.speeds.channel1'},
    {id: 'wall-thinnest', anchor: 'wall-thinnest', value: 'cases.wren.wall.thinnest'},
  ],
  'FI-5': [
    {id: 'wall-thinnest', anchor: 'wall-thinnest', value: 'cases.wren.wall.thinnest'},
  ],
  'PL-5': [
    {id: 'artery-nearest', anchor: 'artery-nearest', value: 'cases.wren.safety.nearestArtery'},
    {id: 'nerve-breathing', anchor: 'nerve-breathing', value: 'cases.wren.safety.breathingNerve'},
  ],
};

type Source = {screens: readonly {code: string, heartState: string}[], layout: {hairlines: {labels?: Readonly<Record<string, readonly LabelSpec[]>>}}};

const isSpec = (s: unknown): s is LabelSpec => {
  const o = s as LabelSpec;
  return !!o && typeof o.id === 'string' && !!o.id && typeof o.anchor === 'string' && !!o.anchor && typeof o.value === 'string'
    && (o.show === undefined || o.show === 'load' || o.show === 'dwell');
};

/** One label's words from its config value. Null when the path leads to nothing that can be written. */
export function wordsOf(spec: LabelSpec, read: (path: string) => unknown = metricAt): Label | null {
  let metric: {value?: unknown, unit?: string, display?: string} | undefined;
  try { metric = read(spec.value) as typeof metric; } catch { return null; }
  if (!metric || typeof metric !== 'object' || metric.value === undefined || metric.value === null || typeof metric.value === 'object') return null;
  const text = display(metric as Parameters<typeof display>[0]);
  const number = metric.display ?? String(metric.value);
  const numeric = typeof metric.value === 'number' && Number.isFinite(metric.value) && text.startsWith(number);
  return {
    id: spec.id, anchor: spec.anchor, show: spec.show ?? 'load', text,
    number: numeric ? number : text, unit: numeric ? text.slice(number.length) : '',
    amount: numeric ? metric.value as number : null, decimals: numeric ? (number.split('.')[1] ?? '').length : 0,
  };
}

/**
 * The labels of a screen in a heart state. A screen shows its labels only while the heart is in the state config
 * gives that screen, so a view that changes the tissue takes its labels with it. Unknown screens show none.
 */
export function labelsFor(code: string, state: string, source: Source = config as unknown as Source, read?: (path: string) => unknown): Label[] {
  const screen = source.screens.find(s => s.code === code);
  if (!screen || screen.heartState !== state) return [];
  const specs = source.layout.hairlines.labels?.[code] ?? defaultLabels[code] ?? [];
  const seen = new Set<string>(), out: Label[] = [];
  for (const spec of specs) {
    if (!isSpec(spec) || seen.has(spec.id)) continue;
    const label = wordsOf(spec, read);
    if (label) { seen.add(spec.id); out.push(label); }
  }
  return out;
}

/**
 * The layer of the heart each tissue site goes with, by the site's anchor: a label, or a panel row's line, is shown only
 * while that layer is on. Ruling of the lead, 6 December 2026 (the kit is silent): the healthy speed with Wave; the
 * channel's speed and the Channel 1 row's site with Channels; the thinnest wall with Scar. A site not named here goes
 * with no layer. The names are the scene's own (src/core/beat-controls.ts, LAYERS).
 */
export const anchorLayers: Readonly<Record<string, string>> = {
  'speed-healthy': 'Wave', 'speed-channel': 'Channels', 'speed-channel-entrance': 'Channels', 'wall-thinnest': 'Scar',
};
/** Where the scene states the layers asked off: an attribute of the heart's element (src/core/visitor-runtime.ts). */
export const layersOffAttribute = 'data-layers-off';
/** The layers asked off, as the scene states them there: names separated by spaces. */
export const layersOff = (text: string | null | undefined): string[] => (text ?? '').split(/\s+/).filter(Boolean);
/** Whether the layer a site goes with is on. A site that goes with no layer is always on. */
export const layerOn = (anchor: string, off: readonly string[]): boolean => { const layer = anchorLayers[anchor]; return !layer || !off.includes(layer); };

/** The number of a label part-way through its count, written with the same decimals as the finished number. */
export function countAt(label: Pick<Label, 'amount' | 'decimals' | 'number'>, progress: number): string {
  if (label.amount === null || !(progress < 1)) return label.number;
  return (label.amount * Math.max(0, progress)).toFixed(label.decimals);
}
