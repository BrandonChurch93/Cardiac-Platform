import {readFileSync} from 'node:fs';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach, expect, it} from 'vitest';
import {PRESS, PRESS_END} from '../../core/drawn-time';
import {TOUCH_ACTION} from '../../core/heart-zoom';
import {config} from '../routes';
import {drawnFor, fixture} from './fixtures';
import {drawnEvent} from './frame';
import {HairlineLayer, start} from './index';
import type {LabelSpec} from './labels';
import {arrivalMs} from './motion';
import {pressRow} from './press';
import {standIn, type StandIn} from './stand-in-page';
import {wordAttribute} from './word';

const sheet = readFileSync('src/app/hairlines/hairlines.module.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const source = readFileSync('src/app/hairlines/index.tsx', 'utf8');
const html = renderToStaticMarkup(<HairlineLayer code="FI-4" state="fused-channel"/>);

it('renders one flat layer holding one svg in viewport pixels and one holder for the words', () => {
  expect(html.match(/data-hairline-layer/g)).toHaveLength(1);
  expect(html.match(/<svg\b/g)).toHaveLength(1);
  expect(html).not.toMatch(/viewBox/i);
  expect(html).toMatch(/^<div [^>]*data-hairline-layer=""[^>]*><svg [^>]*><\/svg><div [^>]*><\/div><\/div>$/);
});

it('puts no part in the page before the scene has drawn a frame', () => {
  expect(html).not.toMatch(/data-hairline-part/);
  expect(html).not.toMatch(/<line|<circle/);
});

it('takes the line width from config and nowhere else', () => {
  expect(html).toContain('--hairline-width:' + config.layout.hairlines.widthPx + 'px');
  expect(sheet).toMatch(/\.lines line\{[^}]*stroke-width:var\(--hairline-width\)/);
  expect(sheet).toMatch(/\.lines line\{[^}]*vector-effect:non-scaling-stroke/);
  expect(sheet.match(/stroke-width/g)).toHaveLength(1);
});

it('sets label text at the weight for glass, in tabular figures, never under the text floor', () => {
  expect(sheet).toMatch(new RegExp('\\.layer\\{[^}]*font-weight:' + config.layout.text.weightOnGlass + '[;}]'));
  expect(sheet).toMatch(/\.layer\{[^}]*font-variant-numeric:tabular-nums/);
  expect(sheet).toMatch(/\.label,\.measure\{[^}]*font-variant-numeric:tabular-nums/);
  expect(sheet).toMatch(/\.layer\{[^}]*font-size:max\(var\(--text-min,0px\),var\(--hairline-font,1rem\)\)/);
  expect(sheet.match(/font-weight/g)).toHaveLength(1);
  expect(sheet.match(/font-size/g)).toHaveLength(1);
});

it('uses the interface ink only: no red, and no colour of its own', () => {
  const colours = sheet.match(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|\b(?:red|crimson|tomato|firebrick|maroon|salmon|coral|orangered)\b/gi) ?? [];
  expect(colours).toEqual(['#f3f0e9']);
  expect(source).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
});

it('never tilts, scales or boxes a part', () => {
  expect(sheet).not.toMatch(/transform|rotate|perspective|filter|backdrop/);
  expect(source).not.toMatch(/\.style\.transform|setAttribute\('transform'/);
  expect(sheet).toMatch(/\.label,\.measure\{[^}]*background:none;border:0;box-shadow:none;text-shadow:none/);
});

it('lets every press through to the heart except on a spot that can be selected', () => {
  expect(sheet).toMatch(/\.layer\{[^}]*pointer-events:none/);
  expect(sheet.match(/pointer-events:auto/g)).toHaveLength(1);
  expect(sheet).toMatch(/\.spot\{[^}]*width:var\(--touch\);height:var\(--touch\)[^}]*pointer-events:auto/);
});

it('leaves a finger that begins on a spot to the heart, as the canvas does in the application, and names it so that the room\'s rule for buttons does not win', () => {
  // The layer stands only in the application, where the scene's canvas has touch-action none (src/core/heart-zoom.ts, TOUCH_ACTION).
  expect(TOUCH_ACTION.application).toBe('none');
  expect(sheet.match(/touch-action/g)).toHaveLength(1);
  expect(sheet).toMatch(/\.layer \.spot\{touch-action:none\}/);
  // A finger's tap paints no highlight of the browser's own over the heart.
  expect(sheet).toMatch(/\.spot\{[^}]*-webkit-tap-highlight-color:transparent[^}]*\}/);
});

it('draws nothing from a frame that has no envelope and remembers no envelope', () => {
  expect(source).toMatch(/const drawn = readDrawn\(\(event as CustomEvent\)\.detail\);\s*if \(!drawn\) \{ afterNoEnvelope = true; blank\(\); return; \}/);
  expect(source).not.toMatch(/kept|Keeping|lastEnvelope/);
});

