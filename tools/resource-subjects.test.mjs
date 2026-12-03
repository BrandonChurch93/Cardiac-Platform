// node --test tools/resource-subjects.test.mjs. Fixtures are in-memory unit
// test inputs, NOT captures, not eligible for enrollment. Optional env enables
// independent integration against the actual private B4 & clean ordinary dist.
// Register with the runner that owns this process. Starting a detached node:test
// suite inside a Vitest worker prints TAP but leaves `npm test` with zero cases.
const {test}=process.env.VITEST_WORKER_ID
  ? await import('vitest')
  : await import('node:test');
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFileSync,cpSync,mkdtempSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pins,ordinaryFacts,policyRows,floorFacts,privateB4,validate} from './resource-subjects.mjs';
import {joinFloor,joinGallery} from './resource-subject-replay.mjs';
import {encodeProbeCode} from '../src/probe/code.js';
const cfg=JSON.parse(execFileSync('git',['show',pins.publicCommit+':config/showcase.json']));
const historical=JSON.parse(readFileSync('src/scenes/visitor-budget/receipt-3a825407.json'));
const cap=cfg.perf.budgets.balanced,ids=['low','balanced','high','ultra'];
const subject=()=>({subject:pins.publicCommit,distTreeSha256:pins.publicDist});
const draw=(calls,triangles)=>({calls,triangles});
const peak=()=>({issues:[],peakBytes:4,peakList:[[1,4]],resources:[{id:1,bytes:4}]});
function ledger(targets,n){return {...peak(),frames:1+n,cold:structuredClone(targets),warmSignatures:[{n,targets:structuredClone(targets)}]};}
const probe=()=>({...subject(),route:'/probe/',passing:true,ledgerRevision:'native-level-query-v1',
  atlasPreflight:{sha256:pins.atlas},inputPreflight:{glbSha256:pins.atlas,packed:{packedSha256:pins.packed}},
  framesRequested:90,viewport:{width:832,height:840},deviceScaleFactor:2,errors:[],external:[],label:'Check complete',
  code:encodeProbeCode([1,1,1,1]),rows:ids.map((tier,i)=>({tier,samples:[1,1,2,4][i],...ledger({f1:draw(1,149500),f2:draw(1,2),default:draw(1,2)},90)}))});
const states=[['launch','FI-4','',1920,1080,true],['sibling','FI-3','',1920,1080,false],
  ['site','','S-4',1920,1080,false],['belowWidth','FI-4','',1439,1080,false],
  ['belowHeight','FI-4','',1920,1079,false],['return','FI-4','',1920,1080,true]];
function floor(){return {...subject(),tier:'balanced',samples:1,schema:'ordinary-wide-floor/native-v1',carrierSHA:pins.atlas,
  floorSourceSHA:pins.floorSource,errors:[],external:[],states:states.map(([stage,screen,section,w,h,on])=>{
    const targets={f1:draw(1,on?149502:149500),f2:draw(1,2),default:draw(1,2)};
    if(on){targets.f1.calls=2;targets.mirror=draw(1,11053);}
    return {stage,screen,section,viewportCss:[w,h],backingPx:[700,400],width:700,height:400,
      contextId:'unit-test-context',mirrorFbo:on?'mirror':null,...ledger(targets,1)};
  })};}
