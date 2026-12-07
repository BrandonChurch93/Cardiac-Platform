// The layer's own code on a case home: lines from the readings to their places on the heart. Run under node on a stand-in
// page (stand-in-page.ts says what of a real page that is not). No reading of the product in a browser is made here.
//
// The lead, 4:50 PM MT, 6 December 2026: "a line ends only on a place the model holds that means the reading. No site is
// invented for the look. A reading with no such place stands without a line." "LANDING: at the right, the dt's left edge
// at its middle height". "the list of reading to site is data and lives in config/showcase.json under the case, read by
// your layer against [data-case-reading]." "MEDIUM: none below the wide layout on this screen".
// 5:08 PM MT: "Channels to channel 1 by its entrance: ACCEPTED".

import {afterEach, expect, it} from 'vitest';
import {config, demo, patients, resolveRoute, screenPath} from '../routes';
import {readingSites, wideQuery} from './case-readings';
import {drawnFor, fixture} from './fixtures';
import {drawnEvent} from './frame';
import {start} from './index';
import {arrivalMs} from './motion';
import {standIn, type StandIn} from './stand-in-page';
import {wordAttribute} from './word';

const f = fixture('wide'), tick = 1000 / 60;
const home = config.screens.find(s => s.code === 'FI-1')!;
let page: StandIn | null = null, layer: ReturnType<typeof start> | null = null;
const globals = globalThis as Record<string, unknown>, put = ['location', 'matchMedia'];
const before = Object.fromEntries(put.map(name => [name, Object.getOwnPropertyDescriptor(globals, name)]));

afterEach(() => {
  layer?.stop(); page?.leave(); layer = page = null;
  for (const name of put) { const was = before[name]; if (was) Object.defineProperty(globals, name, was); else delete globals[name]; }
});

/** The five readings of the case home's column, as the case home marks them: each a term over its value. Left, top, right, bottom of the term. */
const terms: Record<string, [number, number, number, number]> = {
  'recorded-rhythm': [1367, 276, 1607, 310], 'scar': [1367, 384, 1430, 418], 'channels': [1367, 492, 1497, 526],
  'thinnest-wall': [1367, 600, 1549, 634], 'lowest-flow-score': [1367, 708, 1617, 742],
};
/** Where the two sites rest in the fixture's picture: on the heart, to the left of the column. */
const rests: Record<string, [number, number]> = {'wall-thinnest': [1120, 707], 'speed-channel-entrance': [1182, 661]};

/** The layer on a stand-in page at this address, with the case home's column in it; shown the case home as the component's two effects do it. */
const mount = (pathname: string | null, viewport = f.viewport, asked?: (query: string) => boolean, pane?: [number, number, number, number]) => {
  if (pathname !== null) Object.defineProperty(globals, 'location', {value: {pathname}, configurable: true, writable: true});
  if (asked) Object.defineProperty(globals, 'matchMedia', {value: (query: string) => ({matches: asked(query), addEventListener() {}, removeEventListener() {}}), configurable: true, writable: true});
  const p = page = standIn(viewport);
  if (pathname !== null) { const route = resolveRoute(pathname); p.heart.setAttribute('data-case', route.kind === 'screen' ? route.patient?.slug ?? '' : ''); }
  const list = p.body.appendChild(p.make('main', {'data-screen': 'FI-1'})).appendChild(p.make('dl', {'data-case-readings': 'true'}));
  for (const [key, box] of Object.entries(terms)) {
    const reading = list.appendChild(p.make('div', {'data-case-reading': key}, [box[0], box[1], 1700, box[3] + 60]));
    reading.appendChild(p.make('dt', {}, box)); reading.appendChild(p.make('dd', {}, [box[0], box[3], 1600, box[3] + 60]));
  }
  // A pane that scrolls: the list has a box and cuts off what lies outside it.
  if (pane) { list.box = pane; (globals as {getComputedStyle: (el: unknown) => {overflowX: string, overflowY: string}}).getComputedStyle = el => ({overflowX: el === list ? 'hidden' : 'visible', overflowY: el === list ? 'auto' : 'visible'}); }
  layer = start(p.root as unknown as HTMLDivElement, p.svg as unknown as SVGSVGElement, p.words as unknown as HTMLDivElement);
  layer.show('FI-1', home.heartState);
  return p;
};
/** Pictures of the fixture's heart at rest, a sixtieth of a second apart, with the case's two sites in each, for as long as a row's line takes to come in and one second more. */
const play = (p: StandIn) => {
  for (let now = 0; now <= arrivalMs('source') + 1000; now += tick) {
    const raw = drawnFor(f, 0);
    p.send(drawnEvent, {...raw, pictureMs: now, frame: {...raw.frame, timeMs: now},
      anchors: [...raw.anchors.filter(a => !(a.id in rests)), ...Object.entries(rests).map(([id, at]) => ({id, screen: at, rest: at, travel: 0, facing: true, visibleThroughBeat: true}))]});
  }
};
const word = (p: StandIn) => p.root.getAttribute(wordAttribute);
/** Each row's line as it stands in the page: its id, then where it begins and ends. */
const lines = (p: StandIn) => p.root.querySelectorAll('[data-hairline-part]')
  .filter(el => el.getAttribute('data-hairline-kind') === 'source' && el.getAttribute('data-hairline-part') === 'line')
  .map(el => [el.getAttribute('data-hairline-id'), ...['x1', 'y1', 'x2', 'y2'].map(k => Number(el.getAttribute(k)))]);
