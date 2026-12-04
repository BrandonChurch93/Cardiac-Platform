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
import {askedFor, capHeight, dotRadius, drawnEvent, heartId, hoverAt, layOut, layoutKey, linesOn, readDrawn, spotAt, type DrawnLine, type Hover, type Layout, type PanelBox, type Scene, type SourceRow} from './frame';
import {countAt, labelsFor, type Label} from './labels';
import {gone, lookAt, step, timings, unborn, type Life, type Look, type Manner} from './motion';
import type {Size} from './solver';

const SVG = 'http://www.w3.org/2000/svg';
const viewKeys: readonly string[] = (config.motion.interactions.find(i => i.n === 23)!.values as {keys: string[]}).keys;
const touchRadius = config.layout.minTouchPx / 2;
const px = (n: number) => String(Math.round(n * 100) / 100);

type Item = {
  id: string, kind: 'label' | 'source', label: Label | null, life: Life,
  /** The geometry this item is drawn with. It changes only while the item is out, so a label never slides. */
  shown: DrawnLine | null,
  /** The manner of this item's next arrival, when a change of view or a key decided it. */
  by: Manner | null,
  line: SVGLineElement | null, dot: SVGCircleElement | null, text: HTMLSpanElement | null, number: HTMLSpanElement | null, unit: HTMLSpanElement | null,
  at: string,
};

/**
 * What a layer was showing when it was taken down. A change of screen replaces the whole stage, layer included, in one
 * step; the new layer picks this up so the old screen's labels leave as the view switch says and do not just vanish.
 * It lasts only for that step: a layer mounted any later starts with nothing.
 */
type Carried = {code: string, state: string, labels: Label[], byKey: boolean, items: Pick<Item, 'id' | 'kind' | 'label' | 'life' | 'shown' | 'by'>[]};
let carried: Carried | null = null;

