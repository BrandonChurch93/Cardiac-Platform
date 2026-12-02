// Offline comparison of two frozen visitor bundles. This replay never starts
// Chromium, produces a frame, or treats an emulated safe area as a device test.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import sharp from 'sharp';
import {staticFingerprint} from './static-fingerprint.mjs';

const root=process.argv[2]??'out/work/phase-2-evidence/dialog-23e1077/owner';
const baseline=process.argv[3],candidate=process.argv[4];
assert(baseline&&candidate,'Usage: replay-dialog-return.mjs OWNER_DIR BASELINE_DIST CANDIDATE_DIST');
const sha=b=>createHash('sha256').update(b).digest('hex');
const line=JSON.parse(read('config/showcase.json')).brand.footLine;
const groups=[
  ['baseline','demo-return-baseline-QTLzgK','d6354bc803ae48a4ae82f83187f5295d1a1a7c736546a5a9ea27e57731b42f13','4b6387e141fbdd422a793ee9d799e6cd41f83535638068751f4e7460ebb4fa90',baseline],
  ['fixed','demo-return-fixed-PKvWLA','b648e5ba279a0895a79cf3dc7b29ddab32afc18f393a37adbd45e0b6b7141c8a','8393d63408d84561dfcdfacccf9e4587c34d8b0f58ef6d1373f2477793ffee5e',candidate]
];
let frames=0;const actual=new Map(),poses=new Set();
for(const [mode,sub,rawHash,bundle,dist] of groups){
  const dir=join(root,sub),raw=read(join(dir,'audit.json')),r=JSON.parse(raw);
  assert.equal(sha(raw),rawHash);assert.equal(r.bundle,bundle);assert.equal(staticFingerprint(dist),bundle);
  assert.equal(r.mode,mode);assert.equal(r.complete,true);assert.deepEqual(r.external,[]);assert.deepEqual(r.errors,[]);
  assert.equal(r.rows.length,17);assert.deepEqual(r.navigation.map(x=>x.width),[375,390,1440]);
  const keys=new Set();
  for(const v of r.rows){
    const key=`${v.width}/${v.pose}`;assert(!keys.has(key));keys.add(key);
    assert.equal(v.trusted,true);assert.equal(v.initialFocus,'Close dialog');
    assert.deepEqual(v.before.box,v.after.box);assert.deepEqual(v.before.scroll,v.after.scroll);
    assert.equal(v.before.box.length,4);assert(v.after.box[3]>=44);assert(v.after.connected&&v.after.hit);
    const opener=v.pose.startsWith('index-')?'Screen index':'Demo data';
    if(opener==='Demo data')assert(v.text.includes(line));
    const keyboard=v.how==='enter'||v.how==='esc';
    if(mode==='baseline'){assert.equal(v.after.tag,'BODY');assert(!v.after.sameNode);poses.add(key);}
    else{
      assert(poses.has(key));assert.equal(v.after.tag,'BUTTON');assert(v.after.sameNode);
      assert.equal(v.after.activeName,opener);assert.equal(v.after.focusVisible,keyboard);
      const expected=v.pose.startsWith('chart-')?['BUTTON','Close wall chart']:opener==='Screen index'?['BUTTON','Demo data']:
        v.pose.startsWith('wide-')?['A','Start the fault']:['CANVAS','Atlas-derived beating heart. Drag to turn the study.'];
      assert.deepEqual(v.next,expected);
    }
    // At a natural scroll of 260 the ordinary chip was still hit-tested,
    // but was NOT wholly inside the 20px test inset. Do not lose that fault.
    if(v.pose==='ordinary-touch'){
      assert.deepEqual(v.after.scroll,[['window',0,260]]);assert.equal(v.after.box[1],0.5);
    }
    for(const [suffix,hash] of [['open',v.openImage],['dismissed',v.image]]){
      const b=read(join(dir,`${key}-${suffix}.png`));assert.equal(sha(b),hash);
      const m=await sharp(b).metadata();assert.deepEqual([m.width,m.height],[v.width,v.height]);frames++;
      if(v.pose==='chart-keyboard-close'&&suffix==='dismissed')actual.set(`${mode}/${v.width}`,await sharp(b).removeAlpha().raw().toBuffer());
    }
  }
  for(const v of r.navigation){
    for(const [o,path] of [[v.indexNav,'/app/case/c-0417/plan/run/'],[v.pop,'/app/case/c-0417/plan/draw/']]){
      assert(o.trusted);assert.equal(o.after.tag,'H1');assert.equal(o.after.url,path);
      assert(!o.after.sameNode&&!o.after.connected,'Navigation must not restore a disconnected invoker');
    }
  }
}
assert.equal(poses.size,17);assert.equal(frames,68);
for(const [w,n] of [[375,686],[390,684]]){
  const a=actual.get(`baseline/${w}`),b=actual.get(`fixed/${w}`);assert.equal(a.length,b.length);
  let delta=0;for(let i=0;i<a.length;i+=3)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])delta++;
  assert.equal(delta,n,'The native comparison images are not the inspected keyboard poses');
}
console.log('Verified both exact bundles, 17 matched dismissals, all 68 hashed original PNGs, six navigation visits, and the separate y=0.5 scrolled-chip limitation. No physical-device result or broader gate.');
