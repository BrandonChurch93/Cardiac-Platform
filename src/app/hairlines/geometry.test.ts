import {describe, expect, it} from 'vitest';
import {boxInside, boxesOverlap, inflate, pointBoxDistance, pointInBox, pointSegmentDistance, segmentDistance, segmentHitsBox, segmentsMeet, type Box, type Seg} from './geometry';

const box: Box = [10, 10, 30, 20];

describe('hairline geometry', () => {
  it('treats boxes that only share an edge as clear, and shared area as an overlap', () => {
    expect(boxesOverlap(box, [30, 10, 40, 20])).toBe(false);
    expect(boxesOverlap(box, [29.5, 19.5, 40, 30])).toBe(true);
    expect(boxesOverlap(box, [0, 0, 5, 5])).toBe(false);
    expect(boxesOverlap(inflate(box, 1), [30, 10, 40, 20])).toBe(true);
  });

  it('knows inside from outside, edges included', () => {
    expect(boxInside([12, 12, 28, 18], box)).toBe(true);
    expect(boxInside(box, box)).toBe(true);
    expect(boxInside([9, 12, 28, 18], box)).toBe(false);
    expect(pointInBox([10, 20], box)).toBe(true);
    expect(pointInBox([9.99, 15], box)).toBe(false);
  });

  it('finds a segment that passes through, ends in, touches or misses a box', () => {
    expect(segmentHitsBox([[0, 15], [40, 15]], box)).toBe(true);
    expect(segmentHitsBox([[0, 0], [15, 15]], box)).toBe(true);
    expect(segmentHitsBox([[0, 10], [40, 10]], box)).toBe(true);
    expect(segmentHitsBox([[0, 9.9], [40, 9.9]], box)).toBe(false);
    expect(segmentHitsBox([[0, 0], [9, 9]], box)).toBe(false);
    expect(segmentHitsBox([[0, 30], [20, 21]], box)).toBe(false);
    expect(segmentHitsBox([[15, 15], [15, 15]], box)).toBe(true);
    expect(segmentHitsBox([[5, 5], [5, 5]], box)).toBe(false);
  });

  it('measures a point against a segment, its ends included', () => {
    const s: Seg = [[0, 0], [10, 0]];
    expect(pointSegmentDistance([5, 3], s)).toBe(3);
    expect(pointSegmentDistance([13, 4], s)).toBe(5);
    expect(pointSegmentDistance([-3, -4], s)).toBe(5);
    expect(pointSegmentDistance([3, 4], [[0, 0], [0, 0]])).toBe(5);
  });

  it('tells a crossing, a touch and an overlap from two clear lines', () => {
    expect(segmentsMeet([[0, 0], [10, 10]], [[0, 10], [10, 0]])).toBe(true);
    expect(segmentsMeet([[0, 0], [10, 0]], [[5, 0], [5, 9]])).toBe(true);
    expect(segmentsMeet([[0, 0], [10, 0]], [[4, 0], [20, 0]])).toBe(true);
    expect(segmentsMeet([[0, 0], [10, 0]], [[0, 1], [10, 1]])).toBe(false);
    expect(segmentsMeet([[0, 0], [10, 0]], [[11, 0], [20, 0]])).toBe(false);
    // The example from the solver's notes: the same top-to-bottom order at both ends, and still a crossing.
    expect(segmentsMeet([[0, 0], [10, 5]], [[9, 1], [10, 6]])).toBe(true);
  });

  it('gives the gap between two segments, zero when they meet', () => {
    expect(segmentDistance([[0, 0], [10, 0]], [[0, 3], [10, 3]])).toBe(3);
    expect(segmentDistance([[0, 0], [10, 0]], [[13, 4], [20, 9]])).toBe(5);
    expect(segmentDistance([[0, 0], [10, 10]], [[0, 10], [10, 0]])).toBe(0);
    expect(segmentDistance([[0, 0], [10, 0]], [[0, 3], [10, 3]])).toBe(segmentDistance([[0, 3], [10, 3]], [[0, 0], [10, 0]]));
  });

  it('measures from a point to the nearest edge of a box: nought inside it and on its edge', () => {
    expect(pointBoxDistance([20, 15], box)).toBe(0);
    expect(pointBoxDistance([10, 20], box)).toBe(0);
    expect(pointBoxDistance([4, 15], box)).toBe(6);
    expect(pointBoxDistance([20, 27], box)).toBe(7);
    expect(pointBoxDistance([33, 24], box)).toBe(5);
    expect(pointBoxDistance([7, 6], box)).toBe(5);
  });
});
