// Offline gate for one exact visitor. Receipts, original native files, actual
// downloads and immutable witness readers are inputs; no browser is started.
import assert from 'node:assert/strict';
import {execFileSync as exec} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync as read,rmSync,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
import sharp from 'sharp';
import {staticFingerprint} from './static-fingerprint.mjs';

const args=process.argv.slice(2),atlas=args.includes('--atlas-ring');
assert(args.every(a=>!a.startsWith('--')||a==='--atlas-ring'),'Unknown replay profile');
const [prod='.',evidence]=args.filter(a=>a!=='--atlas-ring');
const product=resolve(prod),base=resolve('out/work/phase-2-evidence'),root=resolve(evidence??join(base,atlas?'intake-ring-3a82540':'dialog-852b2f0'));
const full=join(root,'route-full'),prior=join(base,atlas?'dialog-852b2f0/route-full':'make-87ae0ac/route');
const mode=atlas?'atlas-ring':'safe-disclosure',profile=JSON.parse(read(`kit/evidence/phase-1-${mode}-inputs.json`));
const pin=atlas?'3a82540702d48a56da9f19ab3f376d6b2c341589':'852b2f0d20cc6a540f9bf254e2a53554dde844f4';
const bundle=atlas?'3c6e23c19fb2016ef661e83d795d541688b228c4f0c13013d8465e32b25956f5':'a96e0b79a5748429816c21452b241b004950d6b376cde9ce15f034b89fd8f8a5';
const witness=atlas?'9fb680dee08b07d89791039e62abb47c0d40552e':'5ce9e2bf2abc822eb489fc06b9f4ec559784d1ae',folder='src/scenes/route-audit';
const sha=b=>createHash('sha256').update(b).digest('hex');
const bound=(file,h)=>{const b=read(file);assert.equal(sha(b),h,file);return b;};
const raw=(file,h)=>JSON.parse(bound(join(full,file),h));
const run=(script,...a)=>exec(process.execPath,[script,...a],{maxBuffer:12<<20});
assert.equal(profile.source,pin);assert.equal(profile.freshCapture.bundleSha256,bundle);
assert.equal(staticFingerprint(join(product,'dist')),bundle,'Wrong built visitor for disclosure/guide evidence');
assert.deepEqual(profile.separateVisualFaults,atlas?[]:['UI-015']);assert.deepEqual(profile.openRequiredPhoneEvidence,[]);

// Separate operator, not the broad visitor, supplies positive and negative
// signed-file trials on both phones and a wide viewport; include that check.
process.stdout.write(atlas?run('tools/replay-atlas-ring-manual.mjs',product,join(root,'manual-14ecfb4')):run('tools/replay-safe-disclosure.mjs',product,root));
const intake=JSON.parse(run('tools/verify-dock-intake.mjs',join(full,'intake'),'--'+mode));
assert.deepEqual([intake.pngs,intake.changes,intake.poses.length],[61,8,6]);
process.stdout.write(run('tools/replay-dock-regressions.mjs',product,full,'--'+mode+'-targets'));