it('holds no timing or size of its own: they come from config and the measured still', () => {
  // Numbers allowed in the layer: rounding to hundredths, the canvas probe's 100 px and its sanity bounds, array indices.
  const numbers = (source.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').match(/(?<![\w.'\[])\d+(?:\.\d+)?(?![\w'\]])/g) ?? []).filter(n => !['0', '1', '2', '3', '100', '0.3', '0.01', '23'].includes(n));
  expect(numbers).toEqual([]);
  expect(source).not.toMatch(/setTimeout|setInterval|requestAnimationFrame|transition|animation/);
});

it('judges whether a row is seen against its panel and every parent that cuts it off, not against the marked panel alone', () => {
  expect(source).toMatch(/!rowSeen\(box, \[\.\.\.\(surface \? \[surface\] : \[\]\), \.\.\.clippers\(el\)\.map\(boxOf\)\]\)/);
  // No test of the row's height is left that reads the marked panel's box by itself.
  expect(source).not.toMatch(/middle < surface\[1\]|middle > surface\[3\]/);
});

// `data-hairline-press` ("down" on a spot from the scene's press to its end) is accepted by the lead for the first answer at the down.
it('marks only what the judge agreed to read', () => {
  const marks = [...new Set(source.match(/data-hairline-[a-z]+/g))].sort();
  expect(marks).toEqual(['data-hairline-id', 'data-hairline-kind', 'data-hairline-layer', 'data-hairline-part', 'data-hairline-press', 'data-hairline-source', 'data-hairline-spot', 'data-hairline-state']);
});

it('takes only the listed walls for surfaces in the labels\' way: the stage, where they stand, is not one', () => {
  // The lists are in one place (./surfaces: the walls and the not-walls). Not "every marked thing but the stage": a role
  // added later must not become a wall, or a hole, by default.
  expect(source).toMatch(/import \{inTheWay\} from '\.\/surfaces';/);
  expect(source).toMatch(/const role = el\.getAttribute\('data-layout-role'\);\n      if \(!inTheWay\(role\) \|\| el\.getAttribute\('aria-hidden'\) === 'true' \|\| root\.contains\(el\)\) continue;/);
  expect(source).not.toMatch(/role === 'stage'|role !== 'stage'/);
  expect(source).toMatch(/out\.push\(\{role: role!, box\}\);/);
});

it('cuts each crowded spot\'s target to the share nearest its own centre, and takes the pointer from no spot', () => {
  // Every other spot on the frame is asked about, whatever its place in config.
  expect(source).toMatch(/const cut = clipOf\(ownShare\(spot\.screen, reachable\.filter\(o => o !== spot\)\.map\(o => o\.screen\), touchRadius\), touchRadius\);/);
  expect(source).toMatch(/if \(b\.style\.clipPath !== cut\) b\.style\.clipPath = cut;/);
  expect(source).not.toMatch(/pointerEvents|keysOnly/);
  // The pointer's own rest is found among all the spots, nearest first.
  expect(source).toMatch(/hover = hoverAt\(hover, pointer && !onPanel\(pointer\.at, surfaces\) \? pointer : null, reachable, touchRadius, now\);/);
});

it('draws the keyboard\'s outline of a cut spot whole, on a piece of its own that takes no pointer', () => {
  // A cut target cuts its own outline with it.
  // The piece has no outline of its own in the sheet: it takes the spot's, as the page computes it (the room's rule for every button, where it holds).
  // The spot has no outline of its own in the sheet either: the one that paints in the application is the room's (src/ui/room.module.css, every button).
  expect(sheet).not.toMatch(/outline/);
  expect(sheet).not.toMatch(/\.focus\{[^}]*outline/);
  expect(sheet).not.toMatch(/\.focus[,{][^}]*\{?[^}]*outline:/);
  expect(source).toMatch(/const own = getComputedStyle\(b\);\n    ring\.style\.outline = own\.outlineWidth \+ ' ' \+ own\.outlineStyle \+ ' ' \+ own\.outlineColor; ring\.style\.outlineOffset = own\.outlineOffset;/);
  expect(sheet).toMatch(/\.focus\{[^}]*pointer-events:none[^}]*display:none/);
  expect(sheet).toMatch(/\.focus\{[^}]*width:var\(--touch\);height:var\(--touch\)[^}]*border-radius:50%/);
  expect(source).toMatch(/const shown = spot && b && b\.style\.clipPath !== '' && b\.matches\(':focus-visible'\);/);
  expect(source).toMatch(/root\.addEventListener\('focusin', outline\)/);
  expect(source).toMatch(/root\.addEventListener\('focusout', outline\)/);
  expect(source).toMatch(/root\.removeEventListener\('focusin', outline\)/);
  expect(source).toMatch(/root\.removeEventListener\('focusout', outline\)/);
});

it('moves the labels by the picture\'s time on the page\'s clock and reads the wave\'s time nowhere', () => {
  expect(source).toMatch(/const now = pageTime\(drawn\);/);
  expect(source).not.toMatch(/timeMs/);
  // A frame that is not held and has no picture time is not drawn.
  expect(source).toMatch(/if \(now === null\) \{[^}]*blank\(\);\s*return;\s*\}/);
});

it('hears the scene\'s press and its end by the names the scene gives them, and reads no scene module but that one', () => {
  expect(source).toMatch(/import \{[^}]*\bPRESS\b[^}]*\bPRESS_END\b[^}]*\baskForPicture\b[^}]*\} from '\.\.\/\.\.\/core\/drawn-time';/);
  expect(source.match(/from '\.\.\/\.\.\/core\/[^']+'/g)).toEqual(["from '../../core/drawn-time'"]);
  expect(source).toMatch(/document\.addEventListener\(PRESS, onPress, true\)/);
  expect(source).toMatch(/document\.addEventListener\(PRESS_END, onPressEnd, true\)/);
  expect(source).toMatch(/document\.removeEventListener\(PRESS, onPress, true\)/);
  expect(source).toMatch(/document\.removeEventListener\(PRESS_END, onPressEnd, true\)/);
});