const address = screenPath('FI-1', demo);

it('holds config to the page: the demo case lists a reading the case home marks against a site the case has, and no reading twice', () => {
  const listed = readingSites(config.cases, demo.slug), sites = config.cases.wren.sites.list.map(s => s.id);
  expect(listed).toEqual([{reading: 'thinnest-wall', site: 'wall-thinnest'}, {reading: 'channels', site: 'speed-channel-entrance'}]);
  for (const {reading, site} of listed) { expect(Object.keys(terms)).toContain(reading); expect(sites).toContain(site); }
  // The reading's key is the finding's own name as the case home writes it: lower case, a hyphen for a space.
  const keys = config.cases.wren.keyFindings.map(k => k.label.toLowerCase().replaceAll(' ', '-'));
  for (const {reading} of listed) expect(keys).toContain(reading);
});

it('draws a line from each listed reading\'s term to its site on the case home, ending short of the term\'s left edge by the solver\'s pad for the term\'s height, at its middle height, and none for the rest', () => {
  const p = mount(address);
  play(p);
  expect(word(p)).toBe('held');
  expect(lines(p)).toEqual([
    ['source:wall-thinnest', 1120, 707, 1358.5, 617],
    ['source:speed-channel-entrance', 1182, 661, 1358.5, 509],
  ]);
});

it('draws none below the wide layout: by the window\'s size where there is no browser to ask, and by the browser\'s answer where there is', () => {
  const {wide, wideMinHeight} = config.layout.breakpoints;
  const narrow = mount(address, {width: wide - 1, height: f.viewport.height});
  play(narrow);
  expect(lines(narrow)).toEqual([]);
  layer?.stop(); narrow.leave(); layer = page = null;
  const short = mount(address, {width: f.viewport.width, height: wideMinHeight - 1});
  play(short);
  expect(lines(short)).toEqual([]);
  layer?.stop(); short.leave(); layer = page = null;
  // The browser says the layout is not wide, whatever the window's size: a medium layout, not a touch size.
  const told = mount(address, f.viewport, query => query !== wideQuery && !/coarse|reduce/.test(query));
  play(told);
  expect(lines(told)).toEqual([]);
  layer?.stop(); told.leave(); layer = page = null;
  // And where it says wide, the lines stand.
  const wideTold = mount(address, f.viewport, query => !/coarse|reduce/.test(query));
  play(wideTold);
  expect(lines(wideTold)).toHaveLength(2);
});

it('draws none where the address names no case, or a case whose data lists no reading', () => {
  const nowhere = mount(null);
  play(nowhere);
  expect(lines(nowhere)).toEqual([]);
  layer?.stop(); nowhere.leave(); layer = page = null;
  const cases = mount(config.routes.app);
  play(cases);
  expect(lines(cases)).toEqual([]);
  layer?.stop(); cases.leave(); layer = page = null;
  const other = patients.find(p => p.data !== demo.data && p.screens.includes('FI-1'));
  if (!other) return;
  const there = mount(screenPath('FI-1', other));
  play(there);
  expect(lines(there)).toEqual([]);
});

it('draws no line to a reading whose term is out of sight in a pane that scrolls', () => {
  const p = mount(address, f.viewport, undefined, [1357, 189, 1847, 560]);
  play(p);
  // Thinnest wall's term lies below the pane's foot (its middle at 617); Channels' is inside it.
  expect(lines(p).map(l => l[0])).toEqual(['source:speed-channel-entrance']);
});
