// From one drawn frame of the heart to what the hairline layer draws. Pure:
// the page is read elsewhere and handed in as plain boxes.
//
// The scene reports each frame it has drawn with one event on the heart's
// element. Its payload holds the heart's envelope (the box that contains the
// outline at every phase of the beat), and for each anchor where its dot is now
// (`screen`), where it rests (`rest`), how far the beat carries it (`travel`) and
// whether its tissue faces the visitor; it may also say where the beat puts the dot
// at each of its frames (`placesThroughBeat`), and whether the site is seen
// (`visibleThroughBeat`: true only if the site faces the eye now and at every frame of the beat, for the
// picture's eye; false when not; it says nothing of tissue in front). Labels are placed from the resting values,
// so the layout depends on the pose alone; only a line's dot end follows the beat.

import {bandQueries} from '../panelLayout';
import {config} from '../routes';
import {isBox, isPoint, pointInBox, segmentsMeet, type Box, type Pt, type Seg} from './geometry';
import type {Label} from './labels';
import {dotCovered, dotsShare, follow, resolveSpacing, solve, type Rail, type Size, type Solution, type SolveInput, type SpotAt} from './solver';

/** The name of the scene's event, dispatched on the heart's element after each frame it draws. */
export const drawnEvent = 'priorbeat:drawn';
export const heartId = 'priorbeat-heart';

export type DrawnAnchor = {id: string, screen: Pt, rest: Pt, travel: number, facing: boolean,
  /** The scene's word on whether the site is seen: it faces the eye now and at every frame of the beat, for the picture's
   *  eye. It says nothing of tissue in front. Null where the scene gave no word. */
  visibleThroughBeat: boolean | null,
  /** Where the beat puts the dot at each of its frames, the same frames in the same order for every site (`readPath`).
   *  Absent where the scene gave no whole path that agrees with `travel`. */
  places?: readonly Pt[]};

/**
 * How far a site's `travel` may differ from the greatest reach of its path from `rest`, in CSS pixels, for the path to be
 * taken. Agreed with the scene (src/core/anchor-sites.ts works both in one walk through the frames): a billionth of a
 * pixel, which is the arithmetic's own. A path that disagrees by more is not taken, so the two can never be read apart.
 */
export const pathAgreesPx = 1e-9;

/**
 * A site's path as the scene's event states it under `placesThroughBeat` (ruling of the lead, 6 December 2026): one
 * place for each frame of the beat, in CSS pixels. Taken only when it is whole (at least one frame; every entry a
 * point: the scene writes null for a frame that puts the site behind the eye, and an empty list where it cannot read)
 * and its greatest reach from `rest` is `travel` within `pathAgreesPx`. Null otherwise, and the site is then judged by
 * its travel alone, as before.
 */
export function readPath(raw: unknown, rest: Pt, travel: number): Pt[] | null {
  if (!Array.isArray(raw) || !raw.length || !raw.every(point)) return null;
  let most = 0;
  for (const p of raw as Pt[]) most = Math.max(most, Math.hypot(p[0] - rest[0], p[1] - rest[1]));
  return Math.abs(most - travel) <= pathAgreesPx ? raw as Pt[] : null;
}

/**
 * Whether a site is seen on this frame. A label goes by the scene's `visibleThroughBeat` and not by `facing` (rulings of
 * the lead, 5:46 and 6:25 AM MT, 5 December 2026): a site that does not face the eye at every frame of the beat is not seen,
 * though it may face at the moment, and nothing points at it: no label, no line of a row, no spot. It is as a site turned
 * away, and the reason its label leaves with is that one, `turned-away` (lead, 11:33 AM MT, 5 December 2026). The word is
 * read when it is true or false; where it is null or absent `facing` stands in. It is asked of the frame alone: nothing
 * is remembered from a frame before.
 */
export const seen = (a: {facing?: boolean, visibleThroughBeat?: boolean | null}): boolean => typeof a.visibleThroughBeat === 'boolean' ? a.visibleThroughBeat : a.facing !== false;
export type Drawn = {
  /** `timeMs` is the wave's time: what a label says may follow it. No label moves by it. */
  frame: {index: number, frozen: boolean, timeMs: number | null},
  /** The picture's own time on the page's clock, in ms. It goes on while the wave is held, and every label moves by it. */
  pictureMs: number | null,
  envelope: Box,
  anchors: DrawnAnchor[],
  /** Whether the scene gave resting points and travel. Without them the layout follows the dots and leans on history. */
  steady: boolean,
};

