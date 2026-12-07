// The lines from a case home's readings to the places on the heart that mean them.
//
// The lead, 4:50 PM MT, 6 December 2026: "a line ends only on a place the model holds that means the reading. No site is
// invented for the look. A reading with no such place stands without a line." The list of reading to site is data: it
// lives in config under the case (`cases.<data>.readingSites.list`) and is read here against the mark the case home
// puts on each reading. The line lands as a row's line does where the row lies in no panel (`rowEnd` of ./frame): toward
// the edge of the reading's term that faces the heart, at the term's middle height. It ends short of that edge by the
// distance a label's line keeps from its words (the solver's `pad` for the term's own height), so that the stroke does
// not touch the first letter (ruling of the lead, 5:39 PM MT, 6 December 2026). Below the wide layout there is none.

import {bandOf, bandQueries} from '../panelLayout';
import {config} from '../routes';
import type {SourceRow} from './frame';
import {isBox, type Box} from './geometry';
import {resolveSpacing} from './solver';

/** The attribute the case home puts on each reading; its value is the reading's key. */
export const readingMark = 'data-case-reading';
/** The attribute on the heart's element in which the app names the case it is on, by its slug; empty on a screen of no case (src/app/entry.tsx). */
export const caseMark = 'data-case';
/** The question the layout asks the browser for its wide band, word for word (src/app/panelLayout.ts, src/app/useBand.ts). */
export const wideQuery = bandQueries(config.layout.breakpoints).wide;
/** The same question of a window's size, for a caller with no browser to ask. */
export const wideWindow = (width: number, height: number) => bandOf(width, config.layout.breakpoints, height) === 'wide';

export type ReadingSite = {reading: string, site: string};
/** A reading as it stands on the page: its key and the box of its term. */
export type ReadingAt = {key: string, term: Box};

const record = (v: unknown): Record<string, unknown> | null => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : null;

/**
 * The site each reading points at for the case with this slug, from `cases` (config.cases), in the order written: the
 * first is kept longest when two lines would cross. One site for a reading and one reading for a site, the first
 * written. A case with no list has none.
 */
export function readingSites(cases: unknown, slug: string | undefined): ReadingSite[] {
  const all = record(cases), out: ReadingSite[] = [];
  if (!all || typeof slug !== 'string' || slug === '') return out;
  const entry = Array.isArray(all.list) ? all.list.map(record).find(e => e?.slug === slug) : null;
  const data = typeof entry?.data === 'string' ? record(all[entry.data]) : null, list = record(data?.readingSites)?.list;
  if (Array.isArray(list)) for (const item of list) {
    const one = record(item);
    if (!one || typeof one.reading !== 'string' || one.reading === '' || typeof one.site !== 'string' || one.site === '') continue;
    if (out.some(o => o.reading === one.reading || o.site === one.site)) continue;
    out.push({reading: one.reading, site: one.site});
  }
  return out;
}

/** Between the end of a line and the words it points from: the solver's own figure for words of this size, written there once. */
const padOf = (width: number, height: number) => resolveSpacing({anchors: [{id: 'term', screen: [0, 0], facing: true}], sizes: {term: {width, height}}}).pad;

/**
 * The rows the layer draws a line from: one for each listed reading that stands on the page, in the list's order. The
 * row is the reading's term, carried out to either side by the pad, and lies in no panel: so its line ends that far
 * short of the term's edge that faces the heart, at the term's middle height. None below the wide layout (ruling of
 * the lead).
 */
export function readingRows(readings: readonly ReadingAt[], sites: readonly ReadingSite[], wide: boolean): SourceRow[] {
  const out: SourceRow[] = [];
  if (!wide) return out;
  for (const {reading, site} of sites) {
    const at = readings.find(r => r.key === reading);
    if (!at || !isBox(at.term) || at.term[2] <= at.term[0] || at.term[3] <= at.term[1]) continue;
    const [left, top, right, bottom] = at.term, pad = padOf(right - left, bottom - top);
    out.push({anchor: site, box: [left - pad, top, right + pad, bottom], panel: null, middle: null});
  }
  return out;
}
