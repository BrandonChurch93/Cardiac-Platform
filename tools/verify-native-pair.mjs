// Read-only witness: two recorded images and their four actual unscaled crops.
// No browser, image synthesis, or visual pass/fail decision.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import sharp from 'sharp';

const [beforeFolder, afterFolder] = process.argv.slice(2);
assert(beforeFolder && afterFolder && beforeFolder !== afterFolder,
  'Usage: node tools/verify-native-pair.mjs <before-raw-folder> <after-raw-folder>');
const cfg = JSON.parse(readFileSync('config/showcase.json'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const pixels = image => image.toColourspace('srgb').ensureAlpha().raw().toBuffer();
const checks = [];
for (const folder of [beforeFolder, afterFolder]) {
  const receipt = JSON.parse(readFileSync(join(folder, 'capture.json')));
  const {revision, glbSha256, pngSha256, view, info, boxes} = receipt;
  assert.match(revision, /^[a-f0-9]{40}$/);
  const pinnedMesh = execFileSync('git', ['show', `${revision}:src/world/heart/cardiac-atlas.glb`], {maxBuffer: 95e6});
  assert.equal(sha(pinnedMesh), glbSha256, 'Receipt does not name this mesh');
  for (const key of cfg.keys) {
    assert.equal(info.keys[key.id], key.sha256);
    assert.equal(sha(readFileSync(key.file)), key.sha256);
  }
  assert.deepEqual(receipt.errors, []);
  assert.equal(info.samples, cfg.capture.tiers.final.samples);
  const raw = readFileSync(join(folder, 'still.png'));
  const image = await sharp(raw).metadata();
  assert.equal(sha(raw), pngSha256);
  assert.deepEqual([image.width, image.height], [cfg.formats.final.width, cfg.formats.final.height]);
  assert.deepEqual([info.width, info.height], [image.width, image.height]);
  assert.equal(boxes.length, 4);
  const cropHashes = [];
  for (const [i, rect] of boxes.entries()) {
    const encodedCrop = readFileSync(join(folder, `crop-${i+1}.png`));
    const declared = await sharp(encodedCrop).metadata();
    assert.deepEqual([declared.width, declared.height], [rect.width, rect.height]);
    const expected = sha(await pixels(sharp(raw).extract(rect)));
    assert.equal(sha(await pixels(sharp(encodedCrop))), expected, `Mismatched pixels in crop ${i+1}`);
    cropHashes.push(expected);
  }
  const sheet = readFileSync(join(folder, 'native-crops.png'));
  assert.equal(sha(sheet), receipt.nativeCropSheetSha256);
  checks.push({revision, mesh: glbSha256, image: pngSha256, view, frame: info.frame, samples: info.samples,
    size: [image.width, image.height], boxes, cropSha256Rgba: cropHashes});
}
const [a, b] = checks;
for (const key of ['frame', 'samples', 'size', 'boxes']) assert.deepEqual(a[key], b[key], key);
for (const key of ['azimuth', 'elevation', 'fieldWidthMm']) assert.equal(a.view[key], b.view[key], key);
assert.deepEqual(a.view.center.slice(0, 2), b.view.center.slice(0, 2), 'Different aim point in x/y');
assert.notEqual(a.mesh, b.mesh, 'Duplicate geometry; not evidence of this repair');
assert.notEqual(a.image, b.image, 'Duplicate native frame');
assert(a.cropSha256Rgba.every((h,i) => h !== b.cropSha256Rgba[i]), 'Unchanged evidence crop');
console.log(JSON.stringify({checks, depthChangeMm: b.view.center[2]-a.view.center[2],
  qualification: 'Matched changed geometry, native capture settings and exact crop pixels; not a visual or phase pass.'}, null, 2));
