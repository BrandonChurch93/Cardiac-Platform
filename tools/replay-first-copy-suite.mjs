// New product, new evidence. This file does not run a browser or produce a
// frame. Older exact-bundle profiles and both failed historical visits remain.
import assert from 'node:assert/strict';
import {execFileSync as exec} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync as read,rmSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import sharp from 'sharp';
const product=resolve(process.argv[2]??'.'),root=resolve(process.argv[3]??'out/work/phase-2-evidence/make-87ae0ac'),route=join(root,'route');
const sha=b=>createHash('sha256').update(b).digest('hex'),readJson=p=>JSON.parse(read(p));
const bound=(p,h)=>{const b=read(p);assert.equal(sha(b),h,p);return b;},obj=(p,h)=>JSON.parse(bound(join(route,p),h));
const s=readJson('kit/evidence/phase-1-first-copy-inputs.json'),cfg=readJson('config/showcase.json');
const rev='87ae0ac3ce50e75eca877d72ab8233b4231ef5c2',bundle='4b6387e141fbdd422a793ee9d799e6cd41f83535638068751f4e7460ebb4fa90';
assert.equal(s.source,rev);assert.equal(s.freshCapture.bundleSha256,bundle);
const go=(script,...args)=>exec(process.execPath,[script,...args],{stdio:'inherit'});
go('tools/replay-first-copy.mjs',product,root);
const intake=JSON.parse(exec(process.execPath,['tools/verify-dock-intake.mjs',join(route,'intake'),'--first-copy']));
assert.equal(intake.pngs,61);assert.equal(intake.changes,8);
go('tools/replay-dock-regressions.mjs',product,route,'--first-copy-targets');
const inventory=bound(join(route,'all-native.sha256'),'d82ae6f3bb7e00c5bd2e448a4e3470a9136894716e63beadaa48b7fa02d4a733').toString().trim().split('\n');
const pngs=new Map();for(const line of inventory){const m=line.match(/^([0-9a-f]{64})  ([A-Za-z0-9_.\/-]+\.png)$/);assert(m&&!m[2].includes('..')&&!m[2].startsWith('/')&&!pngs.has(m[2]));bound(join(route,m[2]),m[1]);pngs.set(m[2],m[1]);}assert.equal(pngs.size,421);
const listing=obj('layout-originals.json','bf6f60a7cbfc5a5b001097c18c666d3dedbbe2176068c554fef05b9299070fe2');
assert.equal(listing.length,186);assert.equal(listing.filter(x=>x.sameBytes).length,157);
const codes=new Set([...cfg.site.sections,...cfg.screens].map(x=>x.code));assert.equal(codes.size,46);
for(const [folder,pin,n] of [['fit-standard',s.reportSha256,184],['fit-fold',s.phoneRegression.sha256,2]]){
  const r=obj(`${folder}/audit.json`,pin);assert(r.passed&&!r.provenance);assert.equal(r.bundleSha256,bundle);assert.equal(r.rev,rev);assert.equal(r.clean,n);assert.deepEqual(r.errors,[]);
  assert.equal(new Set(r.rows.map(x=>x.size+'/'+x.code)).size,n);assert.equal(r.rows.length,n);
  if(n===184)for(const size of Object.keys(cfg.layout.sizes))assert.deepEqual(new Set(r.rows.filter(t=>t.size===size).map(t=>t.code)),codes);
  else assert.deepEqual(r.rows.map(t=>[t.size,t.code]),[['phone','FI-4'],['short-phone','FI-4']]);
  for(const a of r.rows){const name=folder+'/'+a.size+'/'+a.code+'.png',l=listing.find(t=>t.path===name);
    assert.deepEqual(a.faults,[]);assert.equal(pngs.get(name),a.sha256);assert.equal(l.sha256,a.sha256);assert.deepEqual(l.viewport,a.viewport);
    const m=await sharp(join(route,name)).metadata();assert.deepEqual([m.width,m.height],[a.viewport.width,a.viewport.height]);
  }
}
const after=obj('control-retry/audit.json','f3d168fa00eb435596213eee95aeaed757447d25ff91f848b7d2fca9fe3c0056');assert(after.passed);
for(const c of after.runs){assert(c.passed);assert.deepEqual(c.errors,[]);assert.deepEqual(c.moved,['34,22 34,50','64,17 64,35','17,18 14,15']);
  for(const ev of [c.continueTouch,c.continueEnter]){assert.equal(ev.length,1);assert(ev[0].trusted&&ev[0].kind==='click'&&ev[0].label==='Continue wall sketch');}
  assert.equal(c.empty.length,4);assert.equal(c.range.length,1);assert(c.range[0].range);for(const pic of c.shots)assert.equal(pngs.get(`control-retry/${c.width}/${pic.file}`),pic.sha256);
}
const raw=obj('signed-bind.json','6630dd5c5e4f67ae9471440eaf296d5d7cc6f0f7ba5d039ffe402aeeb97bef8e');assert.equal(raw.bundle,bundle);assert.equal(raw.checkout,rev);assert.equal(raw.rows.length,3);
for(const q of raw.rows){const a=obj(q.path,q.receiptSha256);assert.equal(a.bundle,bundle);assert.equal(a.checkout,rev);assert(q.restored);
  const download=bound(join(route,q.download),'ffb6db8e42b8d92cff01c2dc577f3935774913c58a738030495e37329cb04442');assert.equal(download.length,2335);}
