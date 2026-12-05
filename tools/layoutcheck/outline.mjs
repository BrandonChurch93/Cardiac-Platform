// Outline: the heart as the judge's own pictures show it, with no word from the page.
// b is the still page with its text hidden; c is the same page with every canvas
// hidden as well. A pixel belongs to a drawn body when the picture changes there by
// at least `differ` levels of 255 once the canvases are gone, and its three channels
// in b add up to more than `bodySum`. Bodies are joined by sides and corners; the
// heart is the largest. Pixels that changed and add up to 64..bodySum are counted as
// "between": they are neither clearly empty room nor clearly tissue.
export const STAGE = {differ: 8, bodySum: 80, roomSum: 63};

export function outlineOf({b, c, differ = STAGE.differ, bodySum = STAGE.bodySum, roomSum = STAGE.roomSum}) {
  const W = b.width, H = b.height;
  if (c.width !== W || c.height !== H) throw Error('the two pictures are not one size');
  const lit = new Uint8Array(W * H); let changed = 0, between = 0;
  for (let i = 0, p = 0; i < W * H; i++, p += 3) {
    const d = Math.max(Math.abs(b.data[p] - c.data[p]), Math.abs(b.data[p + 1] - c.data[p + 1]), Math.abs(b.data[p + 2] - c.data[p + 2]));
    if (d < differ) continue;
    changed++;
    const s = b.data[p] + b.data[p + 1] + b.data[p + 2];
    if (s > bodySum) lit[i] = 1; else if (s > roomSum) between++;
  }
  const bodies = [], stack = new Int32Array(W * H);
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
  bodies.sort((p, q) => q.pixels - p.pixels);
  return {differ, bodySum, roomSum, changedPixels: changed, betweenPixels: between, bodies: bodies.length,
    heart: bodies[0] ?? null, nextBodies: bodies.slice(1, 6), pixelsOutsideHeart: bodies.slice(1).reduce((s, x) => s + x.pixels, 0)};
}
