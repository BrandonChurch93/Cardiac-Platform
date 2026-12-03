// CPU-only companion; does not run or replace the Phase 1 gate. From this repo:
// node tools/resource-subjects.mjs DIST RAW_DIR
// RAW_DIR: ordinary.raw.json (unmodified run.mjs output) + canonical.json,
// floor.raw.json + floor.projection.json, gallery.raw.json + its two original
// .gallery.png and .gallery-dom.png companions, and b4/{warm-ledger.json,
// 2-checkpoint.json,try3-source-spec.json}. No network or browser; no file output
// except a temporary canonical ordinary reconciliation, removed on every exit.
// Trust root is reviewed source below, NOT a manifest next to the raw data.
// No private trace, helper, derived JSON or raster belongs in public Git.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {staticFingerprint} from './static-fingerprint.mjs';
import {decodeProbeCode} from '../src/probe/code.js';
import {joinFloor,joinGallery} from './resource-subject-replay.mjs';

export const pins=Object.freeze({
  publicCommit:'66ee60a6591c287b9278ca79c9d6d7c40e0c97b1',
  publicDist:'f6bdd7aaec473265e1e5080822cf360e52bfc20cd5e1d846ce554594878db3e8',
  atlas:'923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc',
  packed:'d9e098094e2f91cdb615cbb22d8dae11034b3a09f06a58e49a2cea7092dcf3b8',
  floorSource:'ac72bea2474069b6a1c27ce5a7460eb1f80b4089d457f34694695fd516e45605',
  b4Carrier:'8d16baa9e14c690ee0b7d54d244270101366c08e782ece78b573a47cf3ea9691',
  b4Profile:'3c7b85a0346f4216edfbdab55acad76c54569e4a7a63b014a6f8abb1dce7e94e',
  b4Stage:'b06814d7f3bd44913a561ae30fa5f9abccbfcc16da05ed75800252ee5ee73860',
  b4Checkpoint:'b2ee17e5ee21ec9a9b2bb994dc84df05022b16399de7741682a21e1050ecf736',
  b4Warm:'4c6e88ab0de725d79d556b7de422d61b4de63819db20151f5f5fbf2925fe9741',
  ordinaryRaw:'b9a4254c92a525e1ecf572fecb2dd333082fda2979de8435f401d6f3c3604cbc',
  ordinaryCanonical:'a03c7e6efcd6deba0003494acf25065f9de6de40923ac06e8b831e66780f559e',
  floorRaw:'954fda713585d93c3054e294b9eb6e23c00f1cdc1f53001d666b14b4b913258d',
  floorProjection:'2f2dca87fbacf9097119409f10adcd0fc45f06a0bbabe51c31f5f0153979bd55',
  galleryRaw:'c2bd1b8641fd018f72aa3108dcadb6edaa06e3f9bcbc88e3b38f2829142ea54f',
  galleryPng:'5b6920a87c9048f3c2293028e2cd3e7b4b60649ff880ee03d0b49a09a5908061',
  galleryDom:'917bd309a03aaa8ba02c742b9a873bc30d543ae6c75f4e94bda553274383ac18',
});
const sha=b=>createHash('sha256').update(b).digest('hex');
const json=b=>JSON.parse(b);
const tiers=['low','balanced','high','ultra'];
const nat=(x,min=0)=>{assert(Number.isSafeInteger(x)&&x>=min,'invalid integer count');return x;};
const ceiling=(value,quantum)=>quantum*Math.ceil(value/quantum);
const totals=t=>Object.values(t).reduce((a,p)=>({calls:a.calls+nat(p.calls),triangles:a.triangles+nat(p.triangles)}),{calls:0,triangles:0});
const same=(a,b,label)=>assert.deepEqual(a,b,label);
function identity(r){same(r.subject,pins.publicCommit,'wrong ordinary source');same(r.distTreeSha256,pins.publicDist,'wrong public dist');}
function reviewed(bytes,tag){assert(tag,'no independently reviewed current raw SHA; retain HOLD');same(sha(bytes),tag,'raw digest does not match independent review');}
function peak(r){same(r.issues,[],'unresolved native issues');const resources=new Map(r.resources.map(x=>[x.id,x]));
  same(resources.size,r.resources.length,'duplicate native resource');const seen=new Set();let sum=0;
  for(const [id,n] of r.peakList){assert(resources.has(id)&&!seen.has(id),'missing/duplicate peak resource');seen.add(id);sum+=nat(n,1);}
  same(nat(r.peakBytes,1),sum,'peak live IDs do not sum');return sum;
}
const cfgFromSubject=()=>json(execFileSync('git',['show',pins.publicCommit+':config/showcase.json']));

