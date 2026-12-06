// The heartbeat line's time scale and the resting rate's words (the lead's order C, 3:04 PM MT, 5 December 2026).
//
// The scale is the trace and the scrubber on their one axis. It is never under `layout.phone.beatScaleMinPx` wide. Where
// the line cannot hold both the rate's words and a scale of that width, the words are not drawn and the scale takes
// their room. The line measures itself (BeatLine.tsx): nothing here knows a screen's size or a band's name.
//
// - Decided before the first picture a visitor sees: the first reading is made in the commit that mounts the line, so
//   no picture holds words that the next one takes away.
// - Read again when the line's own width changes: taking the words away or putting them back does not change the
//   line's width, so one decision cannot call for its own undoing.
// - Read once more each time the page's fonts say that a load is done, whatever the line's width: a font that comes
//   after the first reading changes the words' width and not the line's. Such a change is made after a picture has
//   gone out; the first reading could not know the face.
// - Not drawn, the words stay in the page for a screen reader, in the same place (BeatLine.tsx, the sheet's `.sr`).
//
// Nothing here holds a number of its own: the key absent from the file is an error that names it.
// What this does not do: it does not wait for a font before the first reading, and it hears of no change of the
// words' width other than a font's load.
import {useLayoutEffect, useRef, useState, type RefObject} from 'react';
import {flushSync} from 'react-dom';
import {config} from '../routes';

export const beatScaleKey = 'layout.phone.beatScaleMinPx';
type Source = {layout: {phone: object}};

/** The least width of the scale, in CSS px, from the config. */
export function beatScaleMinPx(source: Source = config): number {
  const value = (source.layout.phone as Record<string, unknown>).beatScaleMinPx;
  if (typeof value !== 'number' || !Number.isFinite(value)) throw Error('config key ' + beatScaleKey + ' is missing');
  return value;
}

/**
 * The line as it measures itself, in CSS px: the scale as it lies now; the words' own width, drawn or not; the gap the
 * line keeps between two of its things; and the line's own width.
 */
export type LineMeasure = {scalePx: number, wordsPx: number, gapPx: number, linePx: number};

/**
 * Whether the rate's words are drawn. `drawn`: whether they are drawn in the line as measured. Drawn, they stay while
 * the scale keeps the least width. Not drawn, the scale has their room and one gap more, and they come back only where
 * the scale would keep the least width without both.
 */
export function rateWordsDrawn(line: LineMeasure, drawn: boolean, minPx: number): boolean {
  return (drawn ? line.scalePx : line.scalePx - line.wordsPx - line.gapPx) >= minPx;
}

/**
 * Follows one line. `read` decides at the first call, and after that only where the line's width is not the one the last
 * decision was made at. `again` decides whatever the line's width: it is for a cause that changes the words' width and
 * not the line's. `tell` hears a decision only when it changes what is drawn. A line that cannot be measured (`measure`
 * gives null) decides nothing.
 */
export function followLine(measure: () => LineMeasure | null, minPx: number, tell: (drawn: boolean) => void, drawn = true) {
  let decidedAt: number | null = null;
  const decide = (line: LineMeasure) => {
    decidedAt = line.linePx;
    const next = rateWordsDrawn(line, drawn, minPx);
    if (next !== drawn) { drawn = next; tell(next); }
  };
  return {
    drawn: () => drawn,
    read() { const line = measure(); if (line && line.linePx !== decidedAt) decide(line); },
    again() { const line = measure(); if (line) decide(line); },
  };
}

/** The page's set of fonts, as far as it is heard here: the browser's `document.fonts`. */
export type FontsHeard = Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;

/**
 * Calls `came` each time the page's fonts say that a load is done (the set's `loadingdone`), and returns the way to
 * stop hearing. A page with no such set is left alone.
 */
export function hearFonts(fonts: FontsHeard | null | undefined, came: () => void): () => void {
  if (!fonts || typeof fonts.addEventListener !== 'function') return () => {};
  const done = () => came();
  fonts.addEventListener('loadingdone', done);
  return () => fonts.removeEventListener('loadingdone', done);
}

/** The words' own width, whether their box is drawn or held to the one pixel of `.sr`: the width of what the box holds. */
function widthOfWords(words: HTMLElement): number {
  const range = words.ownerDocument.createRange();
  range.selectNodeContents(words);
  return range.getBoundingClientRect().width;
}

/**
 * For the line: whether the rate's words are drawn, and the ref it hangs on the words. `text` is the words (null where
 * the record has no rate); other words are measured anew. The line is the words' parent, and its scale is the label
 * in it that holds the scrubber: the label itself is left as it is written (src/ui/field-touch.test.ts reads it).
 */
export function useRateWords(text: string | null): {drawn: boolean, words: RefObject<HTMLSpanElement | null>} {
  const words = useRef<HTMLSpanElement>(null), minPx = beatScaleMinPx();
  const [drawn, setDrawn] = useState(true), now = useRef(true);
  useLayoutEffect(() => {
    const span = words.current, line = span?.parentElement, axis = line?.querySelector('input[type="range"]')?.closest('label');
    if (text === null || !axis || !span || !line) return;
    // In the commit, React draws the change before the browser paints. In a size callback it would wait for a later task,
    // and a picture would go out between: there the change is made at once.
    let atOnce = false;
    const follow = followLine(() => ({scalePx: axis.getBoundingClientRect().width, wordsPx: widthOfWords(span), gapPx: parseFloat(getComputedStyle(line).columnGap) || 0, linePx: line.getBoundingClientRect().width}),
      minPx, next => { now.current = next; if (atOnce) flushSync(() => setDrawn(next)); else setDrawn(next); }, now.current);
    follow.read();
    atOnce = true;
    const fonts = hearFonts(span.ownerDocument.fonts, () => follow.again());
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => follow.read());
    sizes?.observe(line);
    return () => { sizes?.disconnect(); fonts(); };
  }, [text, minPx]);
  return {drawn, words};
}