const mut=(factory,edit)=>{const x=factory();edit(x);return x;};
test('ordinary facts: separate route, four complete tiers and checksum',()=>{ordinaryFacts(probe());
  for(const edit of [x=>{x.rows.pop();},x=>{x.rows[3].frames=90;},x=>{x.rows[0].warmSignatures[0].n=89;},
    x=>{x.rows[1].tier='low';},x=>{x.rows[3].samples=1;},x=>{x.atlasPreflight.sha256=pins.b4Carrier;},x=>{x.code+='0';}])
    assert.throws(()=>ordinaryFacts(mut(probe,edit)));
});
test('both old-to-current field swaps and old native subject reject',()=>{
  assert.notEqual(historical.distTreeSha256,pins.publicDist);
  for(const edit of [x=>{x.distTreeSha256=historical.distTreeSha256;},x=>{x.subject=historical.subject;},
    x=>{x.subject=historical.subject;x.distTreeSha256=historical.distTreeSha256;}])
    assert.throws(()=>ordinaryFacts(mut(probe,edit)),/wrong (public dist|ordinary source)/);
});
test('private B4 cannot substitute for ordinary moving 90×4, even with public stamps',()=>{
  const b4={...subject(),route:'/probe/',tier:'balanced',frame:19,carrierSHA:pins.b4Carrier,frames:2};
  assert.throws(()=>ordinaryFacts(b4));
  assert.throws(()=>ordinaryFacts(mut(probe,x=>{x.rows=[{...x.rows[1],frames:2}];})));
});
test('ordinary historical minima and newer policy ceiling are not interchangeable',()=>{
  const r=policyRows(historical.results,cfg).find(x=>x.tier==='balanced');
  assert.deepEqual(r.derivedOrdinaryMinimum,{maxDrawCalls:60,maxTriangles:190000,maxTextureMb:200});
  assert.deepEqual(r.publishedPolicyCeiling,{maxDrawCalls:60,maxTriangles:370000,maxTextureMb:460});
  for(const key of ['maxDrawCalls','maxTriangles','maxTextureMb']){
    const c=structuredClone(cfg);c.perf.budgets.balanced[key]=r.derivedOrdinaryMinimum[key]-1;
    assert.throws(()=>policyRows(historical.results,c),/exceeds published/);
  }
  const altered=structuredClone(historical.results);altered[1].suggested.maxTriangles=370000;
  assert.throws(()=>policyRows(altered,cfg),/disagrees with canonical/);
});
test('accepts distinct enabled mirror and disabled controls at fact layer only',()=>{
  const v=floorFacts(floor(),cap);assert.equal(v.observed.length,6);assert.deepEqual(v.observed[0].warm,[draw(5,160559)]);
  assert.deepEqual(v.observed[1].warm,[draw(3,149504)]);
});
test('rejects ordinary counts presented as wide mirror, aggregate-only, or ordinary raw itself',()=>{
  assert.throws(()=>floorFacts(probe(),cap));
  for(const edit of [x=>{x.states[0].cold=x.states[1].cold;},x=>{x.states[0].warmSignatures=x.states[1].warmSignatures;},
    x=>{x.states[0].cold={default:draw(5,160559)};},x=>{x.states[0].mirrorFbo='default';},
    x=>{x.states[1].cold.mirror=draw(1,11053);},x=>{x.states[5].contextId='another';},
    x=>{x.states[0].cold.mirror=draw(1,11052);},x=>{x.states.pop();},
    x=>{x.states[0].viewportCss=[1439,1080];},x=>{x.states[0].peakList.push([1,4]);}])
    assert.throws(()=>floorFacts(mut(floor,edit),cap));
});
test('ordinary Rhythm control is the real S-4 site scene, not an app screen or an arbitrary section',()=>{
  const rhythm=cfg.site.sections.find(s=>s.code==='S-4');
  assert(rhythm);assert.equal(rhythm.heartState,'wave');assert.equal(rhythm.opensOn??'','');
  const product=execFileSync('git',['show',pins.publicCommit+':src/app/entry.tsx'],{encoding:'utf8'});
  assert.match(product,/screen:route\.kind==='site'&&active\.opensOn\?active\.opensOn:''/);
  assert.match(product,/state:active\.heartState,section:active\.code/);
  assert.equal(floorFacts(floor(),cap).observed[2].stage,'site');
  for(const [screen,section] of [['FI-4','S-4'],['FI-4','section'],['','section'],['','S-6'],['PL-2','S-6'],['','']]){
    assert.throws(()=>floorFacts(mut(floor,x=>Object.assign(x.states[2],{screen,section})),cap));
  }
});
test('wide branch rejects observed costs above policy; is not a timing score',()=>{
  assert.throws(()=>floorFacts(floor(),{...cap,maxTriangles:160558}),/published policy/);
  assert.throws(()=>floorFacts(floor(),{...cap,maxTextureMb:0}));
});
test('historical, absent and unreviewed inputs can never make a positive current CLI result',()=>{
  for(const pin of [pins.ordinaryRaw,pins.ordinaryCanonical,pins.floorRaw])assert.match(pin,/^[0-9a-f]{64}$/);
  const d=mkdtempSync(join(tmpdir(),'receipt-test-'));try{
    const dist=join(d,'dist');mkdirSync(dist);writeFileSync(join(dist,'index.html'),'NOT a real capture');
    let r=validate(dist,d);assert.equal(r.status,'HOLD');assert.equal(r.artifact.status,'HOLD');
    assert.equal(r.wideFloor.status,'HOLD');assert.equal(r.ordinaryProbe.status,'HOLD');assert.equal(r.privateB4.status,'HOLD');
    const cli=spawnSync(process.execPath,['tools/resource-subjects.mjs',dist,d],{encoding:'utf8'});assert.equal(cli.status,1);
    assert.equal(JSON.parse(cli.stdout).phaseOneGate,'NOT RUN; never certified here');
    mkdirSync(join(d,'b4'));writeFileSync(join(d,'b4/try3-source-spec.json'),'{}');
    assert.throws(()=>privateB4(join(d,'b4')),/digest/);
  }finally{rmSync(d,{recursive:true,force:true});}
});
test('actual private B4 is positive ONLY for balanced F19', {skip:!process.env.PRIVATE_B4_DIR},()=>{
  const b4=privateB4(process.env.PRIVATE_B4_DIR);assert.deepEqual([b4.calls,b4.triangles,b4.explicitPeakBytes],[6,290008,229920184]);
  assert.throws(()=>ordinaryFacts(JSON.parse(readFileSync(join(process.env.PRIVATE_B4_DIR,'2-checkpoint.json')))));
  assert.throws(()=>floorFacts(JSON.parse(readFileSync(join(process.env.PRIVATE_B4_DIR,'warm-ledger.json'))),cap));
});
test('actual dist + missing ordinary and wide raw stays HOLD; a manufactured matching envelope does not enroll itself',
  {skip:!process.env.CLEAN_66EE_DIST},()=>{
  const d=mkdtempSync(join(tmpdir(),'no-current-observations-'));try{
    const run=()=>validate(process.env.CLEAN_66EE_DIST,d);let r=run();assert.equal(r.artifact.status,'verified');assert.equal(r.status,'HOLD');
    assert.match(r.ordinaryProbe.reason,/ENOENT/);assert.match(r.wideFloor.reason,/ENOENT/);
    const p=probe(); // A synthetic stub with the observed HTML hash is STILL not an authorized raw.
    p.probeHtmlSha256=createHash('sha256').update(readFileSync(join(process.env.CLEAN_66EE_DIST,'probe/index.html'))).digest('hex');
    writeFileSync(join(d,'ordinary.raw.json'),JSON.stringify(p));writeFileSync(join(d,'floor.raw.json'),JSON.stringify(floor()));
    r=run();assert.equal(r.status,'HOLD');assert.match(r.ordinaryProbe.reason,/differs from reviewed bytes/);assert.match(r.wideFloor.reason,/differs from reviewed bytes/);
  }finally{rmSync(d,{recursive:true,force:true});}
});

