import {describe, expect, it} from 'vitest';
import {config} from '../routes';
import type {Pt} from './geometry';
import {clipOf, ownShare} from './target';

const radius = config.layout.minTouchPx / 2;
const inside = (p: Pt, shape: readonly Pt[]) => {
  // On the same side of every edge: the shares are convex.
  let sign = 0;
  for (let i = 0; i < shape.length; i++) {
    const a = shape[i], b = shape[(i + 1) % shape.length], cross = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    if (Math.abs(cross) < 1e-9) continue;
    if (sign === 0) sign = Math.sign(cross); else if (Math.sign(cross) !== sign) return false;
  }
  return true;
};
const far = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Whose target a point is in, as the page decides it: inside the spot's round target and inside its share of it. */
const takers = (p: Pt, spots: readonly Pt[]) => spots.map((s, i) => {
  const share = ownShare(s, spots.filter((_, j) => j !== i), radius);
  return far(p, s) <= radius && (share === null || inside([p[0] - s[0], p[1] - s[1]], share)) ? i : -1;
}).filter(i => i >= 0);

// SURVEY COPY: the sites as the lead stated them from the surveyor's figures (1:00 AM MT, 5 December 2026), 390x844.
const phone: Record<string, Pt> = {healthy: [256.9, 437.4], channel: [296.9, 350.0], entrance: [290.7, 396.4], channel2: [265.4, 370.9], channel3: [306.1, 335.9]};

describe('the share of a spot\'s round target that is its own', () => {
  it('is the whole target where no other spot\'s target reaches it', () => {
    expect(ownShare([100, 100], [], radius)).toBeNull();
    expect(ownShare([100, 100], [[100 + 2 * radius, 100]], radius)).toBeNull();
    expect(ownShare([100, 100], [[100, 100 - 2 * radius - 0.5], [400, 400]], radius)).toBeNull();
    expect(ownShare([100, 100], [[100 + 2 * radius - 0.5, 100]], radius)).not.toBeNull();
  });

  it('gives channel 3 a finger at 390x844, 16.8 px from channel: each centre is in its own share and not in the other\'s', () => {
    const {channel, channel3} = phone;
    expect(far(channel, channel3)).toBeCloseTo(16.8, 1);
    expect(far(channel, channel3)).toBeLessThan(radius);
    expect(takers(channel3, [channel, channel3])).toEqual([1]);
    expect(takers(channel, [channel, channel3])).toEqual([0]);
    // And whichever stands first in config: the order decides nothing.
    expect(takers(channel3, [channel3, channel])).toEqual([0]);
    expect(takers(channel, [channel3, channel])).toEqual([1]);
  });

  it('gives every point within a fingertip of a spot to the spot whose centre is nearest, and to no other: the five sites', () => {
    const spots = Object.values(phone);
    let read = 0;
    for (let x = 220; x <= 340; x += 1.5) for (let y = 300; y <= 470; y += 1.5) {
      const p: Pt = [x, y], d = spots.map(s => far(p, s)), least = Math.min(...d), nearest = d.indexOf(least);
      // On the line between two spots either may take it.
      if (d.some((v, i) => i !== nearest && v - least < 0.05)) continue;
      // The share is cut from a many-sided figure about the round target: a hair inside the rim is read, not the rim.
      if (Math.abs(least - radius) < 0.2) continue;
      expect(takers(p, spots), 'at ' + p.join(', ')).toEqual(least <= radius ? [nearest] : []);
      read++;
    }
    expect(read).toBeGreaterThan(3000);
  });

  it('never reaches outside the round target by more than a tenth of a pixel, and holds its own centre', () => {
    const spots = Object.values(phone);
    spots.forEach((s, i) => {
      const share = ownShare(s, spots.filter((_, j) => j !== i), radius);
      if (share === null) return;
      expect(share.length).toBeGreaterThanOrEqual(3);
      for (const p of share) expect(Math.hypot(p[0], p[1])).toBeLessThanOrEqual(radius + 0.11);
      expect(inside([0, 0], share)).toBe(true);
    });
  });

  it('gives the line exactly midway between two centres to both shares: there the later spot in the page takes the press', () => {
    // Accepted by the lead (2:10 AM MT, 5 December 2026). Each share is closed on the midway line, so a point on it is in
    // both targets; the browser hands it to the one painted above, and the spots stand in the page in config's order.
    const a = phone.channel, b = phone.channel3, mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const along: Pt = [-(b[1] - a[1]) / far(a, b), (b[0] - a[0]) / far(a, b)];
    for (const step of [-8, -3, 0, 3, 8]) expect(takers([mid[0] + along[0] * step, mid[1] + along[1] * step], [a, b])).toEqual([0, 1]);
    // A hundredth of a pixel to either side of the line there is one taker, the nearer.
    const toB: Pt = [(b[0] - a[0]) / far(a, b), (b[1] - a[1]) / far(a, b)];
    expect(takers([mid[0] - toB[0] * 0.01, mid[1] - toB[1] * 0.01], [a, b])).toEqual([0]);
    expect(takers([mid[0] + toB[0] * 0.01, mid[1] + toB[1] * 0.01], [a, b])).toEqual([1]);
  });
  it('leaves a spot whole against one that stands on the same point: a shared dot is the solver\'s to settle', () => {
    expect(ownShare([100, 100], [[100, 100]], radius)).toBeNull();
  });
});

describe('the share as the page is told it', () => {
  it('is written from the target\'s own corner, in px', () => {
    expect(clipOf([[-22, -22], [22, -22], [0, 10.456]], 22)).toBe('polygon(0px 0px,44px 0px,22px 32.46px)');
  });
  it('is nothing for a whole target', () => {
    expect(clipOf(null, 22)).toBe('');
  });
});
