const {test}=process.env.VITEST_WORKER_ID?await import('vitest'):await import('node:test');
import assert from 'node:assert/strict';import {execFileSync,spawnSync} from 'node:child_process';
import {copyFileSync,linkSync,mkdtempSync,mkdirSync,readFileSync as read,realpathSync,rmSync,symlinkSync,unlinkSync,writeFileSync as write} from 'node:fs';
import {copyDetachedFixture} from './test-support/detached-fixture.mjs';
import {join,resolve} from 'node:path';import {tmpdir} from 'node:os';
import {replayCurrentOutline,verifyOutlineTabPath,inspectOutlinePair} from './current-outline-witness.mjs';
const product=realpathSync('.'),root=process.env.CARDIAC_CURRENT_OUTLINE_ROOT&&resolve(process.env.CARDIAC_CURRENT_OUTLINE_ROOT),prv={skip:!root,timeout:60000};
function scratch(fn){const p=mkdtempSync(join(tmpdir(),'cpu-outline-test-'));try{return fn(p);}finally{rmSync(p,{recursive:true,force:true});}}
function copy(p){return copyDetachedFixture(root,join(p,'packet'),['harness','small','wide','disabled']);}
const path=(p,c='small',f='trace.ndjson')=>join(p,c,'evidence',f);
function trace(p){return read(path(p),'utf8').trim().split('\n').map(l=>JSON.parse(l));}
function changeTrace(p,fn){const t=trace(p);fn(t);write(path(p),t.map(e=>JSON.stringify(e)).join('\n')+'\n');}
function phase(r,extra={}){const env={...process.env,...extra,CARDIAC_CURRENT_OUTLINE_ROOT:r};delete env.NODE_TEST_CONTEXT;
 const run=spawnSync(process.execPath,['tools/gate.mjs','--phase=1'],{cwd:product,env,encoding:'utf8',timeout:45000,maxBuffer:2<<20});
 assert.equal(run.status,1,run.stderr);assert.match(run.stderr,/^HOLD: screen sweep:/m);assert.match(run.stderr,/^HOLD: passing native close-up on the current surface:/m);
 assert.doesNotMatch(run.stdout,/^VERIFIED: screen sweep:|PASS: Phase 1/m);return run;}