const W='3e2d34d4209e512765504c7d20269d3fef5f6fb5',F='7fae42f902b698e261c11dc4a73741a4963e50d9';
const source=(commit,path)=>exec('git',['show',commit+':'+path],{maxBuffer:10e6}),scratch=mkdtempSync(join(root,'offline-check-'));
try{
  // These two independent checkers regenerate public records from the raw
  // sessions. Work only in a disposable copy, never in the witness's checkout.
  const loc='src/scenes/manual-case-audit/chart-fit/';
  for(const [script,dir,files] of [
    ['check-positive.mjs','fit',['positive-87ae0ac.json']],
    ['check-signed.mjs','signed',['375-no-preference','375-reduce','390-reduce','1920-reduce'].map(k=>'signed-87-'+k+'.json')]
  ]){
    writeFileSync(join(scratch,script),source(F,loc+script));
    exec(process.execPath,[join(scratch,script),join(root,dir)],{env:{...process.env,FIRST_COPY:'1'},stdio:'inherit'});
    for(const f of files)assert(read(join(scratch,f)).equals(source(F,loc+f)),f);
  }
  const rounded='rounded-return-check.mjs';writeFileSync(join(scratch,rounded),source(W,'src/scenes/route-audit/'+rounded));
  const rr=JSON.parse(exec(process.execPath,[join(scratch,rounded),route,resolve('src/scenes/manual-case-audit/pill')]));
  assert.deepEqual(rr,obj('rounded-return.json','c35e5b10a430be78066c5d9dd4baf25091bd3f94d14342a286d5be2cfd7f8e5f'));assert(rr.passed);
}finally{rmSync(scratch,{recursive:true,force:true});}
const owner=root+'/owner-pack',originals=JSON.parse(bound(owner+'/receipts/frozen-chart-12.json','c48d3772f0032252f56ad75e62c2d2658079fa7303fa7bb8faf9973e19ae33e9'));
assert.equal(originals.runnerCommit,rev);assert.equal(originals.bundle,bundle);assert(originals.passed);assert.deepEqual(originals.errors,[]);assert.deepEqual(originals.external,[]);assert.equal(Object.keys(originals.images).length,12);
for(const [k,v] of Object.entries(originals.images)){const b=bound(`${owner}/frozen-chart-12/${k}.png`,v.sha256),m=await sharp(b).metadata();assert.equal(m.width,Number(k.slice(0,3)));assert.equal(m.height,m.width===375?667:844);}
go('tools/verify-guided-receipt.mjs',join(route,'guide-visitor-87ae0ac-native'),product,'--first-copy');
console.log('Verified exact 87ae0ac suite: 421 route images, 12 independent chart/worker sittings, 12 builder poses, four guarded signed-file sittings, 184+2 screen checks, three rounded returns, corrected Continue, and the real-time guide. No rendered film or clinical claim.');
