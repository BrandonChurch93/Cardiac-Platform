// Outline: the heart as the judge's own pictures show it, with no word from the page.
// b is the still page with its text hidden; c is the same page with every canvas
// hidden as well. A pixel belongs to a drawn body when the picture changes there by
// at least `differ` levels of 255 once the canvases are gone, and its three channels
// in b add up to more than `bodySum`. Bodies are joined by sides and corners; the
// heart is the largest. Pixels that changed and add up to 64..bodySum are counted as
// "between": they are neither clearly empty room nor clearly tissue.
// `drawn` is the same with no brightness rule at all: every changed pixel inside a canvas, joined. Where the scene's
// readout gives the heart's box, the largest such body must be that box within the tolerance (againstReadout); the
// brightness rule then decides nothing. Without a readout the brightness rule stands alone and proves no split.
export const STAGE = {differ: 8, bodySum: 80, roomSum: 63};

// `canvases` are the boxes of the page's canvases as laid out ([left, top, width, height]). A pixel that changed outside
// every one of them did not change because a canvas was hidden: it is counted apart and never joins a body.
export function outlineOf({b, c, canvases = null, differ = STAGE.differ, bodySum = STAGE.bodySum, roomSum = STAGE.roomSum}) {
  const W = b.width, H = b.height, inside = canvases && new Uint8Array(W * H);
  if (canvases) for (const [x, y, w, h] of canvases) for (let py = Math.max(0, Math.floor(y)); py < Math.min(H, Math.ceil(y + h)); py++) inside.fill(1, py * W + Math.max(0, Math.floor(x)), py * W + Math.max(Math.max(0, Math.floor(x)), Math.min(W, Math.ceil(x + w))));
  let outside = 0;
  if (c.width !== W || c.height !== H) throw Error('the two pictures are not one size');
  const lit = new Uint8Array(W * H), any = new Uint8Array(W * H); let changed = 0, between = 0;
  for (let i = 0, p = 0; i < W * H; i++, p += 3) {
    const d = Math.max(Math.abs(b.data[p] - c.data[p]), Math.abs(b.data[p + 1] - c.data[p + 1]), Math.abs(b.data[p + 2] - c.data[p + 2]));
    if (d < differ) continue;
    if (inside && !inside[i]) { outside++; continue; }
    changed++; any[i] = 1;
    const s = b.data[p] + b.data[p + 1] + b.data[p + 2];
    if (s > bodySum) lit[i] = 1; else if (s > roomSum) between++;
  }
  const stack = new Int32Array(W * H);
  const join = lit => { const bodies = [];
  for (let i = 0; i < W * H; i++) {
    if (lit[i] !== 1) continue;
    let n = 0, top = 0, l = W, t = H, r = -1, bt = -1;
    stack[top++] = i; lit[i] = 2;
    while (top) {
      const k = stack[--top], x = k % W, y = (k - x) / W;
      n++; if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > bt) bt = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy;
        if ((dx || dy) && X >= 0 && Y >= 0 && X < W && Y < H && lit[Y * W + X] === 1) { lit[Y * W + X] = 2; stack[top++] = Y * W + X; }
      }
    }
    bodies.push({pixels: n, box: [l, t, r + 1, bt + 1]}); // left, top, right, bottom; right and bottom are the first pixel outside
  }
  return bodies.sort((p, q) => q.pixels - p.pixels); };
  const bodies = join(lit), drawn = join(any);
  return {differ, bodySum, roomSum, canvases, changedPixels: changed, changedOutsideEveryCanvas: canvases ? outside : null, betweenPixels: between, bodies: bodies.length,
    drawn: {bodies: drawn.length, largest: drawn[0] ?? null, next: drawn.slice(1, 4)},
    heart: bodies[0] ?? null, nextBodies: bodies.slice(1, 6), pixelsOutsideHeart: bodies.slice(1).reduce((s, x) => s + x.pixels, 0)};
}

// The largest joined body of changed pixels against the box the scene's readout gives for the heart (CSS px, not clipped).
// Each side must agree within `tolerance` px after the readout's box is clipped to the window.
export function againstReadout({drawn, box, width, height, tolerance}) {
  if (!drawn?.largest) return {agrees: false, why: 'no pixel changed inside any canvas when the canvases were hidden', sides: null};
  if (!Array.isArray(box) || box.length !== 4 || !box.every(Number.isFinite)) return {agrees: false, why: 'the readout gives no box for the heart', sides: null};
  const want = [Math.max(0, box[0]), Math.max(0, box[1]), Math.min(width, box[2]), Math.min(height, box[3])], got = drawn.largest.box;
  const sides = got.map((v, i) => +(v - want[i]).toFixed(3)), worst = Math.max(...sides.map(Math.abs));
  return {agrees: worst <= tolerance + 1e-9, why: worst <= tolerance + 1e-9 ? null : 'the largest drawn body is at ' + got.join(',') + ' and the readout puts the heart at ' + want.map(v => v.toFixed(1)).join(',') + ' (left, top, right, bottom); they differ by ' + sides.join(', ') + ' px', sides, readoutBox: box, tolerance};
}

// How many pixels differ by `differ` levels or more in any channel between two pictures of one size, inside a box
// [left, top, right, bottom] in CSS px (rounded outward, cut to the picture). Used to see whether the heart moved between two frames.
export function changedIn({a, b, box, differ = STAGE.differ}) {
  if (a.width !== b.width || a.height !== b.height) throw Error('pictures of different sizes');
  const l = Math.max(0, Math.floor(box[0])), t = Math.max(0, Math.floor(box[1])), r = Math.min(a.width, Math.ceil(box[2])), bo = Math.min(a.height, Math.ceil(box[3]));
  let n = 0;
  for (let y = t; y < bo; y++) for (let x = l, p = (y * a.width + l) * 3; x < r; x++, p += 3)
    if (Math.abs(a.data[p] - b.data[p]) >= differ || Math.abs(a.data[p + 1] - b.data[p + 1]) >= differ || Math.abs(a.data[p + 2] - b.data[p + 2]) >= differ) n++;
  return {pixels: n, box: [l, t, r, bo], area: Math.max(0, r - l) * Math.max(0, bo - t)};
}

// Provisional, no kit source: how many pixels must change inside the heart's box for the judge to say the drawn heart changed, and
// how long the scene's time must have run with no such change before the judge says the heart stands (a heart rests between beats).
export const BEAT_MIN_PX = 16, BEAT_STILL_MS = 1500;
// The beating check's two pure parts (lead, 5 December 2026, 3:37 AM MT: "the change seen twice, first to a later picture and
// again between two later ones"). pairs: [{from, to, pixels}] over the pictures in the order they were taken, 0 the first; pixels
// is how many changed inside the heart's box between the two. A pair shows a change when its pixels reach min.
// seenTwice: two such pairs whose stretches of time do not overlap (the second begins at or after the picture the first ends
// on), the earliest there are, or null. One arrival between two pictures can show in several pairs; it never shows in two that
// do not overlap.
export function seenTwice(pairs, min) {
  const big = pairs.filter(p => p.pixels >= min).sort((p, q) => p.to - q.to || p.from - q.from);
  for (const p of big) { const q = big.find(q => q.from >= p.to); if (q) return [p, q]; }
  return null;
}
// stoodFrom: the earliest picture from which on no pair shows a change (0 when none does at all).
export function stoodFrom(pairs, count, min) {
  let from = 0; for (const p of pairs) if (p.pixels >= min) from = Math.max(from, p.from + 1);
  return Math.min(from, Math.max(0, count - 1));
}