function start(root: HTMLDivElement, svg: SVGSVGElement, words: HTMLDivElement) {
  let adopted = carried;
  carried = null;
  const items = new Map<string, Item>();
  const sizes = new Map<string, Size>(), spots = new Map<string, HTMLButtonElement>();
  let code = '', state = '', labels: Label[] = [], first = true;
  let cap = 0, ratio = 0, key = '', layout: Layout | null = null;
  let pointer: {at: Pt, touch: boolean} | null = null, pressed: string | null = null, lastInputWasKey = false, closedByKey = false;
  let hover: Hover = {id: null, since: 0};
  let live: {id: string, screen: Pt}[] = [];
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
    const next: Pt = [shift[0] - box.left, shift[1] - box.top], fit = px(next[0]) + ',' + px(next[1]) + ',' + viewport.width + ',' + viewport.height;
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
  const panels = (): PanelBox[] => {
    const out: PanelBox[] = [];
    // Every marked surface. The guided case's pointer is marked too but is hidden from readers and is no surface.
    for (const el of document.querySelectorAll('[data-layout-role]')) {
      if (el.getAttribute('aria-hidden') === 'true' || root.contains(el)) continue;
      const box = boxOf(el);
      if (box[2] > box[0] && box[3] > box[1]) out.push({role: el.getAttribute('data-layout-role')!, box});
    }
    return out;
  };
  const rows = (): SourceRow[] => {
    const out: SourceRow[] = [];
    for (const el of document.querySelectorAll('[data-hairline-source]')) {
      const box = boxOf(el), panel = el.closest('[data-layout-role]');
      if (!(box[2] > box[0] && box[3] > box[1])) continue;
      // A row scrolled out of its panel has no line.
      if (panel) { const p = boxOf(panel), middle = (box[1] + box[3]) / 2; if (middle < p[1] || middle > p[3]) continue; }
      out.push({anchor: el.getAttribute('data-hairline-source')!, box});
    }
    return out;
  };

  const mark = (el: Element, item: Item, part: 'line' | 'dot' | 'label') => {
    el.setAttribute('data-hairline-id', item.id);
    el.setAttribute('data-hairline-part', part);
    el.setAttribute('data-hairline-kind', item.kind);
  };
  const drop = (item: Item, part: 'line' | 'dot' | 'text') => {
    item[part]?.remove();
    item[part] = null;
    if (part === 'text') { item.number = item.unit = null; item.at = ''; }
  };

  function paint(item: Item, look: Look) {
    const g = item.shown;
    if (!g) { drop(item, 'line'); drop(item, 'dot'); drop(item, 'text'); return; }
    const [dot, end] = g.line, phase = item.life.phase;
    if (look.line > 0 && look.stroke > 0) {
      if (!item.line) { item.line = document.createElementNS(SVG, 'line'); mark(item.line, item, 'line'); svg.appendChild(item.line); }
      const l = item.line;
      l.setAttribute('x1', px(dot[0])); l.setAttribute('y1', px(dot[1]));
      l.setAttribute('x2', px(dot[0] + (end[0] - dot[0]) * look.line)); l.setAttribute('y2', px(dot[1] + (end[1] - dot[1]) * look.line));
      l.setAttribute('stroke-opacity', px(look.stroke));
      l.setAttribute('data-hairline-state', phase);
    } else drop(item, 'line');
    if (look.dot > 0 && look.grow > 0) {
      if (!item.dot) { item.dot = document.createElementNS(SVG, 'circle'); mark(item.dot, item, 'dot'); svg.appendChild(item.dot); }
      const c = item.dot;
      c.setAttribute('cx', px(dot[0])); c.setAttribute('cy', px(dot[1]));
      c.setAttribute('r', px(dotRadius(cap) * look.grow));
      c.setAttribute('fill-opacity', px(look.dot));
      c.setAttribute('data-hairline-state', phase);
    } else drop(item, 'dot');
    if (item.label && g.box && (look.number > 0 || look.unit > 0)) {
      if (!item.text) {
        item.text = document.createElement('span'); item.text.className = css.label; mark(item.text, item, 'label');
        item.number = document.createElement('span'); item.unit = document.createElement('span');
        item.unit.textContent = item.label.unit;
        item.text.appendChild(item.number); item.text.appendChild(item.unit); words.appendChild(item.text);
      }
      const at = px(g.box[0]) + ',' + px(g.box[1]);
      if (at !== item.at) { item.text.style.left = px(g.box[0]) + 'px'; item.text.style.top = px(g.box[1]) + 'px'; item.at = at; }
      const figure = countAt(item.label, look.count);
      if (item.number!.textContent !== figure) item.number!.textContent = figure;
      item.number!.style.opacity = px(look.number); item.unit!.style.opacity = px(look.unit);
      item.text.setAttribute('data-hairline-state', phase);
    } else drop(item, 'text');
  }

  const toggle = (id: string) => { if (selected.has(id)) selected.delete(id); else selected.add(id); };

  /** A focusable control on each spot whose label shows only when asked for. It paints nothing unless focused. */
  function reach() {
    const wanted = new Set<string>();
    for (const label of labels) {
      if (label.show !== 'dwell') continue;
      const dot = live.find(a => a.id === label.anchor);
      // Two spots closer than a fingertip: the one earlier in config's order keeps the target.
      if (!dot || [...wanted].some(id => { const o = live.find(a => a.id === labels.find(l => l.id === id)!.anchor)!; return Math.hypot(o.screen[0] - dot.screen[0], o.screen[1] - dot.screen[1]) < touchRadius; })) continue;
      wanted.add(label.id);
      let b = spots.get(label.id);
      if (!b) {
        b = document.createElement('button'); b.type = 'button'; b.className = css.spot;
        b.setAttribute('data-hairline-spot', label.id); b.setAttribute('aria-label', label.text);
        // A press with a pointer is settled where it is released (below). This is the keyboard's way in: Enter or Space.
        b.addEventListener('click', e => { if (e.detail === 0) toggle(label.id); });
        words.appendChild(b); spots.set(label.id, b);
      }
      b.style.left = px(dot.screen[0]) + 'px'; b.style.top = px(dot.screen[1]) + 'px';
      b.setAttribute('aria-pressed', String(selected.has(label.id)));
    }
    for (const [id, b] of spots) if (!wanted.has(id)) { b.remove(); spots.delete(id); }
  }

  function onDrawn(event: Event) {
    if ((event.target as Element | null)?.id !== heartId) return;
    const drawn = readDrawn((event as CustomEvent).detail);
    if (!drawn) return;
    const now = drawn.frame.timeMs ?? event.timeStamp, frozen = drawn.frame.frozen;
    const viewport = {width: document.documentElement.clientWidth, height: document.documentElement.clientHeight};
    align(viewport);

    const wantCap = capHeight(viewport.height, drawn.envelope[3] - drawn.envelope[1]);
    if (wantCap !== cap) {
      cap = wantCap; ratio ||= capShare();
      root.style.setProperty('--hairline-font', px(cap / ratio) + 'px');
      sizes.clear();
    }

    // Which labels are asked for: those the screen shows at load, the selected, and the one the pointer has rested on.
    live = drawn.anchors.filter(a => a.facing).map(a => ({id: a.id, screen: a.screen}));
    const dwellable = labels.filter(l => l.show === 'dwell').flatMap(l => { const a = live.find(x => x.id === l.anchor); return a ? [{id: l.id, screen: a.screen}] : []; });
    hover = hoverAt(hover, pointer, dwellable, touchRadius, now);
    const asked = askedFor(labels, selected, hover, now, frozen, timings.dwell);

    const scene: Scene = {viewport, drawn, labels: asked, sizes: Object.fromEntries(asked.map(l => [l.id, sizeOf(l)])), panels: panels(), rows: rows()};
    const nextKey = layoutKey(scene);
    if (nextKey !== key || !layout) {
      // A frame held for study is laid out from itself alone. A live heart that is turning keeps a label in its slot while it can.
      layout = layOut(scene, frozen ? null : layout?.solution ?? null);
      key = nextKey;
    }
    const targets = new Map(linesOn(layout, drawn, asked).map(l => [l.id, l]));
    for (const [id, target] of targets) {
      if (!items.has(id)) items.set(id, {id, kind: target.kind, label: asked.find(l => l.id === id) ?? null, life: unborn, shown: null, by: null, line: null, dot: null, text: null, number: null, unit: null, at: ''});
    }

    const calm: Manner = frozen ? 'instant' : reduced?.matches ? 'reduced' : 'draw';
    const mayEnter = ![...items.values()].some(i => i.life.phase === 'returning');
    for (const item of items.values()) {
      const target = targets.get(item.id) ?? null;
      if (target && (item.life.phase === 'out' || item.kind === 'source' || !item.shown)) item.shown = target;
      const same = !!target && !!item.shown && (item.kind === 'source' || (!!target.box && !!item.shown.box && target.rail === item.shown.rail && target.box.every((v, i) => Math.abs(v - item.shown!.box![i]) < 0.01)));
      // The dot end follows the tissue on every frame, whatever else the label is doing.
      if (item.shown) {
        const dot = target?.line[0] ?? drawn.anchors.find(a => a.id === item.shown!.anchor)?.screen;
        if (dot) item.shown = {...item.shown, line: [dot, item.shown.line[1]]};
      }
      // A panel closed with Esc goes at once, and so does its line.
      const manner: Manner = calm !== 'draw' ? calm : item.by ?? (item.kind !== 'source' ? 'draw' : !target && closedByKey ? 'instant' : 'source');
      item.life = step(item.life, now, {wanted: same, manner, mayEnter, keepDot: !!target && !same});
      if (item.life.phase === 'held') item.by = null;
      const look = lookAt(item.life, now);
      paint(item, look);
      if (!target && item.life.phase === 'out' && gone(look)) items.delete(item.id);
    }
    reach();
  }

  const onMove = (e: PointerEvent) => { pointer = {at: [e.clientX, e.clientY], touch: e.pointerType === 'touch'}; };
  const spotUnder = (e: PointerEvent) => spotAt([e.clientX, e.clientY], labels.filter(l => l.show === 'dwell').flatMap(l => { const a = live.find(x => x.id === l.anchor); return a ? [{id: l.id, screen: a.screen}] : []; }), touchRadius);
  const onDown = (e: PointerEvent) => { lastInputWasKey = closedByKey = false; onMove(e); pressed = spotUnder(e); };
  // A press that begins and ends on the same spot selects it; a press that drags away turns the heart and selects nothing.
  const onUp = (e: PointerEvent) => {
    const id = spotUnder(e);
    if (id && id === pressed) toggle(id);
    pressed = null;
    if (e.pointerType === 'touch') pointer = null;
  };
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
        for (const it of adopted.items) items.set(it.id, {...it, line: null, dot: null, text: null, number: null, unit: null, at: ''});
        ({code, state, labels} = adopted); lastInputWasKey = adopted.byKey; first = false;
      }
      adopted = null;
      const next = labelsFor(nextCode, nextState), changed = !first && (nextCode !== code || nextState !== state);
      if (changed) {
        const by: Manner = lastInputWasKey ? 'instant' : 'swap';
        const staying = new Set(next.filter(l => labels.some(o => o.id === l.id && o.text === l.text)).map(l => l.id));
        for (const item of items.values()) if (item.kind === 'label' && !staying.has(item.id)) item.by = by;
        for (const l of next) if (!staying.has(l.id) && !items.has(l.id)) items.set(l.id, {id: l.id, kind: 'label', label: l, life: unborn, shown: null, by, line: null, dot: null, text: null, number: null, unit: null, at: ''});
        selected.clear();
      }
      for (const l of next) { const item = items.get(l.id); if (item) item.label = l; }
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
      const mine: Carried = {code, state, labels, byKey: lastInputWasKey, items: [...items.values()].map(({id, kind, label, life, shown, by}) => ({id, kind, label, life, shown, by}))};
      carried = mine;
      queueMicrotask(() => { if (carried === mine) carried = null; });
      // Take out only what this layer put in.
      for (const item of items.values()) { drop(item, 'line'); drop(item, 'dot'); drop(item, 'text'); }
      for (const b of spots.values()) b.remove();
      measure.remove(); items.clear(); spots.clear();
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