// Check subjects and coverage before arithmetic. Canonical recomputation below
// still validates native field levels, indexed visibility, every pass and UI.
export function ordinaryFacts(r){
  identity(r);same(r.route,'/probe/','ordinary signed-out probe only');same(r.passing,true);
  same(r.ledgerRevision,'native-level-query-v1');same(r.atlasPreflight.sha256,pins.atlas);
  same(r.inputPreflight.packed.packedSha256,pins.packed);same(r.inputPreflight.glbSha256,pins.atlas);
  same(r.framesRequested,90);same(r.viewport,{width:832,height:840});same(r.deviceScaleFactor,2);
  same(r.errors,[]);same(r.external,[]);assert.match(r.label,/Check complete/);decodeProbeCode(r.code);
  same(r.rows.map(x=>x.tier),tiers);
  same(r.rows.map(x=>x.samples),[1,1,2,4],'wrong samples in four-tier native probe');
  for(const v of r.rows){same(v.frames,91);peak(v);assert(nat(totals(v.cold).calls,1));
    same(v.warmSignatures.reduce((a,x)=>a+nat(x.n,1),0),90,'incomplete moving warm score');
  }
}
export function policyRows(results,cfg){
  same(results.map(x=>x.tier),tiers);
  return results.map((r,i)=>{
    const key=r.tier,c=cfg.perf.budgets[key],t=cfg.perf.tiers[i],wide=cfg.layout.sizes.wide;
    same(t.id,key);same(r.samples,t.samples);const w=Math.floor(wide.width*t.pixelRatioMax),h=Math.floor(wide.height*t.pixelRatioMax);
    const measured={cold:r.cold,warm:r.warm,nativePeakBytes:nat(r.explicitPeakBytes,1)};
    const derived={maxDrawCalls:ceiling(1.25*Math.max(nat(r.cold.calls,1),nat(r.warm.calls,1)),4),
      maxTriangles:ceiling(1.25*Math.max(nat(r.cold.triangles,1),nat(r.warm.triangles,1)),10000),
      maxTextureMb:ceiling(1.30*(nat(r.fixedBytes)+28*w*h)/1e6,4)};
    same([derived.maxDrawCalls,derived.maxTriangles,derived.maxTextureMb],
      [r.suggested.allFrameMaxCalls,r.suggested.maxTriangles,r.suggested.maxTextureMb],'disagrees with canonical ordinary reconciliation');
    const policy={};for(const k of Object.keys(derived)){policy[k]=nat(c[k],1);assert(derived[k]<=policy[k],key+' exceeds published '+k);}
    return {tier:key,measured,derivedOrdinaryMinimum:derived,publishedPolicyCeiling:policy};
  });
}