const number = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const box = (v: unknown): v is Box => Array.isArray(v) && v.length === 4 && isBox(v as unknown as Box);
const point = (v: unknown): v is Pt => Array.isArray(v) && v.length === 2 && isPoint(v as unknown as Pt);

/**
 * The payload of a drawn-frame event, checked. Null when it is not one, and null when it carries no envelope: the scene
 * sends none until it has worked out the view's (the first frames of a moving page, and a while after every turn), and
 * with no envelope nothing is drawn (ruling of the lead). No other box is taken in its place and none is remembered.
 */
export function readDrawn(detail: unknown): Drawn | null {
  const picture = readPicture(detail);
  return picture?.envelope ? {...picture, envelope: picture.envelope} : null;
}

/** A picture as its event states it, with or without an envelope: its times, its sites, and its envelope or null. */
export type Picture = Omit<Drawn, 'envelope'> & {envelope: Box | null};

/**
 * The payload of a drawn-frame event without its envelope: the picture's times and its sites, checked as `readDrawn`
 * checks them. Null when it is not one. For the one thing a picture with no envelope is read for: a label that is
 * already leaving for a turn by hand is drawn at its last known place for what is left of its leaving time, and its dot
 * follows the tissue meanwhile (ruling of the lead, 3:52 AM MT, 6 December 2026). Nothing is laid out from it.
 */
export function readPicture(detail: unknown): Picture | null {
  const d = detail as {frame?: {index?: unknown, frozen?: unknown, timeMs?: unknown}, pictureMs?: unknown, envelope?: unknown, anchors?: unknown};
  if (!d || typeof d !== 'object' || !Array.isArray(d.anchors)) return null;
  const anchors: DrawnAnchor[] = [];
  let steady = true;
  for (const raw of d.anchors as {id?: unknown, screen?: unknown, rest?: unknown, travel?: unknown, facing?: unknown, visibleThroughBeat?: unknown, placesThroughBeat?: unknown}[]) {
    if (!raw || typeof raw.id !== 'string' || !raw.id || !point(raw.screen) || anchors.some(a => a.id === raw.id)) continue;
    const given = point(raw.rest) && number(raw.travel) && raw.travel >= 0;
    if (!given) steady = false;
    const places = given ? readPath(raw.placesThroughBeat, raw.rest as Pt, raw.travel as number) : null;
    anchors.push({id: raw.id, screen: raw.screen, rest: given ? raw.rest as Pt : raw.screen, travel: given ? raw.travel as number : 0, facing: raw.facing === true, visibleThroughBeat: typeof raw.visibleThroughBeat === 'boolean' ? raw.visibleThroughBeat : null,
      ...(places ? {places} : {})});
  }
  return {
    frame: {index: number(d.frame?.index) ? d.frame.index : 0, frozen: d.frame?.frozen === true, timeMs: number(d.frame?.timeMs) ? d.frame.timeMs : null},
    pictureMs: number(d.pictureMs) ? d.pictureMs : null,
    envelope: box(d.envelope) ? d.envelope : null, anchors, steady,
  };
}


/**
 * Where the layer has to stand so that its box is the window's. The layer is a fixed box: it is placed from the
 * window unless an element above it holds fixed boxes (a perspective, a transform), and then from that element.
 * `shift` is where its style puts it now and `at` is where its box then stands in the window; the answer moves it
 * back by that, at the window's own size. A browser places a box in steps finer than a hundredth of a pixel, but not
 * endlessly fine: a box that close is in place, and moving it again would only step it to and fro.
 */
export function onWindow(shift: Pt, at: Pt, viewport: Size): {shift: Pt, width: number, height: number} {
  const placed = Math.abs(at[0]) < 0.01 && Math.abs(at[1]) < 0.01;
  return {shift: placed ? shift : [shift[0] - at[0], shift[1] - at[1]], width: viewport.width, height: viewport.height};
}

/**
 * The time a frame's labels move by: the picture's own, on the page's clock. A wave that is held, slowed or sped up does
 * not hold, slow or hurry a label. A frame held for study has no motion and needs no time. Any other frame without a
 * picture time gives none and is not drawn: the wave's time is never taken in its place.
 */
export function pageTime(drawn: Picture): number | null {
  return drawn.pictureMs ?? (drawn.frame.frozen ? 0 : null);
}