// Originals are supplied explicitly, never fetched or generated by the tests.
const originals=process.env.PRIVATE_ORDINARY_RECEIPTS,dist=process.env.CLEAN_66EE_DIST,b4=process.env.PRIVATE_B4_DIR;
const floorFiles=['floor.raw.json','floor.projection.json'];
const galleryFiles=['gallery.raw.json','gallery.raw.json.gallery.png','gallery.raw.json.gallery-dom.png'];
const read=n=>readFileSync(join(originals,n)),parse=n=>JSON.parse(read(n));
test('reviewed floor pair: semantic join rejects wrong frame selection, peak, native submission or allocations',
  {skip:!originals},()=>{
    const raw=parse(floorFiles[0]),p=parse(floorFiles[1]);joinFloor(raw,p);
    for(const edit of [v=>v.selection[0].rawWarm.reverse(),v=>v.selection[4].rawPeak--,
      v=>v.states[3].peakBytes=v.selection[3].frameEndImageBytes,v=>v.selection[1].launchMirrorLifetime.indexBytesStillAllocated=0]){
      const bad=structuredClone(p);edit(bad);assert.throws(()=>joinFloor(raw,bad));
    }
    for(const edit of [v=>v.frames[0].submissions.pop(),v=>v.frames.at(-1).operations.push(['delete',1,'2D',999]),
      v=>v.frames[0].bufferOps[0][2]++,v=>v.frames[0].mirror[0].indexBuffer='not-the-index',
      v=>v.routeSteps[5].end=90,v=>v.subject='another-source']){
      const bad=structuredClone(raw);edit(bad);assert.throws(()=>joinFloor(bad,p));
    }
  });
