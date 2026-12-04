import assert from 'node:assert/strict';import {subject,dist} from './common.mjs';import {readFileSync} from 'node:fs';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
export function galleryFacts(a){
 assert.equal(a.subject,subject);assert.equal(a.dist,dist);assert.deepEqual(a.viewport,[1280,720]);assert.equal(a.dpr,1);
 for(const x of [a.errors,a.external,a.issues])assert.deepEqual(x,[]);
 assert.deepEqual([a.contexts,a.pre.encodes,a.encodes.length,a.gallery.images,a.gallery.uniqueUrls],[1,0,1,8,1]);assert(a.sameInitialCanvas&&a.sameDoc);
 const e=a.encodes[0],at=a.frames.findIndex(f=>f.seq===e.seq-1);assert(at>0);const [pre,mini,post]=a.frames.slice(at-1,at+2);
 assert.deepEqual([pre.seq+1,mini.seq+1,e.seq+1],[mini.seq,e.seq,post.seq]);assert.deepEqual([e.w,e.h,e.type,e.bytes],[192,192,'image/png',a.gallery.pngBytes]);
 assert.deepEqual(mini.backing,[192,192]);assert.deepEqual(post.backing,pre.backing);assert.equal(post.rgbaFNV32,pre.rgbaFNV32);
 assert(a.gallery.warmRasterPixels>1000&&a.gallery.paintedCardWarmPixels>90);
 for(const f of [pre,mini,post]){assert.deepEqual(f.draws,[3,149504]);assert.equal(f.imageHighWater,pre.imageHighWater);
  assert.deepEqual([f.bufferPayload,f.bufWrites,f.bufDeletes],[pre.bufferPayload,pre.bufWrites,pre.bufDeletes]);
  assert.equal(f.currentImageBytes,f.allocations.reduce((s,v)=>s+v[2],0));}
 for(const [newer,old] of [[mini,pre],[post,mini]]){
  const add=newer.allocations.filter(([k])=>!old.allocations.some(([id])=>id===k)),gone=old.allocations.filter(([k])=>!newer.allocations.some(([id])=>id===k));
  assert.deepEqual(add.map(e=>e[1]).sort(),['2D','2D','renderbuffer']);assert.equal(gone.length,3);assert.equal(add.reduce((s,x)=>s+x[2],0),19*newer.backing[0]*newer.backing[1]);}
 return {pre:pre.backing,mini:mini.backing,post:post.backing,encodes:1,newTargets:6,extraDraws:2,combinedCalls:6,combinedTriangles:299008};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)console.log(galleryFacts(JSON.parse(readFileSync(process.argv[2]))));
