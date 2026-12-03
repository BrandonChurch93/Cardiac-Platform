const {test}=process.env.VITEST_WORKER_ID?await import('vitest'):await import('node:test');
import assert from 'node:assert/strict';
import {copyFileSync,existsSync,mkdtempSync,readFileSync as read,realpathSync,rmSync,symlinkSync,unlinkSync,writeFileSync as write} from 'node:fs';
import {copyDetachedFixture} from './test-support/detached-fixture.mjs';
import {join,resolve} from 'node:path';import {tmpdir} from 'node:os';import {spawnSync} from 'node:child_process';
import {replayCurrentGuide,currentScreenComponents} from './current-screen-witness.mjs';
const product=realpathSync('.'),native=process.env.CARDIAC_CURRENT_SCREEN_ROOT,guide=process.env.CARDIAC_CURRENT_GUIDE_ROOT;
const privateOnly={skip:!(native&&guide),timeout:60_000};
const raw=p=>join(p,'native/audit.json'),trace=p=>join(p,'storage-and-traffic.json');
const plate=(p,num)=>join(p,'native',num===1?'phone-guided-chart.png':'phone-guided-before-after.png');
function change(file,fn){const x=JSON.parse(read(file));fn(x);write(file,JSON.stringify(x));}
function scratch(fn){const d=mkdtempSync(join(tmpdir(),'current-guide-fixture-'));try{return fn(d);}finally{rmSync(d,{recursive:true,force:true});}}
function checkNativeHeldAggregate(r){assert.deepEqual([r.native.folders.standard.native,r.native.folders.fold.native,r.aggregate],[184,2,'HOLD']);for(const x of ['four independent guarded local handoffs','touch/keyboard/contour','focus','gallery/fallback'])assert(r.unresolved.includes(x));}

test('guide is opt-in: absence of its private directory cannot issue a verified guide',()=>scratch(p=>{
 assert.throws(()=>replayCurrentGuide(product,join(p,'missing')),/ENOENT/);
}));
test('no originals: invented manifest and passed flag are not a guide',()=>scratch(p=>{
 write(join(p,'verified.json'),'{"passed":true,"activeMs":90000}');
 assert.throws(()=>replayCurrentGuide(product,p),/ENOENT|Wrong guide product distribution|Guide product inputs changed|Not the integrated guide lineage/);
}));
test('current real guide and current 184+2 remain two independent scoped results',privateOnly,()=>{
 const r=currentScreenComponents(product,native,guide);checkNativeHeldAggregate(r);assert.equal(r.guide.status,'VERIFIED');
 assert.deepEqual([r.guide.routes,r.guide.captions,r.guide.workers],[12,4,2]);assert.equal(r.guide.activeMs,90110.09999999404);assert.equal(r.guide.pictures.length,2);
 assert(!r.unresolved.includes('timed guide'));
});
const scenarios=[
 ['absent guide root',p=>rmSync(p,{recursive:true}),/ENOENT/],
 ['missing original audit',p=>unlinkSync(raw(p)),/ENOENT/],
 ['missing required before-after original',p=>unlinkSync(plate(p,2)),/ENOENT/],
 ['swapped native images',p=>copyFileSync(plate(p,2),plate(p,1)),/Guide native PNG bytes/],
 ['substituted bitmap bytes despite intact report',p=>write(plate(p,2),Buffer.from('damaged private copy')),/Guide native PNG bytes/],
 ['native file redirected to genuine original outside root',p=>{unlinkSync(plate(p,1));symlinkSync(plate(resolve(guide),1),plate(p,1));},/Redirected guide evidence/],
 ['unreviewed raw with otherwise valid guide',p=>change(raw(p),r=>{r.extraClaim='green';}),/Unreviewed guide raw/],
 ['wrong source checkout',p=>change(raw(p),r=>{r.rev='3a82540702d48a56da9f19ab3f376d6b2c341589';}),/Guide checkout mismatch/],
 ['wrong worker identity',p=>change(raw(p),r=>{r.workers[1]='/assets/fake.js';}),/Guide worker identities/],
 ['wrong actual worker result even with matching comparison',p=>change(raw(p),r=>{r.obs.results['PL-3'].counts['Loops found']='2';r.obs.results['PL-4'].counts['Loops found']='2';}),/Guide after worker result/],
 ['clock shortened consistently and still marked passed',p=>change(raw(p),r=>{r.activeMs=60000;r.elapsedMs=r.activeMs+r.takeover.pausedMs;r.obs.ended=r.obs.started+r.elapsedMs;}),/Guide timing outside measured contract/],
 ['restored plan/canvas absent yet report flags green',p=>change(raw(p),r=>{r.restore={returned:'IN-2',plan:'v2',sameCanvas:false};}),/Guide did not restore/],
 ['same screen code but alternate case URL',p=>change(raw(p),r=>{r.obs.routes[0].path=r.obs.routes[0].path.replace('c-0417','c-0301');}),/Guide case\/route sequence mismatch/],
 ['observer omitted',p=>unlinkSync(trace(p)),/ENOENT/],
 ['observer source tampered',p=>write(join(p,'guide-storage-observer.mjs'),'not the observer'),/Guide observer source drift/],
 ['unreviewed trace with otherwise valid observations',p=>change(trace(p),s=>{s.comment='plausible';}),/Unreviewed guide observer raw/],
 ['attempted network write',p=>change(trace(p),s=>{s.requests[0].method='POST';}),/Unexpected guide request/],
 ['browser never returned to original directory',p=>change(trace(p),s=>{s.routes.splice(-2,1);}),/Guide browser route\/return mismatch/]
];
for(const [name,mutate,why] of scenarios)test('withhold only the guide: '+name,privateOnly,()=>scratch(p=>{
 const copy=copyDetachedFixture(guide,join(p,'copy'));mutate(copy);
 const r=currentScreenComponents(product,native,copy);checkNativeHeldAggregate(r);
 assert.equal(r.guide.status,'HOLD');assert.match(r.guide.reason,why);assert(r.unresolved.includes('timed guide'));
}));
test('actual aggregate prints isolated guide status with or without originals; neither unblocks the screen line',privateOnly,()=>scratch(p=>{
 const program="import {checkPhaseOne} from './tools/phase-one-check.mjs'; if(checkPhaseOne())process.exitCode=19;";
 for(const [g,ok] of [[resolve(guide),true],[join(p,'absent'),false]]){
   // This is the guide-only matrix; a parent shell may have valid manual roots
   // for its independent integration test. Isolate both manual location mechanisms.
   const env={...process.env,CARDIAC_CURRENT_SCREEN_ROOT:resolve(native),CARDIAC_CURRENT_GUIDE_ROOT:g,
     CARDIAC_CURRENT_MANUAL_ROOT:join(p,'no-manual-parent'),CARDIAC_MANUAL_FOUR:JSON.stringify([0,1,2,3].map(i=>join(p,'absent-manual-'+i)))};
   const run=spawnSync(process.execPath,['--input-type=module','-e',program],{cwd:product,env,encoding:'utf8',timeout:45000});
   assert.equal(run.status,0,run.stderr);assert.match(run.stdout,/NATIVE COVERAGE VERIFIED .*184 standard \+ 2 FI-4/);
   assert.match(run.stdout,ok?/TIMED GUIDE VERIFIED .*90\.1101 active seconds/:/TIMED GUIDE HOLD /);
   assert.match(run.stdout,/^MANUAL HANDOFFS HOLD /m);
   assert.match(run.stderr,/HOLD: screen sweep: Current protected journeys not verified:/);assert.match(run.stderr,/four independent guarded local handoffs/);
   const headline=run.stderr.split('\n').find(x=>x.startsWith('HOLD: screen sweep:'));assert.equal(headline.includes('timed guide'),!ok);
   assert.doesNotMatch(run.stdout,/VERIFIED: screen sweep|PASS: Phase 1/);
   const cli=spawnSync(process.execPath,['tools/current-screen-witness.mjs','--components',product,resolve(native),g],{cwd:product,env,encoding:'utf8'});
   assert.equal(cli.status,ok?0:1,cli.stderr);const report=JSON.parse(cli.stdout);checkNativeHeldAggregate(report);assert.equal(report.guide.status,ok?'VERIFIED':'HOLD');
 }
}));