/**
 * The manner of whatever begins to move on this frame. A frame held for study has no motion. A visitor who asked for
 * less motion gets fades. And on the first frame that carries an envelope after frames that carried none, the labels
 * come in as a fade of `motion.reduced.fadeMs` and are not drawn out one part after another (ruling of the lead).
 * `first`: this is the first frame with an envelope the layer has had at all, the screen's arrival. There the labels are
 * drawn out, whatever frames came before it; an envelope that returns after a gap has the fade (ruling of the lead,
 * 6 December 2026).
 */
export function calmFor(frozen: boolean, reducedMotion: boolean, afterNoEnvelope: boolean, first = false): 'instant' | 'reduced' | 'draw' {
  return frozen ? 'instant' : reducedMotion || (afterNoEnvelope && !first) ? 'reduced' : 'draw';
}

/**
 * The size of a label's capitals in CSS pixels, a whole number. Ruling of the lead, provisional until the look sample:
 * the larger of the text limit (`layout.text.minCapShare` of the screen's height) and the key picture's own proportion
 * scaled with the heart. On K1 (1672 x 941, measured to 2 px) a label's capital is 20 px tall beside a heart 640 px tall.
 */
export const k1 = {capPx: 20, heartPx: 640, dotPx: 10} as const;
export function capHeight(viewportHeight: number, heartHeight: number): number {
  return Math.ceil(Math.max(config.layout.text.minCapShare * viewportHeight, k1.capPx / k1.heartPx * heartHeight));
}
/** The dot's radius for a capital height: K1's dot is 10 px across beside 20 px capitals. */
export const dotRadius = (cap: number) => cap * k1.dotPx / k1.capPx / 2;

/**
 * How small the words may be made for a label that has no room (ruling of the lead, 3:00 PM MT, 6 December 2026): "whole
 * pixels of capital height, the largest that fits. Floor 0.80 of the present size; under the floor the label is hidden
 * as now." The present size is the size laid (`capHeight`).
 */
export const smallestWordsShare = 0.8;
/**
 * The capital heights to try under the size laid, the largest first: whole pixels, none under the lead's floor and none
 * under the kit's text limit (`layout.text.minCapShare` of the screen's height), which stands where it is the higher.
 */
export function capsToTry(laid: number, viewportHeight: number): number[] {
  const out: number[] = [];
  for (let cap = laid - 1; cap / laid >= smallestWordsShare && cap >= config.layout.text.minCapShare * viewportHeight; cap--) out.push(cap);
  return out;
}

export type PanelBox = {role: string, box: Box};
/** A panel row that owns a line to the tissue: the anchor it names and the row's box on screen. */
export type SourceRow = {anchor: string, box: Box, /** The box of the panel the row lies in, as it shows on screen. */ panel?: Box | null,
  /** Two points on the row's middle line, near its two ends, when the page measured them (a turned panel's rows slant on screen). */ middle?: readonly [Pt, Pt] | null};
export type SourceLine = {id: string, anchor: string, /** Dot end at rest, then the end on the row. */ line: Seg, travel: number, /** The dot end's path, where the scene gave it (`DrawnAnchor.places`). */ places?: readonly Pt[]};

export const sourceId = (anchor: string) => 'source:' + anchor;

/**
 * Two points on a row's middle line, one near each end, found by asking the page which pixels the row touches.
 *
 * `touches(x, y)` says whether the row touches the square of one pixel from (x, y) to (x + 1, y + 1). MEASURED in
 * Chromium on a level page: that is what the page answers when asked what lies at a point, at whole numbers and
 * between them. So the smallest y that touches is one pixel above the row's top edge, and the largest is its bottom
 * edge; and the answer belongs to the pixel's middle, half a pixel to the right of x.
 *
 * NAMED LIMIT, MEASURED at 1920x1080 on the turned wing: there the page answers 0.41 px higher than the row's box says,
 * at both edges and both ends, which leaves the middle 0.4 px high. Cause UNKNOWN. See smoke-slant.mjs, which prints it.
 *
 * The search halves the gap nine times from the row's box, which is finer than a hundredth of the box's height. Null
 * when the row is too narrow to tell a slant or the middle of its box does not lie on it.
 */
