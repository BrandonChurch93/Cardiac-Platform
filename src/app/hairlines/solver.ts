// The hairline label solver. A pure function: the same input and the same
// previous answer always give the same answer. It reads no page, clock or
// random source, so it runs the same in the browser, in a test and in capture.
//
// What it decides: which labels show, where each label's box sits, and the two
// ends of each label's line. The rules it holds are in `audit` below, which is
// written separately from the search so that the tests judge one by the other.
//
// How it places labels (kit/03-METHOD.md, The interface: "Hairline labels sit
// around the heart in the same order as their dots, so no two lines cross"):
// labels stand on rails just outside the heart's outline box, on a fixed ladder
// of slots. Each label wants the slot nearest its dot; the search takes the
// cheapest set of slots in which no rule is broken.
//
// How it stays steady through a beat, two ways, and the caller chooses:
// 1. No history. Give the heart's outline as the envelope of a whole beat, each
//    anchor at its resting place and how far the beat can carry it (`travel`).
//    Every rule is then held for the dot anywhere in that reach, so one answer
//    serves every phase of the beat and depends on the pose alone. `follow`
//    moves each line's dot end to where the dot is drawn on a frame.
// 2. Fixed slots plus hysteresis, for a heart that is turning. The previous
//    answer is an input. A label keeps its slot while that slot is still allowed
//    and is no more than `stickiness` worse than the best free one. `replay`
//    reproduces any frame from the first frame of its run.

import {boxesOverlap, boxInside, distance, inflate, isBox, isPoint, pointInBox, segmentDistance, segmentHitsBox, type Box, type Pt, type Seg} from './geometry';

export type Rail = 'left' | 'right' | 'above' | 'below';
export type Anchor = {
  id: string,
  /** Where the dot is. When `travel` is given this is the dot's resting place, and the dot may be drawn anywhere within `travel` of it. */
  screen: Pt,
  facing: boolean,
  /** How far, in CSS pixels, the beat can carry the dot from `screen` at this pose. Every rule about the line is then held for the dot anywhere in that circle, so the answer needs no history to stay legal through a beat. */
  travel?: number,
};
export type Obstacle = {role: string, box: Box};
export type Size = {width: number, height: number};

/** Distances in CSS pixels. Each default but `outlineClear` is a share of the label's own height, so nothing else here is a fixed pixel count. */
export type Spacing = {
  /** Between the heart's outline box and a fresh label. A kept label only has to stay `outlineClear` off the outline, so the difference is how far the outline may travel in a beat before a label gives way. */
  gap: number,
  /**
   * Between the heart's outline box and any label, fresh or kept. A count of pixels and not a share (ruling of the lead:
   * "keep your labels 1 px clear"): between whole frames the heart may pass the box the scene reports by a part of a pixel.
   */
  outlineClear: number,
  /** The step of the slot ladder. */
  pitch: number,
  /** Between a label and a panel, another label or the screen's edge. */
  clearance: number,
  /** Between two lines, and between a line and another label's box. */
  lineClearance: number,
  /** Between the label end of a line and the label's box. */
  pad: number,
  /** The smallest distance between two dots. Closer than this they would read as one dot. */
  dotSeparation: number,
  /** How much worse than the best free slot a kept slot may become before the label moves. */
  stickiness: number,
  /** How far a label on a side rail sits above its dot, as rise over run. */
  slope: number,
};

export type SolveInput = {
  viewport: Size,
  heart: {outline: Box, centre: Pt},
  /** In order of importance: when there is no room for all, the last are left out first. */
  anchors: readonly Anchor[],
  /** The measured size of each label's text box, by anchor id. */
  sizes: Readonly<Record<string, Size>>,
  /** Everything a label or a line may not lie under or across: panels, cards, chips, sheets, the top and bottom line. */
  obstacles: readonly Obstacle[],
  /** Lines to the tissue that are placed elsewhere (a panel row's line to its source), dot end first. They count toward the limit and may not be crossed. */
  reserved?: readonly Seg[],
  /** How far the beat can carry each reserved line's dot end, in the order of `reserved`. Missing entries are 0. */
  reservedTravel?: readonly number[],
  limits: {max: number, widthPx: number},
  /** Where labels may stand. Side rails only unless told otherwise. */
  rails?: readonly Rail[],
  spacing?: Partial<Spacing>,
};

