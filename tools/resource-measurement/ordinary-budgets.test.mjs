const {test}=process.env.VITEST_WORKER_ID?await import('vitest'):await import('node:test');
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {subject,dist} from './platform.mjs';
import {complete} from './history.mjs';
import {joinFloor,joinGallery} from './resource-subject-replay.mjs';
import {names,registeredFiles,replayOrdinaryBudgets,selectedIdentity,analyze,probeRows,floorRow,galleryRow,verifyDist} from './ordinary-budgets.mjs';
const eq=assert.deepStrictEqual,sha=b=>createHash('sha256').update(b).digest('hex');
const reg=files=>({subject,dist,files}),cap={maxDrawCalls:8,maxTriangles:10000,maxTextureMb:4};
const repo=process.env.CARDIAC_TEST_GIT_REPO??process.cwd(),served=process.env.CARDIAC_TEST_SELECTED_DIST;
const old=process.env.CARDIAC_TEST_085_ORIGINALS;
const selectedRaw=process.env.CARDIAC_TEST_ORDINARY_RAW;
const externalRegistration=process.env.CARDIAC_TEST_LEAD_REGISTRATION;

test('only lead registration selects work; summaries, paths and malformed hashes cannot select a workload',()=>{
  eq([...registeredFiles(reg({}))],[]);
  eq([...registeredFiles(reg({[names[1]]:'a'.repeat(64)}))],[[names[1],'a'.repeat(64)]]);
  assert.throws(()=>registeredFiles(reg({'../floor.raw.json':'a'.repeat(64)})));
  assert.throws(()=>registeredFiles(reg({[names[0]]:true})));
  assert.throws(()=>registeredFiles(reg({['canonical.json']:'a'.repeat(64)})));
  assert.throws(()=>registeredFiles({...reg({}),subject:'0'.repeat(40)}));
  assert.throws(()=>registeredFiles({...reg({}),bookingSha256:'unconfirmed'}));
  assert.throws(()=>registeredFiles({subject,dist,summary:{fits:true}}));
});
test('component peaks can occur on different frames; equality is within observed caps, not headroom',()=>{
  const frames=[{id:7,v:[8,2,100]},{id:8,v:[1,10000,4000000]}],r=analyze('unit','balanced',frames,cap);
  eq(Object.values(r.peaks).map(x=>x.firstFrame),[7,8,8]);eq(r.observedBreaches,[]);eq(r.headroomShortfalls,Object.keys(cap));
  assert(analyze('unit','balanced',frames,r.selectedHeadroom).selectedHeadroomWithinCaps);
  eq(analyze('unit','balanced',frames,{...cap,maxTextureMb:3}).observedBreaches,['logicalImageBytes']);
  assert.throws(()=>analyze('unit','balanced',frames,{...cap,maxDrawCalls:'8'}));
  assert.throws(()=>analyze('unit','balanced',[{id:0,v:[1,-1,1]}],cap));
});
test('probe headroom uses canonical wide projection, not measured image bytes',()=>{
  const r=analyze('unit','low',[{id:0,v:[4,8000,2000000]}],cap,{allFrameMaxCalls:8,maxTriangles:10000,maxTextureMb:104});
  eq(r.peaks.logicalImageBytes.value,2000000);eq(r.selectedHeadroom.maxTextureMb,104);
  eq(r.observedBreaches,[]);eq(r.headroomShortfalls,['maxTextureMb']);
  assert.throws(()=>analyze('unit','low',[{id:0,v:[4,8000,2]}],cap,{allFrameMaxCalls:4,maxTriangles:10000,maxTextureMb:104}));
});
test('floor includes trailing presentations and gallery checks allocation sums and cumulative high-water',()=>{
  const f=(n,calls,triangles,framePeak)=>({n,targets:{default:{calls,triangles}},framePeak});
  const r=floorRow({frames:[f(0,1,1,10),f(1,8,1,12),f(2,1,10000,6000000)]},cap);
  eq(r.presentations,3);eq(r.peaks.logicalImageBytes.firstFrame,2);eq(r.observedBreaches,['logicalImageBytes']);
  const g=(seq,currentImageBytes,imageHighWater)=>({seq,draws:[3,100],allocations:[[1,'2D',currentImageBytes]],currentImageBytes,imageHighWater});
  eq(galleryRow({frames:[g(1,10,10),g(3,8,12)]},cap).presentations,2);
  assert.throws(()=>galleryRow({frames:[g(1,10,10),g(3,8,9)]},cap));
  assert.throws(()=>galleryRow({frames:[{...g(1,10,10),currentImageBytes:9}]},cap));
});
test('wrong immutable subject/dist and wrong served tree fail closed',()=>{
  for(const scope of ['probe','floor','gallery']){
    assert.throws(()=>selectedIdentity(scope,{subject,dist:'wrong',distTreeSha256:'wrong'}));
    assert.throws(()=>selectedIdentity(scope,{subject:'wrong',dist,distTreeSha256:dist}));
  }
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ordinary-budget-unit-'));
  try{const inv=JSON.parse(fs.readFileSync(new URL('./dist-inventory.json',import.meta.url)));assert.throws(()=>verifyDist(tmp,inv),/inventory/);}
  finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
test('selected dist: no registration stays unmeasured; self-declared pass and swapped hash cannot pass',
  {skip:!served&&'supply independently provisioned selected dist'},()=>{
    const raw=fs.mkdtempSync(path.join(os.tmpdir(),'ordinary-budget-unit-'));
    try{
      const artificial=Buffer.from(JSON.stringify({subject,dist,passing:true,complete:true,observedWithinCaps:true}));
      fs.writeFileSync(path.join(raw,names[1]),artificial);
      fs.writeFileSync(path.join(raw,'registration.json'),JSON.stringify(reg({[names[1]]:sha(artificial)})));
      const run=files=>replayOrdinaryBudgets({repo,served,raw,registration:reg(files)});
      const empty=run({});eq(empty.scopes.map(s=>s.state),['INCOMPLETE','INCOMPLETE','INCOMPLETE']);
      eq([empty.complete,empty.fits,empty.observedWithinCaps,empty.selectedHeadroomWithinCaps],[false,false,null,null]);
      eq(run({[names[1]]:sha(artificial)}).scopes[1].state,'INVALID');
      assert.match(run({[names[1]]:'0'.repeat(64)}).scopes[1].reason,/fingerprint mismatch/);
      eq(run({[names[2]]:'0'.repeat(64)}).scopes[2].missingFingerprints,names.slice(3));
    }finally{fs.rmSync(raw,{recursive:true,force:true});}
  });
test('real selected, externally registered scope(s) reconcile; changing an original disables that scope',
  {skip:!(selectedRaw&&served&&externalRegistration)&&'supply selected originals and separate lead registration'},()=>{
    const registration=JSON.parse(fs.readFileSync(externalRegistration));
    const lookup=registeredFiles(registration),groups=[[names[0]],[names[1]],names.slice(2)];
    const expected=groups.map(files=>files.every(n=>lookup.has(n))?'MEASURED':'INCOMPLETE');
    assert(expected.includes('MEASURED'),'at least one whole registered scope required for positive control');
    const replay=raw=>replayOrdinaryBudgets({repo,served,raw,registration});
    const actual=replay(selectedRaw);eq(actual.scopes.map(s=>s.state),expected);
    for(const s of actual.scopes.filter(s=>s.state==='MEASURED')){
      assert(s.metrics.length>0&&s.metrics.every(r=>r.presentations>0));assert.equal(typeof s.observedWithinCaps,'boolean');
    }
    const index=expected.indexOf('MEASURED'),first=groups[index][0];
    const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ordinary-budget-negative-'));
    try{
      for(const name of lookup.keys())fs.copyFileSync(path.join(selectedRaw,name),path.join(tmp,name));
      fs.appendFileSync(path.join(tmp,first),' ');
      const bad=replay(tmp);eq(bad.scopes[index].state,'INVALID');assert.match(bad.scopes[index].reason,/fingerprint mismatch/);
      assert(!bad.fits&&!bad.complete);eq(bad.observedWithinCaps,null);
    }finally{fs.rmSync(tmp,{recursive:true,force:true});}
  });
test('085 originals: only own subject/dist and native wire/PNG joins; no new measurement',
  {skip:!old&&'supply genuine historical 085 fixtures for this separate subject check'},()=>{
    const bytes=n=>fs.readFileSync(path.join(old,n)),j=n=>JSON.parse(bytes(n));
    const historic='2d4a6100673bc9eea2d843571e21b9d093f80c26',hd='dc6e15e1850c8b2696c7b36fdb182a3f6ba15eb1350f0c907619529c9b86d46d';
    const [p,f,g]=names.slice(0,3).map(j),[pt,ft,gt]=names.slice(0,3).map(n=>j(n+'.wire.json').terminal);
    const c=j('canonical.json'),sp=j('floor.projection.json'),png=bytes(names[3]),dom=bytes(names[4]);
    eq([p.subject,f.subject,g.subject,c.subject,sp.subject],Array(5).fill(historic));
    eq([p.distTreeSha256,f.dist,g.dist,c.distTreeSha256,sp.distTreeSha256],Array(5).fill(hd));
    eq([c.rawSha256,sp.rawTraceSHA256,g.gallery.pngSha256,g.gallery.domShotSha256],
      [sha(bytes(names[0])),sha(bytes(names[1])),sha(png),sha(dom)]);
    complete('probe',p,pt);complete('floor',f,ft);complete('gallery',g,gt);
    joinFloor(f,sp);joinGallery(g,png,dom);
    const limits=JSON.parse(execFileSync('git',['--no-replace-objects','-C',repo,'show',historic+':config/showcase.json'])).perf.budgets;
    const rr=[...probeRows({...p,terminal:pt},c,limits),floorRow(f,limits.balanced),galleryRow(g,limits.balanced)];
    eq(rr.map(r=>r.presentations),[91,91,91,91,102,8]);
    eq(rr.map(r=>Object.values(r.peaks).map(x=>x.value)),[[45,150008,22529632],[45,150008,25036568],[47,299510,28542562],
      [51,598514,28542562],[47,161063,40891118],[45,150008,25992838]]);
    for(const [scope,r] of [['probe',p],['floor',f],['gallery',g]])assert.throws(()=>selectedIdentity(scope,r));
    assert.throws(()=>complete('probe',p,{...pt,high:pt.high.slice(1)}));assert.throws(()=>complete('floor',f,ft-1));
    assert.throws(()=>complete('gallery',g,gt-1));assert.throws(()=>joinGallery(g,dom,png));
    if(served){
      // Retrospective test hashes only; never saved or accepted as a product enrollment.
      const registration=reg(Object.fromEntries(names.map(n=>[n,sha(bytes(n))])));
      const result=replayOrdinaryBudgets({repo,served,raw:old,registration});
      eq(result.scopes.map(s=>s.state),['INVALID','INVALID','INVALID']);assert(!result.complete&&!result.fits);
    }
  });
