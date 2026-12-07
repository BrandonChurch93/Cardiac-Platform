// The lines from a case home's readings to the places on the heart that mean them. Pure: no page, no browser.
//
// The lead, 4:50 PM MT, 6 December 2026: "a line ends only on a place the model holds that means the reading. No site is
// invented for the look. A reading with no such place stands without a line." "LANDING: at the right, the dt's left edge
// at its middle height". "the list of reading to site is data and lives in config/showcase.json under the case, read by
// your layer against [data-case-reading]." "MEDIUM: none below the wide layout on this screen".

import {expect, it} from 'vitest';
import {bandQueries} from '../panelLayout';
import {config} from '../routes';
import {readingMark, readingRows, readingSites, wideQuery, wideWindow, type ReadingAt} from './case-readings';
import {rowEnd, sourceLines, type Drawn} from './frame';
import type {Box} from './geometry';

const cases = {
  list: [{slug: 'c-1', data: 'one'}, {slug: 'c-2', data: 'two'}, {slug: 'c-3', data: 'three'}],
  one: {readingSites: {list: [{reading: 'thinnest-wall', site: 'wall-thinnest'}, {reading: 'channels', site: 'speed-channel'}]}},
  two: {},
  three: {readingSites: {list: [{reading: 'scar', site: 'scar-middle'}, {reading: 'scar', site: 'other'}, {reading: '', site: 'x'}, {reading: 'y'}, null, {reading: 'again', site: 'scar-middle'}]}},
};
const terms: ReadingAt[] = [
  {key: 'recorded-rhythm', term: [1500, 300, 1640, 316]}, {key: 'scar', term: [1500, 360, 1540, 376]},
  {key: 'channels', term: [1500, 420, 1580, 436]}, {key: 'thinnest-wall', term: [1500, 480, 1610, 496]},
];
const envelope: Box = [500, 150, 1300, 950];
const drawn = (anchors: {id: string, at: [number, number]}[]): Drawn => ({
  envelope, canvas: [0, 0, 1920, 1080],
  anchors: anchors.map(a => ({id: a.id, screen: a.at, rest: a.at, travel: 0, facing: true, visibleThroughBeat: true})),
} as unknown as Drawn);

it('reads the page by the mark the case home puts on a reading, and asks the browser the layout\'s own question for the wide band', () => {
  expect(readingMark).toBe('data-case-reading');
  expect(wideQuery).toBe(bandQueries(config.layout.breakpoints).wide);
  const {wide, wideMinHeight} = config.layout.breakpoints;
  expect([wideWindow(wide, wideMinHeight), wideWindow(wide - 1, wideMinHeight), wideWindow(wide, wideMinHeight - 1)]).toEqual([true, false, false]);
});

it('takes the list of reading to site from the case\'s own data in config, in its order: a case with no list has none, and neither has an unknown case', () => {
  expect(readingSites(cases, 'c-1')).toEqual([{reading: 'thinnest-wall', site: 'wall-thinnest'}, {reading: 'channels', site: 'speed-channel'}]);
  expect(readingSites(cases, 'c-2')).toEqual([]);
  expect(readingSites(cases, 'c-9')).toEqual([]);
  expect(readingSites(cases, undefined)).toEqual([]);
  expect(readingSites(null, 'c-1')).toEqual([]);
});

it('keeps one site for a reading and one reading for a site, the first written, and drops an entry that names no reading or no site', () => {
  expect(readingSites(cases, 'c-3')).toEqual([{reading: 'scar', site: 'scar-middle'}]);
});

it('gives a row to each listed reading that is on the page and to no other: a reading with no place stands without a line', () => {
  const rows = readingRows(terms, readingSites(cases, 'c-1'), true);
  expect(rows.map(r => r.anchor)).toEqual(['wall-thinnest', 'speed-channel']);
  // Recorded rhythm and Scar are on the page and are not listed.
  expect(rows).toHaveLength(2);
  // A listed reading that is not on the page has no row.
  expect(readingRows(terms.slice(0, 2), readingSites(cases, 'c-1'), true)).toEqual([]);
});

it('ends short of the term\'s left edge by the solver\'s own pad for the term\'s height, at its middle height, where the readings stand to the right of the heart', () => {
  const rows = readingRows(terms, readingSites(cases, 'c-1'), true);
  expect(rows.map(r => rowEnd(r.box, envelope, r.panel, r.middle))).toEqual([[1496, 488], [1496, 428]]);
  const lines = sourceLines(drawn([{id: 'wall-thinnest', at: [900, 700]}, {id: 'speed-channel', at: [1000, 500]}]), rows, {width: 1920, height: 1080}, undefined, true);
  expect(lines.map(l => [l.anchor, l.line])).toEqual([['wall-thinnest', [[900, 700], [1496, 488]]], ['speed-channel', [[1000, 500], [1496, 428]]]]);
});

it('ends short of the edge that faces the heart, by the same pad, where a reading stands to its left', () => {
  const [row] = readingRows([{key: 'thinnest-wall', term: [120, 480, 230, 496]}], readingSites(cases, 'c-1'), true);
  expect(rowEnd(row.box, envelope, row.panel, row.middle)).toEqual([234, 488]);
});

it('has no row below the wide layout', () => {
  expect(readingRows(terms, readingSites(cases, 'c-1'), false)).toEqual([]);
});

it('has no row for a term with no size', () => {
  expect(readingRows([{key: 'thinnest-wall', term: [1500, 480, 1500, 496]}, {key: 'channels', term: [1500, 420, 1580, 420]}], readingSites(cases, 'c-1'), true)).toEqual([]);
});