test('reviewed gallery: decode both raster subjects and independently locate encode, restore and replacement targets',
  {skip:!originals},()=>{
    const [raw,png,dom]=galleryFiles.map(read),r=JSON.parse(raw);
    const g=joinGallery(r,png,dom);
    assert.deepEqual([g.pre,g.mini,g.post,g.sourceWarm,g.paintedWarm],[[333,327],[192,192],[333,327],7729,1252]);
    for(const edit of [v=>v.encodes[0].seq++,v=>v.frames.find(f=>f.seq===6).rgbaFNV32++,
      v=>v.frames.find(f=>f.seq===4).allocations.pop(),v=>v.gallery.cardBounds.x=-800,
      v=>v.gallery.warmRasterPixels++,v=>v.gallery.paintedCardWarmPixels++,v=>v.gallery.uniqueUrls++,
      v=>v.reducedMotion='ordinary']){
      const bad=structuredClone(r);edit(bad);assert.throws(()=>joinGallery(bad,png,dom));
    }
    assert.throws(()=>joinGallery(r,dom,png));
  });
test('CLI admits genuine floor/gallery independently, rejects absence, byte tamper, probe swaps and stale dist; private B4 unaffected',
  {skip:!(originals&&dist&&b4)},()=>{
    const d=mkdtempSync(join(tmpdir(),'enrollment-'));
    try{
      mkdirSync(join(d,'b4'));for(const n of ['warm-ledger.json','2-checkpoint.json','try3-source-spec.json'])
        copyFileSync(join(b4,n),join(d,'b4',n));
      const restore=n=>copyFileSync(join(originals,n),join(d,n));
      for(const n of [...floorFiles,...galleryFiles])restore(n);
      function expect(f,g,tree=dist){
        const r=validate(tree,d);assert.equal(r.status,'HOLD');assert.equal(r.phaseOneGate,'NOT RUN; never certified here');
        assert.deepEqual([r.ordinaryProbe.status,r.privateB4.status,r.wideFloor.status,r.gallery.status],
          ['HOLD','verified',f,g]);return r;
      }
      const yes='verified',no='HOLD',good=expect(yes,yes);
      assert.equal(good.artifact.status,yes);assert.match(good.ordinaryProbe.reason,/ENOENT/);
      assert.deepEqual(good.wideFloor.evidence.observed.map(v=>v.peakBytes),[40891118,40891118,37305286,33534546,40873239,40891118]);
      assert.deepEqual(good.wideFloor.evidence.observed.map(v=>v.firstDrawKind),['context cold',...Array(5).fill('first use in this route/viewport')]);
      assert.deepEqual(good.wideFloor.evidence.ceilingPolicy,cap);
      assert.equal(good.gallery.evidence.combinedTriangles,299008);
      const cli=spawnSync(process.execPath,['tools/resource-subjects.mjs',dist,d],{encoding:'utf8'});
      assert.equal(cli.status,1);assert.deepEqual(JSON.parse(cli.stdout),good);
      for(const n of [...floorFiles,...galleryFiles]){
        const statuses=floorFiles.includes(n)?[no,yes]:[yes,no];
        rmSync(join(d,n));expect(...statuses);
        // Even a semantically inert suffix changes the exact enrolled bytes.
        writeFileSync(join(d,n),Buffer.concat([read(n),Buffer.from('\n')]));expect(...statuses);restore(n);
      }
      copyFileSync(join(d,floorFiles[0]),join(d,'ordinary.raw.json'));
      writeFileSync(join(d,floorFiles[0]),JSON.stringify(probe()));expect(no,yes);
      restore(floorFiles[0]);expect(yes,yes);
      copyFileSync(join(d,floorFiles[0]),join(d,'gallery.raw.json'));expect(yes,no);restore('gallery.raw.json');
      copyFileSync(join(d,galleryFiles[2]),join(d,galleryFiles[1]));expect(yes,no);restore(galleryFiles[1]);
      // Real complete served tree with just one file changed; no product edits.
      const stale=join(d,'stale-dist');cpSync(dist,stale,{recursive:true});writeFileSync(join(stale,'index.html'),'stale');
      assert.equal(expect(no,no,stale).artifact.status,no);
    }finally{rmSync(d,{recursive:true,force:true});}
  });

