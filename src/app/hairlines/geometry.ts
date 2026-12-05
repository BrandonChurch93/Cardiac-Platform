// Plane geometry for the hairline solver. Pure functions on CSS pixels in
// viewport coordinates; nothing here reads the page, a clock or a random source.

export type Pt = readonly [number, number];
/** left, top, right, bottom: the order the scene readout uses for `heart.outline`. */
export type Box = readonly [number, number, number, number];
/** A straight line between two points. */
export type Seg = readonly [Pt, Pt];

export const boxWidth = (b: Box) => b[2] - b[0];
export const boxHeight = (b: Box) => b[3] - b[1];
export const inflate = (b: Box, by: number): Box => [b[0] - by, b[1] - by, b[2] + by, b[3] + by];
export const isBox = (b: Box) => b.every(Number.isFinite) && b[2] >= b[0] && b[3] >= b[1];
export const isPoint = (p: Pt) => Number.isFinite(p[0]) && Number.isFinite(p[1]);

/** True when the two boxes share area. Boxes that only touch along an edge do not overlap. */
export const boxesOverlap = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
/** True when `inner` lies wholly inside `outer`, edges included. */
export const boxInside = (inner: Box, outer: Box) =>
  inner[0] >= outer[0] && inner[1] >= outer[1] && inner[2] <= outer[2] && inner[3] <= outer[3];
/** Edges included. */
export const pointInBox = (p: Pt, b: Box) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3];

export const distance = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const segLength = (s: Seg) => distance(s[0], s[1]);
/** From a point to the nearest edge of a box; nought inside the box and on its edge. */
export const pointBoxDistance = (p: Pt, b: Box) => Math.hypot(Math.max(b[0] - p[0], 0, p[0] - b[2]), Math.max(b[1] - p[1], 0, p[1] - b[3]));

/** Does the segment touch the box, edges included? Liang and Barsky's clip test. */
export function segmentHitsBox(s: Seg, b: Box): boolean {
  const [[x0, y0], [x1, y1]] = s;
  const dx = x1 - x0, dy = y1 - y0;
  let enter = 0, leave = 1;
  const edges: [number, number][] = [[-dx, x0 - b[0]], [dx, b[2] - x0], [-dy, y0 - b[1]], [dy, b[3] - y0]];
  for (const [p, q] of edges) {
    if (p === 0) { if (q < 0) return false; continue; }
    const t = q / p;
    if (p < 0) { if (t > leave) return false; if (t > enter) enter = t; }
    else { if (t < enter) return false; if (t < leave) leave = t; }
  }
  return enter <= leave;
}

export function pointSegmentDistance(p: Pt, s: Seg): number {
  const [a, b] = s;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return distance(p, a);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

const side = (a: Pt, b: Pt, c: Pt) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const within = (a: Pt, b: Pt, c: Pt) =>
  Math.min(a[0], b[0]) <= c[0] && c[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= c[1] && c[1] <= Math.max(a[1], b[1]);

/** True when the two segments share at least one point: a crossing, a touch or an overlap. */
export function segmentsMeet(s: Seg, t: Seg): boolean {
  const [a, b] = s, [c, d] = t;
  const d1 = side(c, d, a), d2 = side(c, d, b), d3 = side(a, b, c), d4 = side(a, b, d);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
  return (d1 === 0 && within(c, d, a)) || (d2 === 0 && within(c, d, b)) || (d3 === 0 && within(a, b, c)) || (d4 === 0 && within(a, b, d));
}

/** The smallest gap between two segments; zero when they meet. */
export function segmentDistance(s: Seg, t: Seg): number {
  if (segmentsMeet(s, t)) return 0;
  return Math.min(pointSegmentDistance(s[0], t), pointSegmentDistance(s[1], t), pointSegmentDistance(t[0], s), pointSegmentDistance(t[1], s));
}
