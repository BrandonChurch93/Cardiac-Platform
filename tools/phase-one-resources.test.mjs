// CPU only. No rendering, artifact generation, or modification of live product
// inputs. Arithmetic models cannot enroll a receipt. Integration uses originals
// from CARDIAC_CURRENT_RESOURCE_ROOT and the actual product dist/ only.
const {test}=process.env.VITEST_WORKER_ID?await import('vitest'):await import('node:test');
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFileSync,cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,realpathSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {compareCurrentResourceLoads} from './phase-one-check.mjs';
const ids=['low','balanced','high','ultra'],samples=[1,1,2,4];
const cfg=JSON.parse(readFileSync('config/showcase.json'));
function arithmetic(){
  const c=structuredClone(cfg.perf.budgets),small={maxDrawCalls:4,maxTriangles:10000,maxTextureMb:4};
  const group=()=>({default:{calls:1,triangles:2}});
  const ordinary={physicalFrames:364,rows:ids.map(tier=>({tier,publishedPolicyCeiling:c[tier],derivedOrdinaryMinimum:{...small}}))};
  const b4={publishedBalancedPolicyCeiling:c.balanced,explicitPeakBytes:4000000,calls:6,triangles:290008,derivedFromObservedF19Only:{...small}};
  const probe={rows:ids.map((tier,i)=>({tier,samples:samples[i],frames:91,peakBytes:4,cold:group(),warmSignatures:[{n:89,targets:group()},{n:1,targets:group()}]}))};
  const floor={frames:[{targets:group(),framePeak:4},{targets:group(),framePeak:4}]};
  const gallery={frames:[{draws:[3,200000],imageHighWater:10},{draws:[3,200000],imageHighWater:10}]};
  return [c,ordinary,b4,probe,floor,gallery];
}
test('per-tier arithmetic: measured plus derived; 90 warm including last signature; gallery mini and restore are not one frame',()=>{
  compareCurrentResourceLoads(...arithmetic()); // 400k summed gallery triangles exceed balanced but neither presentation does
  for(const [edit,why] of [
    [a=>a[3].rows[0].cold.default.calls=61,/low cold calls/],
    [a=>a[3].rows[1].warmSignatures[1].targets.default.triangles=370001,/balanced warm triangles/],
    [a=>a[3].rows[2].peakBytes=332000001,/high cold logical image bytes/],
    [a=>a[3].rows[3].warmSignatures[1].n=0,null],
    [a=>a[1].rows[0].derivedOrdinaryMinimum.maxTextureMb=105,/low derived/],
    [a=>a[4].frames[1].targets.default.triangles=370001,/wide floor triangles/],
    [a=>a[4].frames[1].framePeak=460000001,/wide floor logical image bytes/],
    [a=>a[5].frames[1].draws[0]=61,/gallery calls/],
    [a=>a[5].frames[1].imageHighWater=460000001,/gallery logical image bytes/],
    [a=>a[4].frames[1].targets.default.calls=49,/wide floor observed headroom/],
    [a=>a[5].frames[1].draws[1]=300000,/gallery observed headroom/],
    [a=>a[2].triangles=370001,/private B4 F19 triangles/],
    [a=>a[2].derivedFromObservedF19Only.maxTextureMb=461,/private B4 F19 derived/],
  ]){const a=arithmetic();edit(a);assert.throws(()=>compareCurrentResourceLoads(...a),why??undefined);}
});

const git=(cwd,...args)=>execFileSync('git',['-C',cwd,...args],{stdio:'pipe',encoding:'utf8'}).trim();
const project=realpathSync('.');
function fixture(rev,fn,isolated=false){
  const scratch=mkdtempSync(join(tmpdir(),'phase1-resources-')),other=join(scratch,'checkout');
  try{
    if(isolated)git(project,'clone','-q','--shared','--no-checkout',project,other);
    else git(project,'worktree','add','-q','--detach','--no-checkout',other,rev);
    git(other,'sparse-checkout','init','--cone');
    git(other,'sparse-checkout','set','tools','src','config','cut','parts','kit','out/kept','references/approved','review');
    git(other,'checkout','-q','--detach',git(project,'rev-parse',rev));
    // On historical commits the new wrapper imports companion modules absent
    // from that tree. Only copy verifier code; never copy product or old receipts over it.
    for(const n of ['phase-one-check.mjs','current-screen-witness.mjs','resource-subjects.mjs','resource-subject-replay.mjs'])
      copyFileSync(join(project,'tools',n),join(other,'tools',n));
    fn(other,scratch);
  }finally{if(!isolated&&existsSync(join(other,'.git')))git(project,'worktree','remove','--force',other);rmSync(scratch,{recursive:true,force:true});}
}
const wrapper="import {guardResourceRow} from './tools/phase-one-check.mjs'; console.log(guardResourceRow(()=>{console.log('LEGACY CALLED');return 'historical replay'}));";
const invoke=(cwd,root,all=false)=>spawnSync(process.execPath,all?['tools/gate.mjs','--phase=1']:['--input-type=module','-e',wrapper],
  {cwd,encoding:'utf8',env:{...process.env,CARDIAC_CURRENT_RESOURCE_ROOT:root}});
