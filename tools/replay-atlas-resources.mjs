// The signed-out probe does not open the gallery. Verify the separate ordinary page visit.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {staticFingerprint} from './static-fingerprint.mjs';
const buf=readFileSync(process.argv[2]??'out/work/phase-2-evidence/intake-ring-3a82540/atlas-resource-raw.json');
assert.equal(createHash('sha256').update(buf).digest('hex'),'3cee9692595eac56932027a08ba7745023fa2e2bab4bbd21e282a0d563582ea6');
const a=JSON.parse(buf),pin='3a82540702d48a56da9f19ab3f376d6b2c341589';
assert.equal(a.subject,pin);assert.equal(a.dist,staticFingerprint());assert.equal(a.reducedMotion,'reduce');
assert.deepEqual(a.viewport,[1280,720]);assert.equal(a.dpr,1);
for(const issues of [a.issues,a.external,a.errors])assert.deepEqual(issues,[]);
assert.deepEqual([a.contexts,a.pre.encodes,a.encodes.length,a.gallery.images,a.gallery.uniqueUrls],[1,0,1,8,1]);
const [enc]=a.encodes;assert.deepEqual([enc.w,enc.h,enc.type,enc.bytes],[192,192,'image/png',a.gallery.pngBytes]);
assert(a.gallery.warmRasterPixels>1000&&a.gallery.paintedCardWarmPixels>90);
const by=id=>a.frames.find(f=>f.seq===id),[prior,mini,after]=['before','mini','after'].map(k=>by(a.replay[k]));
assert.deepEqual([mini.seq,enc.seq,after.seq],[prior.seq+1,prior.seq+2,prior.seq+3]);
assert.deepEqual(prior.backing,[333,327]);assert.deepEqual(mini.backing,[192,192]);assert.deepEqual(after.backing,prior.backing);
assert.notEqual(by(prior.seq-1).rgbaFNV32,prior.rgbaFNV32);assert.equal(prior.rgbaFNV32,after.rgbaFNV32);
assert.equal(prior.warmPixels,after.warmPixels);assert.deepEqual(a.frames.slice(-3).map(f=>f.backing),[[333,377],[777,370],[333,377]]);
const last=a.frames.at(-1),firstFit=a.frames.at(-3);assert.equal(last.rgbaFNV32,firstFit.rgbaFNV32);
for(const f of [prior,mini,after]){
  assert.deepEqual(f.draws,[3,149504]);assert.equal(f.imageHighWater,prior.imageHighWater);
  assert.deepEqual(f.bufferPayload,[14,4485404]);assert.equal(f.bufWrites,prior.bufWrites);assert.equal(f.bufDeletes,prior.bufDeletes);
  assert.equal(f.currentImageBytes,f.allocations.reduce((n,[,,v])=>n+v,0));
}
for(const [next,old] of [[mini,prior],[after,mini]]){
  const added=next.allocations.filter(([k])=>!old.allocations.some(([j])=>j===k));
  assert.equal(added.length,3);assert.equal(added.reduce((n,[,,v])=>n+v,0),19*next.backing[0]*next.backing[1]);
}
console.log('PASS: native desktop gallery: one shared encode, two separate draws, measured target replacement, same rotated stage restored; not VRAM, physical hardware or film proof.');
