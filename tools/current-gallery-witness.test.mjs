const {test}=process.env.VITEST_WORKER_ID?await import('vitest'):await import('node:test');
import assert from 'node:assert/strict';import {execFileSync,spawnSync} from 'node:child_process';
import {copyFileSync,existsSync,mkdtempSync,mkdirSync,readFileSync as read,realpathSync,rmSync,symlinkSync,unlinkSync,writeFileSync as write} from 'node:fs';
import {copyDetachedFixture} from './test-support/detached-fixture.mjs';
import {join,resolve} from 'node:path';import {tmpdir} from 'node:os';
import {replayCurrentGallery} from './current-gallery-witness.mjs';
const product=realpathSync('.'),root=process.env.CARDIAC_CURRENT_GALLERY_ROOT&&resolve(process.env.CARDIAC_CURRENT_GALLERY_ROOT);
const privateOnly={skip:!root,timeout:60000},native=process.env.CARDIAC_CURRENT_SCREEN_ROOT,guide=process.env.CARDIAC_CURRENT_GUIDE_ROOT;
const manual=process.env.CARDIAC_MANUAL_FOUR||process.env.CARDIAC_CURRENT_MANUAL_ROOT||existsSync(join(product,'out/work/ordinary-current-manual'));
function scratch(fn){const p=mkdtempSync(join(tmpdir(),'cpu-gallery-test-'));try{return fn(p);}finally{rmSync(p,{recursive:true,force:true});}}
function copied(p){return copyDetachedFixture(root,join(p,'packet'),['standard','disabled','harness']);}
function mutate(p,fn){const x=JSON.parse(read(p));fn(x);write(p,JSON.stringify(x));}
function trace(p,fn){const x=read(p,'utf8').trim().split('\n').map(l=>JSON.parse(l));fn(x);write(p,x.map(v=>JSON.stringify(v)).join('\n')+'\n');}
function phase(r,extra={}){const env={...process.env,...extra,CARDIAC_CURRENT_GALLERY_ROOT:r};delete env.NODE_TEST_CONTEXT;
 return spawnSync(process.execPath,['tools/gate.mjs','--phase=1'],{cwd:product,env,encoding:'utf8',timeout:45000,maxBuffer:2<<20});}
