// The reset control (lead, 5 December 2026, 3:54 to 5:03 AM MT): the last control of the bottom line, right of the speed control.
// A press tells the scene {view:'reset'} on the heart's element, the event every control in the room sends; the scene brings the
// view home (src/core/visitor-runtime.ts). A press by the pointer keeps the row's time; a press by the keyboard adds the word
// `atOnce`, for the scene to land it at once as its own key does (lead, 6:03 AM MT; kit/02B-SITE-AND-MOTION.md, "by key, instant").
// The control keeps no state of the view and listens for no key: it reads one fact from
// the scene's drawn event, "the view is at home" (`detail.atHome`), and where the event says so it is disabled and sends nothing.
// Where the event carries no such fact, it is enabled. Disabled is said with aria-disabled="true", never the native attribute:
// the control stays in the tab order and keeps the focus it holds when the view comes home under it (lead, 6:03 AM MT).
import React, {useSyncExternalStore} from 'react';
import {DRAWN} from '../../core/drawn-time';
import {resetView} from '../../copy/copy';
import {control} from '../sceneControls';
import {useBand} from '../useBand';

/** What a press by the pointer tells the scene: home, in the row's time. */
export const RESET = {view: 'reset'} as const;
/** What a press by the keyboard tells it: home at once. The word is the scene's to read; a scene that does not know it keeps the row's time. */
export const RESET_AT_ONCE = {view: 'reset', atOnce: true} as const;
type Reset = typeof RESET | typeof RESET_AT_ONCE;

/** The one fact read from a drawn event's detail: true only where the event says the view is at home. */
export const atHome = (detail: unknown): boolean =>
  typeof detail === 'object' && detail !== null && (detail as {atHome?: unknown}).atHome === true;

type Page = {
  addEventListener(type: string, fn: (e: Event) => void, capture?: boolean): void,
  removeEventListener(type: string, fn: (e: Event) => void, capture?: boolean): void,
};
/** The fact as the last drawn picture gave it, for any number of controls: one listener on the page while any of them watches.
 * Until a picture says otherwise the view is not known to be home. */
export function homeFact(page: Page | undefined) {
  let home = false;
  const watchers = new Set<() => void>();
  const drawn = (e: Event) => {
    const next = atHome((e as CustomEvent<unknown>).detail);
    if (next === home) return;
    home = next;
    watchers.forEach(tell => tell());
  };
  return {
    read: () => home,
    watch(tell: () => void) {
      if (!page) return () => {};
      if (!watchers.size) page.addEventListener(DRAWN, drawn, true);
      watchers.add(tell);
      return () => { watchers.delete(tell); if (!watchers.size) page.removeEventListener(DRAWN, drawn, true); };
    },
  };
}
const fact = homeFact(typeof document === 'undefined' ? undefined : document);

// An open circle that ends in one arrowhead and turns counter-clockwise: an arc of 300 degrees about the middle of the 24 by 24
// box, and two strokes at its end. Provisional until the look sample.
const glyphPath = 'M5.9 15.5A7 7 0 1 0 5.9 8.5M10.2 7L5.9 8.5L5.2 4.1';

/** The button itself, told what it needs: words, or the glyph with the accessible name. */
export function ResetButton({home, glyph, className, send}: {home: boolean, glyph: boolean, className?: string, send: (detail: Reset) => void}) {
  return <button type="button" className={className} data-reset-view={glyph ? 'glyph' : 'words'} aria-label={glyph ? resetView : undefined}
    aria-disabled={home ? 'true' : undefined} onClick={e => { if (!home) send(e.detail === 0 ? RESET_AT_ONCE : RESET); }}>
    {glyph ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d={glyphPath}/></svg> : resetView}
  </button>;
}

/** The control in a room: words from the medium breakpoint up, the glyph below it (the layout's own query, by `useBand`). */
export function ResetView({className}: {className?: string}) {
  const home = useSyncExternalStore(fact.watch, fact.read, () => false), glyph = useBand() === 'sheet';
  return <ResetButton home={home} glyph={glyph} className={className} send={control}/>;
}