export function rowMiddle(box: Box, touches: (x: number, y: number) => boolean): [Pt, Pt] | null {
  const inset = 2, steps = 9, pixel = 1;
  if (!isBox(box) || box[2] - box[0] <= 4 * inset) return null;
  const middleAt = (x: number): number | null => {
    // The pixel that lies about the middle of the box.
    const start = (box[1] + box[3] - pixel) / 2;
    if (!touches(x, start)) return null;
    let lo = box[1] - 2 * pixel, top = start, hi = box[3] + pixel, bottom = start;
    for (let i = 0; i < steps; i++) { const m = (lo + top) / 2; if (touches(x, m)) top = m; else lo = m; }
    for (let i = 0; i < steps; i++) { const m = (bottom + hi) / 2; if (touches(x, m)) bottom = m; else hi = m; }
    return (top + pixel + bottom) / 2;
  };
  const x1 = box[0] + inset, x2 = box[2] - inset - pixel, y1 = middleAt(x1), y2 = middleAt(x2);
  return y1 !== null && y2 !== null ? [[x1 + pixel / 2, y1], [x2 + pixel / 2, y2]] : null;
}

/**
 * Whether a visitor can see a row: the middle of its height lies inside every box given, which are the row's panel and
 * each parent that cuts off what lies outside it. The layout mark may sit on the glass while an unmarked pane scrolls
 * inside it, so the panel's box alone does not say.
 */
export function rowSeen(row: Box, within: readonly Box[]): boolean {
  const middle = (row[1] + row[3]) / 2;
  return isBox(row) && within.every(b => isBox(b) && middle >= b[1] && middle <= b[3]);
}

/**
 * Where a row's line ends: on the outer edge of the row's panel that faces the heart, at the row's height, so that no
 * part of the line lies under the panel's glass (ruling of the lead, read from the key picture K1). Null when the panel
 * is not beside the heart: a sheet that lies across the heart's middle has no such edge.
 */
export function rowEnd(row: Box, envelope: Box, panel?: Box | null, middle?: readonly [Pt, Pt] | null): Pt | null {
  const surface = panel && isBox(panel) ? panel : row, centre = (envelope[0] + envelope[2]) / 2;
  const x = surface[0] >= centre ? surface[0] : surface[2] <= centre ? surface[2] : null;
  if (x === null) return null;
  // The row's middle line carried out to the edge; without a measured line, the middle of the row's box.
  const [a, b] = middle && isPoint(middle[0]) && isPoint(middle[1]) && Math.abs(middle[1][0] - middle[0][0]) > 1 ? middle : [null, null];
  return [x, a && b ? a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) : (row[1] + row[3]) / 2];
}

/**
 * The lines from panel rows to their sources that can be drawn on this frame: seen (`seen`), on screen, no two crossing, within
 * the limit. Below `layout.breakpoints.medium`, where panels are flat sheets, there is none (ruling of the lead).
 * `mediumOrWider` is the browser's answer to `mediumQuery`, the same question a touch size asks (ruling of the lead,
 * 5 December 2026).
 */
export function sourceLines(drawn: Drawn, rows: readonly SourceRow[], viewport: Size, max = config.layout.hairlines.max, mediumOrWider?: boolean): SourceLine[] {
  const screen: Box = [0, 0, viewport.width, viewport.height], out: SourceLine[] = [];
  // The layout's own answer where the caller has asked the browser (`mediumQuery`): a scrollbar makes the layer narrower
  // than its window, and the panels stand where the layout puts them, not where the layer's width would. Only a caller
  // with no browser to ask (a fixture) is judged by the width it gives.
  if (!(mediumOrWider ?? viewport.width >= config.layout.breakpoints.medium)) return out;
  for (const row of rows) {
    const anchor = drawn.anchors.find(a => a.id === row.anchor);
    if (!anchor || !seen(anchor) || !isBox(row.box) || !pointInBox(anchor.rest, screen) || out.length >= max || out.some(o => o.anchor === row.anchor)) continue;
    const end = rowEnd(row.box, drawn.envelope, row.panel, row.middle);
    if (!end) continue;
    const line: Seg = [anchor.rest, end];
    if (!pointInBox(line[1], screen) || out.some(o => segmentsMeet(o.line, line))) continue;
    out.push({id: sourceId(row.anchor), anchor: row.anchor, line, travel: anchor.travel, places: anchor.places});
  }
  return out;
}