export type Placement = {
  id: string,
  rail: Rail,
  /** The label's text box. */
  box: Box,
  /** The line: first the dot end, exactly the anchor's screen point; then the label end. */
  line: Seg,
};
export type HiddenReason = 'turned-away' | 'no-size' | 'off-screen' | 'covered' | 'shared-dot' | 'over-limit' | 'no-room';
export type Solution = {
  shown: Placement[],
  hidden: {id: string, reason: HiddenReason}[],
  /** How many of the shown labels kept the box they had in the previous answer. */
  kept: number,
};

const RAIL_ORDER: readonly Rail[] = ['right', 'left', 'above', 'below'];
const DEFAULT_RAILS: readonly Rail[] = ['left', 'right'];
/** Each label looks at this many of its nearest free slots. */
const CANDIDATES = 24;
/** The search stops after this many tries and keeps the best answer found so far. */
const NODE_LIMIT = 20000;

/** The spacing used for a set of label sizes: the defaults, then whatever the caller set. */
export function resolveSpacing(input: Pick<SolveInput, 'sizes' | 'spacing' | 'anchors'>): Spacing {
  let h = 0;
  for (const a of input.anchors) { const s = input.sizes[a.id]; if (s && Number.isFinite(s.height) && s.height > h) h = s.height; }
  return {gap: h / 4, outlineClear: 1, pitch: h / 2, clearance: h / 4, lineClearance: h / 4, pad: h / 4, dotSeparation: h / 3, stickiness: h, slope: 0.4, ...input.spacing};
}

/** Where the line meets a label on a rail: beside the middle of the edge that faces the heart. */
export function attachPoint(rail: Rail, box: Box, pad: number): Pt {
  switch (rail) {
    case 'right': return [box[0] - pad, (box[1] + box[3]) / 2];
    case 'left': return [box[2] + pad, (box[1] + box[3]) / 2];
    case 'above': return [(box[0] + box[2]) / 2, box[3] + pad];
    case 'below': return [(box[0] + box[2]) / 2, box[1] - pad];
  }
}

type Candidate = {rail: Rail, box: Box, line: Seg, cost: number, kept: boolean, travel: number};

/** A line whose dot end moves by at most `travel` stays within `travel` of where it was drawn, its label end being fixed. */
const reach = (a: Pick<Anchor, 'travel'>) => a.travel !== undefined && a.travel > 0 && Number.isFinite(a.travel) ? a.travel : 0;

/** Two dots the beat could bring closer than `separation`: they would read as one dot. */
export const dotsShare = (a: Pick<Anchor, 'screen' | 'travel'>, b: Pick<Anchor, 'screen' | 'travel'>, separation: number) => distance(a.screen, b.screen) < separation + reach(a) + reach(b);
/** A dot the beat could carry under something that may not be crossed. */
export const dotCovered = (a: Pick<Anchor, 'screen' | 'travel'>, obstacles: readonly Obstacle[]) => obstacles.some(o => pointInBox(a.screen, inflate(o.box, reach(a))));

/** The price of a slot: the path from the dot to the slot it would like best on that rail, then along the rail. */
function slotCost(rail: Rail, anchor: Pt, attach: Pt, slope: number): number {
  if (rail === 'left' || rail === 'right') {
    const run = Math.abs(attach[0] - anchor[0]);
    return Math.hypot(run, slope * run) + Math.abs(attach[1] - (anchor[1] - slope * run));
  }
  return Math.abs(attach[1] - anchor[1]) + Math.abs(attach[0] - anchor[0]);
}

/** Rules one label must meet by itself. `slack` 1 is a fresh slot; 0 is a slot being kept, which only has to stay clear. */
function allowedAlone(c: {box: Box, line: Seg, travel: number}, input: SolveInput, sp: Spacing, slack: 0 | 1): boolean {
  const screen: Box = [0, 0, input.viewport.width, input.viewport.height];
  if (!boxInside(c.box, inflate(screen, -sp.clearance * slack))) return false;
  if (boxesOverlap(c.box, inflate(input.heart.outline, (slack ? Math.max(sp.gap, sp.outlineClear) : sp.outlineClear) - 1e-6))) return false;
  if (segmentHitsBox(c.line, c.box)) return false;
  for (const o of input.obstacles) {
    const grown = inflate(o.box, sp.clearance * slack);
    if (boxesOverlap(c.box, grown) || segmentHitsBox(c.line, inflate(grown, c.travel))) return false;
  }
  const reserved = input.reserved ?? [];
  for (let k = 0; k < reserved.length; k++) {
    const r = reserved[k], far = reach({travel: input.reservedTravel?.[k]});
    if (segmentDistance(c.line, r) < (slack ? sp.lineClearance : input.limits.widthPx + 1e-6) + c.travel + far) return false;
    if (segmentHitsBox(r, inflate(c.box, sp.lineClearance * slack + far))) return false;
  }
  return true;
}

