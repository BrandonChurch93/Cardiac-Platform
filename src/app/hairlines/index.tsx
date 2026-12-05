// The layer that draws the heart's hairline labels. The stage mounts it once.
//
// Each frame the scene has drawn arrives as one event on the heart's element
// (`priorbeat:drawn`). Inside that event, before it returns, this layer places
// the labels (frame.ts, solver.ts), steps each label's life (motion.ts) and
// writes the result to the page. So a line and the tissue it points at are
// always of the same frame, and in capture a frame is complete when the event
// has been dispatched. React renders the empty layer; the parts inside it are
// written by hand, because they change every frame.
//
// Markers, agreed with the layout judge: `data-hairline-layer` on the layer;
// on every part `data-hairline-id`, `data-hairline-part` (line, dot, label),
// `data-hairline-kind` (label, source) and `data-hairline-state` (out, drawing,
// held, returning). A part is in the page only while it paints something.

import React, {useEffect, useRef} from 'react';
import {config} from '../routes';
import {capRatio} from '../../ui/text-floor';
import css from './hairlines.module.css';
import type {Box, Pt} from './geometry';
import {askedFor, away, calmFor, capHeight, dotRadius, drawnEvent, givingWay, heartId, hoverAt, layOut, layoutKey, linesOn, onPanel, ranked, readDrawn, rowMiddle, rowSeen, separationOf, sourceLines, spotsFor, type Hover, type Spot, type Layout, type PanelBox, type Scene, type SourceRow} from './frame';
import {countAt, labelsFor, type Label} from './labels';
import {advance, type Piece} from './lives';
import {timings, unborn, type Look, type Manner} from './motion';
import type {Size} from './solver';

const SVG = 'http://www.w3.org/2000/svg';
const viewKeys: readonly string[] = (config.motion.interactions.find(i => i.n === 23)!.values as {keys: string[]}).keys;
const touchRadius = config.layout.minTouchPx / 2;
const px = (n: number) => String(Math.round(n * 100) / 100);

/** What a piece has in the page: its line, its dot, its text. Each is there only while it paints. */
type Parts = {line: SVGLineElement | null, dot: SVGCircleElement | null, text: HTMLSpanElement | null, number: HTMLSpanElement | null, unit: HTMLSpanElement | null, at: string};
const noParts = (): Parts => ({line: null, dot: null, text: null, number: null, unit: null, at: ''});

/**
 * What a layer was showing when it was taken down. A change of screen replaces the whole stage, layer included, in one
 * step; the new layer picks this up so the old screen's labels leave as the view switch says and do not just vanish.
 * It lasts only for that step: a layer mounted any later starts with nothing.
 */
type Carried = {code: string, state: string, labels: Label[], byKey: boolean, pieces: Piece[]};
let carried: Carried | null = null;

