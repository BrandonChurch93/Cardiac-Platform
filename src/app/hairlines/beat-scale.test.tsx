import {readFileSync} from 'node:fs';
import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {expect, it, vi} from 'vitest';
import {config, demo} from '../routes';
import {beatSetup, createBeat} from '../beat';
import {schematic} from '../Wave';
import {beatScaleKey, beatScaleMinPx, followLine, hearFonts, rateWordsDrawn, type LineMeasure} from './beat-scale';

// The line asks the hook whether the rate's words are drawn; here a double answers it, so both pictures can be read.
const words = vi.hoisted(() => ({drawn: true}));
vi.mock('./beat-scale', async load => ({...await load<typeof import('./beat-scale')>(), useRateWords: () => ({drawn: words.drawn, words: {current: null}})}));
const {BeatLine} = await import('../BeatLine');

const min = beatScaleMinPx();
const line = (scalePx: number, wordsPx = 50, gapPx = 8, linePx = 300): LineMeasure => ({scalePx, wordsPx, gapPx, linePx});

it('reads the least width of the scale from the config by name, and holds no number of its own', () => {
  expect(beatScaleKey).toBe('layout.phone.beatScaleMinPx');
  expect(min).toBe(config.layout.phone.beatScaleMinPx);
  expect(beatScaleMinPx({layout: {phone: {beatScaleMinPx: 61}}})).toBe(61);
});

it('takes an absent key for an error that names it, never for a stand-in number', () => {
  for (const phone of [{}, {beatScaleMinPx: null}, {beatScaleMinPx: '88'}, {beatScaleMinPx: Number.NaN}, {beatScaleMin: 88}])
    expect(() => beatScaleMinPx({layout: {phone}})).toThrow('config key layout.phone.beatScaleMinPx is missing');
});

it('says in the config what the key measures and that its number is provisional, in one sentence beside the layout\'s others', () => {
  const sentences = config.layout.about.split(/(?<=\.) (?=[A-Za-z])/).filter(s => s.includes('beatScaleMinPx'));
  expect(sentences).toHaveLength(1);
  expect(sentences[0]).toMatch(/^phone\.beatScaleMinPx is the least width, in CSS pixels, of /);
  expect(sentences[0]).toContain('PROVISIONAL at ' + min);
});

it('draws the words while the scale, measured with them drawn, keeps the least width', () => {
  expect(rateWordsDrawn(line(min), true, min)).toBe(true);
  expect(rateWordsDrawn(line(min + 40), true, min)).toBe(true);
  expect(rateWordsDrawn(line(min - 0.1), true, min)).toBe(false);
  expect(rateWordsDrawn(line(0), true, min)).toBe(false);
});

it('draws them again only where the scale would keep the least width with the words and one gap back on the line', () => {
  // Not drawn, the scale has the words' room and one gap more.
  expect(rateWordsDrawn(line(min + 50 + 8), false, min)).toBe(true);
  expect(rateWordsDrawn(line(min + 50 + 8 - 0.1), false, min)).toBe(false);
  expect(rateWordsDrawn(line(min + 50), false, min)).toBe(false);
  // The two answers agree at one line: drawn at a scale of exactly the least, and not drawn at that scale and the words' room.
  expect(rateWordsDrawn(line(min, 50, 8), true, min)).toBe(rateWordsDrawn(line(min + 58, 50, 8), false, min));
});

it('decides at the first reading, and again only when the line\'s own width has changed', () => {
  let now = line(min - 12, 50, 8, 320);
  const told: boolean[] = [], follow = followLine(() => now, min, drawn => told.push(drawn));
  expect(follow.drawn()).toBe(true);
  // The first reading: the scale is under the least with the words drawn, so they are not drawn.
  follow.read();
  expect([follow.drawn(), told]).toEqual([false, [false]]);
  // The words gone, the scale has their room. The line is as wide as it was: nothing is decided again, whatever is measured.
  now = line(min - 12 + 58, 50, 8, 320); follow.read();
  now = line(min + 400, 50, 8, 320); follow.read();
  expect([follow.drawn(), told]).toEqual([false, [false]]);
  // A wider line that holds both: drawn again, told once.
  now = line(min + 58, 50, 8, 378); follow.read();
  expect([follow.drawn(), told]).toEqual([true, [false, true]]);
  now = line(min, 50, 8, 378); follow.read();
  expect(told).toEqual([false, true]);
  // Narrower again.
  now = line(min - 30, 50, 8, 348); follow.read();
  expect([follow.drawn(), told]).toEqual([false, [false, true, false]]);
});

it('tells nobody where a reading changes nothing, and reads nothing where the line cannot be measured', () => {
  const told: boolean[] = [];
  const wide = followLine(() => line(min + 200), min, drawn => told.push(drawn));
  wide.read(); wide.read();
  expect([wide.drawn(), told]).toEqual([true, []]);
  const none = followLine(() => null, min, drawn => told.push(drawn));
  none.read();
  expect([none.drawn(), told]).toEqual([true, []]);
});

