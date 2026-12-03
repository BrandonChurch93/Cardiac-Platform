const {test}=process.env.VITEST_WORKER_ID?await import('vitest'):await import('node:test');
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,mkdirSync,symlinkSync,copyFileSync,writeFileSync as write,readFileSync as read} from 'node:fs';
import {join,resolve} from 'node:path';import {tmpdir} from 'node:os';
import {replayCurrentManualSync} from './current-screen-witness.mjs';
const product=resolve(process.env.CARDIAC_MANUAL_PRODUCT??'.');
const env={...process.env};delete env.NODE_TEST_CONTEXT;
const roots=env.CARDIAC_MANUAL_FOUR?JSON.parse(env.CARDIAC_MANUAL_FOUR).map(p=>resolve(product,p)):undefined;
const privateOnly={skip:!roots,timeout:65000};
function scratch(fn){const p=mkdtempSync(join(tmpdir(),'cpu-manual-gate-'));try{return fn(p);}finally{rmSync(p,{recursive:true,force:true});}}
function scopedEnv(v,fn){const saved=process.env.CARDIAC_MANUAL_FOUR;try{if(v===undefined)delete process.env.CARDIAC_MANUAL_FOUR;else process.env.CARDIAC_MANUAL_FOUR=v;return fn();}finally{if(saved===undefined)delete process.env.CARDIAC_MANUAL_FOUR;else process.env.CARDIAC_MANUAL_FOUR=saved;}}
const run=(cwd,vars)=>spawnSync(process.execPath,['tools/gate.mjs','--phase=1'],{cwd,env:vars,encoding:'utf8',timeout:45000,maxBuffer:2<<20});
test('phase-one CLI rejects a Promise resolving to false instead of treating its object as a pass',()=>scratch(p=>{
 mkdirSync(join(p,'tools'));copyFileSync(join(product,'tools/gate.mjs'),join(p,'tools/gate.mjs'));write(join(p,'tools/phase-one-check.mjs'),'export async function checkPhaseOne(){return false;}');
 const r=run(p,env);assert.equal(r.status,1);assert.match(r.stderr,/must finish synchronously/);
}));
test('empty default fixed layout cannot discover another sitting elsewhere; malformed override cannot fall back',()=>scratch(p=>{
 scopedEnv(undefined,()=>{assert.throws(()=>replayCurrentManualSync(p),/ENOENT/);});
 scopedEnv('[]',()=>assert.throws(()=>replayCurrentManualSync(p),/Four manual/));
 scopedEnv('invalid',()=>assert.throws(()=>replayCurrentManualSync(p),SyntaxError));
}));
test('executable gate accepts neither redirected nor modified manual reader source',()=>scratch(p=>{
 const four=Array.from({length:4},(_,i)=>join(p,'dir'+i));four.forEach(v=>mkdirSync(v));
 mkdirSync(join(p,'tools'));const file=join(p,'tools/current-manual-witness.mjs');
 scopedEnv(JSON.stringify(four),()=>{
   write(file,'export default false');assert.throws(()=>replayCurrentManualSync(p),/source drift/);
   rmSync(file);symlinkSync(join(product,'tools/current-manual-witness.mjs'),file);assert.throws(()=>replayCurrentManualSync(p),/Redirected manual replay source/);
 });
}));
test('fixed private default subdirectories replay without an explicit four-root override',privateOnly,()=>scratch(p=>{
 const base=join(p,'out/work/ordinary-current-manual');mkdirSync(base,{recursive:true});mkdirSync(join(p,'tools'));copyFileSync(join(product,'tools/current-manual-witness.mjs'),join(p,'tools/current-manual-witness.mjs'));copyFileSync(join(product,'tools/static-fingerprint.mjs'),join(p,'tools/static-fingerprint.mjs'));
 // Leave the fixed default unpopulated first; a stale alternate name cannot be picked.
 scopedEnv(undefined,()=>{const saved=process.env.CARDIAC_CURRENT_MANUAL_ROOT;try{delete process.env.CARDIAC_CURRENT_MANUAL_ROOT;
   assert.throws(()=>replayCurrentManualSync(p),/ENOENT/);
   for(const r of roots){const j=JSON.parse(read(join(r,'evidence/receipt.json')));symlinkSync(r,join(base,j.viewport[0]+'-'+(j.reducedMotion==='reduce'?'reduce':'full')));}
   // The default has found exactly four inputs; this non-product fixture still cannot pass.
   assert.throws(()=>replayCurrentManualSync(p),/Manual CPU replay rejected/);
   // The identical canonical private layout can be relocated without renaming per-cell packets.
   process.env.CARDIAC_CURRENT_MANUAL_ROOT=base;assert.equal(replayCurrentManualSync(product).status,'VERIFIED');
 }finally{if(saved===undefined)delete process.env.CARDIAC_CURRENT_MANUAL_ROOT;else process.env.CARDIAC_CURRENT_MANUAL_ROOT=saved;}});
}));
test('bounded genuine child treats timeout as rejection and refuses unbounded deadlines',privateOnly,()=>{
 scopedEnv(JSON.stringify(roots),()=>{
  assert.throws(()=>replayCurrentManualSync(product,{timeoutMs:1}),/ETIMEDOUT/);
  assert.throws(()=>replayCurrentManualSync(product,{timeoutMs:0}),/deadline/);
  assert.throws(()=>replayCurrentManualSync(product,{timeoutMs:20001}),/deadline/);
 });
});
test('real synchronous phase-one CLI: four originals versus one missing; no other row is promoted',privateOnly,()=>scratch(p=>{
 const yes=run(product,{...env,CARDIAC_MANUAL_FOUR:JSON.stringify(roots)}),no=run(product,{...env,CARDIAC_MANUAL_FOUR:JSON.stringify([join(p,'missing'),...roots.slice(1)])});
 for(const r of [yes,no]){assert.equal(r.status,1,r.stderr);assert.match(r.stderr,/HOLD: screen sweep/);assert.doesNotMatch(r.stdout,/PASS: Phase 1|VERIFIED: screen sweep/);}
 assert.match(yes.stdout,/^MANUAL HANDOFFS VERIFIED .*four independent browser sittings/m);
 assert.match(no.stdout,/^MANUAL HANDOFFS HOLD /m);
 const other=r=>(r.stdout+'\n'+r.stderr).split('\n').filter(l=>/^(VERIFIED:|HOLD:|TIMED GUIDE |NATIVE COVERAGE )/.test(l)&&!l.startsWith('HOLD: screen sweep'));
 assert.deepEqual(other(yes),other(no));assert.match(yes.stdout,/other protected journeys and broad operator coverage HOLD/);
}));
