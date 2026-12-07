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
//    Two things that ride the heart do not move against each other by the sum
//    of their travels: they are carried together. Where the caller also says
//    where each dot is drawn at every frame of the beat (`places`), a rule
//    between two such things is held with both where each frame puts them, and
//    at rest; the sum of travels stays the rule wherever a path is not given.
//    A picture may fall between two frames, so each such rule keeps in hand the
//    greatest step either thing takes from one frame to the next (ruling of the
//    lead, 6 December 2026): no number of the solver's, it is read off the paths.
// 2. Fixed slots plus hysteresis, for a heart that is turning. The previous
//    answer is an input. A label keeps its slot while that slot is still allowed
//    and is no more than `stickiness` worse than the best free one. `replay`
//    reproduces any frame from the first frame of its run.

import {boxesOverlap, boxInside, distance, inflate, isBox, isPoint, pointBoxDistance, pointInBox, pointSegmentDistance, segmentDistance, segmentHitsBox, type Box, type Pt, type Seg} from './geometry';

export type Rail = 'left' | 'right' | 'above' | 'below';
export type Anchor = {
  id: string,
  /** Where the dot is. When `travel` is given this is the dot's resting place, and the dot may be drawn anywhere within `travel` of it. */
  screen: Pt,
  facing: boolean,
  /** How far, in CSS pixels, the beat can carry the dot from `screen` at this pose. Every rule about the line is then held for the dot anywhere in that circle, so the answer needs no history to stay legal through a beat. */
  travel?: number,
  /**
   * Where the dot is drawn at each frame of one beat at this pose, in CSS pixels: the same frames in the same order for
   * every anchor and every reserved line, so that one index is one moment for all of them. With it, a rule between this
   * dot (or its line) and another thing that has its own frames is held at each frame and at rest, not by the sum of both
   * travels, with the greater of the two things' greatest steps between neighbouring frames in hand. Used only when it is
   * whole: at least one frame, every entry a point.
   */
  places?: readonly Pt[] | null,
};
export type Obstacle = {role: string, box: Box};
/** A spot a visitor can press, by the id of its label: where it rests, and how far the beat can carry it from there. */
export type SpotAt = {id: string, screen: Pt, travel?: number};
/**
 * A label's text box in whole pixels. `painted` is how wide its words are painted, from the box's left edge, where the
 * caller has measured it: less than `width` by a part of a pixel. Only the rule that words stand under or over their own
 * dot is asked of it (`overItsDot`); every other rule keeps the box.
 */
export type Size = {width: number, height: number, painted?: number};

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
  /** Where each reserved line's dot end is drawn at each frame of one beat, in the order of `reserved`: `Anchor.places` for that dot. Missing entries have no path. */
  reservedPlaces?: readonly (readonly Pt[] | null | undefined)[],
  limits: {max: number, widthPx: number},
  /** Where labels may stand. Side rails only unless told otherwise. */
  rails?: readonly Rail[],
  spacing?: Partial<Spacing>,
  /**
   * Every spot a visitor can press on this frame, the spots of labels that are not asked for among them. A label
   * whose id is a spot's id is that spot's own label.
   */
  spots?: readonly SpotAt[],
  /**
   * The least distance, in CSS pixels, from a spot to words and to a line (rulings of the lead, 5 December 2026):
   * (i) a spot's own words stand no nearer to it than this, its whole travel through the beat counted;
   * (ii) every label's words and line keep the same distance from every OTHER spot. A line starts on its own dot, so
   *      where two spots stand nearer to each other than this, the line keeps as far from the other spot as its own
   *      dot is (PROVISIONAL).
   * The solver holds no number for it: the caller gives half the least touch size, from the key that holds that size.
   * With none given, or no spots, these rules ask nothing.
   */
  spotClear?: number,
  /**
   * A touch size (ruling of the lead: the device reports a coarse first pointer, or the window is narrower than the
   * medium breakpoint; the caller decides). (iii) No words stand below the heart there while a slot on another rail
   * is free: below is the rail of last resort.
   */
  touch?: boolean,
};