const probeDir=process.env.PRIVATE_FOUR_TIER_RECEIPTS;
test('four-tier enrollment requires both original bytes and exact canonical replay; neither gallery nor old subjects substitute',
  {skip:!(probeDir&&dist&&originals&&b4),timeout:30000},()=>{
    const d=mkdtempSync(join(tmpdir(),'four-tier-binding-'));
    try{
      const raw='ordinary.raw.json',canonical='canonical.json';
      const load=n=>readFileSync(join(probeDir,n)),put=(n,b)=>writeFileSync(join(d,n),b);
      for(const n of [raw,canonical])put(n,load(n));
      for(const n of [...floorFiles,...galleryFiles])copyFileSync(join(originals,n),join(d,n));
      mkdirSync(join(d,'b4'));for(const n of ['warm-ledger.json','2-checkpoint.json','try3-source-spec.json'])
        copyFileSync(join(b4,n),join(d,'b4',n));
      const run=()=>validate(dist,d);
      const good=run(),g=good.ordinaryProbe;
      assert.equal(good.status,'SUBJECT RECEIPTS VERIFIED');assert.equal(good.phaseOneGate,'NOT RUN; never certified here');
      assert.equal(g.status,'verified');assert.deepEqual([g.evidence.rawSha256,g.evidence.canonicalSha256],[pins.ordinaryRaw,pins.ordinaryCanonical]);
      assert.deepEqual([g.evidence.physicalFrames,g.evidence.samplesPerTier],[364,[1,1,2,4]]);
      const balanced=g.evidence.rows[1];assert.deepEqual(balanced.derivedOrdinaryMinimum,{maxDrawCalls:60,maxTriangles:190000,maxTextureMb:200});
      assert.deepEqual(balanced.publishedPolicyCeiling,cap);
      rmSync(join(d,galleryFiles[0]));const noGallery=run();assert.equal(noGallery.ordinaryProbe.status,'verified');assert.equal(noGallery.status,'HOLD');
      copyFileSync(join(originals,galleryFiles[0]),join(d,galleryFiles[0]));
      const held=()=>{const r=run();assert.deepEqual([r.ordinaryProbe.status,r.gallery.status,r.wideFloor.status,r.privateB4.status,r.status],
        ['HOLD','verified','verified','verified','HOLD']);};
      for(const n of [raw,canonical]){
        rmSync(join(d,n));held();put(n,Buffer.concat([load(n),Buffer.from('\n')]));held();
        const old=JSON.parse(load(n));old.subject=historical.subject;old.distTreeSha256=historical.distTreeSha256;
        put(n,JSON.stringify(old));held();put(n,load(n));
      }
      put(raw,read(galleryFiles[0]));held();put(raw,load(raw));
      put(canonical,JSON.stringify(historical));held();
    }finally{rmSync(d,{recursive:true,force:true});}
  });