/** Rules two labels must meet together. Two kept slots only have to stay clear; a pair with a fresh slot keeps full clearance. */
function allowedTogether(a: Candidate, b: Candidate, input: SolveInput, sp: Spacing): boolean {
  const slack = a.kept && b.kept ? 0 : 1;
  if (boxesOverlap(inflate(a.box, sp.clearance * slack), b.box)) return false;
  if (segmentDistance(a.line, b.line) < (slack ? sp.lineClearance : input.limits.widthPx + 1e-6) + a.travel + b.travel) return false;
  if (segmentHitsBox(a.line, inflate(b.box, sp.lineClearance * slack + a.travel))) return false;
  if (segmentHitsBox(b.line, inflate(a.box, sp.lineClearance * slack + b.travel))) return false;
  return true;
}

function freshCandidates(anchor: Anchor, size: Size, input: SolveInput, sp: Spacing, rails: readonly Rail[]): Candidate[] {
  const {outline} = input.heart, {width: W, height: H} = input.viewport, {width: w, height: h} = size;
  const found: Candidate[] = [], travel = reach(anchor);
  const add = (rail: Rail, box: Box) => {
    const line: Seg = [anchor.screen, attachPoint(rail, box, sp.pad)];
    if (allowedAlone({box, line, travel}, input, sp, 1)) found.push({rail, box, line, cost: slotCost(rail, anchor.screen, line[1], sp.slope), kept: false, travel});
  };
  for (const rail of RAIL_ORDER) {
    if (!rails.includes(rail)) continue;
    if (rail === 'left' || rail === 'right') {
      const x = rail === 'right' ? outline[2] + sp.gap : outline[0] - sp.gap - w;
      for (let y = 0; y + h <= H; y += sp.pitch) add(rail, [x, y, x + w, y + h]);
    } else {
      const y = rail === 'below' ? outline[3] + sp.gap : outline[1] - sp.gap - h;
      for (let x = 0; x + w <= W; x += sp.pitch) add(rail, [x, y, x + w, y + h]);
    }
  }
  // Cheapest first. Ties fall to the rail order, then to the higher slot, then to the left, so the order never depends on the engine's sort.
  found.sort((a, b) => a.cost - b.cost || RAIL_ORDER.indexOf(a.rail) - RAIL_ORDER.indexOf(b.rail) || a.box[1] - b.box[1] || a.box[0] - b.box[0]);
  return found.slice(0, CANDIDATES);
}

/** The cheapest set of slots, one per label, in which every pair is allowed. Null when there is none. */
function search(lists: Candidate[][], input: SolveInput, sp: Spacing): Candidate[] | null {
  const n = lists.length;
  const floor: number[] = new Array(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) floor[i] = floor[i + 1] + (lists[i].length ? lists[i][0].cost : Infinity);
  // Whether two slots may stand together is asked many times over; each pair is worked out once. 0 unknown, 1 yes, 2 no.
  const width = Math.max(1, ...lists.map(l => l.length)), known = new Uint8Array(n * width * n * width);
  const together = (i: number, a: number, j: number, b: number) => {
    const key = ((i * width + a) * n + j) * width + b;
    return (known[key] ||= allowedTogether(lists[i][a], lists[j][b], input, sp) ? 1 : 2) === 1;
  };
  let best: number[] | null = null, bestCost = Infinity, nodes = 0;
  const chosen: number[] = [];
  const visit = (i: number, cost: number) => {
    if (i === n) { if (cost < bestCost) { bestCost = cost; best = chosen.slice(); } return; }
    for (let c = 0; c < lists[i].length; c++) {
      if (cost + lists[i][c].cost + floor[i + 1] >= bestCost) return;
      if (++nodes > NODE_LIMIT) return;
      if (chosen.every((d, j) => together(j, d, i, c))) { chosen.push(c); visit(i + 1, cost + lists[i][c].cost); chosen.pop(); }
    }
  };
  visit(0, 0);
  return best && (best as number[]).map((c, i) => lists[i][c]);
}