const manualAvailable=process.env.CARDIAC_MANUAL_FOUR!==undefined||process.env.CARDIAC_CURRENT_MANUAL_ROOT!==undefined
  ||existsSync(join(product,'out/work/ordinary-current-manual'));
test('real guide and four real handoffs clear only those two clauses of the held screen row',
 {skip:!(native&&guide&&manualAvailable),timeout:60_000},()=>scratch(p=>{
 const env={...process.env,CARDIAC_CURRENT_SCREEN_ROOT:resolve(native),CARDIAC_CURRENT_GUIDE_ROOT:resolve(guide),CARDIAC_CURRENT_GALLERY_ROOT:join(p,'no-gallery'),CARDIAC_CURRENT_OUTLINE_ROOT:join(p,'no-outline')};
 const r=spawnSync(process.execPath,['tools/gate.mjs','--phase=1'],{cwd:product,env,encoding:'utf8',timeout:45000});
 assert.equal(r.status,1,r.stdout+'\n'+r.stderr);
 assert.match(r.stdout,/^NATIVE COVERAGE VERIFIED .*184 standard \+ 2 FI-4/m);
 assert.match(r.stdout,/^TIMED GUIDE VERIFIED .*90\.1101 active seconds/m);
 assert.match(r.stdout,/^MANUAL HANDOFFS VERIFIED .*four independent browser sittings/m);
 assert.match(r.stdout,/^GALLERY JOURNEYS HOLD /m);
 assert.match(r.stdout,/other protected journeys and broad operator coverage HOLD/);
 assert.deepEqual(r.stderr.split('\n').filter(l=>l.startsWith('HOLD: screen sweep:')),[
   'HOLD: screen sweep: Current protected journeys not verified: protected touch/keyboard/contour, chart, sticky-header, first-entry, fit and dialog returns; outline focus and gallery/fallback journeys']);
 assert.match(r.stderr,/^HOLD: passing native close-up on the current surface:/m);
 assert.doesNotMatch(r.stdout,/VERIFIED: screen sweep|PASS: Phase 1/);
}));