it('answers a press inside the event that reports it: the spot is marked down and a picture is asked for', () => {
  expect(source).toMatch(/function onPress\(event: Event\) \{[\s\S]*?setAttribute\('data-hairline-press', 'down'\)[\s\S]*?askForPicture\([\s\S]*?\n  \}/);
  expect(source).toMatch(/function onPressEnd\(event: Event\) \{[\s\S]*?askForPicture\([\s\S]*?\n  \}/);
});

it('hands a label that opens the dot the press left, however late the first picture after the lift comes', () => {
  // Asked of the answer as it will be drawn for a spot that is selected, not as it would be for one that is not.
  expect(source).toMatch(/const stands = \[\.\.\.answers\]\.filter\(\(\[id, answer\]\) => standsWhole\(answer, now, selected\.has\(id\)\)\)\.map\(\(\[id\]\) => id\);/);
});

it('opens on a click only by key or after a press that ended "lifted", and reads selected from the selection alone', () => {
  expect(source).toMatch(/b\.addEventListener\('click', e => \{ if \(!selects\(e\.detail, lastEnd, label\.id\)\) return;/);
  expect(source).not.toMatch(/addEventListener\('click', \(\) =>/);
  expect(source.match(/aria-pressed/g)).toHaveLength(1);
  expect(source).toMatch(/b\.setAttribute\('aria-pressed', String\(selected\.has\(spot\.id\)\)\)/);
});

it('asks for the next picture while anything of its own is still moving, so a held wave does not hold a label', () => {
  expect(source).toMatch(/if \(moving\) askForPicture\(/);
});

it('asks nothing of a page that cannot name the heart: mounted where there is no scene, the layer still mounts', () => {
  // tools/early-hero-hydrate.test.tsx mounts the stage on a document with no getElementById.
  expect(source).toMatch(/const ask = \(\) => \{ const heart = document\.getElementById\?\.\(heartId\); if \(heart\) askForPicture\(heart\); \};/);
});

it('takes the window\'s box at mount, on a resize and at a change of screen, and never in the handler of a drawn frame', () => {
  const handler = source.match(/function onDrawn\(event: Event\) \{[\s\S]*?\n  \}\n/)![0];
  expect(handler).not.toMatch(/\balign\(|\bfit\(|root\.style\.(left|top|right|bottom|width|height)/);
  // At mount: before the layer listens for anything.
  expect(source).toMatch(/\n  fit\(\);\n[\s\S]*?document\.addEventListener\(drawnEvent, onDrawn, true\)/);
  expect(source).toMatch(/window\.addEventListener\('resize', fit\)/);
  expect(source).toMatch(/window\.removeEventListener\('resize', fit\)/);
  expect(source).toMatch(/show\(nextCode: string, nextState: string\) \{[\s\S]*?\n      fit\(\);[\s\S]*?\n    \},/);
});

it('passes a wheel over anything of the layer that takes the pointer on to the heart\'s canvas, and stops when the layer does', () => {
  // The layer is the figure's sibling, so a wheel over a spot never reaches the canvas by itself.
  expect(source).toMatch(/const onWheel = \(e: WheelEvent\) => \{ passWheel\(e, document\.getElementById\?\.\(heartId\)\?\.querySelector\?\.\('canvas'\), init => new WheelEvent\('wheel', init\)\); \};/);
  // Not passive: where the scene takes its copy the page must not scroll.
  expect(source).toMatch(/root\.addEventListener\('wheel', onWheel, \{passive: false\}\)/);
  expect(source).toMatch(/root\.removeEventListener\('wheel', onWheel\)/);
  expect(source.match(/'wheel'/g)).toHaveLength(3);
});

it('tells the layout every spot of the frame and whether this is a touch size, by the frame\'s own two tests', () => {
  // Ruling of the lead, 5 December 2026: a touch size is a coarse first pointer, or a window narrower than the medium
  // breakpoint. The layer asks the device for the first and gives the window to frame.ts for the second.
  expect(source).toMatch(/matchMedia\('\(pointer: coarse\)'\)/);
  // The window, by the layout's own question (frame.ts, mediumQuery), never the layer's width; with no browser to ask, the
  // band is the wide one, as in src/app/useBand.ts.
  expect(source).toMatch(/matchMedia\(mediumQuery\)/);
  expect(source).not.toMatch(/touchSize\(viewport/);
  // A row's line asks the same question (ruling of the lead, 5 December 2026): the layer hands frame.ts the browser's
  // answer both where it draws the lines and where it lays the frame out.
  expect(source).toMatch(/const wider = medium \? medium\.matches : true/);
  expect(source).toMatch(/sourceLines\(drawn, sources, viewport, undefined, wider\)/);
  expect(source).toMatch(/mediumOrWider: wider/);
  expect(source).toMatch(/touch: touchSize\(wider, !!coarse\?\.matches\)/);
  expect(source).toMatch(/spots: spotsAtRest\(reachable, labels, drawn\.anchors\)/);
  // The breakpoint is frame.ts's to read from config; the layer writes no width of its own.
  expect(source).not.toMatch(/breakpoints|\b1024\b/);
});

// The layer's word (ordered by the lead, 5 December 2026): `data-hairlines` on the layer's own element; the words are word.ts's.
it('carries the layer\'s word from the first markup, as pending, and React never writes it again', () => {
  expect(html.match(/data-hairlines=/g)).toHaveLength(1);
  expect(html).toMatch(/^<div [^>]*data-hairlines="pending"/);
  // One constant in the markup: a prop that never changes is never written again, so the word in the page is the layer's.
  expect(source.match(/data-hairlines/g)).toHaveLength(1);
  expect(source).toMatch(/data-hairline-layer="" data-hairlines=\{firstWord\}/);
});

it('writes the word and never takes it off: at each picture, at a picture without an envelope, at a change of screen and at a press', () => {
  expect(source).not.toMatch(/removeAttribute\(wordAttribute/);
  expect(source.match(/root\.setAttribute\(wordAttribute/g)).toHaveLength(1);
  // A picture with no envelope, or with no time: nothing is laid out.
  expect(source).toMatch(/function blank\(\) \{[\s\S]*?laidOut = false;[\s\S]*?say\(\);\s*\}/);
  // The last thing a picture does, after every part is painted and before the next picture is asked for.
  expect(source).toMatch(/reach\(\);\s*laidOut = true; rowsOwed = wider && sources\.length > 0;\s*\/\/[^\n]*\n\s*resting = [^\n]*\n\s*say\(\);\s*\/\/ While anything of the layer's own is still moving/);
  // A change of screen: no picture has been laid out for the new one.
  expect(source).toMatch(/if \(changed \|\| first\) \{ laidOut = false; rowsOwed = rowsInPage\(\); \}/);
  expect(source).toMatch(/fit\(\);\s*say\(\);\s*ask\(\);/);
  // A press and its end, and a click that opens or lets go: the next picture will differ.
  expect(source.match(/say\(\);\s*askForPicture\(event\.target as EventTarget\);\s*\}/g)).toHaveLength(2);
  expect(source).toMatch(/toggle\(label\.id\); say\(true\); ask\(\);/);
  // A pointer that comes to a spot or leaves one, and Escape: pending from the asking, where there is a scene to ask (layer.test.ts holds what it does).
  expect(source).toMatch(/const soon = \(\) => \{ if \(!sceneThere\(\)\) return; say\(true\); ask\(\); \};/);
  // And a scroll that asks for a picture: pending from that asking until the picture has come, whoever has the word said meanwhile.
  // And the panels of a screen that have come in: the first layout waited for them, and is pending from that asking until its picture has come (layer-arrive.test.ts holds what it does).
  expect(source.match(/\bsoon\(\);/g)).toHaveLength(5);
  expect(source).toMatch(/askedAtScroll = true; soon\(\);/);
  expect(source).toMatch(/if \(waiting === mine\) \{ waiting = null; soon\(\); \}/);
  expect(source).toMatch(/const word: Word = soon \|\| \(askedAtScroll && sceneThere\(\)\) \? 'pending' : wordFor\(/);
});

it('says its word on a page that cannot be asked for its rows: mounted where there is no scene, the layer still mounts', () => {
  // tools/early-hero-hydrate.test.tsx mounts the stage on a document with no querySelectorAll.
  expect(source).toMatch(/const rowsInPage = \(\) => typeof document\.querySelectorAll === 'function' && /);
});

// The lead, 9:10 AM MT, 5 December 2026: "Where there is no scene (WebGL refused, or no heart on the page), nothing is owed: none, not pending."
it('reads no scene where the heart\'s element is not in the page or has said it could not start, and hears it say so', () => {
  expect(source).toMatch(/const sceneThere = \(\) => \{ const heart = document\.getElementById\?\.\(heartId\); return !!heart && heart\.getAttribute\('role'\) !== 'status'; \};/);
  expect(source).toMatch(/wordFor\(\{scene: sceneThere\(\), laidOut, /);
  // The page has no named word for a scene that could not start. This is the one place that makes the heart's element
  // say so, and it is not this folder's: if it stops writing the role, this test fails and the layer's reading is void.
  const bootstrap = readFileSync('src/bootstrap.ts', 'utf8');
  expect(bootstrap).toMatch(/function failed\(element:HTMLElement\)\{[^}]*element\.setAttribute\('role','status'\);[^}]*could not start/);
  expect(bootstrap.match(/failed\(element\)/g)!.length).toBeGreaterThanOrEqual(2);
  // No event reports it, so the layer watches that one attribute, and stops watching when it stops.
  expect(source).toMatch(/failure\?\.observe\(document\.documentElement, \{attributes: true, attributeFilter: \['role'\], subtree: true\}\);/);
  expect(source).toMatch(/new MutationObserver\(records => \{ if \(records\.some\(r => \(r\.target as Element\)\.id === heartId\)\) say\(\); \}\)/);
  expect(source).toMatch(/stop\(\) \{\s*failure\?\.disconnect\(\);/);
});

// The lead, 9:10 AM MT: "Exactly one element in the document carries `data-hairlines`."
it('puts the word on the layer\'s own element and on nothing else', () => {
  expect(source.match(/setAttribute\(wordAttribute/g)).toHaveLength(1);
  expect(source).toMatch(/root\.setAttribute\(wordAttribute, word\)/);
  expect(html.match(/data-hairlines/g)).toHaveLength(1);
});

// The lead, 10:43 AM MT, 5 December 2026: "the word is `pending` from the start of a dwell that will bring a label; a label yet to
// arrive is not at rest." What the layer does with it is held by its own code in layer.test.ts; here, that the word is handed the rest.
it('counts a pointer\'s rest toward the word where that rest will bring a label: not on a page held for study, and not for a label open by choice', () => {
  const say = source.slice(source.indexOf('const say = '), source.indexOf('const say = ') + 700);
  expect(say).toMatch(/wordFor\(\{[\s\S]*?, resting\}\)/);
  expect(source).toMatch(/resting = !frozen && hover\.id !== null && !selected\.has\(hover\.id\) && now - hover\.since < timings\.dwell;\s*say\(\);/);
  // A picture without an envelope lays nothing out: no rest is counted from it.
  expect(source).toMatch(/laidOut = false; rowsOwed = rowsInPage\(\); resting = false;\s*say\(\);/);
});

// The lead, 5:50 PM MT, 5 December 2026: "from the moment a press is reported to the layer until a picture has drawn that press's dot,
// the press is answering, whatever the last picture's time; from then on `still` is asked with the time of the last picture that drew
// it." Found by the answer smoke (phone, wave running, finger): the layer was handed the down later than the down's time after the
// browser's stamp, and said `held` while no picture had yet drawn the dot.
// The layer's own code on a stand-in page (stand-in-page.ts), as in layer.test.ts. No reading of the product in a browser is made here.
const f = fixture('wide'), tick = 1000 / 60;
const fi4 = config.screens.find(s => s.code === 'FI-4')!;
const hairlines = config.layout.hairlines as {labels?: Record<string, LabelSpec[]>};
let page: StandIn | null = null, layer: ReturnType<typeof start> | null = null;
afterEach(() => { layer?.stop(); page?.leave(); layer = page = null; delete hairlines.labels; });

/** One picture of the heart as it rests, at `now` on the page's clock, as the scene's event carries it. */
const picture = (p: StandIn, now: number) => { const raw = drawnFor(f, 0); p.send(drawnEvent, {...raw, pictureMs: now, frame: {...raw.frame, timeMs: now}}); };
const word = (p: StandIn) => p.root.getAttribute(wordAttribute);
/** The dot of the pressed spot as it is in the page: its radius and strength, or null where it is not there. */
const dotOf = (p: StandIn) => { const dots = p.root.querySelectorAll('[data-hairline-part]').filter(d => d.getAttribute('data-hairline-part') === 'dot' && d.getAttribute('data-hairline-id') === 'wall-thinnest'); return dots.length ? dots.map(d => d.getAttribute('r') + ' ' + d.getAttribute('fill-opacity')).join() : null; };
/** A screen with one label at rest and one that waits to be asked for, whose spot can be pressed; pictures until the first stands. Only the test's own config is changed. */
const stoodWithASpot = () => {
  hairlines.labels = {'FI-4': [{id: 'speed-healthy', anchor: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle'}, {id: 'wall-thinnest', anchor: 'wall-thinnest', value: 'cases.wren.wall.thinnest', show: 'dwell'}]};
  const p = page = standIn(f.viewport, true);
  layer = start(p.root as unknown as HTMLDivElement, p.svg as unknown as SVGSVGElement, p.words as unknown as HTMLDivElement);
  layer.show('FI-4', fi4.heartState);
  let last = 0;
  for (let now = 0; now <= arrivalMs('draw') + 2 * tick; now += tick) picture(p, last = now);
  expect(word(p)).toBe('held');
  expect(dotOf(p)).toBe(null);
  return {p, last};
};
const press = (p: StandIn, pageMs: number) => p.send(PRESS, {version: 1, pointerId: 1, spot: 'wall-thinnest', pointer: 'touch', pageMs});

it('says pending for a press handed to it later than the down\'s time after its stamp, from the report until the first picture after it, and held after that picture', () => {
  const {p, last} = stoodWithASpot();
  // The browser stamped the down two down times before the last picture; pictures have been drawn since, and only now is the layer told.
  press(p, last - 2 * pressRow.downMs);
  expect(dotOf(p)).toBe(null);
  expect({afterTheReport: word(p)}).toEqual({afterTheReport: 'pending'});
  // The first picture after the report draws the dot whole, pressed as far as the down goes: the product's answer. From there it stands.
  picture(p, last + tick);
  const first = dotOf(p);
  expect(first).not.toBe(null);
  expect({afterTheFirstPicture: word(p)}).toEqual({afterTheFirstPicture: 'held'});
  picture(p, last + 2 * tick);
  expect(dotOf(p)).toBe(first);
  expect(word(p)).toBe('held');
});

it('says pending for a press handed to it in time until the down has run in a picture, as before', () => {
  const {p, last} = stoodWithASpot(), down = last + 1;
  press(p, down);
  expect(word(p)).toBe('pending');
  const said: [number, string | null, string | null][] = [];
  for (let now = last + tick; now <= down + pressRow.downMs + 3 * tick; now += tick) { picture(p, now); said.push([now, word(p), dotOf(p)]); }
  expect(said.every(([, , dot]) => dot !== null)).toBe(true);
  expect(said.filter(([now]) => now - down < pressRow.downMs).length).toBeGreaterThan(0);
  expect(said.filter(([now]) => now - down < pressRow.downMs).map(([, w]) => w).filter(w => w !== 'pending')).toEqual([]);
  expect(said.filter(([now]) => now - down >= pressRow.downMs).map(([, w]) => w).filter(w => w !== 'held')).toEqual([]);
  // Once the word is held the dot is the same in the next picture.
  expect(said.at(-1)![2]).toBe(said.at(-2)![2]);
});

it('says pending for the end of a press handed to it late, until the picture in which it forgets the answer', () => {
  const {p, last} = stoodWithASpot(), down = last + 1;
  press(p, down);
  let now = last;
  // Held down for longer than the down and the release together.
  for (now += tick; now <= down + pressRow.downMs + pressRow.releaseMs + 4 * tick; now += tick) picture(p, now);
  now -= tick;
  expect(word(p)).toBe('held');
  // The browser stamped the end more than the release's time before the last picture; only now is the layer told.
  p.send(PRESS_END, {version: 1, pointerId: 1, spot: 'wall-thinnest', pointer: 'touch', pageMs: now - pressRow.releaseMs - tick, why: 'left'});
  expect({afterTheReport: word(p)}).toEqual({afterTheReport: 'pending'});
  const said: [string | null, boolean][] = [];
  for (let n = 0; n < 600 && said.at(-1)?.[0] !== 'held'; n++) { now += tick; picture(p, now); said.push([word(p), dotOf(p) !== null]); }
  // Pending in every picture that still has the dot, then held in the first that has forgotten it, with the dot out of the page.
  expect(said.length).toBeGreaterThan(1);
  expect(said.slice(0, -1).map(([w]) => w).filter(w => w !== 'pending')).toEqual([]);
  expect(said.filter(([, dot]) => dot).map(([w]) => w).filter(w => w !== 'pending')).toEqual([]);
  expect(said.at(-1)).toEqual(['held', false]);
  picture(p, now + tick);
  expect([word(p), dotOf(p)]).toEqual(['held', null]);
});

// The lead, 5:43:51 AM MT, 6 December 2026: "On a page whose last picture said frozen, the layer does not wait: it lays out again
// at once from the picture it holds and says the word from that. This restates my 5 December ruling for frozen pages only; on
// every page that still draws, the layer waits for the picture exactly as before." Read BUILT before the mend (night-8, FI-4,
// ?studyFrame=0, 1920x1080): Escape turned the word pending, no picture came, and it read pending at all 31 looks of 30 s.
// Under a study frame the scene answers no request for a picture (src/core/drawn-time.test.ts holds that); no picture is sent here
// after the act.
/** A page held for study: one label stands, one waits to be asked for; the scene has drawn its pictures and draws no more. */
const heldForStudy = () => {
  hairlines.labels = {'FI-4': [{id: 'speed-healthy', anchor: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle'}, {id: 'wall-thinnest', anchor: 'wall-thinnest', value: 'cases.wren.wall.thinnest', show: 'dwell'}]};
  const p = page = standIn(f.viewport, true);
  layer = start(p.root as unknown as HTMLDivElement, p.svg as unknown as SVGSVGElement, p.words as unknown as HTMLDivElement);
  layer.show('FI-4', fi4.heartState);
  for (let n = 1; n <= 3; n++) still(p, n * tick);
  expect(word(p)).toBe('held');
  return p;
};
/** One picture of a page held for study, as the scene's event carries it. */
const still = (p: StandIn, now: number, more: Record<string, unknown> = {}) => { const raw = drawnFor(f, 0, true); p.send(drawnEvent, {...raw, pictureMs: now, frame: {...raw.frame, timeMs: now}, ...more}); };
const over = (id: string) => { const [clientX, clientY] = f.readout.anchors.find(a => a.id === id)!.screen; return {clientX, clientY, pointerType: 'mouse'}; };
const labelsIn = (p: StandIn) => p.parts().filter(part => part.part === 'label').map(l => [l.id, l.state]);

it('on a page held for study does not wait for a picture that will not come: at a pointer that comes to a spot or leaves it, and at Escape, it lays out again at once from the picture it holds, and the word is held', () => {
  const p = heldForStudy();
  expect(labelsIn(p)).toEqual([['speed-healthy', 'held']]);
  // To the spot: its label is there, whole, with no picture after.
  p.sendToWindow('pointermove', over('wall-thinnest'));
  expect({word: word(p), labels: labelsIn(p)}).toEqual({word: 'held', labels: [['speed-healthy', 'held'], ['wall-thinnest', 'held']]});
  // The browser takes the pointer away: the label is gone.
  p.sendToWindow('pointercancel');
  expect({word: word(p), labels: labelsIn(p)}).toEqual({word: 'held', labels: [['speed-healthy', 'held']]});
  // Back, and then out of the page altogether.
  p.sendToWindow('pointermove', over('wall-thinnest'));
  expect(labelsIn(p)).toEqual([['speed-healthy', 'held'], ['wall-thinnest', 'held']]);
  p.sendToWindow('pointerout', {relatedTarget: null});
  expect({word: word(p), labels: labelsIn(p)}).toEqual({word: 'held', labels: [['speed-healthy', 'held']]});
  // Escape: the word does not stay pending.
  p.sendToWindow('keydown', {key: 'Escape'});
  expect({word: word(p), labels: labelsIn(p)}).toEqual({word: 'held', labels: [['speed-healthy', 'held']]});
});

it('on a page held for study opens a label at its spot\'s click by key at once, and lets it go at the next', () => {
  const p = heldForStudy();
  const spot = () => p.words.querySelectorAll('[data-hairline-spot]').find(b => b.getAttribute('data-hairline-spot') === 'wall-thinnest')!;
  spot().hear('click', {detail: 0});
  expect({word: word(p), labels: labelsIn(p)}).toEqual({word: 'held', labels: [['speed-healthy', 'held'], ['wall-thinnest', 'held']]});
  spot().hear('click', {detail: 0});
  expect({word: word(p), labels: labelsIn(p)}).toEqual({word: 'held', labels: [['speed-healthy', 'held']]});
});

it('on a page held for study puts a row\'s line on its row again at the scroll itself, and the word is held', () => {
  const p = heldForStudy();
  const panel = p.body.appendChild(p.make('div', {'data-layout-role': 'main'}, [1338, 86, 1849, 769]));
  const row = panel.appendChild(p.make('div', {'data-hairline-source': 'row-site'}, [1360, 300, 1830, 340]));
  const site = f.readout.anchors.find(a => a.id === 'speed-channel')!.screen, at: [number, number] = [site[0] - 60, site[1] - 120], raw = drawnFor(f, 0, true);
  still(p, 4 * tick, {anchors: [...raw.anchors, {id: 'row-site', screen: at, rest: at, travel: 0, facing: true, visibleThroughBeat: true}]});
  const rowEnd = () => p.root.querySelectorAll('[data-hairline-part]').filter(el => el.getAttribute('data-hairline-kind') === 'source' && el.getAttribute('data-hairline-part') === 'line').map(el => Number(el.getAttribute('y2')));
  expect(word(p)).toBe('held');
  expect(rowEnd()).toHaveLength(1);
  const [was] = rowEnd();
  // The pane scrolls: the row is 30 px higher. No picture comes.
  row.box = [1360, 270, 1830, 310];
  p.send('scroll', undefined, panel);
  expect(rowEnd()[0]).toBeCloseTo(was - 30, 5);
  expect(word(p)).toBe('held');
});

it('waits for the picture as before once a page that was held for study draws a picture that is not: the picture it held is forgotten, and at a change of screen too', () => {
  const p = heldForStudy();
  // A picture of a page whose clock is not held for study: from now the layer waits for the next one.
  for (let n = 4; n <= 6; n++) picture(p, n * tick);
  expect(word(p)).toBe('held');
  const before = p.asked();
  p.sendToWindow('keydown', {key: 'Escape'});
  expect({word: word(p), asked: p.asked() - before}).toEqual({word: 'pending', asked: 1});
  picture(p, 7 * tick);
  expect(word(p)).toBe('held');
  // Held for study again, and then another screen: nothing is laid out from the old screen's picture.
  still(p, 8 * tick);
  expect(word(p)).toBe('held');
  layer!.show('FI-4', 'another-state');
  p.sendToWindow('keydown', {key: 'Escape'});
  expect(word(p)).toBe('pending');
});

// Smaller words (rulings of the lead, 3:00 PM MT, 6 December 2026): "only for a label that would otherwise be hidden as no-room and
// that a smaller size brings back beside the wall"; "whole pixels of capital height, the largest that fits. Floor 0.80 of the present
// size"; "dots ... follow the capital"; "the size holds through a turn, a drag and the beat; it is decided at rest, as places are";
// "one size for every label on the screen". frame.test.ts holds the choice of the size; here, that the layer takes it: its one font,
// its dots, and that it stays. The stand-in page has no font: this test alone gives the layer's measuring span words that grow with
// the font the layer has written (stand-in metrics, as fixtures.ts says of its own; no reading of the product in a browser).
import {capRatio} from '../../ui/text-floor';
import {capHeight, capsToTry, dotRadius} from './frame';
const wordsFor = (wallX: number) => {
  hairlines.labels = {'FI-4': ['speed-healthy', 'wall-thinnest', 'speed-channel'].map(id => ({id, anchor: id, value: id === 'wall-thinnest' ? 'cases.wren.wall.thinnest' : id === 'speed-healthy' ? 'cases.wren.speeds.healthyMuscle' : 'cases.wren.speeds.channel1'}))};
  const p = page = standIn(f.viewport, true);
  p.body.appendChild(p.make('div', {'data-layout-role': 'chrome'}, [0, 0, f.viewport.width, 64]));
  p.body.appendChild(p.make('div', {'data-layout-role': 'chrome'}, [0, 855, f.viewport.width, f.viewport.height]));
  p.body.appendChild(p.make('div', {'data-layout-role': 'main'}, [wallX, 64, f.viewport.width, 855]));
  layer = start(p.root as unknown as HTMLDivElement, p.svg as unknown as SVGSVGElement, p.words as unknown as HTMLDivElement);
  /** The capital height the layer's one font stands at, as the layer wrote it on its own element. */
  const capNow = () => Math.round(parseFloat(p.root.style['--hairline-font']) * capRatio);
  const span = p.words.children[0], measured: number[] = [];
  span.getBoundingClientRect = () => { const cap = capNow(), width = Math.ceil(span.textContent.length * 0.75 * cap), height = span.textContent ? Math.ceil(1.6 * cap) : 0; measured.push(cap); return {left: 0, top: 0, right: width, bottom: height, width, height, x: 0, y: 0}; };
  layer.show('FI-4', fi4.heartState);
  let last = 0;
  for (let now = 0; now <= arrivalMs('draw') + 2 * tick; now += tick) picture(p, last = now);
  expect(word(p)).toBe('held');
  const dots = () => p.root.querySelectorAll('[data-hairline-part]').filter(d => d.getAttribute('data-hairline-part') === 'dot').map(d => Number(d.getAttribute('r')));
  return {p, last, capNow, measured, dots, labels: () => labelsIn(p).map(([id]) => id).sort()};
};
const envelope = drawnFor(f, 0).envelope, laidCap = capHeight(f.viewport.height, envelope[3] - envelope[1]);

it('stands its words at the size laid where every label has room, and measures them at no other size', () => {
  const {capNow, measured, dots, labels} = wordsFor(1400);
  expect(labels()).toEqual(['speed-channel', 'speed-healthy', 'wall-thinnest']);
  expect(capNow()).toBe(laidCap);
  expect([...new Set(measured)]).toEqual([laidCap]);
  expect(dots()).toEqual([dotRadius(laidCap), dotRadius(laidCap), dotRadius(laidCap)]);
});

it('takes the largest smaller size that brings a label with no room back beside the wall: one font for every label, the dots with it, and it holds through the beat', () => {
  const {p, last, capNow, measured, dots, labels} = wordsFor(1320);
  expect(labels()).toEqual(['speed-channel', 'speed-healthy', 'wall-thinnest']);
  expect(capNow()).toBe(laidCap - 3);
  // Three pixels down is within the floor.
  expect(capsToTry(laidCap, f.viewport.height).includes(laidCap - 3)).toBe(true);
  expect(dots()).toEqual([dotRadius(laidCap - 3), dotRadius(laidCap - 3), dotRadius(laidCap - 3)]);
  // Through the beat nothing is measured again and the font does not move.
  const before = measured.length, font = p.root.style['--hairline-font'];
  for (let n = 1; n <= 60; n++) { const raw = drawnFor(f, n / 60), now = last + n * tick; p.send(drawnEvent, {...raw, pictureMs: now, frame: {...raw.frame, timeMs: now}}); expect(p.root.style['--hairline-font']).toBe(font); }
  expect(measured.length).toBe(before);
  expect(labels()).toEqual(['speed-channel', 'speed-healthy', 'wall-thinnest']);
  expect(dots()).toEqual([dotRadius(laidCap - 3), dotRadius(laidCap - 3), dotRadius(laidCap - 3)]);
});

it('leaves its words at the size laid, and the label hidden, where no size down to the floor brings it back', () => {
  const {capNow, measured, dots, labels} = wordsFor(1302);
  expect(labels()).toEqual(['speed-healthy', 'wall-thinnest']);
  expect(capNow()).toBe(laidCap);
  // It asked: every size down to the floor was measured, and none under it.
  expect([...new Set(measured)].sort((a, b) => b - a)).toEqual([laidCap, ...capsToTry(laidCap, f.viewport.height)]);
  expect(dots()).toEqual([dotRadius(laidCap), dotRadius(laidCap)]);
});

// Ruling of the lead, 4:32 PM MT, 6 December 2026: "The solver asks the rule of the width as painted, not the rounded
// one." The layer measures each label's words and rounds the box up to whole pixels; it now hands the solver the width
// as measured beside it (`Size.painted`), and the rule that words below the heart stand under their own dot is asked of
// that. Here one label has no room beside a wall and one place under the heart: the place whose box reaches its dot's
// resting x by a part of a pixel. Stand-in metrics, as above; no reading of the product in a browser.
import {resolveSpacing} from './solver';
const underItsDot = (reaches: boolean) => {
  hairlines.labels = {'FI-4': [{id: 'wall-thinnest', anchor: 'wall-thinnest', value: 'cases.wren.wall.thinnest'}]};
  const p = page = standIn(f.viewport, true), dotX = f.readout.anchors.find(a => a.id === 'wall-thinnest')!.screen[0];
  /** At a capital height: the row's slot left of the dot, the whole width that reaches the dot from it, and how far past the dot that box ends. */
  const at = (cap: number) => {
    const height = Math.ceil(1.6 * cap), {pitch, clearance} = resolveSpacing({anchors: [{id: 'a', screen: [0, 0], facing: true}], sizes: {a: {width: 1, height}}});
    const slot = Math.floor((dotX - Math.ceil(6 * 0.75 * cap)) / pitch) * pitch, width = Math.ceil(dotX - slot), past = width - (dotX - slot);
    // Painted, the words end a part of a pixel short of the dot, or half way between the dot and the box's edge.
    return {height, slot, width, clearance, painted: reaches ? width - past / 2 : dotX - slot - Math.min(0.4, (1 - past) / 2)};
  };
  const laid = at(laidCap);
  p.body.appendChild(p.make('div', {'data-layout-role': 'chrome'}, [0, 0, f.viewport.width, 64]));
  p.body.appendChild(p.make('div', {'data-layout-role': 'chrome'}, [0, 1000, f.viewport.width, f.viewport.height]));
  // A wall hard against the heart's right, and a surface under the heart that closes every slot right of that one.
  p.body.appendChild(p.make('div', {'data-layout-role': 'main'}, [envelope[2] + 4, 64, f.viewport.width, envelope[3]]));
  p.body.appendChild(p.make('div', {'data-layout-role': 'chrome'}, [laid.slot + laid.width + laid.clearance + 0.1, envelope[3] + 1, f.viewport.width, 1000]));
  layer = start(p.root as unknown as HTMLDivElement, p.svg as unknown as SVGSVGElement, p.words as unknown as HTMLDivElement);
  const capNow = () => Math.round(parseFloat(p.root.style['--hairline-font']) * capRatio), span = p.words.children[0];
  span.getBoundingClientRect = () => { const m = at(capNow()), width = span.textContent ? m.painted : 0, height = span.textContent ? m.height : 0; return {left: 0, top: 0, right: width, bottom: height, width, height, x: 0, y: 0}; };
  layer.show('FI-4', fi4.heartState);
  for (let now = 0; now <= arrivalMs('draw') + 2 * tick; now += tick) picture(p, now);
  expect(word(p)).toBe('held');
  const label = p.words.children.find(el => el.getAttribute('data-hairline-part') === 'label');
  return {laid, dotX, shown: labelsIn(p).map(([id]) => id), left: label ? parseFloat(label.style.left) : null, capNow};
};

it('stands words under their dot in the one place there is, where the painted words reach the dot', () => {
  const {laid, dotX, shown, left, capNow} = underItsDot(true);
  expect(shown).toEqual(['wall-thinnest']);
  expect(capNow()).toBe(laidCap);
  expect(left).toBe(laid.slot);
  // The box reaches the dot and so do the words as painted.
  expect(laid.slot + laid.painted).toBeGreaterThanOrEqual(dotX);
  expect(laid.slot + laid.width).toBeGreaterThan(laid.slot + laid.painted);
});

it('hides the label where only the rounded box reaches the dot and the painted words end short of it', () => {
  const {laid, dotX, shown} = underItsDot(false);
  // The same place and the same whole-pixel box; only the width as painted differs.
  expect(Math.ceil(laid.painted)).toBe(laid.width);
  expect(laid.slot + laid.width).toBeGreaterThanOrEqual(dotX);
  expect(laid.slot + laid.painted).toBeLessThan(dotX);
  expect(shown).toEqual([]);
});