export type Scene = {
  viewport: Size,
  drawn: Drawn,
  /** The labels wanted on this frame, most important first. */
  labels: readonly Label[],
  /** Each label's measured text box, by label id. */
  sizes: Readonly<Record<string, Size>>,
  panels: readonly PanelBox[],
  rows: readonly SourceRow[],
  rails?: readonly Rail[],
  /** Every spot a visitor can press on this frame, at rest (`spotsAtRest`), whether its label is asked for or not. */
  spots?: readonly SpotAt[],
  /** Whether this is a touch size (`touchSize`). */
  touch?: boolean,
  /** The browser's answer to `mediumQuery`: whether the layout stands in its medium band or a wider one. Without it the layer's width is compared (`sourceLines`). */
  mediumOrWider?: boolean,
};
export type Layout = {
  input: SolveInput,
  /** Solved from resting values: label boxes, label ends, and each line's dot end at rest. */
  solution: Solution,
  sources: SourceLine[],
};

/** The two rails beside the heart, then a row above and below it where a rail has no room (ruling of the lead, provisional). */
export const rails: readonly Rail[] = ['left', 'right', 'above', 'below'];

/** Everything about a frame that the layout depends on, as one string. Equal strings give equal layouts, so a layout is solved once per pose. */
export function layoutKey(scene: Scene): string {
  const round = (n: number) => Math.round(n * 100) / 100;
  const {drawn} = scene;
  const path = (a: DrawnAnchor) => a.places ? a.places.map(p => [round(p[0]), round(p[1])]) : null;
  return JSON.stringify([
    scene.viewport.width, scene.viewport.height, drawn.envelope.map(round),
    scene.labels.map(l => { const a = drawn.anchors.find(x => x.id === l.anchor); return [l.id, a ? [round(a.rest[0]), round(a.rest[1]), round(a.travel), seen(a), path(a)] : null, scene.sizes[l.id]?.width, scene.sizes[l.id]?.height]; }),
    scene.panels.map(p => [p.role, ...p.box.map(round)]),
    scene.rows.map(r => { const a = drawn.anchors.find(x => x.id === r.anchor); return [r.anchor, ...r.box.map(round), r.panel ? r.panel.map(round) : null, r.middle ? r.middle.flat().map(round) : null, a ? [round(a.rest[0]), round(a.rest[1]), round(a.travel), seen(a), path(a)] : null]; }),
    scene.rails ?? rails,
    (scene.spots ?? []).map(s => [s.id, round(s.screen[0]), round(s.screen[1]), round(s.travel ?? 0)]), !!scene.touch,
    scene.mediumOrWider ?? scene.viewport.width >= config.layout.breakpoints.medium,
  ]);
}

/** The layout for a frame. With no `previous` it depends on the frame alone. */
export function layOut(scene: Scene, previous: Solution | null = null): Layout {
  const {drawn, viewport} = scene, [l, t, r, b] = drawn.envelope;
  const sources = sourceLines(drawn, scene.rows, viewport, undefined, scene.mediumOrWider);
  const anchors = scene.labels.flatMap(label => {
    const a = drawn.anchors.find(x => x.id === label.anchor);
    // The solver is told one thing of a site: whether anything may point at it (`facing`), and that is whether it is seen.
    return a ? [{id: label.id, screen: a.rest, facing: seen(a), travel: a.travel, places: a.places}] : [];
  });
  const input: SolveInput = {
    viewport, heart: {outline: drawn.envelope, centre: [(l + r) / 2, (t + b) / 2]}, anchors, sizes: scene.sizes,
    obstacles: scene.panels.filter(p => isBox(p.box)), reserved: sources.map(s => s.line), reservedTravel: sources.map(s => s.travel),
    // Where the scene says where the beat puts each dot, two things on the heart are judged frame by frame (solver.ts).
    reservedPlaces: sources.map(s => s.places),
    limits: {max: config.layout.hairlines.max, widthPx: config.layout.hairlines.widthPx}, rails: scene.rails ?? rails,
    // The least distance from a spot to words and to a line is half the least touch size (ruling of the lead): the
    // reach of a finger whose middle is on the spot. One key holds that size; there is no second number.
    spots: scene.spots ?? [], spotClear: config.layout.minTouchPx / 2, touch: !!scene.touch,
  };
  return {input, solution: solve(input, previous), sources};
}

