// Whose press it is where spots are crowded: the spot whose centre is nearest (ruling of the lead, 1:16 AM MT,
// 5 December 2026: "a press or a pointer goes to the spot whose centre is nearest. No spot is keyboard-only because of
// crowding, and the order in config decides nothing").
//
// A spot's target is round, a fingertip wide. Where another spot's target reaches into it, each keeps the share of its
// own target that is nearer to its own centre than to any other spot's, and the page is told that share as the
// target's shape. So the browser itself hands a press, a click and a pointer to the nearest spot, and the scene, which
// reads the pressed spot from the element the browser names, needs no word of it.
import type {Pt} from './geometry';

/** How many sides the figure about the round target has before it is cut. It stands outside the circle by under a tenth of a pixel. */
const SIDES = 48;

/**
 * The share of a round target at `at` that is nearer to `at` than to any of `others`: its corners in order, measured
 * from the target's centre. Null where no other target reaches this one, so the whole of it is its own. A spot on the
 * very same point cuts nothing: which of two dots on one place is shown is the solver's to settle.
 */
export function ownShare(at: Pt, others: readonly Pt[], radius: number): Pt[] | null {
  const near = others.map(o => [o[0] - at[0], o[1] - at[1]] as Pt).filter(d => { const far = Math.hypot(d[0], d[1]); return far > 0 && far < 2 * radius; });
  if (!near.length) return null;
  const out = radius / Math.cos(Math.PI / SIDES);
  let share: Pt[] = Array.from({length: SIDES}, (_, i) => { const a = 2 * Math.PI * i / SIDES; return [out * Math.cos(a), out * Math.sin(a)] as Pt; });
  for (const d of near) {
    // Kept: the side of the line midway between the two centres on which this centre lies.
    const half = (d[0] * d[0] + d[1] * d[1]) / 2, side = (p: Pt) => p[0] * d[0] + p[1] * d[1] - half, next: Pt[] = [];
    for (let i = 0; i < share.length; i++) {
      const a = share[i], b = share[(i + 1) % share.length], sa = side(a), sb = side(b);
      if (sa <= 0) next.push(a);
      if ((sa < 0 && sb > 0) || (sa > 0 && sb < 0)) { const t = sa / (sa - sb); next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    share = next;
  }
  return share;
}

const px = (n: number) => String(Math.round(n * 100) / 100);

/** The share as a clip-path, measured from the corner of the target's box; nothing for a whole target. */
export function clipOf(share: readonly Pt[] | null, radius: number): string {
  return share === null ? '' : 'polygon(' + share.map(p => px(radius + p[0]) + 'px ' + px(radius + p[1]) + 'px').join(',') + ')';
}