export function solve(input: SolveInput, previous?: Solution | null): Solution {
  const sp = resolveSpacing(input);
  const rails = input.rails ?? DEFAULT_RAILS;
  const screen: Box = [0, 0, input.viewport.width, input.viewport.height];
  const hidden: Solution['hidden'] = [];
  const reserved = input.reserved ?? [];
  const room = Math.max(0, Math.floor(input.limits.max) - reserved.length);

  // 1. Which labels may show at all.
  const eligible: {anchor: Anchor, size: Size}[] = [];
  const seen = new Set<string>();
  for (const anchor of input.anchors) {
    if (seen.has(anchor.id)) continue;
    seen.add(anchor.id);
    const size = input.sizes[anchor.id];
    const hide = (reason: HiddenReason) => { hidden.push({id: anchor.id, reason}); };
    if (!anchor.facing) hide('turned-away');
    else if (!size || !(size.width > 0) || !(size.height > 0)) hide('no-size');
    else if (!isPoint(anchor.screen) || !pointInBox(anchor.screen, screen)) hide('off-screen');
    else if (dotCovered(anchor, input.obstacles)) hide('covered');
    else if (eligible.some(e => dotsShare(e.anchor, anchor, sp.dotSeparation)) || reserved.some((r, k) => dotsShare({screen: r[0], travel: input.reservedTravel?.[k]}, anchor, sp.dotSeparation))) hide('shared-dot');
    else if (eligible.length >= room) hide('over-limit');
    else eligible.push({anchor, size});
  }
  if (!eligible.length || !isBox(input.heart.outline) || !(sp.pitch > 0)) {
    for (const e of eligible) hidden.push({id: e.anchor.id, reason: 'no-room'});
    return {shown: [], hidden, kept: 0};
  }

  // 2. Each label's slots: the one it holds now, if that is still allowed and not stale, then its nearest free ones.
  const keptSlot = ({anchor, size}: {anchor: Anchor, size: Size}): Candidate | null => {
    const before = previous?.shown.find(p => p.id === anchor.id);
    if (!before || !rails.includes(before.rail) || Math.abs(before.box[2] - before.box[0] - size.width) >= 0.5 || Math.abs(before.box[3] - before.box[1] - size.height) >= 0.5) return null;
    const line: Seg = [anchor.screen, attachPoint(before.rail, before.box, sp.pad)];
    if (!allowedAlone({box: before.box, line, travel: reach(anchor)}, input, sp, 0)) return null;
    return {rail: before.rail, box: before.box, line, cost: slotCost(before.rail, anchor.screen, line[1], sp.slope), kept: true, travel: reach(anchor)};
  };
  const keptSlots = eligible.map(keptSlot);

  // The usual frame: every label can stay where it is. No free slot on any rail can cost less than `nearest`, so a
  // kept slot within `stickiness` of that is certainly not stale and the full search would return this same answer.
  const nearest = (anchor: Anchor) => Math.min(...rails.map(rail => {
    const o = input.heart.outline, run = rail === 'right' ? o[2] + sp.gap - sp.pad - anchor.screen[0] : rail === 'left' ? anchor.screen[0] - (o[0] - sp.gap + sp.pad)
      : rail === 'below' ? o[3] + sp.gap - sp.pad - anchor.screen[1] : anchor.screen[1] - (o[1] - sp.gap + sp.pad);
    return rail === 'left' || rail === 'right' ? Math.hypot(run, sp.slope * run) : Math.abs(run);
  }));
  if (keptSlots.every((k, i) => k && k.cost <= nearest(eligible[i].anchor) + sp.stickiness && keptSlots.slice(0, i).every(d => allowedTogether(d!, k, input, sp)))) {
    return {shown: keptSlots.map((c, i): Placement => ({id: eligible[i].anchor.id, rail: c!.rail, box: c!.box, line: c!.line})), hidden, kept: keptSlots.length};
  }

  const lists = eligible.map(({anchor, size}, i) => {
    const fresh = freshCandidates(anchor, size, input, sp, rails), kept = keptSlots[i];
    const bestFree = fresh.length ? fresh[0].cost : Infinity;
    if (!kept || kept.cost > bestFree + sp.stickiness) return fresh;
    // A kept slot is priced below every free one, so it is left only when a rule forces it out.
    return [{...kept, cost: Math.min(kept.cost, bestFree) - sp.stickiness}, ...fresh.filter(f => !(f.rail === kept.rail && f.box[0] === kept.box[0] && f.box[1] === kept.box[1]))];
  });

  // 3. The cheapest allowed set. When there is none, leave out the least important label and try again.
  let count = eligible.length, picked: Candidate[] | null = null;
  while (count > 0 && !(picked = lists.slice(0, count).every(l => l.length) ? search(lists.slice(0, count), input, sp) : null)) count--;
  for (let i = count; i < eligible.length; i++) hidden.push({id: eligible[i].anchor.id, reason: 'no-room'});
  const shown = (picked ?? []).map((c, i): Placement => ({id: eligible[i].anchor.id, rail: c.rail, box: c.box, line: c.line}));
  return {shown, hidden, kept: (picked ?? []).filter(c => c.kept).length};
}

