// Offline composition of an existing native still; never draws or edits the heart.
// node tools/plain-overhead-detail.mjs <3489-overhead.png> <output.png> [627a-overhead.png]
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const [input, output, repaired] = process.argv.slice(2);
assert(input && output, 'Pass the actual 3489 overhead PNG and a destination');
const bytes = await readFile(input);
assert.equal(createHash('sha256').update(bytes).digest('hex'),
  '8ebaad59405bcfd983f3603993937138364bbf4dd95dd7fa38d389903f91197b');
const { width: w, height: h } = await sharp(bytes).metadata();
assert.equal(w, 1666); assert.equal(h, 2182);

const native = { left: 649, top: 293, width: 420, height: 350 };
const context = { left: 484, top: 158, width: 775, height: 645 };
const crop = await sharp(bytes).extract(native).removeAlpha().png().toBuffer();
const overview = await sharp(bytes).extract(context).resize(420, 350, { fit: 'fill' }).png().toBuffer();
const inset = {
  x: 26 + (native.left - context.left) * 420 / context.width,
  y: 118 + (native.top - context.top) * 350 / context.height,
  w: native.width * 420 / context.width,
  h: native.height * 350 / context.height
};
let left = overview, right = crop;
if (repaired) {
  const updated = await readFile(repaired);
  assert.equal(createHash('sha256').update(updated).digest('hex'),
    '4a957f7d1855c4b1c5c4ad56797872383e9a4b882542e81149c2e4816b2ef9d9');
  const properties = await sharp(updated).metadata();
  assert.equal(properties.width, w); assert.equal(properties.height, h);
  left = crop;
  right = await sharp(updated).extract(native).removeAlpha().png().toBuffer();
}
const text = `<svg xmlns="http://www.w3.org/2000/svg" width="912" height="554">
<g font-family="DejaVu Sans,sans-serif" fill="#ecf1f0">
<text x="26" y="34" font-size="12" letter-spacing="2.1" fill="#9ab7ae">CARDIAC PLATFORM  /  SHAPE STUDY 22</text>
<text x="26" y="71" font-size="26">${repaired ? 'The overhead opening is closed' : 'A gap seen only from above'}</text>
<text x="26" y="104" font-size="14" fill="#b9c9c4">${repaired ? '7:00 PM MT · before' : 'Overhead collar · location in context'}</text>
<text x="466" y="104" font-size="14" fill="#b9c9c4">${repaired ? '7:10 PM MT · after' : 'Native crop · one source pixel per pixel'}</text>
${repaired ? '' : `<rect x="${inset.x}" y="${inset.y}" width="${inset.w}" height="${inset.h}" fill="none" stroke="#9cd2b8" stroke-width="1.5"/>`}
<text x="26" y="503" font-size="16">${repaired ? 'At the same 564 pixels, every ray now hits the outer surface.' : 'The enclosed black slit misses every shell and all six vessel openings.'}</text>
<text x="26" y="529" font-size="13" fill="#b9c9c4">${repaired ? 'Same overhead camera · actual 420 × 350 native crops · 3489dda9 → 627a0d5f' : '564 pixels  /  x829–858, y410–457 in the 1666 × 2182 original  /  plain model 3489dda9'}</text>
</g></svg>`;
await sharp({ create: { width: 912, height: 554, channels: 3, background: '#18211e' } })
  .composite([{ input: left, left: 26, top: 118 }, { input: right, left: 466, top: 118 },
    { input: Buffer.from(text), left: 0, top: 0 }]).png().toFile(output);
const originalRGB = await sharp(right).removeAlpha().raw().toBuffer();
const returnedRGB = await sharp(output).extract({ left: 466, top: 118, width: 420, height: 350 })
  .removeAlpha().raw().toBuffer();
assert(originalRGB.equals(returnedRGB), 'The native 1:1 crop was altered');
if (repaired) {
  const firstCrop = await sharp(output).extract({ left: 26, top: 118, width: 420, height: 350 })
    .removeAlpha().raw().toBuffer();
  assert(firstCrop.equals(await sharp(crop).removeAlpha().raw().toBuffer()), 'Earlier native crop was altered');
}
console.log(`Unaltered 420 × 350 native crop SHA-256 ${createHash('sha256').update(originalRGB).digest('hex')}`);