function start(root: HTMLDivElement, svg: SVGSVGElement, words: HTMLDivElement) {
  let adopted = carried;
  carried = null;
  let pieces: Piece[] = [];
  const page = new Map<string, Parts>();
  const sizes = new Map<string, Size>(), spots = new Map<string, HTMLButtonElement>();
  let code = '', state = '', labels: Label[] = [], first = true;
  let cap = 0, ratio = 0, key = '', layout: Layout | null = null;
  let pointer: {at: Pt, touch: boolean} | null = null, lastInputWasKey = false, closedByKey = false;
  let hover: Hover = {id: null, since: 0};
  let reachable: Spot[] = [], warned = false, afterNoEnvelope = false;
  /** The selections that were away after the last layout: one of them that faces again gives way if no line is free. */
  let wasAway: string[] = [];
  const selected = new Set<string>();
  const reduced = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const measure = document.createElement('span');
  measure.className = css.measure;
  words.appendChild(measure);

  /**
   * Keep the layer's box on the viewport, so its units are the viewport's CSS pixels and a part's numbers are where it
   * paints. A fixed box is placed from the viewport unless something above it tilts or holds perspective, as the
   * workspace does below the wide size; then it is placed from that element and has to be moved back.
   */
  let shift: Pt = [0, 0], fitted = '';
  const align = (viewport: Size) => {
    const box = root.getBoundingClientRect();
    // A browser places a box in steps finer than a hundredth of a pixel, but not endlessly fine. A box that close is in
    // place: moving it again would only step it to and fro, frame after frame.
    const placed = Math.abs(box.left) < 0.01 && Math.abs(box.top) < 0.01;
    const next: Pt = placed ? shift : [shift[0] - box.left, shift[1] - box.top], fit = px(next[0]) + ',' + px(next[1]) + ',' + viewport.width + ',' + viewport.height;
    if (fit === fitted) return;
    shift = next; fitted = fit;
    root.style.left = next[0] + 'px'; root.style.top = next[1] + 'px';
    root.style.right = root.style.bottom = 'auto';
    root.style.width = viewport.width + 'px'; root.style.height = viewport.height + 'px';
  };

  /** The share of the font size a capital paints, measured in the face the browser really uses here. */
  const capShare = () => {
    try {
      const style = getComputedStyle(root), context = document.createElement('canvas').getContext('2d')!;
      context.font = '500 100px ' + style.fontFamily;
      const ink = context.measureText('H').actualBoundingBoxAscent / 100;
      if (ink > 0.3 && ink < 1) return ink;
    } catch { /* fall through to the product's own floor */ }
    return capRatio;
  };

  const sizeOf = (label: Label): Size => {
    const known = sizes.get(label.id + '\n' + label.text);
    if (known) return known;
    measure.textContent = label.text;
    const box = measure.getBoundingClientRect(), size = {width: Math.ceil(box.width), height: Math.ceil(box.height)};
    measure.textContent = '';
    sizes.set(label.id + '\n' + label.text, size);
    return size;
  };

  const boxOf = (el: Element): Box => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  /** The elements around a surface that cut off what lies outside them. Read once for each surface and each window size. */
  let clips = new WeakMap<Element, Element[]>(), clipsAt = '';
  const clippers = (el: Element): Element[] => {
    const at = window.innerWidth + ',' + window.innerHeight;
    if (at !== clipsAt) { clips = new WeakMap(); clipsAt = at; }
    let list = clips.get(el);
    if (!list) {
      list = [];
      for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
        const style = getComputedStyle(p);
        if (style.overflowX !== 'visible' || style.overflowY !== 'visible') list.push(p);
      }
      clips.set(el, list);
    }
    return list;
  };
  const panels = (): PanelBox[] => {
    const out: PanelBox[] = [];
    // Every marked surface. The guided case's pointer is marked too but is hidden from readers and is no surface.
    for (const el of document.querySelectorAll('[data-layout-role]')) {
      if (el.getAttribute('aria-hidden') === 'true' || root.contains(el)) continue;
      // What a visitor can see of it: a surface that has scrolled inside a sheet is cut off by the sheet, and the part cut off is in nobody's way.
      const box = clippers(el).reduce<Box>((b, by) => { const c = boxOf(by); return [Math.max(b[0], c[0]), Math.max(b[1], c[1]), Math.min(b[2], c[2]), Math.min(b[3], c[3])]; }, boxOf(el));
      if (box[2] > box[0] && box[3] > box[1]) out.push({role: el.getAttribute('data-layout-role')!, box});
    }
    return out;
  };
  /**
   * Two points on the row's middle line, near its two ends. A turned panel's rows slant on screen, so the middle of the
   * row's box is not the row's height at the panel's edge. The page itself is asked which pixels the row touches: every
   * element at the point, so that a neighbour painted over the row's edge does not hide the edge.
   * Asked again only when the row or its panel has moved.
   */
  const middles = new WeakMap<Element, {key: string, middle: [Pt, Pt] | null}>();
  const middleOf = (el: Element, box: Box, panel: Box): [Pt, Pt] | null => {
    const key = box.map(px).join() + '|' + panel.map(px).join(), known = middles.get(el);
    if (known?.key === key) return known.middle;
    const middle = typeof document.elementsFromPoint === 'function' ? rowMiddle(box, (x, y) => document.elementsFromPoint(x, y).some(hit => el.contains(hit))) : null;
    middles.set(el, {key, middle});
    return middle;
  };
  const rows = (): SourceRow[] => {
    const out: SourceRow[] = [];
    for (const el of document.querySelectorAll('[data-hairline-source]')) {
      const box = boxOf(el), panel = el.closest('[data-layout-role]');
      if (!(box[2] > box[0] && box[3] > box[1])) continue;
      // A row scrolled out of sight has no line: out of its panel, or out of a pane that scrolls inside the panel and carries no mark.
      const surface = panel ? boxOf(panel) : null;
      if (panel?.getAttribute('aria-hidden') === 'true' || !rowSeen(box, [...(surface ? [surface] : []), ...clippers(el).map(boxOf)])) continue;
      out.push({anchor: el.getAttribute('data-hairline-source')!, box, panel: surface, middle: surface ? middleOf(el, box, surface) : null});
    }
    return out;
  };

  const mark = (el: Element, item: Piece, part: 'line' | 'dot' | 'label') => {
    el.setAttribute('data-hairline-id', item.id);
    el.setAttribute('data-hairline-part', part);
    el.setAttribute('data-hairline-kind', item.kind);
  };
  const drop = (parts: Parts, part: 'line' | 'dot' | 'text') => {
    parts[part]?.remove();
    parts[part] = null;
    if (part === 'text') { parts.number = parts.unit = null; parts.at = ''; }
  };
  const clear = (id: string) => { const parts = page.get(id); if (parts) { drop(parts, 'line'); drop(parts, 'dot'); drop(parts, 'text'); page.delete(id); } };

  function paint(item: Piece, look: Look) {
    const g = item.shown;
    if (!g) { clear(item.id); return; }
    let parts = page.get(item.id);
    if (!parts) page.set(item.id, parts = noParts());
    const [dot, end] = g.line, phase = item.life.phase;
    if (look.line > 0 && look.stroke > 0) {
      if (!parts.line) { parts.line = document.createElementNS(SVG, 'line'); mark(parts.line, item, 'line'); svg.appendChild(parts.line); }
      const l = parts.line;
      l.setAttribute('x1', px(dot[0])); l.setAttribute('y1', px(dot[1]));
      l.setAttribute('x2', px(dot[0] + (end[0] - dot[0]) * look.line)); l.setAttribute('y2', px(dot[1] + (end[1] - dot[1]) * look.line));
      l.setAttribute('stroke-opacity', px(look.stroke));
      l.setAttribute('data-hairline-state', phase);
    } else drop(parts, 'line');
    if (look.dot > 0 && look.grow > 0) {
      if (!parts.dot) { parts.dot = document.createElementNS(SVG, 'circle'); mark(parts.dot, item, 'dot'); svg.appendChild(parts.dot); }
      const c = parts.dot;
      c.setAttribute('cx', px(dot[0])); c.setAttribute('cy', px(dot[1]));
      c.setAttribute('r', px(dotRadius(cap) * look.grow));
      c.setAttribute('fill-opacity', px(look.dot));
      c.setAttribute('data-hairline-state', phase);
    } else drop(parts, 'dot');
    if (item.label && g.box && (look.number > 0 || look.unit > 0)) {
      if (!parts.text) {
        parts.text = document.createElement('span'); parts.text.className = css.label; mark(parts.text, item, 'label');
        parts.number = document.createElement('span'); parts.unit = document.createElement('span');
        parts.unit.textContent = item.label.unit;
        parts.text.appendChild(parts.number); parts.text.appendChild(parts.unit); words.appendChild(parts.text);
      }
      const at = px(g.box[0]) + ',' + px(g.box[1]);
      if (at !== parts.at) { parts.text.style.left = px(g.box[0]) + 'px'; parts.text.style.top = px(g.box[1]) + 'px'; parts.at = at; }
      const figure = countAt(item.label, look.count);
      if (parts.number!.textContent !== figure) parts.number!.textContent = figure;
      parts.number!.style.opacity = px(look.number); parts.unit!.style.opacity = px(look.unit);
      parts.text.setAttribute('data-hairline-state', phase);
    } else drop(parts, 'text');
  }

  const toggle = (id: string) => { if (selected.has(id)) selected.delete(id); else selected.add(id); };

  /** A control on each spot whose label shows only when asked for: a click, a tap, Enter or Space. It paints nothing unless focused. */
  function reach() {
    for (const spot of reachable) {
      let b = spots.get(spot.id);
      if (!b) {
        const label = labels.find(l => l.id === spot.id)!;
        b = document.createElement('button'); b.type = 'button'; b.className = css.spot;
        b.setAttribute('data-hairline-spot', label.id); b.setAttribute('aria-label', label.text);
        // The browser's own click: a press let go on the same spot, a tap, or a key. A press dragged away is no click.
        b.addEventListener('click', () => toggle(label.id));
        words.appendChild(b); spots.set(label.id, b);
      }
      b.style.left = px(spot.screen[0]) + 'px'; b.style.top = px(spot.screen[1]) + 'px';
      const by = spot.keysOnly ? 'keyboard' : 'pointer';
      if (b.getAttribute('data-hairline-reach') !== by) { b.setAttribute('data-hairline-reach', by); b.style.pointerEvents = spot.keysOnly ? 'none' : ''; }
      // A spot reads pressed from the frame of the press: a selection that is let go on a frame is let go before this.
      b.setAttribute('aria-pressed', String(selected.has(spot.id)));
    }
    for (const [id, b] of spots) if (!reachable.some(s => s.id === id)) { b.remove(); spots.delete(id); }
    // The spots stand in the page in config's order, so that "the earlier one keeps the target" can be read from the page.
    const inOrder = reachable.map(s => spots.get(s.id)!);
    if (inOrder.some((b, i) => i > 0 && !(inOrder[i - 1].compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING))) {
      const focused = document.activeElement;
      for (const b of inOrder) words.appendChild(b);
      if (focused instanceof HTMLButtonElement && inOrder.includes(focused)) focused.focus();
    }
  }

  /** Nothing can be drawn from this frame: no part and no spot is left standing from an earlier one. */
  function blank() {
    for (const id of [...page.keys()]) clear(id);
    pieces = []; layout = null; key = ''; reachable = [];
    reach();
  }

  function onDrawn(event: Event) {
    if ((event.target as Element | null)?.id !== heartId) return;
    const viewport = {width: document.documentElement.clientWidth, height: document.documentElement.clientHeight};
    // A frame with no envelope: no part is in the page, and none is drawn from an envelope of an earlier frame.
    const drawn = readDrawn((event as CustomEvent).detail);
    if (!drawn) { afterNoEnvelope = true; blank(); return; }
    const frozen = drawn.frame.frozen;
    // The frame's own clock, or none: a frame held for study needs no clock, and any other frame without one is not drawn,
    // because a clock of the page's own could not be played again.
    if (drawn.frame.timeMs === null && !frozen) {
      if (!warned) { warned = true; console.warn('Hairline labels: the drawn frame carries no frame.timeMs, so nothing is drawn.'); }
      blank();
      return;
    }
    const now = drawn.frame.timeMs ?? 0;
    align(viewport);

    const wantCap = capHeight(viewport.height, drawn.envelope[3] - drawn.envelope[1]);
    if (wantCap !== cap) {
      cap = wantCap; ratio ||= capShare();
      root.style.setProperty('--hairline-font', px(cap / ratio) + 'px');
      sizes.clear();
    }

    // Which labels are asked for: those the screen shows at load, the selected, and the one the pointer has rested on.
    const surfaces = panels();
    const sources = rows(), sourced = sourceLines(drawn, sources, viewport);
    // A spot is offered only where its label could stand: not where a label shown at load or a row's line holds the dot's place.
    const all = Object.fromEntries(labels.map(l => [l.id, sizeOf(l)]));
    reachable = spotsFor(labels, drawn.anchors, surfaces, viewport, touchRadius, {separation: separationOf(labels, all), sources: sourced.map(s => ({at: s.line[0], travel: s.travel}))});
    hover = hoverAt(hover, pointer && !onPanel(pointer.at, surfaces) ? pointer : null, reachable.filter(s => !s.keysOnly), touchRadius, now);
    /** A selected label lets go, in the unpin time. */
    const release = (ids: readonly string[]) => {
      for (const id of ids) selected.delete(id);
      pieces = pieces.map(p => ids.includes(p.id) ? {...p, by: 'unpin' as Manner} : p);
    };
    let asked = askedFor(labels, selected, hover, now, frozen, timings.dwell);

    const sceneOf = (wanted: Label[]): Scene => ({viewport, drawn, labels: ranked(wanted, [...selected], wasAway), sizes: Object.fromEntries(wanted.map(l => [l.id, all[l.id]])), panels: surfaces, rows: sources});
    let scene = sceneOf(asked), nextKey = layoutKey(scene);
    if (nextKey !== key || !layout) {
      // A frame held for study is laid out from itself alone. A live heart that is turning keeps a label in its slot while it can.
      const before = frozen ? null : layout?.solution ?? null;
      layout = layOut(scene, before);
      // Pressed always means shown: a selected label whose dot another now shares, or that has no slot, lets go. The
      // newest selection stands, so pressing a spot beside a selected one takes its place. And the limit holds at
      // every moment: when a new line would pass it, the oldest selected label lets go. A selection that is away is
      // not counted and blocks nothing; it lets go only when it faces again and no line is free.
      const out = givingWay(layout.solution, asked, [...selected], sourced.length, wasAway);
      if (out.length) {
        release(out);
        asked = askedFor(labels, selected, hover, now, frozen, timings.dwell);
        scene = sceneOf(asked); nextKey = layoutKey(scene);
        layout = layOut(scene, before);
      }
      key = nextKey;
      wasAway = away(layout.solution, [...selected]);
    }
    // A selected label whose tissue has turned away leaves in the unpin time. It stays selected.
    const gone = away(layout.solution, [...selected]);
    if (gone.length) pieces = pieces.map(p => gone.includes(p.id) && p.by !== 'unpin' ? {...p, by: 'unpin' as Manner} : p);
    // When the envelope arrives after frames that had none, the labels come in as a fade.
    const calm: Manner = calmFor(frozen, !!reduced?.matches, afterNoEnvelope);
    afterNoEnvelope = false;
    const next = advance(pieces, linesOn(layout, drawn, asked), asked, drawn, now, {calm, closedByKey, pressed: [...selected]});
    pieces = next.pieces;
    for (const id of next.left) clear(id);
    pieces.forEach((piece, i) => paint(piece, next.looks[i]));
    reach();
  }

  const onMove = (e: PointerEvent) => { pointer = {at: [e.clientX, e.clientY], touch: e.pointerType === 'touch'}; };
  const onDown = (e: PointerEvent) => { lastInputWasKey = closedByKey = false; onMove(e); };
  // A finger lifted rests on nothing.
  const onUp = (e: PointerEvent) => { if (e.pointerType === 'touch') pointer = null; };
  const onLeave = () => { pointer = null; };
  // The pointer left the page altogether: nothing is rested on any more.
  const onOut = (e: PointerEvent) => { if (!e.relatedTarget) onLeave(); };
  const onKey = (e: KeyboardEvent) => { if (viewKeys.includes(e.key)) lastInputWasKey = true; if (e.key === 'Escape') closedByKey = true; };

  // The capture phase on the document reaches the event whenever the heart's element is made and whether or not the event bubbles.
  document.addEventListener(drawnEvent, onDrawn, true);
  window.addEventListener('pointermove', onMove, {passive: true});
  window.addEventListener('pointerdown', onDown, {passive: true});
  window.addEventListener('pointerup', onUp, {passive: true});
  window.addEventListener('pointercancel', onLeave, {passive: true});
  window.addEventListener('pointerout', onOut, {passive: true});
  window.addEventListener('keydown', onKey, true);

  return {
    /** The screen and heart state changed. Labels of the old view leave and those of the new arrive as the view switch says. */
    show(nextCode: string, nextState: string) {
      if (first && adopted) {
        ({code, state, labels, pieces} = adopted); lastInputWasKey = adopted.byKey; first = false;
      }
      adopted = null;
      const next = labelsFor(nextCode, nextState), changed = !first && (nextCode !== code || nextState !== state);
      if (changed) {
        const by: Manner = lastInputWasKey ? 'instant' : 'swap';
        const staying = new Set(next.filter(l => labels.some(o => o.id === l.id && o.text === l.text)).map(l => l.id));
        pieces = pieces.map(p => p.kind === 'label' && !staying.has(p.id) ? {...p, by} : p);
        for (const l of next) if (!staying.has(l.id) && !pieces.some(p => p.id === l.id)) pieces.push({id: l.id, kind: 'label', label: l, life: unborn, shown: null, by});
        selected.clear();
      }
      pieces = pieces.map(p => { const l = next.find(x => x.id === p.id); return l ? {...p, label: l} : p; });
      code = nextCode; state = nextState; labels = next; first = false; key = '';
    },
    stop() {
      document.removeEventListener(drawnEvent, onDrawn, true);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onLeave);
      window.removeEventListener('pointerout', onOut);
      window.removeEventListener('keydown', onKey, true);
      const mine: Carried = {code, state, labels, byKey: lastInputWasKey, pieces};
      carried = mine;
      queueMicrotask(() => { if (carried === mine) carried = null; });
      // Take out only what this layer put in.
      for (const id of [...page.keys()]) clear(id);
      for (const b of spots.values()) b.remove();
      measure.remove(); spots.clear();
    },
  };
}

// React renders the two empty holders and never their contents.
const nothing = {__html: ''};
const width = {'--hairline-width': config.layout.hairlines.widthPx + 'px'} as React.CSSProperties;

export function HairlineLayer({code, state}: {code: string, state: string}) {
  const root = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null), words = useRef<HTMLDivElement>(null);
  const layer = useRef<ReturnType<typeof start> | null>(null);
  useEffect(() => {
    const made = start(root.current!, svg.current!, words.current!);
    layer.current = made;
    return () => { made.stop(); layer.current = null; };
  }, []);
  useEffect(() => { layer.current?.show(code, state); }, [code, state]);
  return <div ref={root} className={css.layer} style={width} data-hairline-layer="">
    <svg ref={svg} className={css.lines} aria-hidden="true" focusable="false" suppressHydrationWarning dangerouslySetInnerHTML={nothing}/>
    <div ref={words} className={css.words} suppressHydrationWarning dangerouslySetInnerHTML={nothing}/>
  </div>;
}
