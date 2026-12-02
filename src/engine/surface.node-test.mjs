import test from 'node:test';
import assert from 'node:assert/strict';
import {readPinnedExterior} from './registration/read-atlas.mjs';
import {registerExterior} from './registration/surface.mjs';
import {inspectRegistration} from './registration/check.mjs';
import {fixturePaths} from './index.mjs';
const mesh=readPinnedExterior(),reg=await registerExterior(mesh);

test('pinned indexed exterior: all accepted integer centres round-trip, without silently filling misses',async()=>{
  const r=await inspectRegistration(true);
  assert.equal(r.triangles,149500);assert.equal(r.vertices,74734);
  assert.equal(r.counts.accepted,2703);assert.equal(r.chartCentres,5120);
  assert.equal(r.maskSha256,'d99b0adcfb568a13e8471b879992e250b85fbcd9efa2d5920acba7d425bf0141');
  assert.equal(r.maxTriangleErrorMm,0);assert.ok(r.maxChartRoundTripMm<1e-10&&r.maxRestRoundTripMm<1e-10);
  assert.deepEqual(r.pacingSitesMapped,[14,15,18,19,22,23]);
  assert.equal(r.acceptedInclusiveURangesByV.flat().reduce((n,[a,b])=>n+1+b-a,0),r.counts.accepted);
});

test('continuous indexed surface trace differs from straight chart length and point-to-point chord',()=>{
  for(const [key,expected] of [['v1',[19.245420,19.193728,25.230611]],['v2',[28.945843,18.200550]]]){
    fixturePaths(key).forEach((path,j)=>{
      const m=reg.measureStroke(path),a=reg.toSurface(path[0]),b=reg.toSurface(path.at(-1));
      assert.equal(m.complete,true);assert.ok(m.faces>40);
      assert.ok(Math.abs(m.surfaceMm-expected[j])<1e-5);
      assert.ok(m.surfaceMm>m.chartMm);
      assert.ok(m.surfaceMm>Math.hypot(...a.rest.map((v,k)=>v-b.rest[k])));
      const reverse=reg.measureStroke([...path].reverse());assert.ok(Math.abs(reverse.surfaceMm-m.surfaceMm)<1e-7);
    });
  }
});

test('fail closed: off-chart, no ray intersection, off-patch, ambiguous, grazing, rear face, non-surface point and invalid indices',()=>{
  for(const [uv,why] of [[[-1,0],'outside-chart'],[[NaN,0],'outside-chart'],[[0,0],'ray-miss'],
      [[1,0],'outside-patch'],[[49,0],'ambiguous-sheet'],[[32,18],'grazing-face']]){
    assert.deepEqual(reg.toSurface(uv),{ok:false,reason:why});
  }
  const anchor=reg.toSurface([48,29]);assert.ok(anchor.ok);
  assert.deepEqual(reg.fromRest(anchor.rest.map((v,i)=>v+reg.frame.norm[i])),{ok:false,reason:'not-on-surface'});
  const rear=Array.from({length:250},(_,i)=>reg.fromFace(i,[1/3,1/3,1/3])).find(r=>r.reason==='back-face');
  assert.ok(rear);assert.equal(reg.fromFace(999999,[1,0,0]).reason,'invalid-hit');
  assert.equal(reg.fromFace(anchor.faceIndex,[-1,2,0]).reason,'invalid-hit');
  assert.equal(reg.fromFace(anchor.faceIndex,[.4,.4,.4]).reason,'invalid-hit');
  const stroke=[[31,18],[33,18]];assert.ok(stroke.every(p=>reg.toSurface(p).ok));
  const m=reg.measureStroke(stroke);assert.equal(m.complete,false);assert.equal(m.surfaceMm,null);
  assert.ok(m.coveredChartMm>0&&m.coveredChartMm<m.chartMm&&m.reasons.includes('grazing-face'));
});

test('barycentric anchor follows actual three deformed vertices, not deformation of an affine overlay',()=>{
  const h=reg.toSurface([47.435,31.732]);assert.ok(h.ok);assert.ok(Math.min(...h.bary)>0);
  const rest=h.indices.map(i=>Array.from(mesh.positions.subarray(i*3,i*3+3)));
  const deform=([x,y,z])=>[x+0.002*y*y,y+.001*x*x,z+.003*x*y];
  const deformed=rest.map(deform),p=reg.attached(h,deform),q=reg.attached(h,deformed);
  assert.deepEqual(p,q);assert.ok(Math.hypot(...p.map((v,k)=>v-deform(h.rest)[k]))>1e-7);
  const ray=reg.frame.norm.map(v=>-v),inverse=reg.fromDeformedFace(h.faceIndex,p,deformed,ray);
  assert.ok(inverse.ok);assert.equal(inverse.faceIndex,h.faceIndex);
  assert.ok(Math.hypot(...inverse.uv.map((v,k)=>v-h.uv[k]))<1e-10);
  assert.equal(reg.fromDeformedFace(h.faceIndex,p,deformed,reg.frame.norm).reason,'back-face');
  assert.equal(reg.fromDeformedFace(h.faceIndex,p,[p,p,p],ray).reason,'degenerate-face');
  assert.equal(reg.fromDeformedFace(h.faceIndex,p.map((v,k)=>v+reg.frame.norm[k]),deformed,ray).reason,'not-on-surface');
  assert.throws(()=>reg.attached(structuredClone(h),deform),/Restore/);
  assert.ok(Math.hypot(...reg.attached(h,rest).map((v,k)=>v-h.rest[k]))<1e-12);
  assert.throws(()=>reg.attached(h,[[1,2,3]]));assert.throws(()=>reg.attached({ok:false},deform));
});

test('mesh replacements and mutated or truncated topology cannot reuse registration',async()=>{
  const wrong=mesh.positions.slice();wrong[0]+=0.01;
  await assert.rejects(registerExterior({...mesh,positions:wrong}),/hash mismatch/);
  const wrongIndices=mesh.indices.slice();wrongIndices[0]^=1;
  await assert.rejects(registerExterior({...mesh,indices:wrongIndices}),/hash mismatch/);
  await assert.rejects(registerExterior({...mesh,indices:mesh.indices.subarray(3)}),/Unsupported/);
});
