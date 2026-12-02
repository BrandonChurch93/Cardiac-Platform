// Offline comparison of the actual local-download state; the guided case
// intentionally does not visit this state. No browser, camera or new picture.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import sharp from 'sharp';
import {staticFingerprint} from './static-fingerprint.mjs';
const product=resolve(process.argv[2]??'.'),root=resolve(process.argv[3]??'out/work/phase-2-evidence/handoff-footer');
const sha=b=>createHash('sha256').update(b).digest('hex'),read=readFileSync;
const cfg=JSON.parse(read(join(product,'config/showcase.json'))),w=cfg.cases.wren;
const fix='cf4a014d4e8a75129a09bac41cd06b0087cc62ce',bundle='d2a335c2fe7397cd1b6993fac8ec11e34a79dfebaafe88af9a0930c8b4393e6e';
assert.equal(staticFingerprint(join(product,'dist')),bundle);
assert.equal(execFileSync('git',['-C',product,'diff','--name-only',fix,'--','src/app','src/ui','src/copy','src/engine','src/site','config/showcase.json'],{encoding:'utf8'}).trim(),'','Manual case inputs changed');
const manifest={
  'e296-390':'ed48900072cb1c0e858e13aacf29cbd7f068417523aca7444f90559c4b6d6f48',
  'e296-375':'62504a46caa2e0d9a4e34de53a2a66b44bd89e5b2cdd5ae60da0e9dbda6164fc',
  '86c5-390':'1afd09d179be78bfb08a051e1ef5a9237f1a34182aebfae8dadb247195223740',
  '86c5-375':'00063104fbbc011544ed61868033bd63e776413f0cbf1659113f552dd40d6214',
  '86c5-1920':'c64587976a9e002d6a9f94178c5f7c5cebdffeaa8d83be3d3e0ac04d37d26144',
  'cf4a-controls-390':'f70b3e618e6ad8043025a3c2c9b6cb06a6b178388ac59234735e17157f149fb7',
  'cf4a-controls-375':'33219ab7973184fb6496a66122352275b798801ca571f28ccb02625ad23ab951',
  'cf4a-1920':'93320a00100d67c582c9f1e1908a8728c7762bc2ff74bd3cda564e50de08bb6d'
};
const records=new Map();let images=0;
const pathFor=code=>cfg.routes.app+cfg.screens.find(s=>s.code===code).address,route=pathFor('HO-3');
const witness='84875d8234046c8b6fa8e3912296bb8081a292b0';
for(const [id,pin] of Object.entries(manifest)){
  const dir=join(root,'footer-008-'+id),bytes=read(join(dir,'receipt.json'));assert.equal(sha(bytes),pin,id);
  const record=id.replace('-controls','')+'.json';
  assert(bytes.equals(execFileSync('git',['show',`${witness}:src/scenes/manual-case-audit/footer/${record}`])),`Private record differs from its submitted Git object: ${id}`);
  const r=JSON.parse(bytes);records.set(id,r);const [width,height]=r.viewport;assert.equal(+id.split('-').at(-1),width);
  const after=id.startsWith('cf4a'),phone=width<500;if(after){assert.equal(r.bundle,bundle);assert.equal(r.checkout,fix);}
  assert.deepEqual(r.violations,[]);assert.deepEqual(r.requests.filter(([type])=>type==='document'),[['document','/app/']]);
  const steps=['FI-1','TW-1','TW-2','TW-3','TW-4','FI-1','PL-1','PL-2','PL-3','PL-4','PL-5','HO-1','HO-2','HO-3','HO-1','HO-2','HO-3','IN-4','HO-3'];
  if(after&&phone)steps.push('HO-4','HO-3');
  assert.deepEqual(r.routes,[cfg.routes.app,...steps.map(pathFor)]);
  assert(r.checks.atMax&&r.checks.receiptRestored&&r.touch[0].opened&&r.touch[1].closed);
  assert.equal(r.downloads.length,1);const file=r.downloads[0];assert.match(file.name,/^priorbeat-c-0417-v2-demo-handoff\.json$/);
  const saved=read(join(dir,file.name));assert.equal(saved.length,2335);assert.equal(saved.length,file.bytes);assert.equal(sha(saved),file.sha256);
  assert.deepEqual(readdirSync(dir).filter(n=>n.endsWith('.json')).sort(),[file.name,'receipt.json'].sort());
  assert.deepEqual(readdirSync(dir).filter(n=>n.endsWith('.png')).sort(),Object.keys(r.poses).map(n=>n+'.png').sort());
  assert.equal(file.sha256,'ffb6db8e42b8d92cff01c2dc577f3935774913c58a738030495e37329cb04442');const artifact=JSON.parse(saved);
  assert.equal(artifact.transfer.receivedBy,w.handoff.room.value);assert.equal(artifact.transfer.mode,'local demo download; no network transmission');
  assert.deepEqual(artifact.identity,{name:w.patient.name.value,caseId:w.patient.caseNumber.value});
  assert.equal(artifact.disclaimer,cfg.brand.footLine);assert.equal(artifact.approval.source,'this sitting');
  assert.equal(artifact.twin.version,w.versions.current.twin);assert.equal(artifact.plan.version,w.versions.current.plan);
  assert.equal(artifact.plan.provenance,'recorded demo plan');const plan=w.plans[artifact.plan.version];
  assert.deepEqual([artifact.plan.lines,artifact.plan.lengthMm,artifact.plan.points,artifact.plan.recordedResult],[plan.lines.value,plan.length.value,plan.points.value,plan.result.value]);
  for(const [name,pose] of Object.entries(r.poses)){
    assert.match(name,/^[a-z0-9-]+$/);const png=read(join(dir,name+'.png'));assert.equal(sha(png),pose.screenshotSha256);
    const {info,data}=await sharp(png).removeAlpha().raw().toBuffer({resolveWithObject:true});assert.deepEqual([info.width,info.height,info.channels],[width,height,3]);images++;
    // Measure the glyph ranges in the unscaled RGB source, not a crop of the
    // decorative report plate or a safety boolean produced by the witness.
    for(const l of pose.row.lines){
      let all=0,safe=0;const b=pose.bb;
      for(let y=Math.max(0,Math.floor(l.y));y<Math.min(height,Math.ceil(l.bottom));y++){
        for(let x=Math.max(0,Math.floor(l.x));x<Math.min(width,Math.ceil(l.right));x++){
          const i=3*(y*width+x);
          if(.213*data[i]+.715*data[i+1]+.072*data[i+2]>=100){all++;if(x>=b.x&&x<b.right&&y>=b.y&&y<b.bottom)safe++;}
        }
      }
      assert.deepEqual([all,safe],[l.onscreenInk,l.safeInk],`${id}/${name}/${l.text}`);
    }
  }
  const P=r.poses,success=P['normal-success'],center=P['status008-center'],end=P['natural-bottom'];
  assert.equal(success.route,route);assert.equal(success.row.text,'Working copy Twin v3 · Plan v2');
  if(phone){
    if(!after){
      for(const p of [success,center]){assert(!p.row.boxSafe);assert(p.row.lines.every(l=>l.safeInk===0));}
      assert(success.row.lines.every(l=>l.onscreenInk===0));
      assert.equal(center.row.lines.reduce((a,l)=>a+l.onscreenInk,0),width===390?261:0);
      assert(end.row.boxSafe&&end.row.hits.every(h=>h.safe&&h.hit));
    }else{
      assert.equal(P['sketch-refusal-centered'].row.text,'Working copy Twin v3 · Wall sketch');
      assert.equal(P['sketch-refusal-centered'].receipt,null);assert.equal(P['before-valid-download'].receipt,null);
      assert.equal(P['returned-handoff'].receipt.text,success.receipt.text);
      for(const name of ['sketch-refusal-centered','before-valid-download','normal-success','status008-center','natural-bottom','returned-handoff']){
        const p=P[name];assert(p.row.boxSafe&&p.rowCount===1&&p.row.box.h===44&&p.row.box.bottom===height-34);
        assert.deepEqual([p.safe.Top,p.safe.Bottom,p.scrollY],[20,34,0]);
        assert(p.row.hits.length===3&&p.row.hits.every(h=>h.hit&&h.safe));assert(p.row.lines.every(l=>l.inSafe&&l.onscreenInk===l.safeInk&&l.safeInk>0));
        if(name!=='sketch-refusal-centered')assert.equal(p.row.lines.reduce((a,l)=>a+l.safeInk,0),631);
      }
      for(const p of [success,center]){
        assert.equal(p.row.box.y,height-34-44);
        assert(p.receipt.boxSafe&&p.receipt.text.includes('Received by '+w.handoff.room.value));
        assert(p.receipt.hits.every(h=>h.hit&&h.safe));
        for(const control of ['submit','notifications','delivery'])assert(p.controls[control].boxSafe&&p.controls[control].hits.every(h=>h.hit&&h.safe));
        assert.equal(p.scrollY,0);assert(!p.scrollPort.isDocument);
      }
      assert(end.scrollPort.offset===end.scrollPort.max&&end.controls.checklist.hits.every(h=>h.hit&&h.safe));
      assert(r.touch[0].point.safe&&r.touch[0].point.hit&&r.touch[0].at==='native-row-center');
      assert(r.checks.checklistBack&&r.touch.at(-1).at==='Room checklist after real swipes'&&r.touch.at(-1).hit);
      if(width===375)assert(center.controls.checklist.hits.every(h=>!h.hit),'Do not erase the short-phone scroll requirement');
    }
  }
}
const wide=records.get('cf4a-1920'),old=records.get('86c5-1920');
for(const label of ['normal-success','status008-center','natural-bottom'])assert.equal(wide.poses[label].screenshotSha256,old.poses[label].screenshotSha256);
assert(!wide.poses['normal-success'].row.boxSafe&&!wide.poses['normal-success'].receipt.boxSafe);
assert(wide.poses['status008-center'].row.boxSafe&&wide.poses['status008-center'].receipt.boxSafe);
assert.equal(wide.poses['status008-center'].screenshotSha256,'f6e6830b690b0a4ee12857e7c1c1602e9180e88337a66e1bbc0f24af32f4a41a');
assert.equal(images,42);
console.log(`Verified ${images} untreated native pictures over eight real download visits, including the red controls. Both repaired phone rows fit. Short-phone checklist and desktop first-success visibility remain explicitly limited.`);
