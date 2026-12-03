// Replay the two frozen source samples, not the rejected mesh or a rendered image.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const dir = new URL('../kit/evidence/try3-1926/', import.meta.url);
function pinned(name, digest) {
  const buffer = readFileSync(new URL(name, dir));
  assert.equal(createHash('sha256').update(buffer).digest('hex'), digest, `unexpected ${name}`);
  return JSON.parse(buffer);
}
const witness = pinned('left-split-native25840-witness.json',
  '6dcdf7c4640c3360077f0919e2849cead838fe30bb90e6cc65ae699312de5de7');
const camera = pinned('untreated-product-front-graphics.json', witness.cameraSHA);
const failure = pinned('left-split-film-refusal.json',
  '8ef7d681b9a75abce7897dd2edebffeeda2c834aa748fbc4b59a1fcc70e198dc');
assert.equal(camera.geometrySHA, witness.frozenHost);
assert.equal(failure.exactFragmentSHA, witness.shaSplit);
assert.equal(failure.source, witness.shaSource);
assert.equal(failure.candidateSolve, false);

function near(a, b, eps = 1e-10) { assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`); }
function mult(matrix, v) {
  return [0, 1, 2, 3].map(i => v.reduce((sum, val, k) => sum + matrix[4*k+i]*val, 0));
}
const { rig } = camera;
assert.ok(rig.productPerspective);
const [, , width, height] = camera.rows[0].viewport;
function project(xyz) {
  const view = mult(rig.worldToView, [...xyz, 1]);
  const [x, y, , w] = mult(rig.projection, view);
  return { x: (1+x/w)*width/2, y: (1-y/w)*height/2, depth: -view[2] };
}
const dist = (a, b) => Math.hypot(...a.map((value, i) => value-b[i]));
for (const s of witness.rows) {
  const cut = s.excised, lambda = cut.lambdaInExcisedSubtriangle;
  assert.ok(lambda.every(v => v > 0 && v < 1));
  near(lambda.reduce((u, v) => u+v), 1);
  const weighted = a => [0, 1, 2].map(j =>
    lambda.reduce((sum, v, k) => sum + v*a[k][j], 0));
  near(dist(weighted(cut.originalParentOrderedBaryAtThreeCorners), s.originalOrderedBary), 0);
  near(dist(weighted(cut.excisedCornerWorldMm), s.originalPositionWorldMm), 0);
  const old = project(s.originalPositionWorldMm), top = project(s.growthTop.worldMm);
  const under = project(s.growthUnder.worldMm);
  for (const p of [old, top, under]) {
    near(p.x, s.P1pixel[0]+.5, 1e-8);
    near(p.y, s.P1pixel[1]+.5, 1e-8);
  }
  assert.ok(top.depth < old.depth && old.depth < under.depth);
  near(dist(s.growthTop.worldMm, s.originalPositionWorldMm), s.growthTop.distanceAheadOfOriginalMm);
  near(dist(s.growthUnder.worldMm, s.originalPositionWorldMm), s.growthUnder.distanceBehindOriginalMm);
  assert.equal(s.originalNativeFace, 25840);
  assert.ok(s.originalUpperFilmEffectiveNoMip > .01);
  assert.ok(failure.exampleCoveredFilm.some(([face, x, y, film]) =>
    face === s.originalNativeFace && x === s.P1pixel[0] && y === s.P1pixel[1] &&
    film === s.originalUpperFilmEffectiveNoMip));
  console.log(`P1 (${s.P1pixel}): inside original face ${s.originalNativeFace}, covered piece ${cut.excisedTriangleLedgerRow}; film ${s.originalUpperFilmEffectiveNoMip.toFixed(5)}.`);
}
console.log('Two originally visible samples would be inside the proposed cut. The original ear stays. No render or tier equivalence inferred.');