test('historical ancestor selects legacy only on unchanged profile/workload', {timeout:30000},()=>{
  fixture('3a82540702d48a56da9f19ab3f376d6b2c341589',(other,scratch)=>{
    const r=invoke(other,scratch);assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/LEGACY CALLED/);
    const p=join(other,'kit/evidence/phase-1-checks.json');writeFileSync(p,'{}');
    const bad=invoke(other,scratch);assert.notEqual(bad.status,0);assert.doesNotMatch(bad.stdout,/LEGACY CALLED/);assert.match(bad.stderr,/Historical resource selector changed/);
  });
});
const source=process.env.CARDIAC_CURRENT_RESOURCE_ROOT;
// These two regressions exercise the historical B4 selector, never the new
// ordinary-only measurement. Keep their source and optional rollback explicit.
const historical='364b46e6f870862b656580039aefafa1609bd68f';
const historicalDist=process.env.CARDIAC_TEST_HISTORICAL_DIST??join(project,'dist');
const files=['ordinary.raw.json','canonical.json','floor.raw.json','floor.projection.json','gallery.raw.json',
  'gallery.raw.json.gallery.png','gallery.raw.json.gallery-dom.png','b4/2-checkpoint.json','b4/try3-source-spec.json','b4/warm-ledger.json'];
// Once the administrative edit is committed the checkout itself supplies it;
// before then the explicit fixture override is for tests only, never the gate.
const register='parts/PARTS.json',adminFile=process.env.CARDIAC_TEST_CLOSED_REGISTER??join(project,register);
const hasAdmin=existsSync(adminFile)&&createHash('sha256').update(readFileSync(adminFile)).digest('hex')==='59efc1f501cc1c99c8bf42b1ec9345748520064c72fa8c2c210163442aec1e51';
test('only the exact reviewed administrative change is admitted, including index and live file; all other parts stay pinned',
  {skip:!source||!hasAdmin,timeout:30000},()=>{
    fixture(historical,(other)=>{
      cpSync(historicalDist,join(other,'dist'),{recursive:true});
      const path=join(other,register),b=readFileSync(adminFile),raw=resolve(source);
      // Detached throwaway clone; no test commit or object is written to the real repo.
      const commit=()=>git(other,'-c','user.name='+git(project,'log','-1','--format=%an'),
        '-c','user.email='+git(project,'log','-1','--format=%ae'),'-c','core.hooksPath=/dev/null','-c','commit.gpgsign=false',
        'commit','--allow-empty','-qm','Isolated register test fixture','-m','Co-authored-by: Perplexity <noreply@perplexity.ai>');
      writeFileSync(path,b);git(other,'add','--',register);
      commit();
      const ok=invoke(other,raw);assert.equal(ok.status,0,ok.stderr);assert.match(ok.stdout,/ordinary cold \+ 90/);
      const fail=reason=>{const r=invoke(other,raw);assert.notEqual(r.status,0);assert.match(r.stderr,reason);};
      for(const mutate of [h=>h.privateBuild.status+='.',h=>h.state='built',h=>h.files.push('src/new-mount.ts')]){
        const doc=JSON.parse(b);mutate(doc.parts.find(p=>p.id==='heart-mesh'));writeFileSync(path,JSON.stringify(doc,null,2)+'\n');
        fail(/Unregistered parts register/);
      }
      git(other,'add','--',register);writeFileSync(path,b);fail(/Unregistered parts register/); // unreleased roster staged only
      git(other,'add','--',register);writeFileSync(join(other,'parts/another-register.json'),'{}');fail(/Visitor workload changed/);
      rmSync(join(other,'parts/another-register.json'));writeFileSync(join(other,'dist/index.html'),'stale');fail(/artifact: current served tree/);
      copyFileSync(join(historicalDist,'index.html'),join(other,'dist/index.html'));
      writeFileSync(path,Buffer.concat([b,Buffer.from('\n')]));git(other,'add','--',register);commit();
      writeFileSync(path,b);git(other,'add','--',register);fail(/Unregistered parts register/); // HEAD alone differs
    },true);
  });
