// CPU only. Exact independent ordinary synthetic handoffs, not a medical, screen or operator sign-off.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync as read,readdirSync as ls,statSync,realpathSync} from 'node:fs';
import {join,relative,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {staticFingerprint} from './static-fingerprint.mjs';

const rev='3cfaebd6152eb6ca86e9bc46c5a6e6d857cba702', lineage='66ee60a6591c287b9278ca79c9d6d7c40e0c97b1';
const dist='f6bdd7aaec473265e1e5080822cf360e52bfc20cd5e1d846ce554594878db3e8';
const productManifest='627242ba83ec4bb795812c3bba92cfb2570285a1734f8cd5873d12ee1fc13625';
const locks=[
 [375,667,'reduce','a892332c712712acfa710b4ae5340d27373fbe14d872333929028701becbfb86','78d41902ae74f4f5ce64fee15f308ac15b30b24ffd23a13751fa989fe565d55a'],
 [390,844,'reduce','68f1403f35f14344be76f5f356058992da88f47982539a3468a2efb3a2b29c03','45b4b2550afa34ee79bfda9fb8dc21b874e666889d10469fdb304d445f24ac51'],
 [375,667,'no-preference','e8e8cad769fb2a575faf691811d5293f82f520a35f238da9a6d887a92a97120c','57c2ad0668201515fb10ba64f77e174812a46695fbaf3a8bfef174a716e68140'],
 [1920,1080,'reduce','a66ba43069326566441ee31bab1dea4f4b99a637722623c17aa06749a1a489a7','bb0510fd1cbed7a6480093a6695d720a0eb1ceba881a126c0ee0cd18fcd5f87a']
];
const sha=b=>createHash('sha256').update(b).digest('hex'), eq=assert.deepEqual;
const git=(repo,...args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8'}).trim();
const name='priorbeat-c-0417-v2-demo-handoff.json',fileSHA='ffb6db8e42b8d92cff01c2dc577f3935774913c58a738030495e37329cb04442';
const route='/app/case/c-0417/handoff/export/', states=['ordinary-immediate','ordinary-next-paints','ordinary-settled','held-immediate','held-eight-paints','release-cancelled','keyboard-focus','keyboard-space-down'];
function original(root,p){
 assert(p&&!p.split('/').some(s=>['','.','..'].includes(s)),'Invalid evidence path');
 const file=realpathSync(join(root,p));assert.equal(relative(root,file),p,'Redirected original: '+p);assert(statSync(file).isFile());return read(file);
}
function manifest(b){
 const m=new Map();for(const line of b.toString().trimEnd().split('\n')){
  const [,h,p]=/^([0-9a-f]{64})  (.+)$/.exec(line)??[];assert(h&&p&&!m.has(p),'Invalid manifest');m.set(p,h);
 }return m;
}
async function product(root){
 const repo=realpathSync(root),inputs=['config','src','index.html','vite.config.ts','package.json','package-lock.json','tools/route-files.mjs','tools/credits.mjs'];
 assert.equal(git(repo,'merge-base',lineage,'HEAD'),lineage,'Wrong product lineage');
 assert.equal(git(repo,'diff','--name-only',rev,'--',...inputs),'','Product input drift');
 assert.equal(git(repo,'ls-files','--others','--exclude-standard','--',...inputs),'','Untracked product inputs');
 assert.equal(staticFingerprint(join(repo,'dist')),dist,'Wrong live product distribution');
 for(const p of ['config/showcase.json','src/engine/index.mjs','src/engine/geometry.mjs','src/engine/grid.mjs','src/engine/wall.json']){
   assert(original(repo,p).equals(execFileSync('git',['-C',repo,'show',rev+':'+p],{maxBuffer:8<<20})),'Solver/input differs: '+p);
 }
 return {repo,engine:(await import(pathToFileURL(join(repo,'src/engine/index.mjs')))).engine,cfg:JSON.parse(original(repo,'config/showcase.json'))};
}
function sitting(root,{repo,engine,cfg}){
 root=realpathSync(root);
 const mb=original(root,'SHA256SUMS'),lock=locks.find(l=>l[3]===sha(mb));assert(lock,'Unregistered sitting manifest');
 const [w,h,motion,,raw]=lock,mobile=w<600, m=manifest(mb), loaded=new Map();
 for(const [p,h] of m){const b=original(root,p);assert.equal(sha(b),h,'Original SHA-256 mismatch: '+p);loaded.set(p,b);}
 const json=p=>JSON.parse(loaded.get(p)),r=json('evidence/receipt.json'),pixel=json('evidence/pixel-receipt.json');
 assert.equal(m.get('evidence/receipt.json'),raw);assert.equal(m.get('product.sha256'),productManifest);
 const pm=manifest(loaded.get('product.sha256'));for(const [p,h] of pm)if(p.startsWith('dist/'))assert.equal(sha(original(repo,p)),h,p);
 assert.equal([...pm.keys()].filter(p=>p.startsWith('dist/')).length,70);
 eq([r.checkout,r.bundle,r.appTree,r.browserVersion],[rev,dist,git(repo,'rev-parse',rev+':src/app'),'156.0.8078.48']);
 eq([r.viewport,r.reducedMotion,r.insets],[[w,h],motion,mobile?[20,0,34,0]:[0,0,0,0]]);
 const a=r.actualEnvironment;eq([a.viewport,a.visual,a.dpr,a.touch,a.reduced],[[w,h],[w,h,1],1,mobile?1:0,motion==='reduce']);
 eq([pixel.product,pixel.bundle,pixel.viewport,pixel.reducedMotion],[rev,dist,[w,h],motion]);
 // Hash-bind helper bytes but never execute the archived capture harness. Its
 // request guard admits only same-origin GET and its guide observer records marks.
 eq(r.guideEntries,[]);eq(r.violations,[]);assert(r.requests.length>0&&r.requests.every(([t,p])=>['document','script','stylesheet'].includes(t)&&/^\/(app\/|assets\/)/.test(p)&&!p.includes('..')));
 assert(r.routes.every(p=>p.startsWith('/app/')&&!/[?#]/.test(p)));assert.equal(r.routes[0],'/app/');
 const guids=ls(join(root,'downloads'));assert.equal(guids.length,1,'Final download census');const [guid]=guids;
 assert.match(guid,/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/);
 const db=loaded.get('downloads/'+guid),saved=loaded.get('evidence/'+name);
 assert(db&&saved&&db.equals(saved),'Actual browser-managed GUID bytes must equal saved event file');
 // The first packet has no separate closure listing. Its actual archived GUID
 // directory and files are still enumerated and hash-checked above, never inferred.
 if(loaded.has('closure.txt'))assert(loaded.get('closure.txt').toString().trimEnd().endsWith('Remaining browser-managed files:\n'+fileSHA+'  downloads/'+guid));
 eq(r.downloads,[{name,bytes:2335,sha256:fileSHA}]);eq([db.length,sha(db),r.pillFileCount],[2335,fileSHA,1]);
 const f=JSON.parse(db),v=cfg.cases.wren.plans.v2,st=r.rawStages,g=r.guardSamples;
 eq([f.schema,f.plan.version,f.plan.provenance,f.plan.lines,f.plan.lengthMm,f.plan.points,f.plan.recordedResult],
    ['priorbeat.demo-handoff/1','v2','recorded demo plan',v.lines.value,v.length.value,v.points.value,v.result.value]);
 eq(f.plan.targets,v.lineList.map(l=>({name:l.name,location:l.place,lengthMm:l.length.value,points:l.points.value})));
 eq([f.approval.source,f.approval.what,f.approval.who,f.approval.when,f.transfer.mode,f.transfer.recordedTime],
    ['this sitting','Signed in this sitting.',v.who,null,'local demo download; no network transmission',null]);
 eq(f.twin.syntheticOutlineReview.map(c=>[c.id,c.slice,c.decision,c.selectedContour,c.history]),[
  ['A',97,'correct','4b1f8c99',['hold','correct']],['B',142,'correct','e9a97f15',['keep','correct']],
  ['C',177,'correct','4d640331',['correct']],['D',212,'correct','3b051f5d',['correct','keep','correct']]]);
 const captions={hold:'Held for recheck',keep:'Proposed outline',correct:'Reconstructed edge'};
 for(const c of f.twin.syntheticOutlineReview) assert(st.unsigned.visible.includes(
  c.id+' · Slice '+c.slice+' · '+c.structure+'\n'+c.history.map(k=>captions[k]).join(' → ')+' · '+c.selectedContour));
 assert(st.unsigned.visible.includes('All four reconstructed outlines were accepted. No signature has been added.'));
 assert(st.twinSign.visible.includes('Twin v3 signed.'));assert(st.localSign.visible.includes('Signed in this sitting.'));
 assert(st.recordedSheet.visible.includes('This sheet uses the recorded plan.'));eq(st.localSign.controls[0][1],'v2');eq(st.recordedSheet.controls[0][1],'v2');
 const hasClick=(s,text)=>s.manual.events.some(e=>e.name==='click'&&e.trusted===true&&e.text===text);
 assert(hasClick(st.twinSign,'Sign off the twin')&&hasClick(st.localSign,'Sign this plan in this sitting'));
 const stages=['sketchRefusal','wrongID','wrongSurname','dock'];eq(Object.keys(g),stages);
 for(const [i,k] of stages.entries()){
  const z=g[k],s=st[k];eq([s.route,s.screen,z.route,z.downloads,z.dock,z.downloadButton],[route,'HO-3',route,+(i===3),+(i===3),+(i>0)]);
  eq(s.controls.map(c=>c[1]),z.fields);
  const issued=s.manual.events.filter(e=>e.route===route&&((e.name==='click'&&e.text==='Download demo handoff')||(e.name==='submit'&&e.role==='FORM')));
  eq(issued.map(e=>[e.name,e.trusted]),Array.from({length:i},()=>[['click',true],['submit',true]]).flat());
  for(let n=1;n<issued.length;n++)assert(issued[n].time>=issued[n-1].time);
 }
 assert(st.sketchRefusal.visible.includes('A wall sketch cannot be signed or exported'));assert(hasClick(st.sketchRefusal,'Export'));eq(g.sketchRefusal.fields,[]);
 const [n,id]=[f.identity.name,f.identity.caseId],wi=g.wrongID.fields,ws=g.wrongSurname.fields;
 assert(wi[0]===n&&wi[1]!==id&&ws[0].split(' ')[0]===n.split(' ')[0]&&ws[0].split(' ').at(-1)!==n.split(' ').at(-1)&&ws[1]===id);
 for(const k of ['wrongID','wrongSurname']){eq(g[k].alert,['Name or case ID does not match the demo record. Nothing was downloaded.']);assert(st[k].visible.includes(g[k].alert[0]));}
 eq(r.poses['sketch-refusal-centered'].receipt,null);eq(r.poses['before-valid-download'].receipt,null);
 eq(g.dock.fields,['','']);assert(st.dock.visible.includes('Local demo dock · Plan v2, Twin v3'));
 // Worker messages retained primitive projections and result keys, not object-valued arrays.
 // Compare these plus the actually displayed array-derived results; never attest unlogged payload bytes.
 const runs=r.trace.runs;eq(runs.map(x=>[x.kind,x.w,x.requestId]),[['send',1,'case-run'],['reply',1,'case-run'],['send',2,'case-run'],['reply',2,'case-run']]);
 eq(st.baseline.manual.runs,runs.slice(0,2));eq(st.result.manual.runs,runs);
 eq(runs[0].paths,[]);assert(runs[2].paths.length===2);eq(r.workerTargets.length,2);
 eq(st.chart.paths.map(line=>line.split(' ').map(point=>point.split(',').map(Number))),runs[2].paths);
 const starts=r.trace.events.filter(e=>e.name==='click'&&e.text==='Run local study');
 eq(starts.map(e=>[e.route,e.trusted]),['start','run'].map(k=>['/app/case/c-0417/plan/'+k+'/',true]));
 const workerSHA='6230e903f922dcdb13d2060413c8f1bffb00c71aa821af72d09b87fd61975dca';
 const workers=[st.baseline,st.result].map((s,i)=>{
  const u=new URL(r.workerTargets[i]);eq([u.origin,u.pathname,u.search],[`http://127.0.0.1:${r.scratch.port}`,'/assets/worker-C7rcLv4u.js','']);assert.equal(pm.get('dist'+u.pathname),workerSHA);
  const send=runs[i*2],reply=runs[i*2+1];eq([send.caseId,reply.type],['c-0417','result']);assert(starts[i].time<=send.time&&send.time<reply.time);
  const o=engine(send.caseId,send.paths);eq(reply.fields,Object.keys(o));eq(reply.summary,Object.fromEntries(Object.entries(o).filter(([,v])=>v===null||['number','string','boolean'].includes(typeof v))));
  for(const [l,value] of [['Sites tested',o.tested.length],['Loops found',o.loops.length],['Lines',o.lines.length],['Length',o.totalLengthMm+' mm'],['Points',o.pointCount]])assert(s.visible.includes(l+'\n'+value+'\n'));
  for(const loop of o.loops)assert(s.visible.includes(loop.name+' · '+loop.ms+' ms'));
  return [o.tested.length,o.loops.length,o.totalLengthMm,o.pointCount];
 });eq(workers,[[26,3,0,0],[26,1,16.899494936611667,7]]);
 const poseFiles=Object.entries(r.poses).map(([k,p])=>[k+'.png',p.screenshotSha256]);eq(Object.keys(r.pill),states);eq(Object.keys(pixel.states),states);
 const allPNG=[...poseFiles,...states.map(k=>[r.pill[k].file,r.pill[k].sha256])];assert.equal(allPNG.length,15);
 eq(ls(join(root,'evidence')).filter(p=>p.endsWith('.png')).sort(),allPNG.map(v=>v[0]).sort());
 for(const [p,hsh] of allPNG){const b=loaded.get('evidence/'+p);eq([sha(b),b.subarray(0,8).toString('hex'),b.readUInt32BE(16),b.readUInt32BE(20)],[hsh,'89504e470d0a1a0a',w,h]);}
 let end=-1;for(const [i,k] of states.entries()){
  const p=r.pill[k],last=p.events.at(-1),px=pixel.states[k];assert(p.t>end&&p.afterScreenshotT>=p.t,'Not separate observations');end=p.afterScreenshotT;
  eq([p.file,px.file,px.sha256,p.hit,p.receipt,p.focused,p.focusVisible,p.active],
    ['pill-'+k+'.png',p.file,p.sha256,true,true,true,i>=6,[mobile,false,false,!mobile,!mobile,false,false,true][i]]);
  eq(p.values,['','']);eq(last.kind,['click','click','click',mobile?'touchstart':'pointerdown',mobile?'touchstart':'pointerdown',mobile?'touchcancel':'pointerdown','focusin','keydown'][i]);
  if(i<3||(!mobile&&i<6))eq(last.type,mobile?'touch':'mouse');
  if(!mobile)assert(!p.events.some(e=>e.kind.startsWith('touch')));
 }
 eq(r.checks.receiptRestored,true);eq(r.poses['returned-handoff'].receipt.text,r.poses['normal-success'].receipt.text);
 assert(r.poses['returned-handoff'].receipt.text.includes('Local demo dock'));assert(r.trace.events.some(e=>e.trusted&&e.text==='Open notifications →'));
 const tail=['/app/notifications/',route,...(mobile?['/app/case/c-0417/handoff/room/',route]:[])];eq(r.routes.slice(-tail.length),tail);
 if(mobile){const d=r.checks.recordedDeliveryDrill;eq([r.checks.checklistBack,d.initiallyOpen,d.opened,d.closed,d.downloads],[true,false,true,true,1]);assert(d.text.includes('Historical demo record only'));assert(r.touch.some(e=>e.hit&&e.at==='Room checklist after real swipes'));}
 else{eq(r.checks.checklistBack,undefined);eq(r.checks.recordedDeliveryDrill,undefined);}
 return {profile:r.scratch.paths.profile,guid,raw,cell:w+'x'+h+'/'+motion,workers,nativePoses:15,pressStates:8,phoneDrillAndChecklist:mobile};
}
export async function replayCurrentManual(repo,roots){
 assert(Array.isArray(roots)&&roots.length===4,'Four original sitting directories required');
 assert.equal(new Set(roots.map(p=>realpathSync(p))).size,4,'Four distinct sitting directories required');
 const p=await product(repo),rows=roots.map(r=>sitting(r,p));
 for(const k of ['raw','cell','profile','guid'])assert.equal(new Set(rows.map(r=>r[k])).size,4,'Four distinct authenticated '+k+' values required');
 return {status:'VERIFIED',scope:'four guarded synthetic local handoffs only',distribution:dist,screenAggregate:'HOLD',broadOperator:'HOLD',
   rows:rows.map(({profile,guid,...v})=>v),limits:'0/0/0/1 is the cumulative saved-event count and observed dock, not four directory enumerations. Only the final browser-managed GUID directory was enumerated. Worker URL mapped to verified local bytes, not wire bytes. No external delivery, clinical validation, physical handset, overall appearance or other protected journeys.'};
}
// Optional integration snippet: append the independently replayed narrow component.
// Never alter a resource row, infer screen coverage, or convert an existing HOLD to PASS.
export async function withCurrentManual(components,repo,roots){
 assert.equal(components.aggregate,'HOLD','A held parent aggregate is required');
 const clause='four independent guarded local handoffs and press states';
 const pending=components.unresolved.split('; ');assert(pending.includes(clause),'Missing standalone manual family');
 let manual;try{manual=await replayCurrentManual(repo,roots);}catch(e){manual={status:'HOLD',reason:e.message};}
 const unresolved=manual.status==='VERIFIED'?pending.filter(v=>v!==clause):pending;
 assert(unresolved.length>0,'Other protected journeys cannot be cleared here');
 return {...components,manual,aggregate:'HOLD',broadOperator:'HOLD',unresolved:unresolved.join('; ')};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 console.log(JSON.stringify(await replayCurrentManual(process.argv[2],process.argv.slice(3)),null,2));
}