/**
 * The same answer with each line's dot end moved to where its dot is drawn on this frame. Label boxes and label ends
 * do not change. A label whose dot is not in `dots` keeps the end it had.
 */
export function follow(solution: Solution, dots: Readonly<Record<string, Pt>>): Solution {
  return {...solution, shown: solution.shown.map(p => dots[p.id] ? {...p, line: [dots[p.id], p.line[1]] as Seg} : p)};
}

/**
 * The answers for a run of frames, each solved from the one before, starting with no history at the first frame.
 * Any frame of a shot is reproduced on a fresh page by replaying the shot's frames from its first one through this
 * function: the result depends on those inputs alone.
 */
export function replay(frames: readonly SolveInput[]): Solution[] {
  const out: Solution[] = [];
  let previous: Solution | null = null;
  for (const input of frames) { previous = solve(input, previous); out.push(previous); }
  return out;
}

/**
 * The rules, checked on an answer without reference to how it was found.
 * Returns one line of words per broken rule; an empty list means the answer holds.
 */
export function audit(input: SolveInput, solution: Solution): string[] {
  const out: string[] = [];
  const screen: Box = [0, 0, input.viewport.width, input.viewport.height];
  const reserved = input.reserved ?? [];
  const {shown} = solution;
  if (shown.length + reserved.length > input.limits.max) out.push('more lines than the limit: ' + (shown.length + reserved.length) + ' of ' + input.limits.max);
  const ids = new Set<string>();
  shown.forEach((p, i) => {
    const anchor = input.anchors.find(a => a.id === p.id);
    if (ids.has(p.id)) out.push('label shown twice: ' + p.id);
    ids.add(p.id);
    if (!anchor) { out.push('label with no anchor: ' + p.id); return; }
    if (!anchor.facing) out.push('label on an anchor that faces away: ' + p.id);
    if (p.line[0][0] !== anchor.screen[0] || p.line[0][1] !== anchor.screen[1]) out.push('line does not end on its dot: ' + p.id);
    if (!boxInside(p.box, screen)) out.push('label outside the screen: ' + p.id);
    if (!pointInBox(p.line[1], screen)) out.push('line outside the screen: ' + p.id);
    if (boxesOverlap(p.box, inflate(input.heart.outline, resolveSpacing(input).outlineClear - 1e-6))) out.push('label over the heart: ' + p.id);
    if (segmentHitsBox(p.line, p.box)) out.push('line through its own label: ' + p.id);
    for (const o of input.obstacles) {
      if (boxesOverlap(p.box, o.box)) out.push('label under ' + o.role + ': ' + p.id);
      if (segmentHitsBox(p.line, o.box)) out.push('line across ' + o.role + ': ' + p.id);
    }
    for (const r of reserved) {
      if (segmentDistance(p.line, r) <= input.limits.widthPx) out.push('line crosses a reserved line: ' + p.id);
      if (segmentHitsBox(r, p.box)) out.push('reserved line through a label: ' + p.id);
    }
    for (let j = 0; j < i; j++) {
      const q = shown[j];
      if (boxesOverlap(p.box, q.box)) out.push('labels overlap: ' + q.id + ' and ' + p.id);
      if (segmentDistance(p.line, q.line) <= input.limits.widthPx) out.push('lines cross or touch: ' + q.id + ' and ' + p.id);
      if (segmentHitsBox(p.line, q.box)) out.push('line through another label: ' + p.id + ' through ' + q.id);
      if (segmentHitsBox(q.line, p.box)) out.push('line through another label: ' + q.id + ' through ' + p.id);
    }
  });
  return out;
}