const others=r=>(r.stdout+'\n'+r.stderr).split('\n').filter(l=>/^(VERIFIED:|HOLD:|TIMED GUIDE |NATIVE COVERAGE |MANUAL HANDOFFS |GALLERY JOURNEYS )/.test(l)&&!l.startsWith('HOLD: screen sweep:'));
// This negative runs the complete phase CLI, including any genuine local
// evidence for other rows. Its child has its own 45 s deadline.
test('absent originals and summary-only packets cannot clear UI-015',{timeout:60000},()=>scratch(p=>{
 assert.throws(()=>replayCurrentOutline(product,p),/ENOENT/);for(const n of ['harness','small','wide','disabled'])mkdirSync(join(p,n));write(join(p,'small','readback.json'),'{"status":"VERIFIED"}');
 assert.throws(()=>replayCurrentOutline(product,p),/ENOENT/);assert.match(phase(p).stdout,/^OUTLINE UI-015 HOLD /m);
}));
test('three original cells, unscaled native observations and tightly scoped return',prv,()=>{
 const r=replayCurrentOutline(product,root);assert.equal(r.status,'VERIFIED');assert.deepEqual(r.cells.map(c=>[c.w,c.h,c.disabled,c.scroll,c.native,c.rows.length]),[[375,667,false,879,13,3],[390,844,false,772,13,3],[375,667,true,879,5,1]]);
 assert.deepEqual(r.cells.map(c=>c.rows.map(q=>[q.top,q.count,...q.rows,q.ink,q.unsafe,q.inkBad])),[
 ...[0,1].map(()=>[[20,432,24,61,229,0,0],[0,432,4,41,229,0,0],[36,432,40,77,229,0,0]]),[[20,433,24,61,236,0,0]]]);
 assert.deepEqual([r.via,r.invoker,r.physicalTabsPerPose,r.returnVisibility,r.localChoice],['Model limits','Demo data',2,{Escape:true,touchClose:false},['A','B','C']]);
});
test('event semantics reject one Tab, a fake waypoint link or an untrusted key even without file-level hashes',prv,()=>{
 const p=trace(root).find(e=>e.kind==='pointer-key').data;assert.equal(p.tabs,2);verifyOutlineTabPath(p.events);
 const one=structuredClone(p.events);one.splice(5,2);assert.throws(()=>verifyOutlineTabPath(one));
 for(const change of [e=>{e[6].href='/unrelated';},e=>{e[7].trusted=false;},e=>{e[8].name='Model limits';}]){const e=structuredClone(p.events);change(e);assert.throws(()=>verifyOutlineTabPath(e));}
});
test('pixel semantics distinguish genuine key, duplicate pointer and wrong viewport without a summary or resize',prv,()=>{
 const q=read(path(root,'small','375/20-pointer.png')),k=read(path(root,'small','375/20-key.png'));
 assert.deepEqual(inspectOutlinePair(q,k,375,667,20),{count:432,unsafe:0,rows:[24,61],ink:229,inkBad:0});
 assert.equal(inspectOutlinePair(q,q,375,667,20).count,0);assert.throws(()=>inspectOutlinePair(q,k,390,844,20));
});
const changes=[
 ['missing original keyboard PNG',p=>unlinkSync(path(p,'small','375/20-key.png'))],
 ['mismatched inset payload',p=>copyFileSync(path(p,'small','375/36-key.png'),path(p,'small','375/0-key.png'))],
 ['no slice raster',p=>unlinkSync(path(p,'disabled','375/slice-94745af57020a79e4e38d43ef329f9183cdf33637bc3de92ed36fea392a93e14.png'))],
 ['substituted packet root',p=>{rmSync(join(p,'disabled'),{recursive:true});symlinkSync(join(p,'small'),join(p,'disabled'));}],
 ['byte-identical external symlink',p=>{const f=path(p,'wide','audit.json');unlinkSync(f);symlinkSync(path(root,'wide','audit.json'),f);}],
 ['duplicate hard link at a registered PNG',p=>{const f=path(p,'small','375/20-key.png'),t=path(p,'small','375/20-escaped.png');unlinkSync(f);linkSync(t,f);}],
 ['unregistered raw',p=>write(path(p,'small','extra.json'),'{}')],
 ['wrong observer',p=>write(join(p,'harness/src/app/observe.mjs'),'// summary only')],
 ['missing collector manifest',p=>unlinkSync(join(p,'harness/SOURCE.sha256'))],
 ['missing served payload list',p=>unlinkSync(join(p,'wide/PRODUCT.sha256'))],
 ['disabled session uses another trace despite intact summaries',p=>copyFileSync(path(p),path(p,'disabled'))],
 ['forged summary of preserved scroll',p=>{const f=path(p,'small','readback.json'),r=JSON.parse(read(f));r.observedNaturalDockScroll=772;write(f,JSON.stringify(r));}],
 ['trusted Enter replaced with synthetic event',p=>changeTrace(p,t=>{t.find(e=>e.kind==='keyboard-dialog-open').data.events[0].trusted=false;})],
 ['fake same-invoker visible result on touch Close',p=>changeTrace(p,t=>{t.find(e=>e.kind==='after-touch-close').data.actualClose.focusVisible=true;})],
 ['no actual decision input',p=>changeTrace(p,t=>{t.find(e=>e.kind==='decisions-complete').data.events=[];})],
 ['unexpected download',p=>write(join(p,'small/downloads','unexpected'),'data')],
];
for(const [name,alter] of changes)test('fail closed: '+name,prv,()=>scratch(p=>{
 const packet=copy(p);alter(packet);assert.throws(()=>replayCurrentOutline(product,packet),/SHA-256 mismatch|ENOENT|Redirected evidence|independent regular file|deep-equal/);
}));
test('approved cell packets cannot verify a different locally served payload',prv,()=>scratch(p=>{
 const chk=join(p,'checkout'),g=(...args)=>execFileSync('git',args,{env:{...process.env,GIT_ALLOW_PROTOCOL:'file',GIT_NO_LAZY_FETCH:'1'}});
 g('clone','--local','--shared','--quiet','--no-checkout',product,chk);g('-C',chk,'restore','--source=HEAD','--staged','--worktree','--','src','config','package.json','package-lock.json','index.html','vite.config.ts','tools/route-files.mjs','tools/credits.mjs','tools/static-fingerprint.mjs');
 copyDetachedFixture(join(product,'dist'),join(chk,'dist'));write(join(chk,'dist/app/index.html'),'different local page');
 assert.throws(()=>replayCurrentOutline(chk,root),/Wrong outline distribution/);
}));
test('actual synchronous phase CLI: present vs absent vs partial changes only UI-015',prv,()=>scratch(p=>{
 const ok=phase(root),no=phase(p),packet=copy(p);unlinkSync(path(packet,'disabled','trace.ndjson'));const partial=phase(packet);
 assert.match(ok.stdout,/^OUTLINE UI-015 VERIFIED .*3 reduced-motion Chromium cells, 7 tested inset poses/m);
 for(const r of [no,partial]){assert.match(r.stdout,/^OUTLINE UI-015 HOLD /m);assert.deepEqual(others(ok),others(r));}
}));
const full=!!(root&&process.env.CARDIAC_CURRENT_SCREEN_ROOT&&process.env.CARDIAC_CURRENT_GUIDE_ROOT&&process.env.CARDIAC_CURRENT_GALLERY_ROOT&&(process.env.CARDIAC_MANUAL_FOUR||process.env.CARDIAC_CURRENT_MANUAL_ROOT));
test('full original native, guide, manual, gallery and outline subjects: only bounded wording changes',{skip:!full,timeout:120000},()=>scratch(p=>{
 const withAll=phase(root),noOutline=phase(p),noGallery=phase(root,{CARDIAC_CURRENT_GALLERY_ROOT:join(p,'absent-gallery')});
 const pre='HOLD: screen sweep: Current protected journeys not verified: protected touch/keyboard/contour, chart, sticky-header, first-entry, fit and dialog returns; ';
 const gallery='; other gallery configurations, opener-focus restoration and visual fidelity';
 for(const [r,outline,g] of [[withAll,true,true],[noOutline,false,true],[noGallery,true,false]]){
   assert.match(r.stdout,/^TIMED GUIDE VERIFIED /m);assert.match(r.stdout,/^NATIVE COVERAGE VERIFIED /m);assert.match(r.stdout,/^MANUAL HANDOFFS VERIFIED /m);
   assert.match(r.stdout,g?/^GALLERY JOURNEYS VERIFIED /m:/^GALLERY JOURNEYS HOLD /m);assert.match(r.stdout,outline?/^OUTLINE UI-015 VERIFIED /m:/^OUTLINE UI-015 HOLD /m);
   assert.deepEqual(r.stderr.split('\n').filter(l=>l.startsWith('HOLD: screen sweep:')),[pre+(outline?'outline focus beyond the tested UI-015 invoker/return paths and inset cells':'outline focus')+(g?gallery:' and gallery/fallback journeys')]);
 }assert.deepEqual(others(withAll),others(noOutline));
}));
