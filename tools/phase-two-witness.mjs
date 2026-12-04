// Read back the current child process's outputs. No producer-receipt enrollment,
// historical digests, configurable success flags or replay from earlier runs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {lstatSync,readFileSync,realpathSync} from 'node:fs';
import {isAbsolute,join,relative,resolve} from 'node:path';
import {staticFingerprint} from './static-fingerprint.mjs';
export class NotRun extends Error {}
const hash=b=>createHash('sha256').update(b).digest('hex');
const shaPattern=/^[a-f0-9]{64}$/;
export function privateBytes(root,name,max){
  assert(typeof name==='string'&&!isAbsolute(name)&&!name.split(/[\\/]/).some(s=>!s||s==='.'||s==='..'),'Invalid witness path');
  const f=join(root,name),actual=realpathSync(f);
  assert.equal(relative(root,actual),name,'Redirected witness');const stat=lstatSync(f);
  assert(stat.isFile()&&stat.size>0&&stat.size<=max,'Invalid witness size/type: '+name);
  return readFileSync(f);
}
function png(bytes,sha,width,height){
  assert.match(sha,shaPattern);assert.equal(hash(bytes),sha,'Original PNG SHA-256 mismatch');
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(bytes.toString('ascii',12,16),'IHDR');
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[width,height]);
}
export function verifyObservation(name,r,pin,cfg,read){
  if(name==='determinism'){
    assert.deepEqual([r.commit,r.command,r.format,r.tier,r.fixture,r.load,r.ok,r.wallTimeHeld],
      [pin.source,name,'preview','draft','proof','normal',true,true]);
    const [a,b,c,d]=[r.previous,r.forward,r.repeat,r.fresh];
    assert.deepEqual([a.frame,b.frame,c.frame,d.frame],[19,42,19,42]);
    for(const v of [a,b,c,d]){assert.match(v.rgbaSha256,shaPattern);assert.match(v.pngSha256,shaPattern);
      assert.deepEqual([v.width,v.height],[cfg.formats.preview.width,cfg.formats.preview.height]);}
    for(const prop of ['rgbaSha256','pngSha256']){
      assert.equal(a[prop],c[prop]);assert.equal(b[prop],d[prop]);assert.notEqual(a[prop],b[prop]);
    }
    const file=read('independent-frame.png',32<<20);
    assert.equal(file.length,d.bytes);png(file,d.pngSha256,d.width,d.height);
    return 'proof fixture repeatability only (not film shots or blockout): fixed/forward/reverse/fresh and held clock; fresh PNG verified';
  }
  assert.equal(r.rev,pin.source);assert.equal(r.passed,true);assert.deepEqual(r.errors,[]);
  if(name==='screens'){
    assert(!r.provenance,'Derived or partial run is not the named standard check');assert.equal(r.bundleSha256,pin.dist);
    const targets=[...cfg.site.sections.map(s=>[s.code,cfg.routes.site+'#'+s.code.toLowerCase()]),...cfg.screens.map(s=>[s.code,cfg.routes.app+s.address])];
    const expected=Object.entries(cfg.layout.sizes).flatMap(([size,vp])=>targets.map(([code,path])=>({size,vp,code,path})));
    for(const n of [r.expected,r.captured,r.clean,r.attempted,r.rows.length])assert.equal(n,expected.length);
    for(const [i,t] of expected.entries()){
      const x=r.rows[i],name=t.size+'/'+t.code+'.png';
      assert.deepEqual([x.size,x.code,x.path,x.viewport,x.png,x.faults],[t.size,t.code,t.path,t.vp,name,[]]);
      png(read(name,48<<20),x.sha256,t.vp.width,t.vp.height);
    }
    return expected.length+' original screen PNGs + full clean audit';
  }
  assert.equal(name,'guided');assert(!r.failure);
  const g=cfg.guidedCase,route=code=>cfg.routes.app+cfg.screens.find(s=>s.code===code).address;
  assert.deepEqual(r.obs.routes.map(s=>[s.code,s.path]),g.steps.flatMap(s=>s.screens.map(c=>[c,route(c)])));
  assert.deepEqual(r.obs.captions,g.steps.map(s=>s.caption));
  assert(Math.abs(r.activeMs-g.seconds*1000)<=g.toleranceSeconds*1000);
  assert.deepEqual(r.viewport,cfg.layout.sizes.phone);assert.equal(r.workers.length,2);
  for(const a of [r.outside,r.downloads,r.downloadFiles,r.requestsOtherThanRead])assert.deepEqual(a,[]);
  assert.deepEqual(r.pictures.map(p=>p.file),['phone-guided-chart.png','phone-guided-before-after.png']);
  for(const p of r.pictures)png(read(p.file,24<<20),p.sha256,r.viewport.width,r.viewport.height);
  return 'timed native journey and both original guide PNGs';
}
const stamp=p=>{try{const s=lstatSync(p,{bigint:true});assert(s.isFile(),'Non-regular producer output: '+p);return [s.ino,s.ctimeNs,s.mtimeNs].join('/');}
  catch(e){if(e.code==='ENOENT')return null;throw e;}};
export function timeWindow(iso,start,finish){
  const t=Date.parse(iso);assert(Number.isFinite(t)&&t>=start&&t<=finish,'Receipt timestamp outside this invocation');
}
export function prepareObservation(name,dir){
  const root=resolve(dir),guided=name==='guided',prior={};
  // The guidance harness has a stock, revision-qualified destination. Unlike
  // the other two, it does not support --out. Never mistake its old files for new.
  if(guided){
    try{assert.equal(realpathSync(root),root,'Redirected guide output directory');}catch(e){if(e.code!=='ENOENT')throw e;}
    for(const n of ['audit.json','phone-guided-chart.png','phone-guided-before-after.png'])prior[n]=stamp(join(root,n));
  }else assert(!lstatSync(root,{throwIfNoEntry:false}),'Fresh run output directory already exists: '+dir);
  let dist=null;try{dist=staticFingerprint('dist');}catch(e){if(e.code!=='ENOENT')throw e;}
  return {root,prior,dist};
}
export function newOutputReader({root,prior}){
  assert.equal(realpathSync(root),root,'Redirected producer output');
  return (n,max)=>{
    if(Object.hasOwn(prior,n))assert(stamp(join(root,n))!==prior[n],'Old unchanged producer output: '+n);
    return privateBytes(root,n,max);
  };
}
export function readObservation(name,q,cfg,source,start,finish){
  const {dist}=q;
  assert.equal(staticFingerprint('dist'),dist,'Installed dist changed during the live command');
  const read=newOutputReader(q);
  const r=JSON.parse(read(name==='determinism'?'determinism.json':'audit.json',20<<20));
  timeWindow(name==='determinism'?r.at:r.started,start,finish);
  if(name!=='determinism')timeWindow(name==='guided'?r.finished:r.at,start,finish);
  if(name==='determinism')assert.equal(r.distSha256,hash(readFileSync('dist/index.html')),'Wrong captured distribution entry');
  return verifyObservation(name,r,{source,dist},cfg,read);
}