const oldLedger='07a13e1ef5df1ad9801e1dd55ad5ed7632980d0bfab3d1e699fa2ea1e8d4624b';
const ledgerHash=atlas?'830ab2d4d30f94ccfc857574bfabba8153273c8f9963f3ab961351aadeddadcc':oldLedger;
const compactHash=atlas?'53520ca91e0c4e5fba90b4c7b98b5d4487675ed74ab08bf7afedea84aee45bef':'0715da2e30b1d1537e27d3747ce8e62ef42f0cfb9841127592516ad29d620e00';
const ledger=bound(join(full,'all-native.sha256'),ledgerHash);
const compact=raw('complete.json',compactHash),locks=compact.receipts;
assert.equal(compact.pin,pin);assert.equal(compact.bundle,bundle);assert.equal(compact.ledger,ledgerHash);
assert.equal(compact.originalPngs,atlas?526:483);assert.equal(Object.keys(locks).length,atlas?35:28);
for(const [path,h] of Object.entries(locks))bound(join(full,path),h);
const native=new Map();
for(const line of ledger.toString().trimEnd().split('\n')){
  const m=line.match(/^([0-9a-f]{64})  ([a-zA-Z0-9_.-]+(?:\/[a-zA-Z0-9_.-]+)*\.png)$/);
  assert(m&&!m[2].split('/').includes('..')&&!native.has(m[2]),'Malformed or repeated path');
  bound(join(full,m[2]),m[1]);native.set(m[2],m[1]);
}
assert.equal(native.size,atlas?526:483);
if(atlas){
  bound(join(prior,'all-native.sha256'),oldLedger);
  assert.equal([...native.keys()].filter(k=>k.startsWith('ring-prior/')).length,18);
  assert.equal(compact.manualRawPassed,false);assert.equal(compact.firstFrames,48);assert.equal(compact.fitPoses,12);
}
const scratch=mkdtempSync(join(root,'lead-full-'));
try{
  // If a normalized listing, image, layout difference or lower-level return
  // changes, comparing the original bytes and recomputing must both succeed.
  const witnessRead=(script,...args)=>{
    const p=join(scratch,script);write(p,exec('git',['show',`${witness}:${folder}/${script}`]));
    return run(p,...args);
  };
  assert(witnessRead('copy-native-inventory.mjs',full).equals(ledger));
  assert(witnessRead('safe-complete-reader.mjs',full).equals(read(join(full,'complete.json'))));
  assert(witnessRead('safe-layout-reader.mjs',full,prior).equals(read(join(full,'layout-originals.json'))));
  assert(witnessRead('rounded-return-check.mjs',full,resolve('src/scenes/manual-case-audit/pill')).equals(read(join(full,'rounded-return.json'))));
  if(atlas)for(const [reader,input,output] of [
    ['combined-additions.mjs',full,'ring-gallery.json'],['safe-chip-reader.mjs',full,'sticky-reader.json'],
    ['dialog-first-reader.mjs',full,'first-reader.json'],['dialog-fit-reader.mjs',join(full,'fit-poses'),'fit-reader.json']
  ])assert(witnessRead(reader,input).equals(read(join(full,output))),reader);
}finally{rmSync(scratch,{recursive:true,force:true});}
const listing=raw('layout-originals.json',locks['layout-originals.json']);
assert.deepEqual(compact.layout,atlas?{identical:165,changedRows:21,over8:249472}:{identical:155,changedRows:31,over8:0});assert.equal(listing.rows.length,186);
if(atlas){
  const changed=listing.rows.filter(r=>!r.byteIdentical),major=changed.filter(r=>r.over8);
  assert.deepEqual(major.map(r=>r.path).sort(),['medium','phone','tablet','wide'].map(s=>`fit-standard/${s}/IN-2.png`));
  const rest=changed.filter(r=>!r.over8);assert.equal(rest.length,17);assert(rest.every(r=>r.max===1));
  assert.equal(rest.reduce((s,r)=>s+r.changed,0),793);
}
const cfg=JSON.parse(read('config/showcase.json')),codes=[...cfg.site.sections,...cfg.screens].map(x=>x.code);
assert.equal(new Set(codes).size,46);
for(const [dir,count,h] of [['fit-standard',184,profile.reportSha256],['fit-fold',2,profile.phoneRegression.sha256]]){
  const r=raw(dir+'/audit.json',h);assert.equal(r.rev,pin);assert.equal(r.bundleSha256,bundle);
  assert(r.passed&&!r.provenance);assert.deepEqual(r.errors,[]);assert.deepEqual([r.rows.length,r.captured,r.clean],[count,count,count]);
  if(count===184)for(const size of Object.keys(cfg.layout.sizes))assert.deepEqual(new Set(r.rows.filter(t=>t.size===size).map(t=>t.code)),new Set(codes));
  else assert.deepEqual(r.rows.map(t=>[t.size,t.code]),[['phone','FI-4'],['short-phone','FI-4']]);
  for(const a of r.rows){
    const path=`${dir}/${a.size}/${a.code}.png`;assert.equal(path,join(dir,a.png));
    const l=listing.rows.find(v=>v.path===path);assert(l);assert.equal(l.new,a.sha256);assert.equal(native.get(path),a.sha256);
    assert.deepEqual(a.faults,[]);const m=await sharp(join(full,path)).metadata();
    assert.deepEqual([m.format,m.width,m.height],['png',a.viewport.width,a.viewport.height]);
  }
}
// Preserve the observed failure of the old invariant on the shortened page.
// The stricter unchanged-layout return and the edited scroll limit are separate.
const legacy=raw('workspace/audit.json',locks['workspace/audit.json']);assert.equal(legacy.passed,false);
assert.deepEqual(legacy.runs.map(r=>[r.width,r.returned.initial,r.returned.scroll,r.returned.focused,r.faults,r.reached]),
  [[375,722,514,true,['Close focus/scroll'],'PL-3'],[390,615,407,true,['Close focus/scroll'],'PL-3']]);
const ctrl=raw('control-retry/audit.json',locks['control-retry/audit.json']);assert(ctrl.passed);
for(const r of ctrl.runs){
  assert.deepEqual(r.errors,[]);assert.equal(r.empty.length,4);assert(r.range.length===1&&r.range[0].range);
  assert.deepEqual(r.moved,['34,22 34,50','64,17 64,35','17,18 14,15']);
  for(const c of [r.continueTouch,r.continueEnter])assert(c.length===1&&c[0].trusted&&c[0].kind==='click'&&c[0].label==='Continue wall sketch');
}
const signed=raw('signed-bind.json',locks['signed-bind.json']);
assert.deepEqual(signed.rows.map(r=>r.cell),['375-reduce','390-reduce','375-no-preference']);
for(const a of signed.rows){
  const r=raw(a.path,a.receiptSha256);assert.equal(r.checkout,pin);assert.equal(r.bundle,bundle);
  assert.equal(r.appTree,atlas?'9bb1dd6735768040918e70cf98dc0486ad86fc3f':'0da218ccfee067cf1f65fcabab9e6a4bd18efa07');assert.equal(r.downloads.length,1);
  assert(r.checks.receiptRestored&&a.restored);assert.deepEqual(r.violations,[]);
  const b=bound(join(full,a.download),'ffb6db8e42b8d92cff01c2dc577f3935774913c58a738030495e37329cb04442');assert.equal(b.length,2335);
  const exportFile=JSON.parse(b);assert.equal(exportFile.approval.source,'this sitting');assert.equal(exportFile.transfer.mode,'local demo download; no network transmission');
}
if(!atlas)for(const [path,dir] of [['sticky-reader.json','route-smoke'],['fit-reader.json','route-targets'],['first-reader.json','route-targets']]){
  assert(read(join(full,path)).equals(read(join(root,dir,path))),'Full and independently reconstructed targeted records differ: '+path);
}
process.stdout.write(run('tools/verify-guided-receipt.mjs',join(full,`guide-visitor-${pin.slice(0,7)}-native`),product,'--'+mode));
console.log(`Verified exact ${pin.slice(0,7)}: ${native.size} PNG paths, 184+2 layout originals, 48 first-entry samples, 12 fit poses, protected intake/press, four independent guarded handoffs and a real-time guide. ${atlas?'Gallery, non-WebGL route and separate outline cue included; 18 parent-only controls.':'Open: separate TW-4 focus outline.'} No browser, film render or physical-device claim.`);