it('decides again when a font has come, though the line is as wide as it was', () => {
  // Drawn at the first reading: with the words as the first face makes them the scale keeps the least.
  let now = line(min, 50, 8, 320);
  const told: boolean[] = [], follow = followLine(() => now, min, drawn => told.push(drawn));
  follow.read();
  expect([follow.drawn(), told]).toEqual([true, []]);
  // The font comes and the words are 12 px wider. The scale is 12 px narrower; the line is as wide as it was, so a
  // reading for the line's width decides nothing.
  now = line(min - 12, 62, 8, 320); follow.read();
  expect([follow.drawn(), told]).toEqual([true, []]);
  // The reading for the font decides whatever the line's width: the words are not drawn.
  follow.again();
  expect([follow.drawn(), told]).toEqual([false, [false]]);
  // The words gone, the scale has their room and the gap. Nothing is decided again for the line's width.
  now = line(min - 12 + 62 + 8, 62, 8, 320); follow.read();
  expect([follow.drawn(), told]).toEqual([false, [false]]);
  // The other way: a font that leaves the words 12 px narrower lets them back, where the scale keeps the least with them.
  now = line(min - 12 + 62 + 8, 50, 8, 320); follow.again();
  expect([follow.drawn(), told]).toEqual([true, [false, true]]);
});

it('tells nobody where a font changes nothing, decides nothing where the line cannot be measured, and holds the width it decided at', () => {
  let now: LineMeasure | null = line(min + 200, 50, 8, 320);
  const told: boolean[] = [], follow = followLine(() => now, min, drawn => told.push(drawn));
  follow.again(); follow.again();
  expect([follow.drawn(), told]).toEqual([true, []]);
  now = null; follow.again();
  expect([follow.drawn(), told]).toEqual([true, []]);
  // The reading for the font is a decision at that width: the same width asks for no other, a new width does.
  now = line(min + 200, 50, 8, 400); follow.again();
  now = line(min - 1, 50, 8, 400); follow.read();
  expect([follow.drawn(), told]).toEqual([true, []]);
  now = line(min - 1, 50, 8, 399); follow.read();
  expect([follow.drawn(), told]).toEqual([false, [false]]);
});

it('hears each time the page\'s fonts say that a load is done, and no more once it is told to stop', () => {
  const fonts = new EventTarget(); let came = 0;
  const stop = hearFonts(fonts, () => { came++; });
  fonts.dispatchEvent(new Event('loading')); fonts.dispatchEvent(new Event('loadingerror'));
  expect(came).toBe(0);
  fonts.dispatchEvent(new Event('loadingdone')); fonts.dispatchEvent(new Event('loadingdone'));
  expect(came).toBe(2);
  stop(); fonts.dispatchEvent(new Event('loadingdone'));
  expect(came).toBe(2);
  // A page that has no set of fonts is left alone, and stopping there is no error.
  for (const none of [undefined, null]) expect(() => hearFonts(none, () => { came++; })()).not.toThrow();
  expect(came).toBe(2);
});

it('SOURCE TEXT: the line reads for its width when its width changes and again when a font has come, and lets go of both', () => {
  const hook = readFileSync('src/app/hairlines/beat-scale.ts', 'utf8').split('export function useRateWords')[1];
  expect(hook).toContain('new ResizeObserver(() => follow.read())');
  expect(hook).toContain('hearFonts(span.ownerDocument.fonts, () => follow.again())');
  expect(hook).toMatch(/return \(\) => \{ sizes\?\.disconnect\(\); fonts\(\); \};/);
});

it('keeps the rate in the line for a screen reader when its words are not drawn', () => {
  const beat = createBeat(beatSetup(demo)), rate = config.cases.wren.patient.restingRate, text = rate.value + ' ' + rate.unit;
  words.drawn = true;
  const drawn = render(<BeatLine beat={beat} trace={schematic}/>);
  expect(drawn).toMatch(new RegExp('<span class="([^"]*)" data-beat-rate="true">' + text + '</span>'));
  const shown = drawn.match(/<span class="([^"]*)" data-beat-rate="true">/)![1].split(' ');
  words.drawn = false;
  const unseen = render(<BeatLine beat={beat} trace={schematic}/>);
  // The same words in the same place with the same mark, and under the sheet's own rule for words that only a screen reader gets.
  expect(unseen).toMatch(new RegExp('<span class="([^"]*)" data-beat-rate="true">' + text + '</span>'));
  const hidden = unseen.match(/<span class="([^"]*)" data-beat-rate="true">/)![1].split(' ');
  const sr = unseen.match(/<span class="([^"]*)">Playback speed<\/span>/)![1];
  expect(hidden).toEqual([...shown, sr]);
  expect(unseen).not.toMatch(/<span[^>]*(?:hidden|aria-hidden)[^>]*data-beat-rate|data-beat-rate="[^"]*"[^>]*(?:hidden|aria-hidden)/);
  // That rule takes the words out of the line's flow and out of sight, and not out of the page.
  const css = readFileSync('src/ui/phone.module.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), rule = css.match(/(?:^|\})\s*\.sr\{([^}]*)\}/)![1];
  expect(rule).toContain('position:absolute'); expect(rule).toContain('width:1px'); expect(rule).toContain('overflow:hidden');
  expect(rule).not.toMatch(/display:none|visibility:hidden/);
  // And the line itself is unchanged where the words are drawn or not: one name, the same controls.
  const bare = (html: string) => html.replace(/<span class="[^"]*" data-beat-rate="true">/, '<span>');
  expect(bare(unseen)).toBe(bare(drawn));
});