const besideTheHeart = (rail: Rail) => rail === 'left' || rail === 'right';
/**
 * The layout for a frame and the size of its words (rulings of the lead, 3:00 PM MT, 6 December 2026). The words stand at
 * the size laid unless a label is hidden there as `no-room` and a smaller size brings it back beside the wall: "Trigger:
 * only for a label that would otherwise be hidden as no-room and that a smaller size brings back beside the wall. Never
 * to win a place above, below or across the heart." And: "one size for every label on the screen, the smallest that any
 * shown label needs."
 *
 * `sceneAt` gives the frame with its words measured at a capital height. A smaller size is taken only if at that size
 * every label that stood at the size laid still stands, on a rail beside the heart or on the rail it had; and every
 * label it adds was hidden as `no-room` and stands on a rail beside the heart. Of such sizes the one that brings back the
 * most labels is taken, and of those the largest. Where there is none the answer is the one at the size laid: the label
 * is hidden as now. It is asked where a layout is solved, from resting values, so the size holds while the layout does.
 */
export function layOutFor(laid: number, viewportHeight: number, sceneAt: (cap: number) => Scene, previous: Solution | null = null): {cap: number, layout: Layout} {
  const full = layOut(sceneAt(laid), previous), stood = full.solution.shown;
  const noRoom = full.solution.hidden.filter(h => h.reason === 'no-room').map(h => h.id);
  let best = {cap: laid, layout: full}, most = 0;
  if (!noRoom.length) return best;
  for (const cap of capsToTry(laid, viewportHeight)) {
    const layout = layOut(sceneAt(cap), previous), shown = layout.solution.shown;
    const still = stood.every(was => shown.some(p => p.id === was.id && (besideTheHeart(p.rail) || p.rail === was.rail)));
    const back = shown.filter(p => !stood.some(was => was.id === p.id));
    if (!still || !back.every(p => noRoom.includes(p.id) && besideTheHeart(p.rail)) || back.length <= most) continue;
    best = {cap, layout}; most = back.length;
  }
  return best;
}

export type DrawnLine = {id: string, kind: 'label' | 'source', anchor: string, /** The dot, where the scene drew its tissue on this frame; then the far end. */ line: Seg, box: Box | null, rail: Rail | null};

/** The lines of a layout with every dot end where its dot is on this frame. Label boxes and far ends are the layout's. */
export function linesOn(layout: Layout, drawn: Drawn, labels: readonly Label[]): DrawnLine[] {
  const dot = (anchor: string) => drawn.anchors.find(a => a.id === anchor)?.screen;
  const dots: Record<string, Pt> = {};
  for (const label of labels) { const at = dot(label.anchor); if (at) dots[label.id] = at; }
  const out: DrawnLine[] = layout.sources.map(s => ({id: s.id, kind: 'source', anchor: s.anchor, line: [dot(s.anchor) ?? s.line[0], s.line[1]], box: null, rail: null}));
  for (const p of follow(layout.solution, dots).shown) out.push({id: p.id, kind: 'label', anchor: labels.find(l => l.id === p.id)?.anchor ?? p.id, line: p.line, box: p.box, rail: p.rail});
  return out;
}

/** The anchor whose dot lies within `radius` of a point, nearest first; null when none does. */
export function spotAt(point: Pt, anchors: readonly {id: string, screen: Pt}[], radius: number): string | null {
  let best: string | null = null, bestD = Infinity;
  for (const a of anchors) {
    const d = Math.hypot(a.screen[0] - point[0], a.screen[1] - point[1]);
    if (d <= radius && d < bestD) { best = a.id; bestD = d; }
  }
  return best;
}

export type Spot = {id: string, screen: Pt};

/** The question the layout asks the browser for the medium breakpoint, word for word (src/app/panelLayout.ts, src/app/useBand.ts). */
export const mediumQuery = bandQueries(config.layout.breakpoints).medium;

/**
 * A touch size (ruling of the lead): the device reports a coarse first pointer, or the window is narrower than the
 * medium breakpoint. Either one. The caller asks the browser both: the window by `mediumQuery`, the layout's own
 * question, never by the layer's width (a scrollbar makes the layer narrower than its window), so the labels and the
 * layout cannot disagree.
 */
export const touchSize = (mediumOrWider: boolean, coarsePointer: boolean) => coarsePointer || !mediumOrWider;

