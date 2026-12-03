// CPU-only witness. Read the nine private, already-drawn F19 pairs; never
// draw a heart, fit the reference by eye, or write new review images.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import sharp from 'sharp';

const [folder, full, balanced, fullAtBalanced] = process.argv.slice(2);
assert(folder && full && balanced && fullAtBalanced,
  'Usage: node tools/replay-elected-heart-pairs.mjs unpacked-pairs full-F19.png true-B4-F19.png full-at-B4-size-F19.png');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const json = path => JSON.parse(readFileSync(path));
const root = new URL('../', import.meta.url);
const frozen = json(new URL('kit/evidence/try3-1926/try3-elected-source.json', root));
const cfg = json(new URL('config/showcase.json', root));
const target = cfg.keys.find(k => k.id === 'R4-F');
const reference = readFileSync(new URL(target.file, root));
assert.equal(sha(reference), target.sha256);
const specs = [
  ['A', 'full', full, false],
  ['B', 'balanced', balanced, true],
  ['H', 'fullAtBalanced', fullAtBalanced, false],
];
const regions = {
  whole: {left:0, top:0, width:1666, height:2182},
  outlet: {left:535, top:180, width:570, height:570},
  wall: {left:600, top:1150, width:570, height:570},
};
const records = json(join(folder, 'pairs.json'));
assert.equal(records.length, specs.length);
for (const [i, [series, route, path, liveFirst]] of specs.entries()) {
  const record = records[i], pin = frozen.existingF19[route];
  const src = readFileSync(path);
  assert.equal(sha(src), pin.pngSHA, `${route} is not the elected native F19`);
  assert.equal(record.liveSHA, pin.pngSHA);
  assert.equal(record.referenceSHA, target.sha256);
  assert.equal(record.series, series);
  assert.equal(record.liveFirst, liveFirst);
  const meta = await sharp(src).metadata();
  assert.deepEqual([meta.width, meta.height], [pin.width, pin.height]);
  assert.equal(record.rows.length, Object.keys(regions).length);
  // The target's full vertical extent is the fixed camera field. No
  // candidate-dependent bounding box or distortion is allowed.
  const scale = meta.height / target.height, x0 = (meta.width - target.width * scale) / 2;
  assert(Math.abs(record.scale - scale) < 1e-10);
  for (const [k, [name, box]] of Object.entries(regions).entries()) {
    const row = record.rows[k];
    assert.equal(row.name, name);
    assert.deepEqual(row.referenceRect, box);
    const left = Math.round(x0 + box.left*scale), top = Math.round(box.top*scale);
    const width = Math.round(x0+(box.left+box.width)*scale)-left;
    const height = Math.round((box.top+box.height)*scale)-top;
    assert.deepEqual(row.liveRect, {left, top, width, height});
    assert.equal(row.liveNativeUnscaled, true);
    const liveCrop = await sharp(src).extract(row.liveRect).raw().toBuffer();
    assert.equal(sha(liveCrop), row.liveNativeRasterSHA);
    const nativeRef = await sharp(reference).extract(box).png().toBuffer();
    assert.equal(sha(await sharp(nativeRef).raw().toBuffer()), row.referenceNativeRasterSHA);
    const scaledRef = await sharp(nativeRef).resize(width,height,{fit:'fill',kernel:'lanczos3'}).ensureAlpha().raw().toBuffer();
    assert.equal(basename(row.file), `${series}-${k+1}.png`);
    const pair = readFileSync(join(folder, `${series}-${k+1}.png`));
    assert.equal(sha(pair), row.pairSHA);
    const pm = await sharp(pair).metadata();
    assert.deepEqual([pm.width,pm.height],[2*width+8,height]);
    const panel = index => sharp(pair).extract({left:index*(width+8), top:0, width, height}).ensureAlpha().raw().toBuffer();
    assert((await panel(liveFirst?0:1)).equals(liveCrop), `${series}/${name}: live panel altered`);
    assert((await panel(liveFirst?1:0)).equals(scaledRef), `${series}/${name}: reference panel altered`);
  }
  console.log(`${series} ${route}: whole / outlets / wall, both panels verified against original pixels`);
}
