import {readFileSync} from 'node:fs';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect, it} from 'vitest';
import {TOUCH_ACTION} from '../../core/heart-zoom';
import {config} from '../routes';
import {HairlineLayer} from './index';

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
  expect(source).toMatch(/reach\(\);\s*laidOut = true; rowsOwed = wider && sources\.length > 0; pictureAt = now;\s*\/\/[^\n]*\n\s*resting = [^\n]*\n\s*say\(\);\s*\/\/ While anything of the layer's own is still moving/);
  // A change of screen: no picture has been laid out for the new one.
  expect(source).toMatch(/if \(changed \|\| first\) \{ laidOut = false; rowsOwed = rowsInPage\(\); \}/);
  expect(source).toMatch(/fit\(\);\s*say\(\);\s*ask\(\);/);
  // A press and its end, and a click that opens or lets go: the next picture will differ.
  expect(source.match(/say\(\);\s*askForPicture\(event\.target as EventTarget\);\s*\}/g)).toHaveLength(2);
  expect(source).toMatch(/toggle\(label\.id\); say\(true\); ask\(\);/);
  // A pointer that comes to a spot or leaves one, and Escape: pending from the asking, where there is a scene to ask (layer.test.ts holds what it does).
  expect(source).toMatch(/const soon = \(\) => \{ if \(!sceneThere\(\)\) return; say\(true\); ask\(\); \};/);
  // And a scroll that asks for a picture: pending from that asking until the picture has come, whoever has the word said meanwhile.
  expect(source.match(/\bsoon\(\);/g)).toHaveLength(4);
  expect(source).toMatch(/askedAtScroll = true; soon\(\);/);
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
