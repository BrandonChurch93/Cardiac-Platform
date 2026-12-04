// CPU-only ordinary replay. No actor, grant, witness, network, install, or product write.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {subject,dist,profile} from './platform.mjs';
import {complete} from './history.mjs';
import {project} from './acq/project.mjs';
import {galleryFacts} from './acq/gallery-check.mjs';
import {joinFloor,joinGallery} from './resource-subject-replay.mjs';

const eq=assert.deepStrictEqual;
export const names=Object.freeze(['ordinary.raw.json','floor.raw.json','gallery.raw.json','gallery.raw.json.gallery.png','gallery.raw.json.gallery-dom.png']);
const sha=b=>createHash('sha256').update(b).digest('hex');
const read=p=>{assert(fs.lstatSync(p).isFile(),'expected regular file: '+p);return fs.readFileSync(p);};
export function verifyDist(root,expected){
  const tree=(d,prefix='')=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>{
    const rel=prefix+e.name,p=path.join(d,e.name);
    if(e.isDirectory())return tree(p,rel+'/');
    const b=read(p);return [[rel,b.length,sha(b)]];
  });
  eq(expected.length,87);assert(fs.lstatSync(root).isDirectory());
  eq(tree(root).sort(([a],[b])=>a<b?-1:a>b?1:0),expected,'served inventory differs');
  eq(sha(JSON.stringify(expected.map(([p,,h])=>[p,h]))),dist,'wrong static fingerprint');
  return expected.find(([name])=>name==='probe/index.html')[2];
}
// The gate owner supplies this object from its registration, never from the raw directory.
export function registeredFiles(registration){
  assert.equal(profile,'integrated','ordinary receiver only accepts the integrated product profile');
  assert(registration && Object.getPrototypeOf(registration)===Object.prototype);
  const {subject:s,dist:d,files,bookingSha256}=registration;
  eq([s,d],[subject,dist],'wrong registered subject/distribution');
  assert(files && Object.getPrototypeOf(files)===Object.prototype,'expected lead-registered file digests');
  const digest=h=>typeof h==='string' && /^[a-f0-9]{64}$/.test(h);
  if(bookingSha256!==undefined)assert(digest(bookingSha256),'invalid optional confirmed booking digest');
  const hashes=new Map(Object.entries(files));
  for(const [name,h] of hashes)assert(names.includes(name)&&digest(h),'unexpected name or invalid registered digest');
  return hashes;
}
function verified(dir,map,name){assert(names.includes(name));const b=read(path.join(dir,name));eq(sha(b),map.get(name),'collection fingerprint mismatch: '+name);return b;}
export function selectedIdentity(scope,r){
  eq([r.subject,scope==='probe'?r.distTreeSha256:r.dist],[subject,dist],'wrong product or dist: '+scope);
}
const nat=(v,min=0)=>{assert(Number.isSafeInteger(v)&&v>=min,'invalid count or ceiling');return v;};
const targets=t=>{const a=Object.values(t);assert(a.length);return ['calls','triangles'].map(k=>nat(a.reduce((n,r)=>n+nat(r[k]),0)));};
const ceil=(n,q)=>q*Math.ceil(n/q);
// A componentwise maximum need not have occurred simultaneously. Index names follow the actor.
export function analyze(scope,tier,frames,c,suggested=null){
  assert(frames.length);const keys=['calls','triangles','logicalImageBytes'];
  const cap=Object.fromEntries(['maxDrawCalls','maxTriangles','maxTextureMb'].map(k=>[k,nat(c[k],1)]));
  const limits=[cap.maxDrawCalls,cap.maxTriangles,nat(cap.maxTextureMb*1e6)];
  const peaks={};
  for(const f of frames){
    eq(f.v.length,3);for(const [i,k] of keys.entries()){
      const v=nat(f.v[i]);if(!peaks[k]||v>peaks[k].value)peaks[k]={value:v,firstFrame:nat(f.id)};
    }
  }
  const p=keys.map(k=>peaks[k].value),want={maxDrawCalls:ceil(1.25*p[0],4),maxTriangles:ceil(1.25*p[1],10000),
    maxTextureMb:suggested?nat(suggested.maxTextureMb,1):ceil(1.30*p[2]/1e6,4)};
  if(suggested)eq([want.maxDrawCalls,want.maxTriangles],[suggested.allFrameMaxCalls,suggested.maxTriangles]);
  const observedBreaches=keys.filter((k,i)=>p[i]>limits[i]),headroomShortfalls=Object.keys(want).filter(k=>want[k]>cap[k]);
  return {scope,tier,presentations:frames.length,peaks,configured:cap,observedBreaches,selectedHeadroom:want,
    imageHeadroomBasis:suggested?'canonical fixed bytes + 28 bytes per projected wide pixel':'observed logical image high-water only',
    headroomShortfalls,observedWithinCaps:!observedBreaches.length,selectedHeadroomWithinCaps:!headroomShortfalls.length};
}
export function probeRows(p,canonical,budgets){
  eq(canonical.results.map(r=>r.tier),['low','balanced','high','ultra']);
  return canonical.results.map(r=>{
    const row=analyze('probe',r.tier,p.terminal[r.tier].map(v=>({id:v.n,v:[...targets(v.targets),v.imagePeak]})),budgets[r.tier],r.suggested);
    eq(row.peaks.logicalImageBytes.value,r.explicitPeakBytes);
    return {...row,samplesPerPresentation:r.samples,coldDraws:r.cold,warmDraws:r.warm,
      warmPresentations:p.terminal[r.tier].length-1,observedBacking:r.backing};
  });
}
export const floorRow=(f,cap)=>analyze('wide floor','balanced',f.frames.map(v=>({id:v.n,v:[...targets(v.targets),v.framePeak]})),cap);
export function galleryRow(g,cap){
  let high=0;
  const events=g.frames.map(v=>{
    const ids=new Set(v.allocations.map(a=>a[0]));eq(ids.size,v.allocations.length,'duplicate gallery allocation');
    eq(nat(v.currentImageBytes),nat(v.allocations.reduce((n,a)=>n+nat(a[2]),0)),'gallery allocation sum');
    assert(nat(v.imageHighWater)>=Math.max(high,v.currentImageBytes),'invalid gallery cumulative high-water');
    high=v.imageHighWater;return {id:v.seq,v:[...v.draws,high]};
  });
  return analyze('gallery','balanced',events,cap);
}
function group(scope,need,hashes,raw,check){
  const missing=need.filter(n=>!hashes.has(n));
  if(missing.length)return {scope,state:'INCOMPLETE',missingFingerprints:missing};
  try{
    const metrics=check(...need.map(n=>verified(raw,hashes,n)));assert(Array.isArray(metrics)&&metrics.length);
    const observedWithinCaps=metrics.every(r=>r.observedWithinCaps);
    const selectedHeadroomWithinCaps=metrics.every(r=>r.selectedHeadroomWithinCaps);
    return {scope,state:'MEASURED',observedWithinCaps,selectedHeadroomWithinCaps,fits:observedWithinCaps&&selectedHeadroomWithinCaps,metrics};
  }catch(e){return {scope,state:'INVALID',reason:String(e.message).split('\n')[0].slice(0,250)};}
}
export function replayOrdinaryBudgets({repo,served,raw,registration}){
  const hashes=registeredFiles(registration);
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'cardiac-reader-'));
  try{
    const htmlHash=verifyDist(served,JSON.parse(read(new URL('./dist-inventory.json',import.meta.url))));
    const git=(...args)=>execFileSync('git',['--no-replace-objects','-C',repo,...args]);
    eq(git('rev-parse',subject+'^{commit}').toString().trim(),subject);
    const cfg=JSON.parse(git('show',subject+':config/showcase.json'));
    const open=(scope,bytes)=>{const r=JSON.parse(bytes);selectedIdentity(scope,r);assert(!r.failure);
      eq(scope==='probe'?r.chromium:r.browserVersion,'156.0.8078.48');complete(scope,r,r.terminal);return r;};
    const scopes=[
      group('probe',[names[0]],hashes,raw,pb=>{
        const p=open('probe',pb);eq(p.probeHtmlSha256,htmlHash);eq(p.viewport,{width:832,height:840});eq(p.deviceScaleFactor,2);eq(p.framesRequested,90);
        eq(p.ledgerRevision,'native-level-query-v1');eq(p.passing,true);
        assert(p.args.includes('--use-angle=swiftshader'));assert(p.rows.every(r=>typeof r.renderer==='string'&&r.renderer.includes('SwiftShader')));
        const input=path.join(temp,'raw.json'),out=path.join(temp,'canonical.json');fs.writeFileSync(input,pb,{flag:'wx'});
        execFileSync(process.execPath,[fileURLToPath(new URL('./probe/reconcile.mjs',import.meta.url)),input,out],{cwd:repo,env:{...process.env,GIT_NO_REPLACE_OBJECTS:'1',CARDIAC_QA_PROFILE:'integrated'},stdio:'pipe'});
        const c=JSON.parse(read(out));eq([c.rawSha256,c.subject,c.distTreeSha256,c.offlineValidation],[sha(pb),subject,dist,'PASS']);
        return probeRows(p,c,cfg.perf.budgets);
      }),
      group('floor',[names[1]],hashes,raw,fb=>{const f=open('floor',fb);joinFloor(f,project(f,fb));return [floorRow(f,cfg.perf.budgets.balanced)];}),
      group('gallery',names.slice(2),hashes,raw,(gb,png,dom)=>{const g=open('gallery',gb);eq(sha(png),g.gallery.pngSha256);eq(sha(dom),g.gallery.domShotSha256);
        galleryFacts(g);joinGallery(g,png,dom);return [galleryRow(g,cfg.perf.budgets.balanced)];})
    ];
    const measured=scopes.filter(s=>s.state==='MEASURED').length,fits=measured===3&&scopes.every(s=>s.fits);
    return {schema:'ordinary-budget-replay/v1',subject,dist,...(registration.bookingSha256?{bookingSha256:registration.bookingSha256}:{}),
      complete:measured===3,observedWithinCaps:measured===3?scopes.every(s=>s.observedWithinCaps):null,
      selectedHeadroomWithinCaps:measured===3?scopes.every(s=>s.selectedHeadroomWithinCaps):null,
      files:Object.fromEntries(hashes),provenance:'lead booking and lead-supplied at-collection fingerprints; not independently witnessed',
      status:fits?'MEASURED — within configured caps and selected headroom':measured===3?'MEASURED — HOLD; inspect component breaches/shortfalls':measured?'PARTIAL — no full three-workload result':'NOT RECORDED',
      fits,scopes,hardware:'unknown',firstPublicSiteDownload:'unknown; not measured by these local actors',
      aggregate:'not evaluated; installed and Phase 1 status unchanged'};
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
