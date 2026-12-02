// Offline gate for one exact visitor. Receipts, original native files, actual
// downloads and immutable witness readers are inputs; no browser is started.
import assert from 'node:assert/strict';
import {execFileSync as exec} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync as read,rmSync,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
import sharp from 'sharp';
import {staticFingerprint} from './static-fingerprint.mjs';

const product=resolve(process.argv[2]??'.'),root=resolve(process.argv[3]??'out/work/phase-2-evidence/dialog-852b2f0');
const full=join(root,'route-full'),prior=resolve('out/work/phase-2-evidence/make-87ae0ac/route');
const profile=JSON.parse(read('kit/evidence/phase-1-safe-disclosure-inputs.json'));
const pin='852b2f0d20cc6a540f9bf254e2a53554dde844f4',bundle='a96e0b79a5748429816c21452b241b004950d6b376cde9ce15f034b89fd8f8a5';
const witness='5ce9e2bf2abc822eb489fc06b9f4ec559784d1ae',folder='src/scenes/route-audit';
const sha=b=>createHash('sha256').update(b).digest('hex');
const bound=(file,h)=>{const b=read(file);assert.equal(sha(b),h,file);return b;};
const raw=(file,h)=>JSON.parse(bound(join(full,file),h));
const run=(script,...a)=>exec(process.execPath,[script,...a],{maxBuffer:12<<20});
assert.equal(profile.source,pin);assert.equal(profile.freshCapture.bundleSha256,bundle);
assert.equal(staticFingerprint(join(product,'dist')),bundle,'Wrong built visitor for disclosure/guide evidence');
assert.deepEqual(profile.separateVisualFaults,['UI-015']);assert.deepEqual(profile.openRequiredPhoneEvidence,[]);

// Separate operator, not the broad visitor, supplies positive and negative
// signed-file trials on both phones and a wide viewport; include that check.
process.stdout.write(run('tools/replay-safe-disclosure.mjs',product,root));
const intake=JSON.parse(run('tools/verify-dock-intake.mjs',join(full,'intake'),'--safe-disclosure'));
assert.deepEqual([intake.pngs,intake.changes,intake.poses.length],[61,8,6]);
process.stdout.write(run('tools/replay-dock-regressions.mjs',product,full,'--safe-disclosure-targets'));

const ledgerHash='07a13e1ef5df1ad9801e1dd55ad5ed7632980d0bfab3d1e699fa2ea1e8d4624b';
const compactHash='0715da2e30b1d1537e27d3747ce8e62ef42f0cfb9841127592516ad29d620e00';
const ledger=bound(join(full,'all-native.sha256'),ledgerHash);
const compact=raw('complete.json',compactHash),locks=compact.receipts;
assert.equal(compact.pin,pin);assert.equal(compact.bundle,bundle);assert.equal(compact.ledger,ledgerHash);
assert.equal(compact.originalPngs,483);assert.equal(Object.keys(locks).length,28);
for(const [path,h] of Object.entries(locks))bound(join(full,path),h);
const native=new Map();
for(const line of ledger.toString().trimEnd().split('\n')){
  const m=line.match(/^([0-9a-f]{64})  ([a-zA-Z0-9_.-]+(?:\/[a-zA-Z0-9_.-]+)*\.png)$/);
  assert(m&&!m[2].split('/').includes('..')&&!native.has(m[2]),'Malformed or repeated path');
  bound(join(full,m[2]),m[1]);native.set(m[2],m[1]);
}
assert.equal(native.size,483);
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
}finally{rmSync(scratch,{recursive:true,force:true});}
const listing=raw('layout-originals.json',locks['layout-originals.json']);
assert.deepEqual(compact.layout,{identical:155,changedRows:31,over8:0});assert.equal(listing.rows.length,186);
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
  assert.equal(r.appTree,'0da218ccfee067cf1f65fcabab9e6a4bd18efa07');assert.equal(r.downloads.length,1);
  assert(r.checks.receiptRestored&&a.restored);assert.deepEqual(r.violations,[]);
  const b=bound(join(full,a.download),'ffb6db8e42b8d92cff01c2dc577f3935774913c58a738030495e37329cb04442');assert.equal(b.length,2335);
  const exportFile=JSON.parse(b);assert.equal(exportFile.approval.source,'this sitting');assert.equal(exportFile.transfer.mode,'local demo download; no network transmission');
}
for(const [path,dir] of [['sticky-reader.json','route-smoke'],['fit-reader.json','route-targets'],['first-reader.json','route-targets']]){
  assert(read(join(full,path)).equals(read(join(root,dir,path))),'Full and independently reconstructed targeted records differ: '+path);
}
process.stdout.write(run('tools/verify-guided-receipt.mjs',join(full,'guide-visitor-852b2f0-native'),product,'--safe-disclosure'));
console.log('Verified exact 852b2f0: 483 native PNGs, 184+2 layout originals, 48 first-entry samples, 12 fit poses, protected intake/press, four independent guarded handoffs and a real-time guide. Open: separate TW-4 focus outline. No browser, film render or physical-device claim.');
