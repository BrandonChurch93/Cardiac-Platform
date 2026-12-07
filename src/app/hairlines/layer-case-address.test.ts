// Which case the layer is on: the one the heart's element names, and never the browser's address. Run under node on a
// stand-in page (stand-in-page.ts says what of a real page that is not). No reading of the product in a browser is made
// here.
//
// The fault (the lead, 7:00 PM MT, 6 December 2026): "the case-home lines do not draw on the joined head", read on the
// packager's pack, where the product is served many folders down with a file named: the address there is not one of the
// product's own, and the layer, which asked the address, found no case and owed no line. The app already says which case
// it is on, on the heart's element (`data-case`, src/app/entry.tsx), from its own route; that is what the layer reads.

import {readdirSync, readFileSync} from 'node:fs';
import {afterEach, expect, it} from 'vitest';
import {config, demo, patients, screenPath} from '../routes';
import {drawnFor, fixture} from './fixtures';
import {drawnEvent} from './frame';
import {start} from './index';
import {arrivalMs} from './motion';
import {standIn, type StandIn} from './stand-in-page';
import {wordAttribute} from './word';

const f = fixture('wide'), tick = 1000 / 60;
const home = config.screens.find(s => s.code === 'FI-1')!;
let page: StandIn | null = null, layer: ReturnType<typeof start> | null = null;
const globals = globalThis as Record<string, unknown>;
const before = Object.getOwnPropertyDescriptor(globals, 'location');

afterEach(() => {
  layer?.stop(); page?.leave(); layer = page = null;
  if (before) Object.defineProperty(globals, 'location', before); else delete globals.location;
});

/** Two of the case home's readings, as the case home marks them: each a term over its value. Left, top, right, bottom of the term. */
const terms: Record<string, [number, number, number, number]> = {'channels': [1367, 492, 1497, 526], 'thinnest-wall': [1367, 600, 1549, 634]};
/** Where the two sites rest in the fixture's picture: on the heart, to the left of the column. */
const rests: Record<string, [number, number]> = {'wall-thinnest': [1120, 707], 'speed-channel-entrance': [1182, 661]};

/**
 * The layer on a stand-in page with the case home's column in it. `named` is what the heart's element says of the case
 * (null: it says nothing); `pathname` is the browser's address (null: there is none). Shown the case home as the
 * component's two effects do it.
 */
const mount = (named: string | null, pathname: string | null) => {
  if (pathname !== null) Object.defineProperty(globals, 'location', {value: {pathname}, configurable: true, writable: true});
  const p = page = standIn(f.viewport);
  if (named !== null) p.heart.setAttribute('data-case', named);
  const list = p.body.appendChild(p.make('main', {'data-screen': 'FI-1'})).appendChild(p.make('dl', {'data-case-readings': 'true'}));
  for (const [key, box] of Object.entries(terms)) {
    const reading = list.appendChild(p.make('div', {'data-case-reading': key}, [box[0], box[1], 1700, box[3] + 60]));
    reading.appendChild(p.make('dt', {}, box)); reading.appendChild(p.make('dd', {}, [box[0], box[3], 1600, box[3] + 60]));
  }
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
const lines = (p: StandIn) => p.root.querySelectorAll('[data-hairline-part]')
  .filter(el => el.getAttribute('data-hairline-kind') === 'source' && el.getAttribute('data-hairline-part') === 'line')
  .map(el => el.getAttribute('data-hairline-id'));
const both = ['source:wall-thinnest', 'source:speed-channel-entrance'];
const leave = () => { layer?.stop(); page?.leave(); layer = page = null; };

it('draws the case home\'s lines for the case the heart\'s element names, where the browser\'s address is not one of the product\'s own', () => {
  // As the packager's pack is served: many folders down, with the file named.
  const served = mount(demo.slug, '/sites/proxy/token/web/direct-files/computer/id/work/folder' + screenPath('FI-1', demo) + 'index.html');
  play(served);
  expect(word(served)).toBe('held');
  expect(lines(served)).toEqual(both);
  leave();
  // And where there is no address to ask at all.
  const none = mount(demo.slug, null);
  play(none);
  expect(lines(none)).toEqual(both);
});

it('draws none where the heart\'s element names no case or a case that lists no reading, whatever the browser\'s address says', () => {
  const address = screenPath('FI-1', demo);
  for (const named of [null, '']) {
    const p = mount(named, address);
    play(p);
    expect(lines(p)).toEqual([]);
    expect(word(p)).toBe('none');
    leave();
  }
  const other = patients.find(p => p.data !== demo.data && p.screens.includes('FI-1'));
  expect(other).toBeTruthy();
  const there = mount(other!.slug, address);
  play(there);
  expect(lines(there)).toEqual([]);
});

it('holds the layer to the app: no file of the layer reads the browser\'s address, and the app names the case on the heart\'s element before the layer is shown a screen', () => {
  const folder = 'src/app/hairlines/';
  const files = readdirSync(folder).filter(name => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name));
  expect(files).toContain('index.tsx');
  for (const name of files) expect(readFileSync(folder + name, 'utf8'), name).not.toMatch(/\blocation\b\s*\??\.\s*(pathname|href|hash|search)|\bdocument\.(URL|baseURI)\b/);
  // The app writes the case's slug on the heart's element in a layout effect, which React runs before the effect in
  // which the layer is shown its screen (`useEffect` in ./index): so the layer's first word is said of that case.
  const entry = readFileSync('src/app/entry.tsx', 'utf8');
  expect(entry).toMatch(/useLayoutEffect\(\(\)=>\{[^]{0,200}case:route\.patient\?\.slug\?\?''[^]{0,400}Object\.assign\(heart\.current\.dataset,\{screen:scene\.screen,case:scene\.case,/);
  const layerSource = readFileSync(folder + 'index.tsx', 'utf8');
  expect(layerSource).toMatch(/useEffect\(\(\) => \{ layer\.current\?\.show\(code, state\); \}, \[code, state\]\);/);
});
