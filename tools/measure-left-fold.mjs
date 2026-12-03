// Read-only R4-F photograph control. This is not a pass/fail test for a 3D view.
// Run: node tools/measure-left-fold.mjs [original-frozen-product-front.png]
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';

const approved = new URL('../references/approved/', import.meta.url);
const manifest = await readFile(new URL('MANIFEST.sha256', approved), 'utf8');
const line = manifest.split('\n').find(row => row.includes('R4-F'));
assert.ok(line, 'R4-F missing from the approved manifest');
const [, originalHash, filename] = /^([a-f0-9]{64})\s+(.+)$/.exec(line);
const productHash = 'fd6af8f0996c547a26682579cbbb9c36fab031e03b9b6e6739c1dc47e20698f7';
const comparisonBox = [565, 757, 601, 798]; // half-open x0,y0,x1,y1
const seed = [560, 778];
const threshold = 25;

async function open(path, expected) {
  const file = await readFile(path);
  const hash = createHash('sha256').update(file).digest('hex');
  assert.equal(hash, expected, 'not the pinned photograph or frozen front');
  const {data, info} = await sharp(file).removeAlpha().raw().toBuffer({resolveWithObject: true});
  assert.deepEqual([info.width, info.height, info.channels], [1666, 2182, 3]);
  // Rec. 709 coefficients on the encoded 0..255 RGB values, unrounded.
  const y = index => .2126 * data[3*index] + .7152 * data[3*index+1] + .0722 * data[3*index+2];
  return {hash, width: info.width, height: info.height, y};
}

function boxStats(im, [x0, y0, x1, y1]) {
  let count = 0, below = 0, sum = 0;
  for (let row = y0; row < y1; row++) {
    for (let col = x0; col < x1; col++) {
      const v = im.y(row * im.width + col);
      count++; sum += v; if (v < threshold) below++;
    }
  }
  return {pixels: count, meanBrightness: sum / count, pixelsBelow25: below};
}

// Follow the full connected component. Its extent is measured, not a crop input.
function pocket(im) {
  const {width: W, height: H} = im;
  const start = seed[1]*W + seed[0];
  if (im.y(start) >= threshold) return null;
  const seen = new Uint8Array(W*H), stack = [start], rows = new Map();
  seen[start] = 1;
  let count = 0, l = W, r = -1, t = H, b = -1;
  function offer(i) {
    if (!seen[i]) { seen[i] = 1; if (im.y(i) < threshold) stack.push(i); }
  }
  while (stack.length) {
    const i = stack.pop(), x = i%W, y = Math.floor(i/W);
    l = Math.min(l,x); r = Math.max(r,x); t = Math.min(t,y); b = Math.max(b,y); count++;
    const row = rows.get(y) ?? {y, count: 0, minX: W, maxX: -1};
    row.count++; row.minX = Math.min(row.minX,x); row.maxX = Math.max(row.maxX,x); rows.set(y,row);
    if (x > 0) offer(i-1); if (x+1 < W) offer(i+1);
    if (y > 0) offer(i-W); if (y+1 < H) offer(i+W);
  }
  const widest = [...rows.values()].sort((a,b) => b.count-a.count || a.y-b.y)[0];
  return {count, inclusiveBoundsXYXY: [l,t,r,b], widest};
}

const ref = await open(fileURLToPath(new URL(filename, approved)), originalHash);
const result = {
  scope: 'Photo source and optional frozen front only. Not a plain-render threshold, anatomy measurement, donor mask, or visual grade.',
  coordinates: 'Native top-left origin. Bounding rectangle is inclusive; comparisonBoxXYXY is half-open.',
  threshold, method: 'Unrounded encoded-RGB Rec. 709 brightness, strict <25, four-connected.',
  seed, comparisonBoxXYXY: comparisonBox,
  photo: {sha256: ref.hash, pocket: pocket(ref), comparisonBox: boxStats(ref, comparisonBox)},
};
if (process.argv[2]) {
  const baseline = await open(process.argv[2], productHash);
  result.frozenPlainFront = {sha256: baseline.hash, pocketAtSameSeed: pocket(baseline), comparisonBox: boxStats(baseline, comparisonBox)};
}
console.log(JSON.stringify(result, null, 2));
