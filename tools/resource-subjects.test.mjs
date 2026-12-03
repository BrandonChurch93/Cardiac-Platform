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
import {mkdtempSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pins,ordinaryFacts,policyRows,floorFacts,privateB4,validate} from './resource-subjects.mjs';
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
  code:encodeProbeCode([1,1,1,1]),rows:ids.map(tier=>({tier,...ledger({f1:draw(1,149500),f2:draw(1,2),default:draw(1,2)},90)}))});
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
    x=>{x.rows[1].tier='low';},x=>{x.atlasPreflight.sha256=pins.b4Carrier;},x=>{x.code+='0';}])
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
  assert.equal(pins.ordinaryRaw,null);assert.equal(pins.floorRaw,null);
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
    writeFileSync(join(d,'ordinary-raw.json'),JSON.stringify(p));writeFileSync(join(d,'wide-floor-raw.json'),JSON.stringify(floor()));
    r=run();assert.equal(r.status,'HOLD');assert.match(r.ordinaryProbe.reason,/no independently reviewed/);assert.match(r.wideFloor.reason,/no independently reviewed/);
  }finally{rmSync(d,{recursive:true,force:true});}
});
