// CPU-only receipt reader. Capture jobs are not imported. This module has NO aggregate-pass state.
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync as read,readdirSync,realpathSync,statSync} from 'node:fs';
import {join,resolve,relative} from 'node:path';
import {pathToFileURL} from 'node:url';
import {staticFingerprint} from './static-fingerprint.mjs';
const pin='66ee60a6591c287b9278ca79c9d6d7c40e0c97b1',rev='3cfaebd6152eb6ca86e9bc46c5a6e6d857cba702';
const dist='f6bdd7aaec473265e1e5080822cf360e52bfc20cd5e1d846ce554594878db3e8';
const reports={standard:'257ca41d84fbe4ebd800a3d214155420277e3921acbe1559d66527ec0f5fa893',fold:'deb5408a04479c1dade22558d2becbc42471efc2b506acb2bd5ab05041a1cf19'};
const checkers={screens:'ade71f063b6879c4e744562031a42b10887d5714d1b01f6a2288c45cd7ad3040','phone-fold':'608067c5ad0e6b374e0b1b0cff0a06195d2de95d0c7d0d812f1eb70a5f337cd3'};
const remaining='four independent guarded local handoffs and press states; protected touch/keyboard/contour, chart, sticky-header, first-entry, fit and dialog returns; outline focus and gallery/fallback journeys';
const unresolved='timed guide; '+remaining;
const git=(repo,...args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8'}).trim(),sha=b=>createHash('sha256').update(b).digest('hex');
export function appliesToCurrent(repo='.'){return git(repo,'merge-base',pin,'HEAD')===pin;}
export function replayCurrentNative(repo='.',evidence=process.env.CARDIAC_CURRENT_SCREEN_ROOT??'out/work/ordinary-current-3cfaebd6152e-f6bdd7aaec47'){
 repo=realpathSync(repo);const root=realpathSync(resolve(repo,evidence));
 const inputs=['config/showcase.json','src/app','src/ui','src/copy','src/site','src/core','src/probe','src/world/heart','src/world/room','src/engine','src/bootstrap.ts','index.html','vite.config.ts','package.json','package-lock.json','tools/route-files.mjs','tools/credits.mjs'];
 assert(appliesToCurrent(repo),'Not the integrated ordinary software lineage');
 assert.equal(git(repo,'diff','--name-only',pin,'--',...inputs),'','Product inputs differ from capture software');
 assert.equal(staticFingerprint(join(repo,'dist')),dist,'Wrong live product distribution');
 for(const [name,h] of Object.entries(checkers))assert.equal(sha(read(join(repo,'src/scenes/route-audit',name+'.mjs'))),h,'Capture checker drift: '+name);
 const bytes=(p,h)=>{assert(!p.split('/').some(s=>s===''||s==='.'||s==='..'));const file=realpathSync(join(root,p));assert.equal(relative(root,file),p,'Redirected evidence path');assert(statSync(file).isFile());const b=read(file);assert.equal(sha(b),h,'Original SHA-256 mismatch: '+p);return b;};
 const cfg=JSON.parse(read(join(repo,'config/showcase.json'))),channel=cfg.cases.wren.channels[0];
 const targets=[...cfg.site.sections.map(s=>({code:s.code,path:cfg.routes.site+'#'+s.code.toLowerCase(),state:s.heartState,site:true})),...cfg.screens.map(s=>({code:s.code,path:cfg.routes.app+s.address,state:s.heartState,site:false}))];
 assert.equal(new Set(targets.map(t=>t.code)).size,46);assert.deepEqual(cfg.layout.sizes,{wide:{width:1920,height:1080},medium:{width:1280,height:800},tablet:{width:834,height:1194},phone:{width:390,height:844}});
 const folders={},phone=[];
 for(const [suite,h] of Object.entries(reports)){
   const doc=JSON.parse(bytes(suite+'/audit.json',h)),standard=suite==='standard',cases=standard?targets:targets.filter(t=>t.code==='FI-4');
   const sizes=standard?Object.entries(cfg.layout.sizes):[['phone',cfg.layout.sizes.phone],['short-phone',{width:375,height:667}]];
   const expected=sizes.flatMap(([size,vp])=>cases.map(t=>({size,vp,t}))),hashes=new Set();
   assert.equal(doc.rev,rev);assert.equal(doc.bundleSha256,dist);assert.equal(doc.browser,'156.0.8078.48');assert.equal(doc.mode,standard?'standard 184; includes nominal FI-4 first-fold and touch checks':'focused FI-4 both');
   assert(!doc.provenance&&doc.passed===true);assert.deepEqual(doc.errors,[]);
   for(const v of [doc.expected,doc.attempted,doc.captured,doc.clean,doc.rows.length])assert.equal(v,expected.length);
   const addresses=new Set(targets.map(t=>t.path.split('#')[0]));assert.deepEqual(new Set(Object.keys(doc.addresses)),addresses);
   for(const p of addresses){const a=doc.addresses[p];assert(a.physicalIndex&&a.http===200);assert.deepEqual(a.failures,[]);}
   for(const [i,{size,vp,t}] of expected.entries()){
     const r=doc.rows[i],g=r.geometry,a=g.atlas;
     assert.deepEqual([r.size,r.code,r.path,r.png],[size,t.code,t.path,size+'/'+t.code+'.png']);assert.deepEqual(r.viewport,vp);assert.deepEqual(r.faults,[]);
     assert(g.chip&&g.heading&&g.collisions===0&&g.canvasPixels.every(n=>n>0));assert.equal(a.fixture,'phase-1-atlas-heart');assert.equal(a.heartReady,'true');
     assert.deepEqual([a.frame,a.renderedState,a.triangles],['19','study','149500']);assert.equal(a.heartState,t.state);assert.equal(t.site?a.section:a.screen,t.code);
     assert(r.atlasCrop.tissueColored>=10&&r.atlasCrop.redRange>=24);assert(!hashes.has(r.sha256));hashes.add(r.sha256);
     const b=bytes(suite+'/'+size+'/'+t.code+'.png',r.sha256);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(b.toString('ascii',12,16),'IHDR');assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],[vp.width,vp.height]);
     if(t.code==='FI-4'&&size.includes('phone')){
       const f=r.firstFold;assert.deepEqual(f.faults,[]);assert.deepEqual(f.layout,[vp.width,vp.height]);assert.deepEqual(f.insets,[0,0,34,0]);assert.equal(f.scrollY,0);assert.equal(f.scale,1);
       assert.deepEqual([f.term.text,f.definition.text],[channel.name,channel.length.value+' × '+channel.width.value+' '+channel.width.unit]);
       for(const q of [f.term,f.definition]){assert(q.fontPx>=15&&q.hitTest.points>0&&!q.hitTest.paintedCover);assert.deepEqual(q.blocked,[]);assert.deepEqual(q.clips,[]);assert(q.lines.length&&q.lines.length===q.ink.length&&q.ink.every(l=>l.complete&&l.ink>0));assert(q.lines.every(l=>l.left>=f.safe.left&&l.right<=f.safe.right&&l.top>=f.safe.top&&l.bottom<=f.safe.bottom));}
       assert(f.touch.openedModelLimits&&f.touch.swipes>0);assert.deepEqual(f.touch.faults,[]);assert.equal(new Set(f.touch.expected).size,10);assert.deepEqual(new Set(f.touch.seen),new Set(f.touch.expected));phone.push([suite,size,r.sha256]);
     }
   }folders[suite]={native:hashes.size,reportSha256:h};
 }
 assert.equal(phone.length,3);return {scope:'NATIVE COVERAGE ONLY',revision:rev,dist,folders,phone,aggregate:'HOLD',unresolved};
}
// Current guide only. All candidates are data; never import a program from private evidence.
// The observer is hashed, not executed. The ignored default directory is a private extraction.
export function replayCurrentGuide(repo='.',evidence=process.env.CARDIAC_CURRENT_GUIDE_ROOT??'out/work/current-guide'){
 repo=realpathSync(repo);const root=realpathSync(resolve(repo,evidence));
 assert(appliesToCurrent(repo),'Not the integrated guide lineage');
 assert.equal(git(repo,'diff','--name-only',rev,'--','package-lock.json','config/showcase.json','src/app','src/ui','src/engine','src/core','src/world','src/bootstrap.ts'),'','Guide product inputs changed');
 assert.equal(staticFingerprint(join(repo,'dist')),dist,'Wrong guide product distribution');
 const file=(p,max=1<<20)=>{const f=realpathSync(join(root,p));assert.equal(relative(root,f),p,'Redirected guide evidence');const s=statSync(f);assert(s.isFile()&&s.size<=max,'Invalid guide evidence file: '+p);return read(f);};
 const raw=file('native/audit.json'),trace=file('storage-and-traffic.json');
 const rawHash='3bc88c1eae01b571c57562065f7390e9bba1e359c528d4dca4cfdd2294e559c6',observerHash='11160e50189641a5c6880a807f53678b9aa234895cdc42e304561b395a9eae9c';
 assert.equal(sha(read(join(repo,'src/scenes/route-audit/guide-visitor.mjs'))),'e44ddbd35e9ac02aa1fe73ec846d4aaeefbb21dbfac3452d6ecd719fcdba6c03','Guide harness drift');
 assert.equal(sha(file('guide-storage-observer.mjs')),'a69c9c1eb2e88463010bdf3d4fd8e4a333939d2a2bed624f76c49a62e59bacb2','Guide observer source drift');
 const r=JSON.parse(raw),s=JSON.parse(trace),o=r.obs,cfg=JSON.parse(read(join(repo,'config/showcase.json'))),wall=JSON.parse(read(join(repo,'src/engine/wall.json'))),w=cfg.cases.wren;
 assert.equal(r.rev,rev,'Guide checkout mismatch');assert.equal(r.browser,'156.0.8078.48');assert.deepEqual(r.viewport,{width:390,height:844});assert(r.passed===true&&!r.failure,'Guide raw reports failure');
 const codes=cfg.guidedCase.steps.flatMap(step=>step.screens),url=code=>cfg.routes.app+cfg.screens.find(v=>v.code===code).address;
 assert.equal(codes.length,12);assert.deepEqual(o.routes.map(e=>[e.code,e.path]),codes.map(c=>[c,url(c)]),'Guide case/route sequence mismatch');
 assert.deepEqual(o.captions,cfg.guidedCase.steps.map(x=>x.caption));assert.equal(o.captions.length,4);assert.deepEqual(o.review,['4','3','2','1','0']);
 assert.deepEqual([r.takeover.key,r.takeover.resume,r.takeover.paused.aims],['Tab','Enter on focused Resume',0]);assert(['FI-2','FI-3','FI-4'].includes(r.takeover.code));assert(r.takeover.pausedMs>=700);
 assert(Math.abs(r.elapsedMs-(o.ended-o.started))<1e-5&&Math.abs(r.activeMs-(r.elapsedMs-r.takeover.pausedMs))<1e-5&&Math.abs(r.activeMs-cfg.guidedCase.seconds*1000)<=cfg.guidedCase.toleranceSeconds*1000,'Guide timing outside measured contract');
 assert.deepEqual(o.lines,wall.planPaths.v2);assert.deepEqual(o.pointers.map(p=>p.uv),wall.planPaths.v2.flat());assert(o.pointers.every(p=>p.code==='PL-2'&&p.trusted===false));
 assert.equal(o.actions.filter(a=>a.k==='run-study'&&a.kind==='click').length,2);assert.equal(o.actions.filter(a=>a.k==='review-item'&&a.kind==='click').length,w.twinReview.toReview.value);assert(o.deliveryOpen);
 const a=o.results['PL-1'],b=o.results['PL-3'],kept=o.results['PL-4'];assert.deepEqual([a.selection,b.selection],['none','sketch']);assert.deepEqual(kept.counts,b.counts,'Guide comparison lost result');assert(kept.before.includes(a.counts['Loops found']+' loops'));
 for(const x of [a,b])assert.equal(+x.counts['Sites tested'],w.twinTest.pacingPoints.value,'Guide worker site count');
 assert.equal(+a.counts['Loops found'],w.twinTest.loops.length,'Guide before worker result');assert.equal(+b.counts['Loops found'],w.result.loops.value,'Guide after worker result');assert.equal(+b.counts.Points,w.plans.v2.points.value);assert.equal(b.counts.Length,w.plans.v2.length.value+' '+w.plans.v2.length.unit);
 const worker='/assets/worker-C7rcLv4u.js';assert.deepEqual(r.workers,[worker,worker],'Guide worker identities');assert.equal(sha(read(join(repo,'dist',worker.slice(1)))),'6230e903f922dcdb13d2060413c8f1bffb00c71aa821af72d09b87fd61975dca','Guide worker bytes');
 const downloads=realpathSync(join(root,'native/downloads'));assert.equal(relative(root,downloads),'native/downloads');assert.equal(o.submits,0);for(const v of [o.seenNonempty,r.errors,r.outside,r.downloads,r.downloadFiles,r.requestsOtherThanRead,readdirSync(downloads)])assert.deepEqual(v,[]);
 assert(r.restore?.plan==='v1'&&r.restore?.returned==='IN-2'&&r.restore?.sameCanvas===true,'Guide did not restore original selection, directory and canvas');
 const origin=new URL(r.restore.origin);assert.equal(origin.pathname,url('IN-2'));assert.equal(origin.hostname,'127.0.0.1');
 const pictures=[['phone-guided-chart.png','7a569a3ad15f46770f7df02ea71338fbe41a44a83fe3c889e2fa0a0cce100195'],['phone-guided-before-after.png','a828e4dfa0ec6c4cd7b65e5ba222ceb863dfec7d8b724aa29f183d431b14f871']];
 assert.deepEqual(r.pictures.map(p=>[p.file,p.sha256]),pictures,'Guide picture anchors or order');
 for(const [i,[name,h]] of pictures.entries()){const p=file('native/'+name);assert.equal(sha(p),h,'Guide native PNG bytes: '+name);assert.equal(p.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(p.toString('ascii',12,16),'IHDR');assert.deepEqual([p.readUInt32BE(16),p.readUInt32BE(20),r.pictures[i].width,r.pictures[i].height],[390,844,390,844]);}
 assert.deepEqual(s.warnings,[]);assert.deepEqual(s.initialContext,{cookies:0,pages:0});assert.equal(s.snapshots.length,2);
 for(const f of s.snapshots){assert.deepEqual([f.origin,f.path],[origin.origin,url('PL-2')]);assert.deepEqual([f.localCount,f.sessionCount,f.cookieCount,f.idb.length,f.cacheNames.length],[0,0,0,0,0]);}
 assert.deepEqual(s.routes.map(x=>{const u=new URL(x.url);assert.equal(u.origin,origin.origin);return u.pathname;}),[url('PL-2'),url('IN-2'),...codes.map(url),url('IN-2'),url('PL-2')],'Guide browser route/return mismatch');
 assert.deepEqual(s.events,[]);assert.deepEqual(s.storageSignals.map(x=>x.kind),['indexedDBListUpdated']);assert(s.storageSignals[0].ts<=s.snapshots[0].ts);assert.equal(s.requests.length,13);assert(s.requests.every(x=>x.method==='GET'&&new URL(x.url).origin===origin.origin),'Unexpected guide request');
 // Reject even semantically plausible, relabelled, reordered or reserialized raw records.
 assert.equal(sha(raw),rawHash,'Unreviewed guide raw');assert.equal(sha(trace),observerHash,'Unreviewed guide observer raw');
 return {status:'VERIFIED',scope:'one timed guide only',activeMs:r.activeMs,pausedMs:r.takeover.pausedMs,routes:codes.length,captions:o.captions.length,workers:r.workers.length,rawSha256:rawHash,observerRawSha256:observerHash,pictures};
}
export function currentScreenComponents(repo='.',nativeRoot,guideRoot){
 // Keep the accepted native reader and its immutable receipts unchanged. A missing, old or
 // corrupted guide cannot discard its result; neither component can approve other journeys.
 const {revision,dist:bundle,folders,phone,scope}=replayCurrentNative(repo,nativeRoot);
 const native={status:'VERIFIED',scope,revision,dist:bundle,folders,phone};let guide;
 try{guide=replayCurrentGuide(repo,guideRoot);}catch(e){guide={status:'HOLD',reason:e.message};}
 return {native,guide,aggregate:'HOLD',unresolved:guide.status==='VERIFIED'?remaining:unresolved};
}
// Synchronous boundary for the synchronous eight-row gate. Only private directory
// locations are configurable; neither the executable/reader nor its verdict is.
export function replayCurrentManualSync(repo='.',options={}){
 repo=realpathSync(repo);
 const timeout=options.timeoutMs??20000;
 assert(Number.isInteger(timeout)&&timeout>0&&timeout<=20000,'Invalid manual replay deadline');
 const raw=process.env.CARDIAC_MANUAL_FOUR,base=resolve(repo,process.env.CARDIAC_CURRENT_MANUAL_ROOT??'out/work/ordinary-current-manual');
 const roots=raw===undefined?['375-reduce','390-reduce','375-full','1920-reduce'].map(k=>join(base,k)):JSON.parse(raw);
 assert(Array.isArray(roots)&&roots.length===4&&roots.every(v=>typeof v==='string'&&v.trim()),'Four manual sitting directories required');
 const dirs=roots.map(r=>realpathSync(resolve(repo,r)));assert.equal(new Set(dirs).size,4,'Four distinct manual sitting directories required');
 const script=join(repo,'tools/current-manual-witness.mjs');
 for(const [p,h] of [[script,'a5a5bea3896799121606fd2e4fa68e27f2268f2fca133fc5812652c673f8992f'],[join(repo,'tools/static-fingerprint.mjs'),'122ec475d68d6a36903e214395de8dafe5df0c4e039426e6c06c845655c75c3d']]){
   assert.equal(realpathSync(p),p,'Redirected manual replay source');assert.equal(sha(read(p)),h,'Manual replay source drift');
 }
 // No inherited Node preload, test IPC or NODE_OPTIONS. No shell, browser or
 // installation. A timeout, signal, nonzero exit, or malformed stdout is a HOLD.
 const run=spawnSync(process.execPath,[script,repo,...dirs],{cwd:repo,env:{PATH:process.env.PATH,HOME:process.env.HOME,LANG:'C'},
   encoding:'utf8',timeout,killSignal:'SIGKILL',maxBuffer:128*1024});
 if(run.error)throw Error('Manual CPU replay failed: '+(run.error.code??run.error.message));
 assert(run.status===0&&run.signal===null,'Manual CPU replay rejected the supplied originals');
 const r=JSON.parse(run.stdout);assert.deepEqual([r.status,r.scope,r.distribution,r.screenAggregate,r.broadOperator],
   ['VERIFIED','four guarded synthetic local handoffs only',dist,'HOLD','HOLD']);
 assert.deepEqual(r.rows.map(x=>x.cell).sort(),['1920x1080/reduce','375x667/no-preference','375x667/reduce','390x844/reduce']);
 assert.equal(new Set(r.rows.map(x=>x.raw)).size,4);
 for(const x of r.rows){assert.match(x.raw,/^[a-f0-9]{64}$/);assert.deepEqual([x.nativePoses,x.pressStates,x.phoneDrillAndChecklist],[15,8,!x.cell.startsWith('1920x')]);
   assert.deepEqual(x.workers,[[26,3,0,0],[26,1,16.899494936611667,7]]);}
 return r;
}
function reportCurrentManual(repo){
 try{replayCurrentManualSync(repo);console.log('MANUAL HANDOFFS VERIFIED (screen subcheck only): four independent browser sittings, 60 native originals, 8 local worker runs and 4 local demo files; other protected journeys and broad operator coverage HOLD.');return true;}
 catch(e){console.log('MANUAL HANDOFFS HOLD (screen subcheck only): '+e.message+'; other protected journeys and broad operator coverage HOLD.');return false;}
}
function reportCurrentGallery(repo){
 try{
   const product=realpathSync(repo),root=realpathSync(resolve(product,process.env.CARDIAC_CURRENT_GALLERY_ROOT??'out/work/ordinary-current-gallery'));
   const script=join(product,'tools/current-gallery-witness.mjs');
   for(const [p,h] of [[script,'5085bd9f9d5b7cdaf384254b5efee5b22bb280d3fd38e5f2291af38f863d1bb4'],[join(product,'tools/static-fingerprint.mjs'),'122ec475d68d6a36903e214395de8dafe5df0c4e039426e6c06c845655c75c3d']]){
     assert.equal(realpathSync(p),p,'Redirected gallery reader');assert.equal(sha(read(p)),h,'Gallery reader source drift');
   }
   const run=spawnSync(process.execPath,[script,product,root],{cwd:product,env:{PATH:process.env.PATH,HOME:process.env.HOME,LANG:'C'},
     encoding:'utf8',timeout:12000,killSignal:'SIGKILL',maxBuffer:128*1024});
   assert(!run.error&&run.status===0&&run.signal===null,'Gallery originals or bound source rejected');
   const g=JSON.parse(run.stdout);assert.deepEqual([g.status,g.dist,g.viewport,g.motion,g.originalPNGs],['VERIFIED',dist,[390,844],'reduce',8]);
   assert.deepEqual(g.enabled,{routes:8,keyboardDestination:'HO-3',backFocus:'Cases H1, not opener',sampledLiveContexts:[1,1],sharedPNG:[192,192],observedCanvasBlobEncodes:1});
   assert.deepEqual(g.disabled,{nativeWebGL2:false,routeBackPairs:8,directorySlots:8,accessibleLinks:8,atlasImages:0,observedCanvasBlobEncodes:0});
   console.log('GALLERY JOURNEYS VERIFIED (screen subcheck only): 390×844 reduced motion; Tab/Enter to HO-3, Back focused Cases H1, not the opener. WebGL disabled: 8 links, 8 visits/Backs, 8 unavailable slots, 0 observed canvas blob encodes.');return true;
 }catch(e){console.log('GALLERY JOURNEYS HOLD (screen subcheck only): '+e.message);return false;}
}
function reportCurrentOutline(repo){
 try{
   const product=realpathSync(repo),root=realpathSync(resolve(product,process.env.CARDIAC_CURRENT_OUTLINE_ROOT??'out/work/ordinary-current-outline'));
   const script=join(product,'tools/current-outline-witness.mjs');
   for(const [p,h] of [[script,'8d6f6cb3ba378d0805dd3e40a997a4780dd29b7c4854eba8dcb8e85157ae9dba'],[join(product,'tools/static-fingerprint.mjs'),'122ec475d68d6a36903e214395de8dafe5df0c4e039426e6c06c845655c75c3d']]){
     assert.equal(realpathSync(p),p,'Redirected outline reader');assert.equal(sha(read(p)),h,'Outline reader source drift');
   }
   const run=spawnSync(process.execPath,[script,product,root],{cwd:product,env:{PATH:process.env.PATH,HOME:process.env.HOME,LANG:'C'},
     encoding:'utf8',timeout:12000,killSignal:'SIGKILL',maxBuffer:128*1024});
   assert(!run.error&&run.status===0&&run.signal===null,'Outline originals or bound source rejected');
   const r=JSON.parse(run.stdout);assert.deepEqual([r.status,r.dist,r.physicalTabsPerPose,r.via,r.invoker,r.localChoice,r.returnVisibility,r.ringRGB],['VERIFIED',dist,2,'Model limits','Demo data',['A','B','C'],{Escape:true,touchClose:false},[231,188,119]]);
   const cells=[[375,667,false,879,13],[390,844,false,772,13],[375,667,true,879,5]];
   assert.deepEqual(r.cells.map(c=>[c.w,c.h,c.disabled,c.scroll,c.native]),cells);
   for(const c of r.cells){assert.deepEqual(c.rows,(c.disabled?[20]:[20,0,36]).map(top=>({top,count:c.disabled?433:432,unsafe:0,rows:[top+4,top+41],ink:c.disabled?236:229,inkBad:0})));}
   console.log('OUTLINE UI-015 VERIFIED (screen subcheck only): 3 reduced-motion Chromium cells, 7 tested inset poses; two Tabs via Model limits to Demo data; same-invoker Escape visibly focused, touch Close not focus-visible. Ring and label had 0 unsafe pixels by the recorded masks; local Hold/Keep A→B→C.');return true;
 }catch(e){console.log('OUTLINE UI-015 HOLD (screen subcheck only): '+e.message);return false;}
}
function reportCurrentPacing(repo){
 try{
   const product=realpathSync(repo),root=resolve(product,process.env.CARDIAC_CURRENT_PACING_ROOT??'out/work/ordinary-current-pacing');
   const script=join(product,'tools/current-pacing-witness.mjs');
   assert.equal(realpathSync(script),script,'Redirected pacing reader');
   assert.equal(sha(read(script)),'4b7ea2c17e1341e9bcfe4d407165b97a2f79e80ade6d0148938598586f2e2116','Pacing reader source drift');
   assert.equal(sha(read(join(product,'tools/static-fingerprint.mjs'))),'122ec475d68d6a36903e214395de8dafe5df0c4e039426e6c06c845655c75c3d','Fingerprint reader drift');
   const run=spawnSync(process.execPath,[script,product,root],{cwd:product,env:{PATH:process.env.PATH,HOME:process.env.HOME,LANG:'C'},
     encoding:'utf8',timeout:12000,killSignal:'SIGKILL',maxBuffer:128*1024});
   assert(!run.error&&run.status===0&&run.signal===null,run.stderr?.trim()||'Pacing replay failed');
   const r=JSON.parse(run.stdout);assert.deepEqual(r,{status:'VERIFIED',source:rev,dist,viewport:[1920,1080],workerStarts:3,originalPNGs:6,screenAggregate:'HOLD',clinicalOrAestheticApproval:false});
   console.log('DESKTOP PACING VERIFIED (screen subcheck only): PL-1 → PL-3 → PL-4, three trusted Runs / three worker starts. No-cut: Site 1 (1 site, 3 loops), then all 26 sites (3 loops). Recorded v2: 26 sites, 0 loops, 2 lines, 46 mm, 14 points; comparison retains the full baseline. Six native 1920×1080 originals.');
 }catch(e){console.log('DESKTOP PACING HOLD (screen subcheck only): '+e.message.split('\n')[0]);}
}
export function currentScreenAggregate(repo='.',evidence){
 // Independent even if the native sweep is absent. Neither result can
 // substitute for the other; pacing cannot change any aggregate or visual row.
 reportCurrentPacing(repo);
 let result;
 try{result=currentScreenComponents(repo,evidence);}catch(e){reportCurrentManual(repo);reportCurrentGallery(repo);reportCurrentOutline(repo);throw e;}
 console.log('NATIVE COVERAGE VERIFIED (screen subcheck only): '+result.native.folders.standard.native+' standard + '+result.native.folders.fold.native+' FI-4; all original files verified.');
 if(result.guide.status==='VERIFIED')console.log('TIMED GUIDE VERIFIED (screen subcheck only): '+(result.guide.activeMs/1000).toFixed(4)+' active seconds; 12 routes, 4 captions, 2 workers; directory, v1 and same canvas restored.');
 else console.log('TIMED GUIDE HOLD (screen subcheck only): '+result.guide.reason);
 const verified=reportCurrentManual(repo),gallery=reportCurrentGallery(repo),outline=reportCurrentOutline(repo),manual='four independent guarded local handoffs and press states';
 const pending=result.unresolved.split('; ');assert(pending.includes(manual));
 const old='outline focus and gallery/fallback journeys';assert(pending.includes(old));
 const outlineHold=outline?'outline focus beyond the tested UI-015 invoker/return paths and inset cells':'outline focus';
 const galleryHold=gallery?'; other gallery configurations, opener-focus restoration and visual fidelity':' and gallery/fallback journeys';
 const held=pending.filter(s=>!verified||s!==manual).map(s=>s===old?outlineHold+galleryHold:s);
 throw Error('Current protected journeys not verified: '+held.join('; '));
}
// The four independent screen sub-checks on their own, for a caller whose row is
// decided elsewhere. Each prints one VERIFIED/HOLD line; none can change a row,
// an aggregate or an exit code. Same order as currentScreenAggregate.
export function reportCurrentSubchecks(repo='.'){
 try{if(!appliesToCurrent(repo))return;}catch{return;} // an unreadable lineage reports nothing; the caller's row decides
 reportCurrentPacing(repo);reportCurrentManual(repo);reportCurrentGallery(repo);reportCurrentOutline(repo);
}
export function guardScreenAggregate(legacy,repo='.',evidence){
 if(appliesToCurrent(repo))return currentScreenAggregate(repo,evidence);
 // A rebase, unrelated private build or relabelled checkout cannot choose the legacy shortcut.
 assert.equal(git(repo,'merge-base',pin,'HEAD'),git(repo,'rev-parse','HEAD'),'Unregistered visitor lineage');
 assert.equal(git(repo,'diff','--name-only','HEAD','--','kit/evidence'),'','Historical profile files changed');
 return legacy();
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 if(process.argv[2]==='--components'){
   assert([5,6].includes(process.argv.length),'--components PRODUCT NATIVE_EVIDENCE [GUIDE_EVIDENCE]');
   const r=currentScreenComponents(...process.argv.slice(3));console.log(JSON.stringify(r,null,2));
   if(r.guide.status!=='VERIFIED')process.exitCode=1; // 0 certifies the two components, never the aggregate.
 }
 else{assert.equal(process.argv.length,4,'node tools/current-screen-witness.mjs PRODUCT EVIDENCE');console.log(JSON.stringify(replayCurrentNative(process.argv[2],process.argv[3]),null,2));}
}
