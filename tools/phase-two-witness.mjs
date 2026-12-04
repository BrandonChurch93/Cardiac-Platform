// Read back the current child process's outputs. No producer-receipt enrollment,
// historical digests, configurable success flags or replay from earlier runs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {closeSync,constants,fstatSync,lstatSync,openSync,readdirSync,readFileSync,realpathSync} from 'node:fs';
import {dirname,isAbsolute,join,resolve} from 'node:path';
import {staticFingerprint} from './static-fingerprint.mjs';
export class NotRun extends Error {}
const hash=b=>createHash('sha256').update(b).digest('hex');
const shaPattern=/^[a-f0-9]{64}$/;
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
    return 'proof fixture only (not film shots or blockout): receipt records fixed/forward/reverse/fresh and held clock; changed PNG matches receipt';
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
    return expected.length+' changed screen PNGs match the complete, clean audit';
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
  return 'timed route in changed audit; both changed guide PNGs match its hashes';
}
// Check each existing directory component even when a leaf doesn't exist yet.
function plainDirs(dir){
  if(dirname(dir)!==dir)plainDirs(dirname(dir));
  const s=lstatSync(dir,{throwIfNoEntry:false});if(s)assert(s.isDirectory(),'Redirected or non-directory producer output: '+dir);
}
const flags=constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK;
function capture(root,name,max,allowAbsent){
  assert(typeof name==='string'&&!isAbsolute(name)&&!name.split(/[\\/]/).some(s=>!s||s==='.'||s==='..'),'Invalid producer path');
  const f=join(root,name);plainDirs(dirname(f));
  let fd;
  try{
    try{fd=openSync(f,flags);}catch(e){if(allowAbsent&&e.code==='ENOENT')return null;throw e;}
    const stat=fstatSync(fd,{bigint:true});
    assert(stat.isFile()&&stat.size<=BigInt(max)&&(allowAbsent||stat.size>0n),'Invalid producer file size/type: '+name);
    assert.equal(realpathSync(f),f,'Redirected producer file: '+name);
    const bytes=readFileSync(fd),after=fstatSync(fd,{bigint:true}),pathStat=lstatSync(f,{bigint:true});
    assert(stat.dev===pathStat.dev&&stat.ino===pathStat.ino&&stat.size===BigInt(bytes.length)&&
      stat.size===after.size&&stat.ctimeNs===after.ctimeNs&&stat.mtimeNs===after.mtimeNs,'Unstable producer file: '+name);
    return {fd,stat,bytes,digest:hash(bytes)};
  }catch(e){if(fd!==undefined)closeSync(fd);throw e;}
}
export function changedSince(before,after){
  if(before===null)return true;
  const a=before.stat,b=after.stat;
  return a.dev!==b.dev||a.ino!==b.ino||before.digest!==after.digest||b.mtimeNs>a.mtimeNs||b.ctimeNs>a.ctimeNs;
}
export function captureOutputs(root,files){
  const prior=new Map();
  const close=()=>{for(const entry of prior.values())if(entry!==null)closeSync(entry.fd);prior.clear();};
  try{
    for(const [name,max] of files){
      assert(!prior.has(name),'Duplicate producer output: '+name);
      const snap=capture(root,name,max,true);if(snap)delete snap.bytes;
      prior.set(name,snap);
    }
    return {root,prior,close};
  }catch(e){close();throw e;}
}
const distCap=128<<20;
function distNames(root){
  plainDirs(root);if(!lstatSync(root,{throwIfNoEntry:false}))return [];
  function walk(rel){
    return readdirSync(join(root,rel),{withFileTypes:true}).flatMap(e=>{
      const path=join(rel,e.name);
      if(e.isDirectory())return walk(path);
      assert(e.isFile(),'Non-regular build output: '+path);return [path];
    });
  }
  return walk('').sort();
}
export function prepareBuild(dir='dist'){
  const root=resolve(dir);
  return captureOutputs(root,distNames(root).map(n=>[n,distCap]));
}
export function readBuild(q){
  const names=distNames(q.root),read=newOutputReader(q);
  assert(names.includes('index.html'),'Missing built entry point');
  // The prelaunch walk covered the whole directory: new names were absent.
  for(const n of names)if(!q.prior.has(n))q.prior.set(n,null);
  return hash(JSON.stringify(names.map(n=>[n,hash(read(n,distCap))])));
}
export function timeWindow(iso,start,finish){
  const t=Date.parse(iso);assert(Number.isFinite(t)&&t>=start&&t<=finish,'Receipt timestamp outside this invocation');
}
export function prepareObservation(name,dir,cfg){
  const files=name==='guided'?[['audit.json',20<<20],['phone-guided-chart.png',24<<20],['phone-guided-before-after.png',24<<20]]:
    name==='determinism'?[['determinism.json',20<<20],['independent-frame.png',32<<20]]:
    [['audit.json',20<<20],...Object.keys(cfg.layout.sizes).flatMap(size=>[...cfg.site.sections,...cfg.screens].map(s=>[size+'/'+s.code+'.png',48<<20]))];
  let dist=null;try{dist=staticFingerprint('dist');}catch(e){if(e.code!=='ENOENT')throw e;}
  return {...captureOutputs(resolve(dir),files),dist};
}
export function newOutputReader({root,prior}){
  return (n,max)=>{
    assert(prior.has(n),'No prelaunch snapshot for producer file: '+n);
    const after=capture(root,n,max,false);
    try{
      assert(changedSince(prior.get(n),after),'Old unchanged producer output: '+n);
      return after.bytes;
    }finally{closeSync(after.fd);}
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
