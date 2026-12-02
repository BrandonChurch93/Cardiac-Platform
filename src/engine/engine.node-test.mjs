import test from 'node:test';
import assert from 'node:assert/strict';
import config from '../../config/showcase.json' with {type:'json'};
import {engine,caseId,fixturePaths,inspectWall,pacingSites} from './index.mjs';
import {measurePath} from './geometry.mjs';
const demo=config.cases.wren;
const run=(p=[],o={})=>engine(caseId,p,o);
const ids=r=>r.loops.map(l=>l.id);

test('baseline: all unique pacing sites, loops are closed time-indexed cell walks',()=>{
  const progress=[],r=engine(caseId,[],{},p=>progress.push(p.done));
  assert.equal(r.tested.length,demo.twinTest.pacingPoints.value);
  assert.equal(r.loops.length,demo.twinTest.loopsFound.value);
  assert.deepEqual(progress,r.tested.map((s,i)=>i+1));
  assert.equal(new Set(r.tested.map(s=>[s.site.u,s.site.v,s.site.layer].join())).size,r.tested.length);
  const [nx,ny]=r.dimensions;
  const wall=inspectWall(caseId);
  for(const [i,l] of r.loops.entries()){
    assert.ok(Math.abs(l.durationTicks*r.tickMs-demo.twinTest.loops[i].ms)<=config.checks.loopToleranceMs);
    assert.equal(l.cells[0],l.cells.at(-1));assert.equal(l.ticks.at(-1),l.durationTicks);
    for(let j=1;j<l.cells.length;j++){
      assert.ok(l.ticks[j]>l.ticks[j-1]);
      assert.ok([1,nx,nx*ny].includes(Math.abs(l.cells[j]-l.cells[j-1])));
      const [a,b]=l.cells.slice(j-1,j+1),speedA=wall.speedsMmPerMs[wall.tissue[a]],speedB=wall.speedsMmPerMs[wall.tissue[b]];
      const spacing=Math.abs(a-b)===nx*ny ? r.layerSpacingMm : 1;
      assert.equal(l.ticks[j]-l.ticks[j-1],Math.round(spacing*(1/speedA+1/speedB)/2/r.tickMs));
    }
    assert.equal(new Set(l.cells).size,l.cells.length-1,'simple closed orbit');
  }
  for(const s of r.tested)assert.deepEqual(s.hits.map(h=>h.loopId),ids(r));
});

test('stored strokes: actual path lengths and distributed treatment points',()=>{
  const a=run(fixturePaths('v1')),b=run(fixturePaths('v2'));
  assert.deepEqual(ids(a),[2]);assert.equal(a.totalLengthMm,demo.plans.v1.length.value);
  assert.equal(a.lines.length,demo.plans.v1.lines.value);assert.deepEqual(ids(b),[]);
  assert.ok(b.tested.every(s=>s.sourceAlive && !s.hits.length));
  assert.equal(b.lines.length,demo.plans.v2.lines.value);assert.equal(b.totalLengthMm,demo.plans.v2.length.value);
  assert.equal(b.pointCount,demo.plans.v2.points.value);
  for(const [i,l] of b.lines.entries()){
    assert.equal(l.lengthMm,demo.plans.v2.lineList[i].length.value);
    assert.equal(l.points.length,demo.plans.v2.lineList[i].points.value);
    for(let j=1;j<l.points.length;j++)assert.ok(Math.hypot(...l.points[j].map((p,k)=>p-l.points[j-1][k]))<=config.plan.maxPointGapMm+1e-12);
  }
  assert.deepEqual(measurePath([[0,0],[4,0],[4,4]],4).points,[[0,0],[4,0],[4,4]]);
  assert.equal(measurePath([[0,0],[4.1,0]],4).points.length,3);
});

test('one open cell conducts; closing the gap cuts only that circuit through every layer',()=>{
  const gap=[[[42,42],[42,44]],[[42,46],[42,47]]],sealed=[[[42,42],[42,47]]];
  assert.deepEqual(ids(run(gap)),[1,2,3]);assert.deepEqual(ids(run(sealed)),[1,3]);
  const a=inspectWall(caseId,gap),b=inspectWall(caseId,sealed),[nx,ny,nz]=b.dimensions;
  for(let z=0;z<nz;z++)for(let y=42;y<=47;y++){
    const i=42+nx*(y+ny*z);
    assert.equal(b.tissue[i],0);assert.equal(a.tissue[i]>0,y===45);
  }
});

test('off-channel geometry preserves times; coordinates, not fixture names, control outcomes',()=>{
  const base=run(),away=run([[[2,2],[8,8]]]);
  assert.deepEqual(away.loops,base.loops);
  const clipped=run([[[45,27],[45,33]]]);assert.deepEqual(ids(clipped),ids(base));
  assert.ok(clipped.loops[0].durationTicks>base.loops[0].durationTicks,'a partial stroke forces a measurable detour');
  // Same lengths and spacing as V2, different locations. Loop 2 survives;
  // the shifted second stroke cuts the isthmus of 1 and access bridge of 3.
  assert.deepEqual(ids(run(fixturePaths('v2').map(p=>p.map(([x,y])=>[x-30,y])))),[2]);
});

test('arrival is a reproducible 3D solve, not a result duplicated for each site',()=>{
  const s=pacingSites()[0],o={siteId:s.id,mapSiteId:s.id},a=run([],o),b=run([],o);
  assert.deepEqual(a,b);const [nx,ny,nz]=a.dimensions,i=s.u+nx*s.v,field=a.map.ticks;
  assert.equal(field.length,nx*ny*nz);assert.equal(field[i],0);
  assert.equal(field[i+1],Math.round(1/(demo.speeds.healthyMuscle.value*a.tickMs)));
  assert.equal(field[i+nx*ny],Math.round(a.layerSpacingMm/(demo.speeds.healthyMuscle.value*a.tickMs)));
  assert.ok(field.includes(-1));assert.notDeepEqual(field,run([],{siteId:1,mapSiteId:1}).map.ticks);
  const split=run([[[12,0],[12,63]]]);for(const p of split.tested){
    assert.equal(p.hits.length,p.site.u>12 ? 3 : 0);assert.equal(p.sourceAlive,p.site.u!==12);
  }
});

test('case/coordinate boundary rejects unsupported inputs',()=>{
  for(const p of ['v2',[[[NaN,0],[1,1]]],[[[1,1],[81,0]]],[[[0,0]]]])assert.throws(()=>run(p),RangeError);
  assert.throws(()=>engine('unknown',[]),RangeError);
  assert.throws(()=>run([],{siteId:26}),RangeError);
  assert.throws(()=>run([],{siteId:1,mapSiteId:2}),RangeError);
});
