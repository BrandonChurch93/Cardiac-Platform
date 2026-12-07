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
// A label moves by the picture's own time on the page's clock, which goes on
// while the wave is held; while anything of the layer's is moving it asks the
// scene for the next picture. A press on a spot is answered at the down: the
// scene reports the press, the spot is marked, and the next picture carries
// the dot (press.ts). The label itself opens at the release.
//
// Markers, agreed with the layout judge: `data-hairline-layer` on the layer;
// on every part `data-hairline-id`, `data-hairline-part` (line, dot, label),
// `data-hairline-kind` (label, source) and `data-hairline-state` (out, drawing,
// held, returning). A part is in the page only while it paints something.
// On a spot, `data-hairline-press="down"` from the scene's press to its end.
// And on the layer the layer's word (word.ts): none, pending or held. It is
// always there; a reader that must not begin while parts are still put in
// waits for held or none.

import React, {useEffect, useRef} from 'react';
import {PRESS, PRESS_END, askForPicture} from '../../core/drawn-time';
import {config} from '../routes';
import {capRatio} from '../../ui/text-floor';
import css from './hairlines.module.css';
import type {Box, Pt} from './geometry';
import {askedFor, away, calmFor, capHeight, dotRadius, drawnEvent, givingWay, heartId, hoverAt, layOutFor, layoutKey, linesOn, mediumQuery, onPanel, onWindow, pageTime, ranked, readDrawn, readPicture, rowMiddle, rowSeen, seen, separationOf, sourceLines, spotsAtRest, spotsFor, touchSize, type Hover, type Spot, type Layout, type PanelBox, type Picture, type Scene, type SourceRow} from './frame';
import {caseMark, readingMark, readingRows, readingSites, wideQuery, wideWindow, type ReadingAt} from './case-readings';
import {countAt, labelsFor, layerOn, layersOff, layersOffAttribute, type Label} from './labels';
import {advance, type Piece} from './lives';
import {arrivalMs, stepMs, timings, unborn, type Look, type Manner} from './motion';
import {answerLook, began, ended, mixed, seenAt, selects, standsWhole, still, type Answer, type DotLook} from './press';
import {noTurn, turnAt} from './turn';
import type {Size} from './solver';
import {inTheWay} from './surfaces';
import {inTheLayoutsWay} from './surfaces';
import {clipOf, ownShare} from './target';
import {passWheel} from './wheel';
import {firstWord, wordAttribute, wordFor, type Word} from './word';

const SVG = 'http://www.w3.org/2000/svg';
const viewKeys: readonly string[] = (config.motion.interactions.find(i => i.n === 23)!.values as {keys: string[]}).keys;
const touchRadius = config.layout.minTouchPx / 2;
/** What brings a panel in where the browser moves it: its place, its turn, its size and its fade. Colour and the like bring nothing in. */
const arrives = ['transform', 'translate', 'rotate', 'scale', 'opacity'];
const px = (n: number) => String(Math.round(n * 100) / 100);

/** What a piece has in the page: its line, its dot, its text. Each is there only while it paints. */
type Parts = {line: SVGLineElement | null, dot: SVGCircleElement | null, text: HTMLSpanElement | null, number: HTMLSpanElement | null, unit: HTMLSpanElement | null, at: string};
const noParts = (): Parts => ({line: null, dot: null, text: null, number: null, unit: null, at: ''});

/**
 * What a layer was showing when it was taken down. A change of screen replaces the whole stage, layer included, in one
 * step; the new layer picks this up, so that a label that stands on both screens goes on standing (`show`).
 * It lasts only for that step: a layer mounted any later starts with nothing.
 */
type Carried = {code: string, state: string, labels: Label[], byKey: boolean, anyKey: boolean, pieces: Piece[]};
let carried: Carried | null = null;

