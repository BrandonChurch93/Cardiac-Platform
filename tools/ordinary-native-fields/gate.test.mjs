// CPU/file-backed regressions of the real aggregate row. No renderer or generated images.
import {test} from 'vitest';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync as read,writeFileSync as write,rmSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {guardNativeCloseUp,guardFreshNativePixels,guardFreshNativeRaster,guardPrivateCaptureIdentity} from '../phase-one-check.mjs';
const cfg=JSON.parse(read('config/showcase.json')),log=JSON.parse(read('kit/evidence/phase-1-checks.json'));
const folder='kit/evidence/ordinary-native-fields',body='923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc';
const news=[88,96].map(w=>JSON.parse(read(folder+'/ordinary-'+w+'mm-machine.json')));
const control=JSON.parse(read('src/world/heart/diagnostics/e8dc96c-native.json'));
test('real aggregate native row: exactly three observed failures, separate finite geometry evaluations',()=>{
 assert.throws(()=>guardNativeCloseUp(cfg,log),e=>/actual native visual misses at 80, 88, 96 mm/.test(e.message)&&/53840 coarse and 3564 refined camera evaluations; a finite geometry test, not a render/.test(e.message));
 const clone=structuredClone(log);delete clone.rejectedWiderEnvelope;
 assert.throws(()=>guardNativeCloseUp(cfg,clone),/actual native visual misses at 80, 88, 96 mm/);
});
test('typing a working number does not waive actual failures or convert counts into fields',()=>{
 const copy=structuredClone(cfg);copy.film.closeUp.minFieldMm=96;assert.throws(()=>guardNativeCloseUp(copy,log),/actual native visual misses at 80, 88, 96 mm/);
});
test('a negative image cannot gain a pass with a renamed field, revision or body; conflicting identity fails',()=>{
 for(const [w,id] of [[80,control.pngSha256],...news.map(m=>[m.view.fieldWidthMm,m.image.sha256])]){
   for(const fakeBody of [body,'a'.repeat(64)])assert.throws(()=>guardFreshNativePixels({glbSha256:fakeBody,view:{fieldWidthMm:w+5},pngSha256:id},w+5,fakeBody),/Known failed/);
 }
 const p={glbSha256:body,view:{fieldWidthMm:88},image:{sha256:'b'.repeat(64)},pngSha256:'c'.repeat(64)};
 assert.throws(()=>guardFreshNativePixels(p,88,'a'.repeat(64)),/not on the current surface/);
 assert.throws(()=>guardFreshNativePixels(p,96,body),/not its captured width/);assert.throws(()=>guardFreshNativePixels(p,88,body),/Conflicting/);
});
test('negative-pixel binding survives a lossless re-encode; an unseen native raster is not blacklisted by its field',()=>{
 for(const rgba of ['9ee616aaef2d32834db93221e99f52dfe7201ec0003ca3f1136a66c828b88d91','f20207868b59463cbf5ae10220bd5a7bb159337923e51a88f8299aa938ca8637','e5d083d556849e26edb2d8dcb2e8494616f7063e0f61939bb1f43ee8bd89ad83'])
   assert.throws(()=>guardFreshNativeRaster(['png',3840,2160,rgba]),/Re-encoded failed/);
 assert.doesNotThrow(()=>guardFreshNativeRaster(['png',3840,2160,'c'.repeat(64)]));
 assert.throws(()=>guardFreshNativeRaster(['png',1280,720,'c'.repeat(64)]));
 for(const m of news){const p={glbSha256:body,view:m.view,pngSha256:'d'.repeat(64)};
   assert.throws(()=>guardFreshNativePixels(p,m.view.fieldWidthMm,body),/Missing original private native PNG/);}
});
test('a later comparable field is not blacklisted; independently retained capture must match every association',()=>{
 // Pure contract fixture only, NOT a phase pass or real positive. The gate supplies
 // the original from a fixed private file and checks actual bytes/dimensions.
 const future={glbSha256:'7'.repeat(64),pngSha256:'8'.repeat(64),revision:'9'.repeat(40),
   info:{width:3840,height:2160,samples:16,tier:'final',frame:18},errors:[],view:{fieldWidthMm:88,center:[1,2,3],azimuth:0,elevation:0}};
 assert.doesNotThrow(()=>guardPrivateCaptureIdentity(future,structuredClone(future)));
 for(const mutate of [x=>x.glbSha256=body,x=>x.revision='0'.repeat(40),x=>x.pngSha256=control.pngSha256,
   x=>x.view.fieldWidthMm=96,x=>x.view.azimuth=1,x=>x.info.samples=4,x=>x.errors.push('draw failed')]){
   const other=structuredClone(future);mutate(other);assert.throws(()=>guardPrivateCaptureIdentity(future,other));}
});
// Mirror only necessary inputs; edits below never touch a tracked file. Use the existing
// Git object database read-only to keep lineage routing authentic without a huge worktree.
function fixture(edit){
 const root=resolve('.'),d=mkdtempSync(join(tmpdir(),'bracket-test-')),m=JSON.parse(read(log.closeUpAssessment)),p=structuredClone(control);
 try{
  mkdirSync(join(d,folder),{recursive:true});for(const name of ['src','config','index.html','vite.config.ts','package-lock.json'])symlinkSync(join(root,name),join(d,name));
  for(const w of [88,96])for(const kind of ['machine','verification']){const f=folder+'/ordinary-'+w+'mm-'+kind+'.json';write(join(d,f),read(f));}
  const l=structuredClone(log);delete l.rejectedWiderEnvelope;
  write(join(d,log.closeUpAssessment),read(log.closeUpAssessment));
  edit({d,m,p,l});write(join(d,'selected.json'),JSON.stringify(m));write(join(d,'witness.json'),JSON.stringify(p));
  if(m.receipt==='witness.json')l.closeUpAssessment='selected.json';
  write(join(d,'log.json'),JSON.stringify(l));
  const js="import{guardNativeCloseUp}from "+JSON.stringify('file://'+join(root,'tools/phase-one-check.mjs'))+";import{readFileSync as r}from'fs';const j=p=>JSON.parse(r(p));try{guardNativeCloseUp(j('config/showcase.json'),j('log.json'));}catch(e){console.error(e.message);process.exit(1)}";
  const out=spawnSync(process.execPath,['--input-type=module','-e',js],{cwd:d,encoding:'utf8',timeout:10_000,env:{...process.env,GIT_DIR:execFileSync('git',['rev-parse','--absolute-git-dir'],{encoding:'utf8'}).trim(),GIT_WORK_TREE:root}});
  assert.equal(out.status,1);return out.stderr;
 }finally{rmSync(d,{recursive:true,force:true});}
}
test('file-backed evidence selector cannot transfer the ordinary miss to a different shell or camera',()=>{
 assert.match(fixture(({m,p})=>{m.receipt='witness.json';p.glbSha256='a'.repeat(64);}),/not on the mounted surface/);
 assert.match(fixture(({m,p})=>{m.receipt='witness.json';p.view.fieldWidthMm=96;}),/Cannot relabel the enrolled 80 mm control/);
},25_000);
test('file-backed checked row refuses altered machine, replay, absent originals, and metadata-only visual pass',()=>{
 for(const [w,k] of [[88,'machine'],[96,'verification']])assert.match(fixture(({d})=>{const f=join(d,folder,'ordinary-'+w+'mm-'+k+'.json');write(f,Buffer.concat([read(f),Buffer.from(' ')]));}),/Enrolled native bracket evidence changed/);
 assert.match(fixture(({d})=>rmSync(join(d,folder,'ordinary-88mm-machine.json'))),/ENOENT/);
 assert.match(fixture(({m})=>{m.receipt='witness.json';m.visualResult='pass';m.narrowestPassingMm=80;}),/Known failed/);
},45_000);