test('absent private originals or empty packet dirs cannot verify a gallery',()=>scratch(p=>{
 assert.throws(()=>replayCurrentGallery(product,p),/ENOENT/);
 for(const k of ['standard','disabled','harness'])mkdirSync(join(p,k));write(join(p,'standard','summary.json'),'{"complete":true}');
 assert.throws(()=>replayCurrentGallery(product,p),/ENOENT.*SOURCE\.sha256/);
 write(join(p,'harness','SOURCE.sha256'),'0'.repeat(64)+'  summary.json\n');
 assert.throws(()=>replayCurrentGallery(product,p),/Original SHA-256 mismatch: SOURCE\.sha256/);
}));
test('both authentic originals and frozen source reproduce separate, bounded observations',privateOnly,()=>{
 const r=replayCurrentGallery(product,root);assert.equal(r.status,'VERIFIED');assert.equal(r.enabled.backFocus,'Cases H1, not opener');assert.deepEqual(r.enabled.sampledLiveContexts,[1,1]);
 assert.deepEqual(r.disabled,{nativeWebGL2:false,routeBackPairs:8,directorySlots:8,accessibleLinks:8,atlasImages:0,observedCanvasBlobEncodes:0});assert.equal(r.originalPNGs,8);
});
const changes=[
 ['one profile presented as both sittings',p=>{rmSync(join(p,'disabled'),{recursive:true});symlinkSync(join(p,'standard'),join(p,'disabled'));}],
 ['swapped true/null session payload',p=>copyFileSync(join(p,'standard/evidence/trace.ndjson'),join(p,'disabled/evidence/trace.ndjson'))],
 ['enabled browser substituted for disabled',p=>mutate(join(p,'disabled/evidence/identity.json'),o=>{o.argv=o.argv.filter(k=>!k.startsWith('--disable-webgl'));})],
 ['pretended restored opener',p=>trace(join(p,'standard/evidence/trace.ndjson'),r=>{r.find(x=>x.type==='card-back-1').data.focus=r.find(x=>x.type==='physical-tab-focus').data.focus;})],
 ['untrusted Enter substituted for native activation',p=>trace(join(p,'standard/evidence/trace.ndjson'),r=>{r.find(x=>x.type==='card-destination-1').data.events.find(x=>x.key==='Enter').trusted=false;})],
 ['fallback leg missing despite retained eight-row report',p=>trace(join(p,'disabled/evidence/trace.ndjson'),r=>{r.splice(r.findIndex(x=>x.type.startsWith('fallback-back-')),1);})],
 ['fallback encoded an atlas despite intact summary',p=>trace(join(p,'disabled/evidence/trace.ndjson'),r=>{r.find(x=>x.type==='fallback-completion').data.encoder.push([192,192]);})],
 ['detached successful collection source missing',p=>unlinkSync(join(p,'harness/src/app/verify-case-atlas-unavailable.mjs'))],
 ['a claimed zero-encode result with an altered recorder',p=>write(join(p,'harness/src/app/trace.mjs'),'// no observer\n')],
 ['unregistered raw',p=>write(join(p,'disabled/ORIGINALS.sha256'),'')],
 ['trimmed actual atlas payload',p=>write(join(p,'standard/evidence/actual-shared-atlas.png'),read(join(p,'standard/evidence/actual-shared-atlas.png')).subarray(0,200))],
 ['redirect to a genuine image outside its original tree',p=>{const f='standard/evidence/keyboard-focus.png';unlinkSync(join(p,f));symlinkSync(realpathSync(join(root,f)),join(p,f));}],
 ['missing original keyboard travel screenshot',p=>unlinkSync(join(p,'standard/evidence/keyboard-destination.png'))],
 ['download present but absent from final report',p=>write(join(p,'disabled/downloads','unexpected'),'{}')],
 ['damaged original product payload manifest',p=>write(join(p,'harness/PRODUCT.sha256'),'changed')],
];
for(const [title,edit] of changes)test('fail closed: '+title,privateOnly,()=>scratch(p=>{
 const packet=copied(p);edit(packet);assert.throws(()=>replayCurrentGallery(product,packet),/Original SHA|ENOENT|Redirected original|strictly equal|deep-equal/);
}));
test('real packets cannot bless stale product sources or a different local payload',privateOnly,()=>scratch(p=>{
 // No network access, no worktree registration and no changes to the caller's checkout.
 const checkout=join(p,'subject');const git=(...args)=>execFileSync('git',args,{env:{...process.env,GIT_ALLOW_PROTOCOL:'file',GIT_NO_LAZY_FETCH:'1'}});
 git('clone','--local','--shared','--quiet','--no-checkout',product,checkout);
 git('-C',checkout,'restore','--source=HEAD','--staged','--worktree','--','config','src','package.json','package-lock.json','index.html','vite.config.ts','tools/route-files.mjs','tools/credits.mjs','tools/static-fingerprint.mjs');
 const f=join(checkout,'config/showcase.json');write(f,Buffer.concat([read(f),Buffer.from(' ')]));
 assert.throws(()=>replayCurrentGallery(checkout,root),/Product drift/);
 git('-C',checkout,'restore','config/showcase.json');copyDetachedFixture(join(product,'dist'),join(checkout,'dist'));
 write(join(checkout,'dist/index.html'),'changed local payload');assert.throws(()=>replayCurrentGallery(checkout,root),/Wrong gallery distribution/);
}));
test('actual phase CLI: gallery evidence changes no independent subcheck or other phase row',privateOnly,()=>scratch(p=>{
 const yes=phase(root),no=phase(p),packet=copied(p);unlinkSync(join(packet,'disabled/evidence/trace.ndjson'));const partial=phase(packet);
 for(const r of [yes,no,partial]){assert.equal(r.status,1,r.stderr);assert.match(r.stderr,/HOLD: screen sweep/);assert.doesNotMatch(r.stdout,/PASS: Phase 1|VERIFIED: screen sweep/);}
 assert.match(yes.stdout,/^GALLERY JOURNEYS VERIFIED .*Back focused Cases H1, not the opener.*8 visits\/Backs/m);
 for(const r of [no,partial])assert.match(r.stdout,/^GALLERY JOURNEYS HOLD /m);
 const other=r=>(r.stdout+'\n'+r.stderr).split('\n').filter(l=>/^(VERIFIED:|HOLD:|TIMED GUIDE |NATIVE COVERAGE |MANUAL HANDOFFS )/.test(l)&&!l.startsWith('HOLD: screen sweep'));
 assert.deepEqual(other(yes),other(no));assert.deepEqual(other(yes),other(partial));
}));
test('genuine native+guide+gallery cannot clear absent manual or opener/visual/macro requirements',
 {skip:!(root&&native&&guide&&manual),timeout:100000},()=>scratch(p=>{
 const isolated={CARDIAC_CURRENT_OUTLINE_ROOT:join(p,'no-outline')};
 const withAll=phase(root,isolated),withoutManual=phase(root,{...isolated,CARDIAC_MANUAL_FOUR:JSON.stringify([0,1,2,3].map(i=>join(p,'absent-'+i))),CARDIAC_CURRENT_MANUAL_ROOT:join(p,'no-manual')});
 for(const [r,ok] of [[withAll,true],[withoutManual,false]]){
   assert.equal(r.status,1,r.stderr);assert.match(r.stdout,/^NATIVE COVERAGE VERIFIED .*184 standard \+ 2 FI-4/m);
   assert.match(r.stdout,/^TIMED GUIDE VERIFIED .*90\.1101 active seconds/m);assert.match(r.stdout,/^GALLERY JOURNEYS VERIFIED /m);
   assert.match(r.stdout,ok?/^MANUAL HANDOFFS VERIFIED /m:/^MANUAL HANDOFFS HOLD /m);
   const others='protected touch/keyboard/contour, chart, sticky-header, first-entry, fit and dialog returns; outline focus; other gallery configurations, opener-focus restoration and visual fidelity';
   assert.deepEqual(r.stderr.split('\n').filter(x=>x.startsWith('HOLD: screen sweep:')),['HOLD: screen sweep: Current protected journeys not verified: '+(ok?'':'four independent guarded local handoffs and press states; ')+others]);
   assert.match(r.stderr,/^HOLD: passing native close-up on the current surface:/m);assert.doesNotMatch(r.stdout,/PASS: Phase 1|VERIFIED: screen sweep/);
 }
}));