export function start(root: HTMLDivElement, svg: SVGSVGElement, words: HTMLDivElement) {
  let adopted = carried;
  carried = null;
  let pieces: Piece[] = [];
  const page = new Map<string, Parts>();
  const sizes = new Map<string, Size>(), spots = new Map<string, HTMLButtonElement>();
  let code = '', state = '', labels: Label[] = [], first = true;
  /**
   * The size of the words: `laid` is the capital height the screen and the heart ask for (frame.ts, capHeight); `cap` is
   * the one in use, which is smaller only where a label had no room beside the wall and a smaller size brought it back
   * (frame.ts, layOutFor; rulings of the lead, 3:00 PM MT, 6 December 2026). One size for every label; the dots follow
   * it. `written` is the capital height whose font stands on the layer's element at this moment.
   */
  let cap = 0, laid = 0, written = 0, ratio = 0, key = '', layout: Layout | null = null;
  let pointer: {at: Pt, touch: boolean} | null = null, lastInputWasKey = false, closedByKey = false;
  /**
   * The last thing the visitor did was to press a key, whichever: what src/app/arrive.ts takes as a change of screen
   * made by key. And the screen this layer took over was changed so: its first layout stands at once, labels and
   * rows' lines, nothing fades and nothing is drawn out (ruling of the lead, 9:25:12 PM MT, 6 December 2026; row 23
   * governs). The keys taken inside a screen are row 23's own, as before (`lastInputWasKey`).
   */
  let lastInputWasAnyKey = false, cameByKey = false;
  let hover: Hover = {id: null, since: 0};
  let reachable: Spot[] = [], warned = false, afterNoEnvelope = false;
  /** Whether a picture with an envelope has come to this layer at all: the first one is the screen's arrival, and its labels are drawn out (frame.ts, calmFor). */
  let seenEnvelope = false;
  /** The layers of the heart that were off in the last picture laid out, as the scene states them on the heart's element. */
  let off: string[] = [];
  /** For the layer's word: a row in the page names a site whose layer is on. A row's line whose layer is off is not owed. */
  let rowsOn = true;
  /** For the layer's word: whether the last picture was laid out, and whether a row's line is owed. */
  let laidOut = false, rowsOwed = false;
  /** For the layer's word: in the last picture a pointer rested on a spot, its time not yet run out, and that rest will bring its label. */
  let resting = false;
  /** A scroll has asked for a picture and none has come since: the word is pending meanwhile. */
  let askedAtScroll = false;
  /**
   * Whether a picture has been laid out for this screen in this visit, and the wait for panels that are still coming in:
   * the first layout of a screen waits for them (`comingIn`), and one wait asks for one picture.
   */
  let stoodHere = false, waiting: object | null = null;
  /**
   * After a change of screen, the picture that first laid the new screen out, until the picture after it has come: its time, and the pieces that
   * began to arrive in it. A visitor cannot see a label before that later picture, so that is where their times begin
   * (ruling of the lead, 8:39:07 PM MT, 6 December 2026): the 200 ms of a swap, a row line's 450 + 220 ms, a label's
   * drawing out. Durations, curve and manner are as they were, and so is the step between pieces that follow one another.
   */
  let begun: {at: number, ids: Set<string>} | null = null;
  /** This screen came by the workspace's change of screen. Only then is the zero moved: a page's first opening, and a change on a layer that is not replaced, keep their times as they were (ruling of the lead, 9:36:40 PM MT, 6 December 2026). */
  let cameByChange = false;
  /**
   * The picture after the screen's first layout, at `now`. The whole screen is judged as one, never piece by piece
   * (ruling of the lead, 9:42:53 PM MT, 6 December 2026). When that picture comes at or after the latest end of any
   * piece that began in the layout (its start and its manner's arrival time; a row's line with its wait), nothing is
   * moved: every one of them is written whole in it, as before, and none stands part-drawn. Otherwise that picture is
   * their zero: each is moved on by the time between the two pictures and is drawn in from its start.
   */
  const beginHere = (now: number) => {
    const {at, ids} = begun!, by = now - at;
    begun = null;
    const mine = (p: Piece) => ids.has(p.id) && p.life.phase === 'drawing';
    const ends = pieces.filter(mine).map(p => p.life.since + arrivalMs(p.life.manner));
    if (!(by > 0) || !ends.length || now >= Math.max(...ends)) return;
    pieces = pieces.map(p => mine(p) ? {...p, life: {...p.life, since: p.life.since + by}} : p);
  };
  /** The labels of this screen that the screen before it carried too, with the same text at the same site: while the panels come in they stay (`stay`). */
  let onBoth = new Set<string>();
  /**
   * The last picture, where it said the page is held for study; null on a page that draws. Under a study frame the scene
   * draws no picture for an asking, so what the visitor does there is laid out at once from this one (ruling of the lead,
   * 5:43:51 AM MT, 6 December 2026). It is forgotten at the first picture that is not held and at a change of screen.
   */
  let study: {target: EventTarget | null, detail: unknown} | null = null;
  /** The turn of the heart by a hand (turn.ts): while it is on the labels are away. And the pointers that are down on the heart. */
  let turn = noTurn;
  const hands = new Set<number>();
  /** The labels that have stood in this visit to the screen: their numbers do not count up again. */
  const counted = new Set<string>();
  let ring: HTMLElement | null = null;
  /** The selections that were away after the last layout: one of them that faces again gives way if no line is free. */
  let wasAway: string[] = [];
  const selected = new Set<string>();
  /** The presses being answered, by spot; how each one's dot looks in this picture; and the dot of one whose label is not in the page. */
  const answers = new Map<string, Answer>(), answered = new Map<string, DotLook>(), lone = new Map<string, SVGCircleElement>();
  /**
   * For the layer's word: the time of the last picture that drew each answer's dot (where its tissue is turned away,
   * that took it in and had no dot to draw). A press no picture has drawn yet has none, and is being answered whatever
   * the time of the last picture: the layer may be told of a press later than the down's own time after its stamp, and
   * the picture before the telling knows nothing of it.
   */
  const drawnAt = new Map<string, number>();
  const answering = () => [...answers].some(([id, answer]) => { const at = drawnAt.get(id); return at === undefined || !still(answer, at); });
  /** How the last press that ended came to its end: a pointer's click opens a label only after "lifted". */
  let lastEnd: Parameters<typeof selects>[1] = null;
  const unanswered = {opens: false, own: 0};
  /** One more picture, please: something of the layer's changed while the scene may be drawing nothing. A page that cannot name the heart has no scene to ask. */
  const ask = () => { const heart = document.getElementById?.(heartId); if (heart) askForPicture(heart); };
  const reduced = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  /** Whether the device's first pointer is a finger: one of the two tests of a touch size (frame.ts, touchSize). */
  const coarse = typeof matchMedia === 'function' ? matchMedia('(pointer: coarse)') : null;
  /** The other test: the window against the medium breakpoint, by the layout's own question. With no browser to ask, the wide band, as in useBand. */
  const medium = typeof matchMedia === 'function' ? matchMedia(mediumQuery) : null;
  /** The wide band, by the layout's own question: a case home's readings have lines there and nowhere narrower. With no browser to ask, the window's own size against config. */
  const wide = typeof matchMedia === 'function' ? matchMedia(wideQuery) : null;
  /** Every element a line can run to: a panel's row, or a case home's reading. Asked one mark at a time. */
  const marked = (): Element[] => [...document.querySelectorAll('[data-hairline-source]'), ...document.querySelectorAll('[' + readingMark + ']')];
  const measure = document.createElement('span');
  measure.className = css.measure;
  words.appendChild(measure);

  /**
   * The layer's box is the window's from its mount: its units are then the window's CSS pixels and a part's numbers are
   * where it paints, and the page lays out alike before and after the first picture. The style sheet places a fixed box
   * from the window unless something above it holds fixed boxes, as a room that holds perspective does; then it is
   * placed from that element and is moved back here. Done at mount, at a resize of the window and at a change of
   * screen; never in the handler of a drawn frame, which moves only what is inside the box. A page that cannot tell
   * where a box stands has none to fit.
   */
  let shift: Pt = [0, 0], fitted = '';
  const fit = () => {
    const page = document.documentElement;
    if (!page || typeof root.getBoundingClientRect !== 'function') return;
    const box = root.getBoundingClientRect(), next = onWindow(shift, [box.left, box.top], {width: page.clientWidth, height: page.clientHeight});
    const text = px(next.shift[0]) + ',' + px(next.shift[1]) + ',' + next.width + ',' + next.height;
    if (text === fitted) return;
    shift = next.shift; fitted = text;
    root.style.left = shift[0] + 'px'; root.style.top = shift[1] + 'px';
    root.style.right = root.style.bottom = 'auto';
    root.style.width = next.width + 'px'; root.style.height = next.height + 'px';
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

  /** The layer's one font, for a capital height. */
  const write = (height: number) => {
    if (height === written) return;
    written = height;
    root.style.setProperty('--hairline-font', px(height / ratio) + 'px');
  };
  /**
   * A label's words as they measure at a capital height: at the one in use unless another is asked. The font in use is put back before it answers.
   * The box is rounded up to whole pixels; `painted` is the width as measured, which the words end at (solver.ts, `overItsDot`).
   */
  const sizeOf = (label: Label, height = cap): Size => {
    const name = height + '\n' + label.id + '\n' + label.text, known = sizes.get(name);
    if (known) return known;
    write(height);
    measure.textContent = label.text;
    const box = measure.getBoundingClientRect(), size: Size = {width: Math.ceil(box.width), height: Math.ceil(box.height), painted: box.width};
    measure.textContent = '';
    write(cap);
    sizes.set(name, size);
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
    // The marked surfaces in the labels' way: the listed walls and no other (./surfaces). The stage is marked too and is
    // where the labels stand. The guided case's pointer is hidden from readers and is no surface.
    for (const el of document.querySelectorAll('[data-layout-role]')) {
      const role = el.getAttribute('data-layout-role');
      if (!inTheWay(role) || el.getAttribute('aria-hidden') === 'true' || root.contains(el)) continue;
      // What a visitor can see of it: a surface that has scrolled inside a sheet is cut off by the sheet, and the part cut off is in nobody's way.
      const box = clippers(el).reduce<Box>((b, by) => { const c = boxOf(by); return [Math.max(b[0], c[0]), Math.max(b[1], c[1]), Math.min(b[2], c[2]), Math.min(b[3], c[3])]; }, boxOf(el));
      if (box[2] > box[0] && box[3] > box[1]) out.push({role: role!, box});
    }
    return out;
  };
  /**
   * The moves that are bringing in what the layer measures, as the browser itself lists them: on each wall in the
   * labels' way, on each row that names a site, and on their parents up to the main area. One counts while it runs, its
   * wait before it starts too, where it ends by itself and moves, turns, sizes or fades its element: a fade alone is
   * still coming in, and a label does not stand before the panel its line runs to can be seen (ruling of the lead,
   * 7:17:53 AM MT, 6 December 2026). One that never ends, one that is stopped and one of colour alone bring nothing in.
   * They are read and no more: none is held, ended or changed here, and nothing is written on a panel. A page that
   * cannot list them has none.
   */
  const comingIn = (): Animation[] => {
    if (typeof document.querySelectorAll !== 'function') return [];
    const walls = [...document.querySelectorAll('[data-layout-role]')].filter(el => inTheWay(el.getAttribute('data-layout-role')) && el.getAttribute('aria-hidden') !== 'true' && !root.contains(el));
    const named = marked().filter(el => el.closest('[data-layout-role]')?.getAttribute('aria-hidden') !== 'true');
    const read = new Set<Element>(), out: Animation[] = [];
    for (const from of [...walls, ...named]) {
      for (let el: Element | null = from; el && el !== document.body && el !== document.documentElement && !read.has(el); el = el.localName === 'main' ? null : el.parentElement) {
        read.add(el);
        for (const move of (el as Element & {getAnimations?: () => Animation[]}).getAnimations?.() ?? []) {
          const made = move.effect as (AnimationEffect & {getKeyframes?: () => object[]}) | null, end = made?.getComputedTiming().endTime;
          if (move.playState !== 'running' || typeof end !== 'number' || !Number.isFinite(end)) continue;
          if (made!.getKeyframes?.().some(frame => arrives.some(name => name in frame))) out.push(move);
        }
      }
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
  /**
   * The rows of a case home's readings (./case-readings): the case is the one the heart's element names, its list of
   * reading to site is config's, and a reading's row is its term as it stands on the page. A term scrolled out of sight
   * has none. The browser's address is not asked: where the product is served under another address it names no case
   * (the fault of 7:00 PM MT, 6 December 2026), and the app has already said the case, from its own route.
   */
  const readings = (): SourceRow[] => {
    const sites = readingSites(config.cases, document.getElementById?.(heartId)?.getAttribute(caseMark) ?? undefined);
    if (!sites.length) return [];
    const at: ReadingAt[] = [];
    for (const el of document.querySelectorAll('[' + readingMark + ']')) {
      const term = [...el.children].find(child => child.tagName.toLowerCase() === 'dt');
      if (!term || el.closest('[data-layout-role]')?.getAttribute('aria-hidden') === 'true') continue;
      const box = boxOf(term);
      if (rowSeen(box, clippers(term).map(boxOf))) at.push({key: el.getAttribute(readingMark)!, term: box});
    }
    return readingRows(at, sites, wide ? wide.matches : wideWindow(window.innerWidth, window.innerHeight));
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
    out.push(...readings());
    return out;
  };

  /** Whether a panel row's line is owed where no picture says so: a row is in the page and the band is medium or wider. A page that cannot be asked for its rows owes none. */
  const rowsInPage = () => typeof document.querySelectorAll === 'function' && (medium ? medium.matches : true) && rows().length > 0;
  /**
   * Whether there is a scene to draw from: the heart's element is in the page and has not said that it could not start.
   * The page has no word of its own for that: where the scene cannot start, `failed` of src/bootstrap.ts makes the
   * heart's element a status that says so, and that is what is read here (index.test.tsx holds the two together).
   */
  const sceneThere = () => { const heart = document.getElementById?.(heartId); return !!heart && heart.getAttribute('role') !== 'status'; };
  /**
   * The layer's word (word.ts), written on the layer's own element when it changes and never taken off. `soon`: the
   * visitor has just asked for something that the next picture will show, so the labels do not stand. A scroll that
   * has asked for a picture keeps the word pending until that picture has come, whoever has the word said meanwhile.
   */
  const say = (soon = false) => {
    const word: Word = soon || (askedAtScroll && sceneThere()) ? 'pending' : wordFor({scene: sceneThere(), laidOut, owed: (rowsOwed && rowsOn) || selected.size > 0 || labels.some(l => l.show === 'load' && layerOn(l.anchor, off)),
      phases: pieces.map(p => p.life.phase), answering: answering(), resting});
    if (root.getAttribute(wordAttribute) !== word) root.setAttribute(wordAttribute, word);
    // On a page held for study the picture that is waited for will not come: the layer lays out again at once from the
    // picture it holds, and that layout says the word. On every page that draws, the word waits for the picture as before.
    if (soon && study) onDrawn(study as unknown as Event);
  };
  /** A scene that cannot start says so on the heart's element, in no event: the word is said again when that element's role changes. */
  const failure = typeof MutationObserver === 'function' && document.documentElement ? new MutationObserver(records => { if (records.some(r => (r.target as Element).id === heartId)) say(); }) : null;
  failure?.observe(document.documentElement, {attributes: true, attributeFilter: ['role'], subtree: true});
  /** A layer of the heart is switched: the scene says so on the heart's element. One picture is asked for, in which the labels of that layer begin to leave or to return; a held wave draws none by itself. */
  const switching = typeof MutationObserver === 'function' && document.documentElement ? new MutationObserver(records => { if (records.some(r => (r.target as Element).id === heartId)) ask(); }) : null;
  switching?.observe(document.documentElement, {attributes: true, attributeFilter: [layersOffAttribute], subtree: true});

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
    // A label's own dot and the dot that answers a press on its spot are one dot.
    const answer = item.kind === 'label' ? answered.get(item.id) : undefined, disc = answer ? mixed(look, answer) : look;
    if (disc.dot > 0 && disc.grow > 0) {
      if (!parts.dot) { parts.dot = document.createElementNS(SVG, 'circle'); mark(parts.dot, item, 'dot'); svg.appendChild(parts.dot); }
      const c = parts.dot;
      c.setAttribute('cx', px(dot[0])); c.setAttribute('cy', px(dot[1]));
      c.setAttribute('r', px(dotRadius(cap) * disc.grow));
      c.setAttribute('fill-opacity', px(disc.dot));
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
      // Kit row 16: the number counts up as the label comes. Once for a label in a visit to a screen, in the arrival in
      // which it first comes to stand; a label that has stood returns with its whole figure from the first picture of
      // its words, the unit coming as before (ruling of the lead, 5:29:21 AM MT, 6 December 2026, way (i)).
      const figure = counted.has(item.id) ? item.label.number : countAt(item.label, look.count);
      if (phase === 'held') counted.add(item.id);
      if (parts.number!.textContent !== figure) parts.number!.textContent = figure;
      parts.number!.style.opacity = px(look.number); parts.unit!.style.opacity = px(look.unit);
      parts.text.setAttribute('data-hairline-state', phase);
    } else drop(parts, 'text');
  }

  const toggle = (id: string) => { if (selected.has(id)) selected.delete(id); else selected.add(id); };

  /**
   * The dot that answers a press where the label's own dot is not in the page: before the label opens, or where none
   * can. It stands on the tissue, where the label's dot would. Where the label paints its dot, that dot is the answer.
   */
  function answerDots(at: (id: string) => Pt | null) {
    for (const [id, look] of answered) {
      const where = page.get(id)?.dot || !(look.dot > 0 && look.grow > 0) ? null : at(id);
      let c = lone.get(id);
      if (!where) { c?.remove(); lone.delete(id); continue; }
      if (!c) {
        c = document.createElementNS(SVG, 'circle');
        c.setAttribute('data-hairline-id', id); c.setAttribute('data-hairline-part', 'dot'); c.setAttribute('data-hairline-kind', 'label');
        svg.appendChild(c); lone.set(id, c);
      }
      c.setAttribute('cx', px(where[0])); c.setAttribute('cy', px(where[1]));
      c.setAttribute('r', px(dotRadius(cap) * look.grow));
      c.setAttribute('fill-opacity', px(look.dot));
      c.setAttribute('data-hairline-state', answers.get(id)?.endAt === null || selected.has(id) ? 'drawing' : 'returning');
    }
    for (const [id, c] of lone) if (!answered.has(id)) { c.remove(); lone.delete(id); }
  }

  /** A control on each spot whose label shows only when asked for: a click, a tap, Enter or Space. It paints nothing unless focused. */
  function reach() {
    for (const spot of reachable) {
      let b = spots.get(spot.id);
      if (!b) {
        const label = labels.find(l => l.id === spot.id)!;
        b = document.createElement('button'); b.type = 'button'; b.className = css.spot;
        b.setAttribute('data-hairline-spot', label.id); b.setAttribute('aria-label', label.text);
        // A click selects by key, or by a pointer after a press on this spot that the scene says ended "lifted". After a
        // press that ended any other way the browser may still send a click, and it opens nothing.
        b.addEventListener('click', e => { if (!selects(e.detail, lastEnd, label.id)) return; lastEnd = null; toggle(label.id); say(true); ask(); });
        words.appendChild(b); spots.set(label.id, b);
      }
      b.style.left = px(spot.screen[0]) + 'px'; b.style.top = px(spot.screen[1]) + 'px';
      // Where another spot's target reaches into this one, each keeps the share nearest its own centre: the nearest centre takes the press.
      const cut = clipOf(ownShare(spot.screen, reachable.filter(o => o !== spot).map(o => o.screen), touchRadius), touchRadius);
      if (b.style.clipPath !== cut) b.style.clipPath = cut;
      // A spot reads pressed from the frame of the press: a selection that is let go on a frame is let go before this.
      b.setAttribute('aria-pressed', String(selected.has(spot.id)));
      // Down, from the scene's press to its end. It says nothing of selection.
      if (answers.get(spot.id)?.endAt === null) b.setAttribute('data-hairline-press', 'down'); else b.removeAttribute('data-hairline-press');
    }
    for (const [id, b] of spots) if (!reachable.some(s => s.id === id)) { b.remove(); spots.delete(id); }
    // The spots stand in the page in config's order: the order the keyboard goes through them.
    const inOrder = reachable.map(s => spots.get(s.id)!);
    if (inOrder.some((b, i) => i > 0 && !(inOrder[i - 1].compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING))) {
      const focused = document.activeElement;
      for (const b of inOrder) words.appendChild(b);
      if (focused instanceof HTMLButtonElement && inOrder.includes(focused)) focused.focus();
    }
    outline();
  }

  /** A cut target cuts its own outline with it, so the keyboard's outline of a cut spot is drawn whole on a piece of its own. */
  function outline() {
    const b = document.activeElement instanceof HTMLButtonElement ? document.activeElement : null;
    const spot = b ? reachable.find(s => spots.get(s.id) === b) : undefined;
    const shown = spot && b && b.style.clipPath !== '' && b.matches(':focus-visible');
    if (!shown) { if (ring) ring.style.display = ''; return; }
    if (!ring) { ring = document.createElement('i'); ring.className = css.focus; ring.setAttribute('aria-hidden', 'true'); words.appendChild(ring); }
    // The outline is the spot's own, as the page computes it: no width, colour or offset is written here.
    const own = getComputedStyle(b);
    ring.style.outline = own.outlineWidth + ' ' + own.outlineStyle + ' ' + own.outlineColor; ring.style.outlineOffset = own.outlineOffset;
    ring.style.left = px(spot.screen[0]) + 'px'; ring.style.top = px(spot.screen[1]) + 'px'; ring.style.display = 'block';
  }

  /** Nothing can be drawn from this frame: no part and no spot is left standing from an earlier one. */
  function blank() {
    for (const id of [...page.keys()]) clear(id);
    pieces = []; layout = null; key = ''; reachable = []; begun = null;
    answered.clear(); answerDots(() => null);
    reach();
    // Nothing is laid out. What is owed is read from the screen's labels and from the rows in the page.
    laidOut = false; rowsOwed = rowsInPage(); resting = false;
    say();
  }
  const warn = () => { if (!warned) { warned = true; console.warn('Hairline labels: the drawn frame carries no pictureMs, so nothing is drawn.'); } };

  /**
   * A picture of a turn by hand: nothing arrives and nothing stands. Every piece that is in the page leaves, a row's line
   * as a label does, and is drawn at its last place for what is left of its leaving time, its dot following the tissue;
   * so on a picture with no envelope too (ruling of the lead, 3:52 AM MT, 6 December 2026). Nothing is laid out: the
   * labels are owed until the heart has settled, and the word says so.
   */
  function letGo(picture: Picture, now: number, heart: EventTarget) {
    const calm: Manner = reduced?.matches ? 'reduced' : 'draw';
    for (const [id, answer] of answers) answers.set(id, seenAt(answer, now));
    const next = advance(pieces, [], labels, picture, now, {calm, switched: pieces.filter(p => p.kind === 'source').map(p => p.id)});
    pieces = next.pieces;
    for (const id of next.left) clear(id);
    // A press that is being answered keeps its dot's own time: it springs back and leaves as it would.
    answered.clear();
    for (const [id, answer] of answers) {
      const i = pieces.findIndex(p => p.id === id && p.kind === 'label');
      const look = answerLook(answer, now, i < 0 ? unanswered : {opens: selected.has(id) && !!pieces[i].shown, own: next.looks[i].dot});
      if (look) { answered.set(id, look); drawnAt.set(id, now); } else { answers.delete(id); drawnAt.delete(id); }
    }
    pieces.forEach((piece, i) => paint(piece, next.looks[i]));
    answerDots(id => { const label = labels.find(l => l.id === id), anchor = label && picture.anchors.find(a => a.id === label.anchor); return anchor && seen(anchor) ? anchor.screen : null; });
    // No spot is offered and the next picture that is laid out is laid out afresh, as after a picture with no envelope.
    key = ''; reachable = [];
    reach();
    laidOut = false; rowsOwed = rowsInPage(); resting = false;
    say();
    // The next picture is asked for while the turn is going (the hand is down or the view moved): a held wave draws none
    // by itself. Once the hand is up and the view is unmoved it is asked for only while something of the layer's own is
    // still leaving: a piece for what is left of its leaving time, a press's dot until it is forgotten. After that the
    // layer asks nothing and waits: the picture that carries the envelope is the scene's to send, and the labels
    // arrive in it (ruling of the lead, 5:29:21 AM MT, 6 December 2026: the bound).
    const leaving = pieces.length > 0 || [...answers.values()].some(answer => !still(answer, now));
    if (turn.going || leaving) askForPicture(heart);
  }

  /**
   * A picture of a screen whose panels are still coming in (`comingIn`): nothing is laid out and nothing of the new
   * screen arrives. Of what the layer still has of the screen that was left, a label that is on this screen too with
   * the same text at the same site stays where it stands, its dot following the tissue: it does not arrive anew.
   * Every other piece leaves in its own time, drawn at its last place: a label of the screen that was left as the
   * change of view says, and a row's line with its panel, the same row on this screen too, since the panel its line
   * runs to is the one that is coming in (ruling of the lead, 7:38:19 AM MT, 6 December 2026). Where the layer has
   * nothing of that screen, nothing is in the page. The labels are owed until the first layout, and the word says so.
   */
  function stay(drawn: NonNullable<ReturnType<typeof readDrawn>>, now: number, heart: EventTarget) {
    const dot = (anchor: string) => drawn.anchors.find(a => a.id === anchor)?.screen;
    const standing = pieces.filter(p => p.kind === 'label' && !!p.shown && onBoth.has(p.id) && (p.life.phase === 'held' || p.life.phase === 'drawing'))
      .map(p => p.shown!).map(was => ({...was, line: [dot(was.anchor) ?? was.line[0], was.line[1]] as typeof was.line}));
    const next = advance(pieces, standing, labels, drawn, now, {calm: calmFor(drawn.frame.frozen, !!reduced?.matches, false, true)});
    pieces = next.pieces;
    for (const id of next.left) clear(id);
    answered.clear(); answerDots(() => null);
    pieces.forEach((piece, i) => paint(piece, next.looks[i]));
    // No spot is offered, and the first layout is made afresh.
    layout = null; key = ''; reachable = [];
    reach();
    laidOut = false; rowsOwed = rowsInPage(); resting = false;
    say();
    // A held wave draws no picture by itself: the next one is asked for only while something is still leaving.
    if (pieces.some(p => p.life.phase !== 'held')) askForPicture(heart);
  }

  function onDrawn(event: Event) {
    if ((event.target as Element | null)?.id !== heartId) return;
    const viewport = {width: document.documentElement.clientWidth, height: document.documentElement.clientHeight};
    askedAtScroll = false;
    // A turn by hand (turn.ts): from its first moved picture to the picture in which the heart has settled the labels are away.
    const picture = readPicture((event as CustomEvent).detail);
    study = picture?.frame.frozen ? {target: event.target, detail: (event as CustomEvent).detail} : null;
    if (picture && begun) { const at = pageTime(picture); if (at !== null) beginHere(at); }
    if (picture) {
      turn = turnAt(turn, {rests: picture.steady ? picture.anchors : null, envelope: !!picture.envelope, hand: hands.size > 0, frozen: picture.frame.frozen});
      const at = turn.away ? pageTime(picture) : null;
      if (at !== null) { letGo(picture, at, event.target as EventTarget); return; }
    }
    // A frame with no envelope: no part is in the page, and none is drawn from an envelope of an earlier frame.
    const drawn = readDrawn((event as CustomEvent).detail);
    if (!drawn) { afterNoEnvelope = true; blank(); return; }
    const frozen = drawn.frame.frozen;
    // The picture's own time on the page's clock, read once by the scene for this picture: every label moves by it, and
    // the layer keeps no clock of its own. A frame held for study needs none; any other frame without one is not drawn.
    const now = pageTime(drawn);
    if (now === null) { warn(); blank(); return; }

    // The first layout of a screen waits for the panels that are still coming in: no label is laid out against a wall
    // that is not yet where it will stand, and the word is pending. What the layer still has of the screen that was
    // left leaves or stays meanwhile (`stay`). When the panels have come one picture is asked for, once; that picture
    // is laid out and its labels arrive in it. A panel that moves after that is measured where each picture finds it,
    // as before.
    const firstHere = !stoodHere;
    if (!stoodHere) {
      const coming = comingIn();
      if (coming.length) {
        stay(drawn, now, event.target as EventTarget);
        if (!waiting) {
          const mine = waiting = {}, over = () => {};
          void Promise.all(coming.map(move => move.finished.then(over, over))).then(() => { if (waiting === mine) { waiting = null; soon(); } });
        }
        return;
      }
      stoodHere = true; waiting = null;
    }

    const wantCap = capHeight(viewport.height, drawn.envelope[3] - drawn.envelope[1]);
    if (wantCap !== laid) {
      // Another size is laid: the words stand at it until the next layout has asked whether a label needs them smaller.
      laid = cap = wantCap; ratio ||= capShare();
      write(cap);
      sizes.clear(); key = '';
    }

    // Which labels are asked for: those the screen shows at load, the selected, and the one the pointer has rested on.
    const surfaces = panels();
    // A modal dialog is no wall for the layout and for the spots offered: the page behind it does not change while it
    // is open. It is a wall for the pointer still, which rests on no spot under it (./surfaces, MODAL).
    const walls = surfaces.filter(s => inTheLayoutsWay(s.role));
    // The layout's band, by its own question; with no browser to ask, the wide one (as in src/app/useBand.ts).
    const wider = medium ? medium.matches : true;
    const sources = rows(), sourced = sourceLines(drawn, sources, viewport, undefined, wider);
    // A spot is offered only where its label could stand: not where a label shown at load or a row's line holds the dot's place.
    // Both are of a size of the words: every label's words as they measure at it, and the spots offered beside them.
    const wordsAt = (height: number) => {
      const all = Object.fromEntries(labels.map(l => [l.id, sizeOf(l, height)]));
      return {all, reachable: spotsFor(labels, drawn.anchors, walls, viewport, {separation: separationOf(labels, all), sources: sourced.map(s => ({at: s.line[0], travel: s.travel, places: s.places}))})};
    };
    let words = wordsAt(cap);
    reachable = words.reachable;
    hover = hoverAt(hover, pointer && !onPanel(pointer.at, surfaces) ? pointer : null, reachable, touchRadius, now);
    /** A selected label lets go, in the unpin time. */
    const release = (ids: readonly string[]) => {
      for (const id of ids) selected.delete(id);
      pieces = pieces.map(p => ids.includes(p.id) ? {...p, by: 'unpin' as Manner} : p);
    };
    let asked = askedFor(labels, selected, hover, now, frozen, timings.dwell);

    const sceneOf = (wanted: Label[], {all, reachable} = words): Scene => ({viewport, drawn, labels: ranked(wanted, [...selected], wasAway), sizes: Object.fromEntries(wanted.map(l => [l.id, all[l.id]])), panels: walls, rows: sources,
      // Every spot of the frame, asked for or not: words and lines keep a finger's reach from each. And whether a finger is the pointer here.
      spots: spotsAtRest(reachable, labels, drawn.anchors), touch: touchSize(wider, !!coarse?.matches), mediumOrWider: wider});
    if (layoutKey(sceneOf(asked)) !== key || !layout) {
      // A frame held for study is laid out from itself alone. A live heart that is turning keeps a label in its slot while it can.
      const before = frozen ? null : layout?.solution ?? null;
      // The layout and the size of its words are one answer (frame.ts, layOutFor): asked from the size laid each time, so
      // a size once taken holds while the layout does, through the beat, and is let go when no label needs it.
      const tried = new Map<number, ReturnType<typeof wordsAt>>([[cap, words]]);
      const at = (height: number) => { const known = tried.get(height) ?? wordsAt(height); tried.set(height, known); return known; };
      const solved = (wanted: Label[]) => layOutFor(laid, viewport.height, height => sceneOf(wanted, at(height)), before);
      let found = solved(asked);
      // Pressed always means shown: a selected label whose dot another now shares, or that has no slot, lets go. The
      // newest selection stands, so pressing a spot beside a selected one takes its place. And the limit holds at
      // every moment: when a new line would pass it, the oldest selected label lets go. A selection that is away is
      // not counted and blocks nothing; it lets go only when it faces again and no line is free.
      const out = givingWay(found.layout.solution, asked, [...selected], sourced.length, wasAway);
      if (out.length) {
        release(out);
        asked = askedFor(labels, selected, hover, now, frozen, timings.dwell);
        found = solved(asked);
      }
      layout = found.layout;
      words = at(found.cap); reachable = words.reachable;
      cap = found.cap; write(cap);
      key = layoutKey(sceneOf(asked));
      wasAway = away(layout.solution, [...selected]);
    }
    // A selected label whose tissue has turned away leaves in the unpin time. It stays selected.
    const gone = away(layout.solution, [...selected]);
    if (gone.length) pieces = pieces.map(p => gone.includes(p.id) && p.by !== 'unpin' ? {...p, by: 'unpin' as Manner} : p);
    // When the envelope arrives after frames that had none, the labels come in as a fade.
    // The screen's first picture with an envelope is its arrival: there they are drawn out.
    const calm: Manner = cameByKey && firstHere ? 'instant' : calmFor(frozen, !!reduced?.matches, afterNoEnvelope, !seenEnvelope);
    afterNoEnvelope = false; seenEnvelope = true;
    // The layers of the heart that are off, as the scene states them. A label, or a row's line, whose layer is off is
    // not shown: it leaves as a label leaves, and returns as one arrives when its layer is on again. The layout is made
    // for all of them as before, so no label takes another's place and none moves for a layer.
    const offNow = layersOff(document.getElementById?.(heartId)?.getAttribute(layersOffAttribute));
    const lines = linesOn(layout, drawn, asked);
    const turned = (anchor: string | undefined) => !!anchor && layerOn(anchor, off) !== layerOn(anchor, offNow);
    const switched = [...lines.filter(l => turned(l.anchor)).map(l => l.id), ...pieces.filter(p => turned(p.shown?.anchor)).map(p => p.id)];
    off = offNow; rowsOn = sources.some(s => layerOn(s.anchor, off));
    // The presses being answered, as this picture finds them. One whose dot stands whole hands a label that opens now a dot already drawn, however late this picture comes after the lift.
    for (const [id, answer] of answers) answers.set(id, seenAt(answer, now));
    const stands = [...answers].filter(([id, answer]) => standsWhole(answer, now, selected.has(id))).map(([id]) => id);
    const stoodBefore = new Set(pieces.filter(p => p.life.phase !== 'out').map(p => p.id));
    const next = advance(pieces, lines.filter(l => layerOn(l.anchor, off)), asked, drawn, now, {calm, closedByKey, pressed: [...selected], stands, stepMs, switched});
    pieces = next.pieces;
    // The screen's first layout: what begins to arrive in it begins at the next picture (`begun`).
    if (firstHere && cameByChange && !frozen) begun = {at: now, ids: new Set(pieces.filter(p => p.life.phase === 'drawing' && !stoodBefore.has(p.id)).map(p => p.id))};
    for (const id of next.left) clear(id);
    answered.clear();
    for (const [id, answer] of answers) {
      const i = pieces.findIndex(p => p.id === id && p.kind === 'label');
      const look = answerLook(answer, now, i < 0 ? unanswered : {opens: selected.has(id) && !!pieces[i].shown, own: next.looks[i].dot});
      if (look) { answered.set(id, look); drawnAt.set(id, now); } else { answers.delete(id); drawnAt.delete(id); }
    }
    pieces.forEach((piece, i) => paint(piece, next.looks[i]));
    answerDots(id => { const label = labels.find(l => l.id === id), anchor = label && drawn.anchors.find(a => a.id === label.anchor); return anchor && seen(anchor) ? anchor.screen : null; });
    reach();
    laidOut = true; rowsOwed = wider && sources.length > 0;
    // A rest brings its label when its time has run out; on a page held for study it counts at once (askedFor), and a label open by choice is there already.
    resting = !frozen && hover.id !== null && !selected.has(hover.id) && now - hover.since < timings.dwell;
    say();
    // While anything of the layer's own is still moving, or waits to, the next picture is asked for: a held wave draws none by
    // itself. A piece that is out and still in the layer's list is wanted and held back for one that is drawing back (lives.ts: one move at a
    // time); it comes in on a later picture, so that picture is asked for too.
    const moving = !frozen && (pieces.some(p => p.life.phase !== 'held') || [...answers.values()].some(answer => !still(answer, now))
      || (hover.id !== null && now - hover.since < timings.dwell));
    if (moving) askForPicture(event.target as EventTarget);
  }

  /** The scene reports a press on a spot, inside the browser's own pointer-down: the spot is marked and a picture asked for, which carries the dot. */
  function onPress(event: Event) {
    const answer = began((event as CustomEvent).detail, !!reduced?.matches);
    if (!answer) return;
    answers.set(answer.id, answer); drawnAt.delete(answer.id); lastEnd = null;
    spots.get(answer.id)?.setAttribute('data-hairline-press', 'down');
    say();
    askForPicture(event.target as EventTarget);
  }
  /** The scene reports the press's end, before the browser's click: how it ended decides whether that click may open the label. */
  function onPressEnd(event: Event) {
    for (const [id, answer] of answers) {
      const over = ended(answer, (event as CustomEvent).detail);
      if (over === answer) continue;
      answers.set(id, over); lastEnd = {id, why: over.why!};
      spots.get(id)?.removeAttribute('data-hairline-press');
    }
    say();
    askForPicture(event.target as EventTarget);
  }

  /**
   * The next picture is asked for because of something the visitor did, and until it comes the labels do not stand: the
   * word is pending from the asking (ruling of the lead, 5 December 2026: everywhere, a page held for study too; one
   * rule). Where there is no scene, no picture can come and nothing is said. Restated for a page held for study only
   * (ruling of the lead, 5:43:51 AM MT, 6 December 2026): there `say(true)` lays out at once from the picture held, so
   * the word does not wait; the asking still goes to the scene, which draws nothing for it.
   */
  const soon = () => { if (!sceneThere()) return; say(true); ask(); };
  const onMove = (e: PointerEvent) => {
    pointer = {at: [e.clientX, e.clientY], touch: e.pointerType === 'touch'};
    // On a page whose wave is held nothing is drawn unless asked: a pointer that comes to a spot, or leaves one, needs a picture.
    // A spot under a modal dialog is still offered, and the pointer over the dialog rests on none: nothing is asked for it.
    if (hover.id !== null || (reachable.some(s => Math.hypot(s.screen[0] - e.clientX, s.screen[1] - e.clientY) <= touchRadius) && !onPanel(pointer.at, panels().filter(s => !inTheLayoutsWay(s.role))))) soon();
  };
  /** Whether a pointer went down on the heart: on its own element, or on a spot of this layer, where the scene takes the press for the heart's. */
  const onHeart = (target: EventTarget | null) => !!target && (!!document.getElementById?.(heartId)?.contains(target as Node) || root.contains(target as Node));
  const lift = (e: PointerEvent) => { hands.delete(e.pointerId ?? 0); };
  const onDown = (e: PointerEvent) => { lastInputWasKey = lastInputWasAnyKey = closedByKey = false; if (onHeart(e.target)) hands.add(e.pointerId ?? 0); onMove(e); };
  // A finger lifted rests on nothing.
  const onUp = (e: PointerEvent) => { if (e.pointerType === 'touch') pointer = null; lift(e); };
  const onLeave = () => { pointer = null; if (hover.id !== null) soon(); };
  const onCancel = (e: PointerEvent) => { onLeave(); lift(e); };
  // The pointer left the page altogether: nothing is rested on any more.
  const onOut = (e: PointerEvent) => { if (!e.relatedTarget) onLeave(); };
  const onKey = (e: KeyboardEvent) => { lastInputWasAnyKey = true; if (viewKeys.includes(e.key)) lastInputWasKey = true; if (e.key === 'Escape') { closedByKey = true; soon(); } };
  // A wheel over a spot goes to the heart's canvas, where the scene listens: the layer is the figure's sibling, so it would not get there (wheel.ts).
  /**
   * A pane that scrolls moves a row and no picture comes for it on a page whose wave is held: the row's line would stay
   * where the row was. So a scroll asks for one picture, where a row names a site and the band draws rows' lines; however
   * many scrolls come, one asking until that picture has come (ruling of the lead, 5 December 2026). The word is
   * pending from the asking until that picture, whose layout then says it: a reader that waits for `held` is never
   * handed a line that is off its row. On a page held for study the scene draws none for the asking: the line is put on
   * its row at the scroll itself, from the picture held (`study`).
   */
  const onScroll = () => {
    if (askedAtScroll || !sceneThere() || (medium && !medium.matches)) return;
    if (!pieces.some(p => p.kind === 'source') && !(typeof document.querySelectorAll === 'function' && marked().length > 0)) return;
    askedAtScroll = true; soon();
  };
  const onWheel = (e: WheelEvent) => { passWheel(e, document.getElementById?.(heartId)?.querySelector?.('canvas'), init => new WheelEvent('wheel', init)); };

  fit();
  // The capture phase on the document reaches the event whenever the heart's element is made and whether or not the event bubbles.
  document.addEventListener(drawnEvent, onDrawn, true);
  document.addEventListener(PRESS, onPress, true);
  document.addEventListener(PRESS_END, onPressEnd, true);
  window.addEventListener('pointermove', onMove, {passive: true});
  window.addEventListener('pointerdown', onDown, {passive: true});
  window.addEventListener('pointerup', onUp, {passive: true});
  window.addEventListener('pointercancel', onCancel, {passive: true});
  window.addEventListener('pointerout', onOut, {passive: true});
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', fit);
  // A scroll does not travel up from the pane it happens in: heard on its way down.
  document.addEventListener('scroll', onScroll, {capture: true, passive: true});
  root.addEventListener('wheel', onWheel, {passive: false});
  root.addEventListener('focusin', outline);
  root.addEventListener('focusout', outline);

  return {
    /** The screen and heart state changed. Labels of the old view leave and those of the new arrive as the view switch says. */
    show(nextCode: string, nextState: string) {
      // This layer takes over from one that was taken down in this same step: the workspace's change of screen.
      const tookOver = first && !!adopted;
      if (first && adopted) {
        ({code, state, labels, pieces} = adopted); lastInputWasKey = adopted.byKey; lastInputWasAnyKey = adopted.anyKey; first = false;
      }
      adopted = null;
      const next = labelsFor(nextCode, nextState), changed = !first && (nextCode !== code || nextState !== state);
      // No picture has been laid out for this screen yet.
      if (changed || first) { laidOut = false; rowsOwed = rowsInPage(); }
      onBoth = new Set((changed ? next.filter(l => labels.some(o => o.id === l.id && o.text === l.text && o.anchor === l.anchor)) : next).map(l => l.id));
      // Nor has the new screen stood: its first layout waits for its panels, and a wait for the old screen's asks nothing.
      if (changed || first) { stoodHere = false; waiting = null; begun = null; cameByChange = changed && tookOver; cameByKey = cameByChange && lastInputWasAnyKey; }
      if (changed) {
        // Of the screen that was left the new layer keeps only a label that stands on both, with the same text at the
        // same site. Every other label, line and dot of that screen is dropped here and painted by this layer no more:
        // it leaves in the copy the workspace's change makes of the old screen (src/app/arrive.ts), on the panels'
        // time and curve, and where no copy is made it goes at the change (rulings of the lead, 8:04:45 PM MT,
        // 6 December 2026). A piece painted again would stand until the next picture, however late that came. A
        // change on a layer that is not replaced has no copy and swaps as before.
        if (tookOver) pieces = pieces.filter(p => p.kind === 'label' && onBoth.has(p.id) && !!p.shown && (p.life.phase === 'held' || p.life.phase === 'drawing'));
        const by: Manner = lastInputWasKey ? 'instant' : 'swap';
        const staying = new Set(next.filter(l => labels.some(o => o.id === l.id && o.text === l.text)).map(l => l.id));
        pieces = pieces.map(p => p.kind === 'label' && !staying.has(p.id) ? {...p, by} : p);
        for (const l of next) if (!staying.has(l.id) && !pieces.some(p => p.id === l.id)) pieces.push({id: l.id, kind: 'label', label: l, life: unborn, shown: null, by});
        selected.clear();
        // The picture held is the screen's that was: nothing of the new screen is laid out from it.
        study = null;
        // Another visit to a screen: no label has stood in it yet.
        counted.clear();
      }
      pieces = pieces.map(p => { const l = next.find(x => x.id === p.id); return l ? {...p, label: l} : p; });
      code = nextCode; state = nextState; labels = next; first = false; key = '';
      // Another screen may hold the layer otherwise.
      fit();
      say();
      ask();
    },
    stop() {
      failure?.disconnect(); switching?.disconnect();
      waiting = null;
      document.removeEventListener(drawnEvent, onDrawn, true);
      document.removeEventListener(PRESS, onPress, true);
      document.removeEventListener(PRESS_END, onPressEnd, true);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('pointerout', onOut);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', fit);
      document.removeEventListener('scroll', onScroll, true);
      root.removeEventListener('wheel', onWheel);
      root.removeEventListener('focusin', outline);
      root.removeEventListener('focusout', outline);
      const mine: Carried = {code, state, labels, byKey: lastInputWasKey, anyKey: lastInputWasAnyKey, pieces};
      carried = mine;
      queueMicrotask(() => { if (carried === mine) carried = null; });
      // Take out only what this layer put in.
      for (const id of [...page.keys()]) clear(id);
      for (const b of spots.values()) b.remove();
      for (const c of lone.values()) c.remove();
      measure.remove(); ring?.remove(); ring = null; spots.clear(); lone.clear(); answers.clear(); drawnAt.clear();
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
  return <div ref={root} className={css.layer} style={width} data-hairline-layer="" data-hairlines={firstWord}>
    <svg ref={svg} className={css.lines} aria-hidden="true" focusable="false" suppressHydrationWarning dangerouslySetInnerHTML={nothing}/>
    <div ref={words} className={css.words} suppressHydrationWarning dangerouslySetInnerHTML={nothing}/>
  </div>;
}