export type Placement = {
  id: string,
  rail: Rail,
  /** The label's text box. */
  box: Box,
  /** The line: first the dot end, exactly the anchor's screen point; then the label end. */
  line: Seg,
  /**
   * Where this label's dot rests, noted by `follow` when it moves the dot end to where a frame draws the dot. Absent on
   * an answer as `solve` gives it, whose dot end is the dot at rest. The audit asks the rules about where words may stand
   * about the heart of this place, so that it can judge a frame without being told the rest.
   */
  rest?: Pt,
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

type Candidate = {rail: Rail, box: Box, line: Seg, cost: number, kept: boolean, travel: number, path: Path | null};

/** A line whose dot end moves by at most `travel` stays within `travel` of where it was drawn, its label end being fixed. */
const reach = (a: Pick<Anchor, 'travel'>) => a.travel !== undefined && a.travel > 0 && Number.isFinite(a.travel) ? a.travel : 0;

/**
 * A dot's path: where it is at rest, then at each frame of the beat; and the greatest step it takes from one frame to the
 * next, the last frame to the first among them, since the beat comes round. Null when no whole path was given.
 */
type Path = {at: readonly Pt[], step: number};
/** A path that is whole: at least one frame, every entry a point. */
const whole = (places: unknown): places is readonly Pt[] => Array.isArray(places) && places.length > 0 && places.every((p: unknown) => Array.isArray(p) && p.length === 2 && isPoint(p as unknown as Pt));
/** The greatest step a path takes from one frame to the next, the last frame to the first among them. 0 where the path is not whole. */
function greatestStep(places: readonly Pt[] | null | undefined): number {
  if (!whole(places)) return 0;
  let step = 0;
  for (let k = 0; k < places.length; k++) step = Math.max(step, distance(places[k], places[(k + 1) % places.length]));
  return step;
}
function pathOf(a: Pick<Anchor, 'screen' | 'places'>): Path | null {
  return whole(a.places) ? {at: [a.screen, ...a.places], step: greatestStep(a.places)} : null;
}
/** Two paths that tell of the same moments: both known, with the same number of frames. */
const together = (a: Path | null, b: Path | null): a is Path => !!a && !!b && a.at.length === b.at.length;
/**
 * What a rule between two paths keeps in hand for a picture that falls between two frames: the greater of the steps the
 * two take between neighbouring frames, and nothing of any other site (ruling of the lead, 6 December 2026).
 */
const inHand = (a: Path, b: Path) => Math.max(a.step, b.step);
/** The path of each reserved line's dot end. Worked once for an input: every slot of every label asks. */
const reservedPathsOf = new WeakMap<SolveInput, (Path | null)[]>();
function reservedPaths(input: SolveInput): (Path | null)[] {
  let known = reservedPathsOf.get(input);
  if (!known) reservedPathsOf.set(input, known = (input.reserved ?? []).map((r, k) => pathOf({screen: r[0], places: input.reservedPlaces?.[k]})));
  return known;
}

/**
 * Two dots the beat could bring closer than `separation`: they would read as one dot. Where both paths are known the
 * question is asked of each frame and of rest, with both dots where that moment puts them and a step in hand
 * (`inHand`). Where either is not, the dots are taken to move straight at each other by the whole of both travels.
 */
export function dotsShare(a: Pick<Anchor, 'screen' | 'travel' | 'places'>, b: Pick<Anchor, 'screen' | 'travel' | 'places'>, separation: number): boolean {
  const pa = pathOf(a), pb = pathOf(b);
  if (together(pa, pb)) return pa.at.some((at, k) => distance(at, pb!.at[k]) < separation + inHand(pa, pb!));
  return distance(a.screen, b.screen) < separation + reach(a) + reach(b);
}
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

/**
 * The spots' rules, (i) and (ii) of `spotClear`. They are not looser for a kept slot: a finger covers the same ground
 * whether the label came now or stood before.
 */
function clearOfSpots(id: string, c: {box: Box, line: Seg, travel: number}, input: SolveInput): boolean {
  const least = input.spotClear;
  if (least === undefined || !(least > 0) || !input.spots) return true;
  for (const s of input.spots) {
    const far = reach(s);
    // Words: from every spot, the label's own among them.
    if (pointBoxDistance(s.screen, c.box) < least + far) return false;
    // The line: from every other spot. It starts on its own dot, so it can be asked to keep no farther than that.
    if (s.id !== id && pointSegmentDistance(s.screen, c.line) < Math.min(least + far + c.travel, distance(s.screen, c.line[0])) - 1e-9) return false;
  }
  return true;
}

/** Rules one label must meet by itself. `slack` 1 is a fresh slot; 0 is a slot being kept, which only has to stay clear. */
function allowedAlone(id: string, c: {box: Box, line: Seg, travel: number, path: Path | null}, input: SolveInput, sp: Spacing, slack: 0 | 1): boolean {
  const screen: Box = [0, 0, input.viewport.width, input.viewport.height];
  if (!clearOfSpots(id, c, input)) return false;
  if (!boxInside(c.box, inflate(screen, -sp.clearance * slack))) return false;
  if (boxesOverlap(c.box, inflate(input.heart.outline, (slack ? Math.max(sp.gap, sp.outlineClear) : sp.outlineClear) - 1e-6))) return false;
  if (segmentHitsBox(c.line, c.box)) return false;
  for (const o of input.obstacles) {
    const grown = inflate(o.box, sp.clearance * slack);
    if (boxesOverlap(c.box, grown) || segmentHitsBox(c.line, inflate(grown, c.travel))) return false;
  }
  const reserved = input.reserved ?? [], paths = reservedPaths(input), apart = slack ? sp.lineClearance : input.limits.widthPx + 1e-6;
  for (let k = 0; k < reserved.length; k++) {
    const r = reserved[k], far = reach({travel: input.reservedTravel?.[k]}), path = paths[k];
    // Line against line. Both ride the heart: with both paths known, each frame is asked with both lines as it draws them.
    if (together(c.path, path)) { if (linesNear(c.path, c.line[1], path!, r[1], apart)) return false; }
    else if (segmentDistance(c.line, r) < apart + c.travel + far) return false;
    // The other line against these words, which stand still.
    if (lineHitsWords(r, path, far, c.box, sp.lineClearance * slack)) return false;
  }
  return true;
}

/** Two lines whose dot ends ride the heart, each to its own fixed far end: nearer than `apart` and a step in hand at some frame or at rest. */
const linesNear = (a: Path, aEnd: Pt, b: Path, bEnd: Pt, apart: number) => a.at.some((at, i) => segmentDistance([at, aEnd], [b.at[i], bEnd]) < apart + inHand(a, b));
/**
 * A line against words, which stand still: wherever the line's path puts it at a frame or at rest, with its own step in
 * hand; or, with no path, anywhere within its travel.
 */
const lineHitsWords = (line: Seg, path: Path | null, travel: number, words: Box, clear: number) =>
  path ? path.at.some(at => segmentHitsBox([at, line[1]], inflate(words, clear + path.step))) : segmentHitsBox(line, inflate(words, clear + travel));

/** Rules two labels must meet together. Two kept slots only have to stay clear; a pair with a fresh slot keeps full clearance. */
function allowedTogether(a: Candidate, b: Candidate, input: SolveInput, sp: Spacing): boolean {
  const slack = a.kept && b.kept ? 0 : 1;
  if (boxesOverlap(inflate(a.box, sp.clearance * slack), b.box)) return false;
  const apart = slack ? sp.lineClearance : input.limits.widthPx + 1e-6;
  // Both lines ride the heart: with both paths known, each frame is asked with both lines as it draws them.
  if (together(a.path, b.path)) { if (linesNear(a.path, a.line[1], b.path!, b.line[1], apart)) return false; }
  else if (segmentDistance(a.line, b.line) < apart + a.travel + b.travel) return false;
  if (lineHitsWords(a.line, a.path, a.travel, b.box, sp.lineClearance * slack) || lineHitsWords(b.line, b.path, b.travel, a.box, sp.lineClearance * slack)) return false;
  return true;
}

/**
 * Words below or above the heart stand only where their own dot's resting x lies within their width (ruling of the lead,
 * 6 December 2026). Elsewhere on those rails the line would run across the heart to them, and that is worse than a
 * hidden label, whose figure is still in the panel's row. `dot` is the anchor as the caller gives it: its rest.
 *
 * The width is the words' as painted, where it is given, not the box's, which is rounded up to a whole pixel (ruling of
 * the lead, 4:32 PM MT the same day): the words are painted from the box's left edge, so they end at `box[0] + painted`.
 * A painted width that is no width, or is wider than the box, is taken as not given.
 */
const overItsDot = (rail: Rail, box: Box, dot: Pt, painted?: number) => {
  if (rail === 'left' || rail === 'right') return true;
  const end = painted !== undefined && painted > 0 && painted <= box[2] - box[0] ? box[0] + painted : box[2];
  return box[0] <= dot[0] && dot[0] <= end;
};

/**
 * Words left or right of the heart stand only on the side of the heart their dot rests on (ruling of the lead,
 * 6 December 2026): a line across the heart is never an answer. The side is the dot's resting x against the middle of
 * the heart's outline box, the box the rails stand off; a dot exactly on the middle is on both sides. No band about the
 * middle: the ruling gives no width for one.
 *
 * Words above or below the heart stand only in the half their dot rests in (ruling of the lead the same day, which
 * narrows the one `overItsDot` holds): a line that runs up or down the heart is never an answer either. The half is the
 * dot's resting y against the middle of the same box, decided as the side is; a dot exactly on the middle is in both.
 */
const onItsSide = (rail: Rail, dot: Pt, outline: Box) => {
  const acrossMiddle = (outline[0] + outline[2]) / 2, upMiddle = (outline[1] + outline[3]) / 2;
  return rail === 'left' ? dot[0] <= acrossMiddle : rail === 'right' ? dot[0] >= acrossMiddle : rail === 'above' ? dot[1] <= upMiddle : dot[1] >= upMiddle;
};

/**
 * Words left or right of the heart that have no room beside a wall may stand over its upper edge or under its lower
 * edge: over it only for a dot that rests in the upper half of the heart's outline box, under it only for a dot that
 * rests in the lower half (ruling of the lead, 3:00 PM MT, 6 December 2026: the same halves as for words above and
 * below; "a hidden label is better than a line up the heart"). A dot exactly on the middle may go either way.
 *
 * The wall is the one the words have gone round: an obstacle that stands in their column, nearer to them across than
 * `clearance`, and level with their dot at rest. A surface in the column that is not level with the dot asks nothing:
 * the foot of the screen is under every place beside the heart. Returns the wall the words may not be past and which
 * of its edges they are past, or null.
 */
const pastAWall = (rail: Rail, box: Box, dot: Pt, outline: Box, obstacles: readonly Obstacle[], clearance: number): {role: string, over: boolean} | null => {
  if (rail !== 'left' && rail !== 'right') return null;
  const upMiddle = (outline[1] + outline[3]) / 2, words = (box[1] + box[3]) / 2;
  for (const o of obstacles) {
    if (box[2] <= o.box[0] - clearance || box[0] >= o.box[2] + clearance || dot[1] < o.box[1] || dot[1] > o.box[3]) continue;
    if (words < o.box[1] && dot[1] > upMiddle) return {role: o.role, over: true};
    if (words > o.box[3] && dot[1] < upMiddle) return {role: o.role, over: false};
  }
  return null;
};

/** Below is the rail of last resort at a touch size. */
const lastResort = (rail: Rail, input: Pick<SolveInput, 'touch'>) => !!input.touch && rail === 'below';

/** Every allowed slot of a label on the given rails, cheapest first. */
function freeSlots(anchor: Anchor, size: Size, input: SolveInput, sp: Spacing, rails: readonly Rail[]): Candidate[] {
  const {outline} = input.heart, {width: W, height: H} = input.viewport, {width: w, height: h} = size;
  const found: Candidate[] = [], travel = reach(anchor), path = pathOf(anchor);
  const add = (rail: Rail, box: Box) => {
    if (!overItsDot(rail, box, anchor.screen, size.painted) || !onItsSide(rail, anchor.screen, outline) || pastAWall(rail, box, anchor.screen, outline, input.obstacles, sp.clearance)) return;
    const line: Seg = [anchor.screen, attachPoint(rail, box, sp.pad)];
    if (allowedAlone(anchor.id, {box, line, travel, path}, input, sp, 1)) found.push({rail, box, line, cost: slotCost(rail, anchor.screen, line[1], sp.slope), kept: false, travel, path});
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
  return found;
}

/**
 * The slots a label looks at: its nearest. At a touch size its nearest on the other rails first, then its nearest on
 * the rail of last resort, so that rail is there to fall back on and never crowds the others out of the list.
 */
function freshCandidates(anchor: Anchor, size: Size, input: SolveInput, sp: Spacing, rails: readonly Rail[]): Candidate[] {
  const found = freeSlots(anchor, size, input, sp, rails);
  if (!input.touch) return found.slice(0, CANDIDATES);
  return [...found.filter(c => !lastResort(c.rail, input)).slice(0, CANDIDATES), ...found.filter(c => lastResort(c.rail, input)).slice(0, CANDIDATES)];
}

/** The cheapest set of slots, one per label, in which every pair is allowed. Null when there is none. */
function search(lists: Candidate[][], input: SolveInput, sp: Spacing): Candidate[] | null {
  const n = lists.length;
  const floor: number[] = new Array(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) floor[i] = floor[i + 1] + (lists[i].length ? lists[i][0].cost : Infinity);
  // Whether two slots may stand together is asked many times over; each pair is worked out once. 0 unknown, 1 yes, 2 no.
  const width = Math.max(1, ...lists.map(l => l.length)), known = new Uint8Array(n * width * n * width);
  const mayStand = (i: number, a: number, j: number, b: number) => {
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
      if (chosen.every((d, j) => mayStand(j, d, i, c))) { chosen.push(c); visit(i + 1, cost + lists[i][c].cost); chosen.pop(); }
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
    else if (eligible.some(e => dotsShare(e.anchor, anchor, sp.dotSeparation)) || reserved.some((r, k) => dotsShare({screen: r[0], travel: input.reservedTravel?.[k], places: input.reservedPlaces?.[k]}, anchor, sp.dotSeparation))) hide('shared-dot');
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
    if (!before || !rails.includes(before.rail) || !overItsDot(before.rail, before.box, anchor.screen, size.painted) || !onItsSide(before.rail, anchor.screen, input.heart.outline) || pastAWall(before.rail, before.box, anchor.screen, input.heart.outline, input.obstacles, sp.clearance) || Math.abs(before.box[2] - before.box[0] - size.width) >= 0.5 || Math.abs(before.box[3] - before.box[1] - size.height) >= 0.5) return null;
    const line: Seg = [anchor.screen, attachPoint(before.rail, before.box, sp.pad)], path = pathOf(anchor);
    if (!allowedAlone(anchor.id, {box: before.box, line, travel: reach(anchor), path}, input, sp, 0)) return null;
    return {rail: before.rail, box: before.box, line, cost: slotCost(before.rail, anchor.screen, line[1], sp.slope), kept: true, travel: reach(anchor), path};
  };
  const keptSlots = eligible.map(keptSlot);

  // The usual frame: every label can stay where it is. No free slot on any rail can cost less than `nearest`, so a
  // kept slot within `stickiness` of that is certainly not stale and the full search would return this same answer.
  const nearest = (anchor: Anchor) => Math.min(...rails.map(rail => {
    const o = input.heart.outline, run = rail === 'right' ? o[2] + sp.gap - sp.pad - anchor.screen[0] : rail === 'left' ? anchor.screen[0] - (o[0] - sp.gap + sp.pad)
      : rail === 'below' ? o[3] + sp.gap - sp.pad - anchor.screen[1] : anchor.screen[1] - (o[1] - sp.gap + sp.pad);
    return rail === 'left' || rail === 'right' ? Math.hypot(run, sp.slope * run) : Math.abs(run);
  }));
  // Not so for a label kept on the rail of last resort: whether another rail has come free is the search's to say.
  if (keptSlots.every((k, i) => k && !lastResort(k.rail, input) && k.cost <= nearest(eligible[i].anchor) + sp.stickiness && keptSlots.slice(0, i).every(d => allowedTogether(d!, k, input, sp)))) {
    return {shown: keptSlots.map((c, i): Placement => ({id: eligible[i].anchor.id, rail: c!.rail, box: c!.box, line: c!.line})), hidden, kept: keptSlots.length};
  }

  const last = (c: Candidate) => lastResort(c.rail, input);
  const priced = eligible.map(({anchor, size}, i) => {
    const fresh = freshCandidates(anchor, size, input, sp, rails), kept = keptSlots[i];
    if (!kept) return fresh;
    // A kept slot is weighed against the free slots of its own kind: the rail of last resort, or the others.
    const rival = fresh.find(f => last(f) === last(kept)), bestFree = rival ? rival.cost : Infinity;
    if (kept.cost > bestFree + sp.stickiness) return fresh;
    // A kept slot is priced below every free one of its kind, so it is left only when a rule forces it out.
    const held = {...kept, cost: Math.min(kept.cost, bestFree) - sp.stickiness};
    const rest = fresh.filter(f => !(f.rail === kept.rail && f.box[0] === kept.box[0] && f.box[1] === kept.box[1]));
    return last(kept) ? [...rest.filter(f => !last(f)), held, ...rest.filter(last)] : [held, ...rest];
  });
  // A slot on the rail of last resort costs more than every difference the other slots can make together, so the
  // search takes one only when it must, and as few as it can. Where touch is not said nothing is added.
  const most = 1 + priced.reduce((sum, l) => sum + (l.length ? Math.max(...l.map(c => c.cost)) - Math.min(...l.map(c => c.cost)) : 0), 0);
  const lists = priced.map(l => l.map(c => last(c) ? {...c, cost: c.cost + most} : c));

  // 3. A label with no place of its own is hidden alone (ruling of the lead, 6 December 2026: hiding a label that has
  // a free place because a more important one has none helps nobody). Of the labels that have places, the cheapest
  // allowed set; when there is none, leave out the least important of them and try again.
  const placeable = eligible.filter((_, i) => lists[i].length), theirs = lists.filter(l => l.length);
  let count = placeable.length, picked: Candidate[] | null = null;
  while (count > 0 && !(picked = search(theirs.slice(0, count), input, sp))) count--;
  // A label left on the rail of last resort moves to its cheapest slot on another rail that is free beside the labels
  // as they now stand, looked for on the whole ladder and not only among its nearest. One that moves may free a slot
  // for another, so this runs until none moves; each move takes one label off the rail, so it ends.
  for (let moved = !!picked && picked.some(last); moved;) {
    moved = false;
    for (let i = 0; i < picked!.length && !moved; i++) {
      if (!last(picked![i])) continue;
      const free = freeSlots(placeable[i].anchor, placeable[i].size, input, sp, rails).find(c => !last(c) && picked!.every((d, j) => j === i || allowedTogether(c, d, input, sp)));
      if (free) { picked![i] = free; moved = true; }
    }
  }
  const standing = new Set(placeable.slice(0, picked ? count : 0));
  for (const label of eligible) if (!standing.has(label)) hidden.push({id: label.anchor.id, reason: 'no-room'});
  const shown = (picked ?? []).map((c, i): Placement => ({id: placeable[i].anchor.id, rail: c.rail, box: c.box, line: c.line}));
  return {shown, hidden, kept: (picked ?? []).filter(c => c.kept).length};
}

/**
 * The same answer with each line's dot end moved to where its dot is drawn on this frame. Label boxes and label ends
 * do not change. A label whose dot is not in `dots` keeps the end it had. Each moved placement notes where its dot
 * rested (`Placement.rest`): the end it had when it came here from `solve`, kept through any number of frames.
 */
export function follow(solution: Solution, dots: Readonly<Record<string, Pt>>): Solution {
  return {...solution, shown: solution.shown.map(p => dots[p.id] ? {...p, line: [dots[p.id], p.line[1]] as Seg, rest: p.rest ?? p.line[0]} : p)};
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
  const least = input.spotClear !== undefined && input.spotClear > 0 ? input.spotClear : null, spots = input.spots ?? [];
  const sp = resolveSpacing(input);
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
    // Where words may stand about the heart, asked of the dot at rest: the place `follow` noted, or the anchor as given.
    const rested = p.rest ?? anchor.screen;
    if (!overItsDot(p.rail, p.box, rested, input.sizes[p.id]?.painted)) out.push(p.rail === 'above' ? 'words above the heart not over their own dot: ' + p.id : 'words below the heart not under their own dot: ' + p.id);
    if (!onItsSide(p.rail, rested, input.heart.outline)) out.push(p.rail === 'left' ? 'words left of the heart for a dot that rests on its right: ' + p.id : p.rail === 'right' ? 'words right of the heart for a dot that rests on its left: ' + p.id : p.rail === 'above' ? 'words above the heart for a dot that rests in its lower half: ' + p.id : 'words below the heart for a dot that rests in its upper half: ' + p.id);
    const past = pastAWall(p.rail, p.box, rested, input.heart.outline, input.obstacles, sp.clearance);
    if (past) out.push(past.over ? 'words over ' + past.role + ' for a dot that rests in the heart\'s lower half: ' + p.id : 'words under ' + past.role + ' for a dot that rests in the heart\'s upper half: ' + p.id);
    for (const o of input.obstacles) {
      if (boxesOverlap(p.box, o.box)) out.push('label under ' + o.role + ': ' + p.id);
      if (segmentHitsBox(p.line, o.box)) out.push('line across ' + o.role + ': ' + p.id);
    }
    for (const r of reserved) {
      if (segmentDistance(p.line, r) <= input.limits.widthPx) out.push('line crosses a reserved line: ' + p.id);
      if (segmentHitsBox(r, p.box)) out.push('reserved line through a label: ' + p.id);
    }
    // The spots' rules. The dot of the line as it is drawn stands for the label's own; the spots are given at rest.
    if (least !== null) for (const s of spots) {
      const far = s.travel !== undefined && s.travel > 0 && Number.isFinite(s.travel) ? s.travel : 0;
      const gap = Math.hypot(Math.max(p.box[0] - s.screen[0], 0, s.screen[0] - p.box[2]), Math.max(p.box[1] - s.screen[1], 0, s.screen[1] - p.box[3]));
      if (gap < least + far) out.push('words nearer than ' + (least + far) + ' px to ' + (s.id === p.id ? 'their own spot: ' + p.id : 'another spot: ' + p.id + ' to ' + s.id));
      if (s.id === p.id) continue;
      const own = anchor.travel !== undefined && anchor.travel > 0 && Number.isFinite(anchor.travel) ? anchor.travel : 0;
      const apart = distance(s.screen, anchor.screen), off = pointSegmentDistance(s.screen, [anchor.screen, p.line[1]]);
      if (apart >= least + far + own) { if (off < least + far + own) out.push('line nearer than ' + (least + far + own) + ' px to another spot: ' + p.id + ' to ' + s.id); }
      else if (off < apart - 1e-6) out.push('line nearer than its own dot to another spot: ' + p.id + ' to ' + s.id + ', ' + apart.toFixed(1) + ' px apart');
    }
    // Words below the heart at a touch size while a slot on another rail is free beside the other labels as they stand.
    if (input.touch && p.rail === 'below') {
      const others = shown.filter(q => q !== p).map((q): Candidate => { const own = input.anchors.find(a => a.id === q.id); return {rail: q.rail, box: q.box, line: q.line, cost: 0, kept: false, travel: reach(own ?? {}), path: own ? pathOf(own) : null}; });
      const size = {width: p.box[2] - p.box[0], height: p.box[3] - p.box[1]};
      if (freeSlots(anchor, size, input, sp, (input.rails ?? DEFAULT_RAILS).filter(rail => rail !== 'below')).some(c => others.every(d => allowedTogether(c, d, input, sp)))) out.push('words below the heart at a touch size while another rail is free: ' + p.id);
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
