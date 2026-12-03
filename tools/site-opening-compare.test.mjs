const {test}=process.env.VITEST_WORKER_ID?await import('vitest'):await import('node:test');
import assert from 'node:assert/strict';
import {classify,raster} from './site-opening-compare.mjs';

const photo=raster(Buffer.from([9,12,18,255,140,51,60,255]));
test('one uniform opaque frame is direct evidence of a blank, not a visual-stage pass',()=>{
  const r=raster(Buffer.from([20,19,17,255,20,19,17,255]));
  assert.deepEqual(r.solidRGB,[20,19,17]);assert.match(classify(r,photo),/no visible line or heart/);
});
test('a compositor sample before the document time origin is retained, not counted as a blank',()=>{
  const frame=raster(Buffer.from([255,255,255,255]));
  assert.match(classify({...frame,ms:-6.4},photo),/Before the site navigation/);
  assert.match(classify({...frame,ms:0},photo),/no visible line or heart/);
});
test('a changed pixel never proves the lighter heart was rendered',()=>{
  const a=raster(Buffer.from([9,12,18,255,140,51,61,255]));
  assert.equal(a.solidRGB,null);assert.match(classify(a,photo),/stage unknown/);
  assert.match(classify(photo,photo),/Pixel match/);
});
test('an image containing transparency is not treated as an observed solid background',()=>{
  const a=raster(Buffer.from([20,19,17,0,20,19,17,255]));
  assert(!a.opaque);assert.equal(a.solidRGB,null);assert.match(classify(a,photo),/unknown/);
});