// Raw floor schema v1: new private native capture, not a row copied from /probe/.
// A single balanced live canvas is followed through these ordered route states.
// Each state carries viewportCss, screen/section, native mirrorFbo (or null),
// backingPx, one completed cold/first-use and at least one warm signature, and
// peak resources in visitor-ledger format. Native mirror target, not a label
// or the renderer's aggregate, must receive the 11,053-indexed-triangle pass.
// Site S-4 uses the wave state without opening an app screen. The ordinary
// route emits screen="" and section="S-4"; never forge FI-4 to test a veto.
const states=[
 ['launch','FI-4','',true],['sibling','FI-3','',false],['site','','S-4',false],
 ['belowWidth','FI-4','',false],['belowHeight','FI-4','',false],['return','FI-4','',true],
];
export function floorFacts(r,ceilingPolicy){
  identity(r);same(r.schema,'ordinary-wide-floor/native-v1','distinct live floor trace required');
  same(r.tier,'balanced');same(r.samples,1);same(r.carrierSHA,pins.atlas);same(r.floorSourceSHA,pins.floorSource);
  same(r.external,[]);same(r.errors,[]);same(r.states.map(v=>v.stage),states.map(x=>x[0]));
  let context;const observed=[];
  for(const [i,v] of r.states.entries()){
    const [stage,screen,section,on]=states[i];same(v.screen,screen);same(v.section,section);
    const [w,h]=v.viewportCss.map(x=>nat(x,1));same(v.viewportCss.length,2);
    if(stage==='belowWidth'){same(w,1439);assert(h>=1080);}else if(stage==='belowHeight'){same(h,1079);assert(w>=1440);}
    else assert(w>=1440&&h>=1080,'not a wide control');
    same(v.backingPx.length,2);v.backingPx.forEach(x=>nat(x,1));
    assert(typeof v.contextId==='string'&&v.contextId.length);if(i===0)context=v.contextId;else same(v.contextId,context,'context changed');
    same(v.width,v.backingPx[0]);same(v.height,v.backingPx[1]);
    const eligible=v.screen==='FI-4'&&v.section===''&&w>=1440&&h>=1080;same(eligible,on);
    if(on)assert(typeof v.mirrorFbo==='string'&&v.mirrorFbo!=='default'&&v.mirrorFbo.length,'need native mirror FBO');
    else same(v.mirrorFbo,null);
    const n=v.warmSignatures.reduce((a,s)=>a+nat(s.n,1),0);assert(n>=1);same(v.frames,n+1);
    const checks=t=>{same(t.default,{calls:1,triangles:2});const p=Object.values(t);
      if(on)same(t[v.mirrorFbo],{calls:1,triangles:11053},'missing actual floor mirror draw');
      else assert(!p.some(q=>q.triangles===11053),'mirror ran on ineligible route');
      return totals(t);
    };
    const cold=checks(v.cold),warm=v.warmSignatures.map(s=>checks(s.targets));
    const expected=on?{calls:5,triangles:160559}:{calls:3,triangles:149504};
    for(const z of warm)same(z,expected,'wrong live wide pass topology');
    assert(cold.calls>=expected.calls&&cold.triangles>=expected.triangles);
    const imageBytes=peak(v);assert(cold.calls<=nat(ceilingPolicy.maxDrawCalls,1)&&cold.triangles<=nat(ceilingPolicy.maxTriangles,1),'wide observed first frame exceeds published policy');
    assert(imageBytes<=nat(ceilingPolicy.maxTextureMb,1)*1e6,'wide observed explicit bytes exceed published policy');
    observed.push({stage,firstDrawKind:i===0?'context cold':'first use in this route/viewport',firstDraw:cold,warm,peakBytes:imageBytes});
  }
  return {subject:'ordinary balanced FI-4 live branch only; not a four-tier probe or gallery acceptance',observed,ceilingPolicy};
}
function enrolled(dir,file,pin){
  const b=readFileSync(join(dir,file));same(sha(b),pin,file+' differs from reviewed bytes');return b;
}
function floorReceipt(dir){
  const raw=enrolled(dir,'floor.raw.json',pins.floorRaw);
  const p=json(enrolled(dir,'floor.projection.json',pins.floorProjection));
  identity(p);same(p.rawTraceSHA256,sha(raw),'projection belongs to another trace');
  for(const [path,pin] of [['src/world/room/heart-floor.ts',pins.floorSource],['src/world/heart/cardiac-atlas.glb',pins.atlas]]){
    same(sha(execFileSync('git',['show',pins.publicCommit+':'+path],{maxBuffer:8<<20})),pin,'wrong canonical floor input');
  }
  joinFloor(json(raw),p);
  return {...floorFacts(p,cfgFromSubject().perf.budgets.balanced),nativeSha256:pins.floorRaw,projectionSha256:pins.floorProjection};
}
function galleryReceipt(dir){
  const r=json(enrolled(dir,'gallery.raw.json',pins.galleryRaw));identity({subject:r.subject,distTreeSha256:r.dist});
  const png=enrolled(dir,'gallery.raw.json.gallery.png',pins.galleryPng);
  const dom=enrolled(dir,'gallery.raw.json.gallery-dom.png',pins.galleryDom);
  same([r.gallery.pngSha256,r.gallery.domShotSha256],[sha(png),sha(dom)],'raster association mismatch');
  return {...joinGallery(r,png,dom),nativeSha256:pins.galleryRaw,pngSha256:pins.galleryPng,domSha256:pins.galleryDom};
}