/** The spots as the solver takes them: each where its dot rests, with how far the beat carries it. One with no resting place given stands where it is drawn. */
export function spotsAtRest(spots: readonly Spot[], labels: readonly Label[], anchors: readonly {id: string, rest?: Pt, travel?: number}[]): SpotAt[] {
  return spots.map(s => {
    const a = anchors.find(x => x.id === labels.find(l => l.id === s.id)?.anchor);
    return {id: s.id, screen: a?.rest ?? s.screen, travel: a?.travel ?? 0};
  });
}
type SpotAnchor = {id: string, screen: Pt, rest?: Pt, travel?: number, facing?: boolean, visibleThroughBeat?: boolean | null, places?: readonly Pt[]};
/**
 * What already holds places on the tissue: how close two dots may come, the dots of the panel rows' lines (each with its
 * path where the scene gave one).
 */
export type Held = {separation: number, sources?: readonly {at: Pt, travel?: number, places?: readonly Pt[]}[]};

/** The smallest distance between two dots for these labels at their measured sizes: the solver's own. */
export function separationOf(labels: readonly Label[], sizes: Readonly<Record<string, Size>>): number {
  return resolveSpacing({anchors: labels.map(l => ({id: l.id, screen: [0, 0] as Pt, facing: true})), sizes}).dotSeparation;
}

/**
 * The spots a visitor can reach on this frame, in config's order: one for each label that waits to be asked for, where
 * its label could stand if asked. So none where the tissue is turned away, off screen or under a panel, and none where
 * a label the screen shows at load, or a panel row's line, already holds the dot's place: a spot is never offered that
 * would have to refuse (ruling of the lead). The test is the solver's, made on resting points, so a spot does not come
 * and go with the beat. However close two stand, each is offered to the pointer, the finger and the keyboard: where
 * their targets meet, the nearest centre takes the press (target.ts; ruling of the lead).
 */
export function spotsFor(labels: readonly Label[], anchors: readonly SpotAnchor[], panels: readonly PanelBox[], viewport: Size, held: Held = {separation: 0}): Spot[] {
  const screen: Box = [0, 0, viewport.width, viewport.height], out: Spot[] = [];
  const obstacles = panels.filter(p => isBox(p.box));
  const resting = (a: SpotAnchor) => ({screen: a.rest ?? a.screen, travel: a.travel, places: a.rest ? a.places : undefined});
  const share = (t: {screen: Pt, travel?: number, places?: readonly Pt[]}, a: SpotAnchor) => dotsShare(t, resting(a), held.separation);
  const stands = (a: SpotAnchor | undefined): a is SpotAnchor => !!a && seen(a) && isPoint(a.screen) && isPoint(resting(a).screen) && pointInBox(resting(a).screen, screen) && !dotCovered(resting(a), obstacles);
  // The dots whose place is taken before any spot is asked for, in the solver's order: labels at load, then rows' lines.
  const taken: {screen: Pt, travel?: number, places?: readonly Pt[]}[] = [];
  const counted = new Set<string>();
  for (const label of labels) {
    if (label.show !== 'load' || counted.has(label.id)) continue;
    counted.add(label.id);
    const a = anchors.find(x => x.id === label.anchor);
    if (stands(a) && !taken.some(t => share(t, a))) taken.push(resting(a));
  }
  for (const s of held.sources ?? []) taken.push({screen: s.at, travel: s.travel, places: s.places});
  for (const label of labels) {
    if (label.show !== 'dwell' || out.some(o => o.id === label.id)) continue;
    const a = anchors.find(x => x.id === label.anchor);
    if (!stands(a) || taken.some(t => share(t, a))) continue;
    out.push({id: label.id, screen: a.screen});
  }
  return out;
}

/**
 * The labels asked for, in the order the solver gives way: those the screen shows at load first, in config's order; then
 * the selected, newest first; then the one the pointer rests on; then a selection that was away on the frame before.
 * So when two dots would share a place or there is no room, a newly pressed spot's label stands and an older one gives
 * way, a rest never displaces a selection, and a selection that comes back takes no place from a label that stands.
 * `selected` is in the order the visitor selected them; `wasAway` are the selections that were away after the last layout.
 */
export function ranked(asked: readonly Label[], selected: readonly string[], wasAway: readonly string[] = []): Label[] {
  const rank = (l: Label) => l.show === 'load' ? 0 : !selected.includes(l.id) ? selected.length + 1 : wasAway.includes(l.id) ? selected.length + 2 : selected.length - selected.indexOf(l.id);
  return asked.map((label, i) => ({label, i})).sort((a, b) => rank(a.label) - rank(b.label) || a.i - b.i).map(x => x.label);
}