test('real gate row: only authentic mounted subjects; no selector downgrade, stale build, silent mount, cap edit or substitution',
  {skip:!source,timeout:120000},()=>{
    fixture(historical,(other,scratch)=>{
      const raw=join(scratch,'receipts'),empty=join(scratch,'missing');mkdirSync(join(raw,'b4'),{recursive:true});mkdirSync(empty);
      const restore=n=>copyFileSync(join(resolve(source),n),join(raw,n));files.forEach(restore);
      cpSync(historicalDist,join(other,'dist'),{recursive:true});
      const grid='review/working/media/silent-grid.mp4';
      if(existsSync(join(project,grid))){mkdirSync(join(other,dirname(grid)),{recursive:true});copyFileSync(join(project,grid),join(other,grid));}
      const log=join(other,'kit/evidence/phase-1-checks.json'),profile=JSON.parse(readFileSync(log));
      profile.visitorBudgetReceipt='kit/evidence/THIS-IS-NOT-A-CURRENT-SUBJECT.json';profile.activeScreenReceipt='do-not-use-a-legacy-selector';
      writeFileSync(log,JSON.stringify(profile));
      const before=invoke(other,empty,true),after=invoke(other,raw,true);
      assert.equal(before.status,1);assert.equal(after.status,1);assert.match(before.stderr,/HOLD: all-frame visitor limits: ordinaryProbe/);
      assert.match(after.stdout,/^VERIFIED: all-frame visitor limits — ordinary cold \+ 90 moving frames per tier;/m);
      assert.doesNotMatch(after.stdout,/PASS: Phase 1/);assert.doesNotMatch(after.stderr,/HOLD: all-frame visitor limits|THIS-IS-NOT/);
      const otherLines=s=>s.split('\n').filter(l=>/^(VERIFIED|HOLD):/.test(l)&&!l.includes(': all-frame visitor limits'));
      assert.deepEqual(otherLines(after.stdout+after.stderr),otherLines(before.stdout+before.stderr));
      assert.match(after.stderr,/HOLD: screen sweep/);assert.match(after.stderr,/HOLD: passing native close-up/);
      const fails=(msg)=>{const r=invoke(other,raw);assert.notEqual(r.status,0);assert.doesNotMatch(r.stdout,/LEGACY CALLED/);assert.match(r.stderr,msg);};
      for(const [n,msg] of [['canonical.json',/ordinaryProbe/],['floor.projection.json',/wideFloor/],['gallery.raw.json.gallery-dom.png',/gallery/],['b4/warm-ledger.json',/privateB4/]]){
        rmSync(join(raw,n));fails(msg);restore(n);
      }
      copyFileSync(join(raw,'floor.raw.json'),join(raw,'ordinary.raw.json'));fails(/ordinaryProbe.*differs from reviewed bytes/);restore('ordinary.raw.json');
      writeFileSync(join(raw,'gallery.raw.json.gallery.png'),'not the associated raster');fails(/gallery.*differs from reviewed bytes/);restore('gallery.raw.json.gallery.png');
      const p=join(other,'dist/index.html');writeFileSync(p,'stale');fails(/artifact: current served tree/);copyFileSync(join(historicalDist,'index.html'),p);
      const workload='src/core/visitor.ts',w=join(other,workload);
      git(other,'update-index','--assume-unchanged',workload);writeFileSync(w,'// substitute private heart');fails(/Visitor workload changed/);
      writeFileSync(w,execFileSync('git',['-C',other,'show','HEAD:'+workload]));git(other,'update-index','--no-assume-unchanged',workload);
      writeFileSync(join(other,'src/new-mount.ts'),'// not included in old dist');fails(/Visitor workload changed/);rmSync(join(other,'src/new-mount.ts'));
      const config=join(other,'config/showcase.json'),changed=JSON.parse(readFileSync(config));changed.perf.budgets.balanced.maxTriangles++;writeFileSync(config,JSON.stringify(changed));fails(/Visitor workload changed|Published policy changed/);
    });
  });