export function privateB4(dir){
  const load=(file,h)=>{const b=readFileSync(join(dir,file));reviewed(b,h);return json(b);};
  const stage=load('try3-source-spec.json',pins.b4Stage),c=load('2-checkpoint.json',pins.b4Checkpoint),raw=load('warm-ledger.json',pins.b4Warm);
  same(raw.length,1);const [l]=raw,f=c.info.fixture;
  same(f.geometrySHA,pins.b4Carrier);same(stage.routes.visitor.carrierSHA,pins.b4Carrier);
  same(c.actualPayloads['/balanced-model.glb'].sha256,pins.b4Carrier);same(f.primitiveTriangles,{'stable-C3':40001,'changed-upper':105001});
  same(f.profileSHA,pins.b4Profile);same(f.boundTextures,stage.primary.bindings);same(f.visitorTextures.distinctMaps,20);same(f.visitorTextures.distinctVolumes,2);
  same(f.rig.shadowSize,[2048,2048]);same([c.info.visitorTier,c.frame,c.info.samples,l.width,l.height,l.frames],['balanced',19,1,652,543,2]);
  same(l.warmSignatures,[{n:1,targets:l.cold}]);same(l.cold,{f1:{calls:2,triangles:145002},f2:{calls:2,triangles:145002},f3:{calls:1,triangles:2},default:{calls:1,triangles:2}});
  const bytes=peak(l);same(bytes,229920184);const {calls,triangles}=totals(l.cold);
  const screen=l.resources.filter(x=>x.attached&&x.width===l.width&&x.height===l.height);
  same(screen.map(x=>x.format).sort(),['DEPTH_COMPONENT24','RGBA16F','RGBA16F']);
  const scaled=screen.reduce((a,x)=>a+nat(x.bytes,1),0);same(scaled,19*l.width*l.height);
  const fixed=bytes-scaled,widePixels=2880*1620; // historical wide at balanced DPR 1.5, NOT a measured allocation
  const observedOnly={maxDrawCalls:ceiling(calls*1.25,4),maxTriangles:ceiling(triangles*1.25,10000),
    maxTextureMb:ceiling((fixed+28*widePixels)*1.30/1e6,4)};
  same(observedOnly,{maxDrawCalls:8,maxTriangles:370000,maxTextureMb:460});
  const policy=cfgFromSubject().perf.budgets.balanced;
  for(const k of Object.keys(observedOnly))assert(observedOnly[k]<=nat(policy[k],1),'private observed requirement exceeds published '+k);
  return {subject:'private B4 balanced only',frames:'one cold + one warm F19; not 90 moving frames',calls,triangles,explicitPeakBytes:bytes,
    derivedFromObservedF19Only:observedOnly,publishedBalancedPolicyCeiling:policy,wideProjectionPixels:widePixels,wideMeasured:false};
}

function ordinary(dir,dist){
  const path=join(dir,'ordinary.raw.json'),b=enrolled(dir,'ordinary.raw.json',pins.ordinaryRaw);
  const canonical=enrolled(dir,'canonical.json',pins.ordinaryCanonical),r=json(b);ordinaryFacts(r);
  same(r.probeHtmlSha256,sha(readFileSync(join(dist,'probe/index.html'))));
  // Use only canonical reconciliation code from this capture subject. Nothing
  // named by the receipt is used as executable code.
  for(const name of ['reconcile.mjs','inputs.mjs','visibility.mjs']){
    const path='src/scenes/visitor-budget/'+name;
    same(sha(readFileSync(path)),sha(execFileSync('git',['show',pins.publicCommit+':'+path])),'canonical replay source changed');
  }
  const tmp=mkdtempSync(join(tmpdir(),'ordinary-budget-'));
  try{
    const out=join(tmp,'canonical.json');execFileSync(process.execPath,['src/scenes/visitor-budget/reconcile.mjs',path,out],{stdio:'pipe'});
    const replay=readFileSync(out);assert(replay.equals(canonical),'canonical bytes differ from independent replay');
    const m=json(replay);same(m.rawSha256,sha(b));same(m.offlineValidation,'PASS');identity(m);
    return {subject:'ordinary four-tier probe only',rawSha256:m.rawSha256,canonicalSha256:sha(replay),
      physicalFrames:r.rows.reduce((n,v)=>n+v.frames,0),samplesPerTier:r.rows.map(v=>v.samples),
      rows:policyRows(m.results,cfgFromSubject())};
  }finally{rmSync(tmp,{recursive:true,force:true});}
}
export function validate(dist,dir){
  const check=fn=>{try{return {status:'verified',evidence:fn()};}catch(e){return {status:'HOLD',reason:e.message};}};
  const artifact=check(()=>{same(staticFingerprint(dist),pins.publicDist,'current served tree is not 66ee60a');return pins.publicDist;});
  const block={status:'HOLD',reason:'unverified public build'};
  const probes=artifact.status==='verified'?check(()=>ordinary(dir,dist)):block;
  const floor=artifact.status==='verified'?check(()=>floorReceipt(dir)):block;
  const gallery=artifact.status==='verified'?check(()=>galleryReceipt(dir)):block;
  const b4=check(()=>privateB4(join(dir,'b4')));
  const ok=[artifact,probes,floor,gallery,b4].every(x=>x.status==='verified');
  return {status:ok?'SUBJECT RECEIPTS VERIFIED':'HOLD',phaseOneGate:'NOT RUN; never certified here',artifact,ordinaryProbe:probes,wideFloor:floor,gallery,privateB4:b4};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  if(process.argv.length!==4){console.error('Usage: node tools/resource-subjects.mjs DIST RAW_DIR');process.exitCode=2;}
  else{const r=validate(resolve(process.argv[2]),resolve(process.argv[3]));console.log(JSON.stringify(r,null,2));if(r.status==='HOLD')process.exitCode=1;}
}