/**
 * The selected labels the layout could not show because another dot holds their place or no slot is free. They let go,
 * so that a pressed spot always has its label drawn (ruling of the lead: "pressed must always mean shown").
 */
export function crowdedOut(solution: Solution, selected: readonly string[]): string[] {
  return selected.filter(id => solution.hidden.some(h => h.id === id && (h.reason === 'shared-dot' || h.reason === 'no-room')));
}

/**
 * The selected labels that cannot be pointed at on this frame: their tissue has turned away (now, or at some frame of
 * the beat), or their dot lies off the screen or under a panel. Such a label leaves in the unpin time and its selection is kept, so it comes back when the
 * tissue faces again (ruling of the lead). While away it is no line and it blocks no new line.
 */
export function away(solution: Solution, selected: readonly string[]): string[] {
  return selected.filter(id => solution.hidden.some(h => h.id === id && (h.reason === 'turned-away' || h.reason === 'off-screen' || h.reason === 'covered')));
}

/**
 * The selected labels that let go after a layout, so that pressed always means shown and the limit holds. First those
 * whose place another dot holds or that have no slot. Then, when the labels that could stand pass the limit, a
 * selection that was away and faces again on this frame: it is let go only at that moment and only if no line is free
 * (ruling of the lead), the oldest of them first. Then the oldest selected for each line still past the limit. In that
 * order: a label that gives its place to a newer one beside it is not a line, so it costs no other selection its place.
 * A selection that is still away is never let go here. `wasAway` are the selections that were away after the last layout.
 */
export function givingWay(solution: Solution, asked: readonly Label[], selected: readonly string[], sources: number, wasAway: readonly string[] = [], max = config.layout.hairlines.max): string[] {
  const crowded = crowdedOut(solution, selected);
  const standing = asked.filter(l => !crowded.includes(l.id) && !solution.hidden.some(h => h.id === l.id && h.reason !== 'over-limit'));
  const over = Math.max(0, standing.length + sources - Math.floor(max));
  const refused = selected.filter(id => wasAway.includes(id) && standing.some(l => l.id === id)).slice(0, over);
  return [...crowded, ...refused, ...letGo(standing.filter(l => !refused.includes(l.id)), selected.filter(id => !crowded.includes(id) && !refused.includes(id)), sources, max)];
}

/**
 * Which selected labels let go so that the lines stay within the limit: the oldest selected first (ruling of the lead:
 * "the limit of 5 lines holds at every moment: if a new line would pass it, the oldest pinned label lets go").
 * `selected` is in the order the visitor selected them; `asked` are the labels wanted on this frame.
 */
export function letGo(asked: readonly Label[], selected: readonly string[], sources: number, max = config.layout.hairlines.max): string[] {
  const out: string[] = [];
  let over = asked.length + sources - Math.floor(max);
  for (const id of selected) {
    if (over <= 0) break;
    if (asked.some(l => l.id === id && l.show !== 'load')) { out.push(id); over--; }
  }
  return out;
}

/** Whether a point lies on a panel. A pointer resting on a panel rests on nothing beneath it. */
export const onPanel = (point: Pt, panels: readonly PanelBox[]) => panels.some(p => isBox(p.box) && pointInBox(point, p.box));

/** What the pointer is resting on: a spot's label id and the time it came there. */
export type Hover = {id: string | null, since: number};

/** The pointer's spot on this frame. Coming to a new spot starts its dwell; staying keeps the time it came. A touch never dwells. */
export function hoverAt(hover: Hover, pointer: {at: Pt, touch: boolean} | null, spots: readonly {id: string, screen: Pt}[], radius: number, now: number): Hover {
  const under = pointer && !pointer.touch ? spotAt(pointer.at, spots, radius) : null;
  return under === hover.id ? hover : {id: under, since: now};
}

/**
 * The labels asked for on this frame, in config's order: those the screen shows at load, those selected, and the one
 * the pointer has rested on for the dwell time. A frame held for study has no clock, so a rest counts at once there.
 */
export function askedFor(labels: readonly Label[], selected: ReadonlySet<string>, hover: Hover, now: number, frozen: boolean, dwellMs: number): Label[] {
  const rested = hover.id !== null && (frozen || now - hover.since >= dwellMs) ? hover.id : null;
  return labels.filter(l => l.show === 'load' || selected.has(l.id) || l.id === rested);
}
