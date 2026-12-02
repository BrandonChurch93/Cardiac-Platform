// Check raw pinned witness records; a true value here is not a phase/visual pass.
import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=n=>JSON.parse(readFileSync(new URL(n+'.json',import.meta.url)));
const sum=(values,k)=>values.reduce((n,x)=>n+x[k],0),ink=p=>[sum(p.row.lines,'onscreenInk'),sum(p.row.lines,'safeInk')];
for(const w of [390,375]){for(const rev of ['e296','86c5']){
 const r=read(rev+'-'+w),P=r.poses;assert.equal(P['normal-success'].row.boxSafe,false);assert.equal(P['status008-center'].row.boxSafe,false);assert.deepEqual(ink(P['status008-center']),w===390?[261,0]:[0,0]);assert(P['natural-bottom'].row.boxSafe);assert(r.touch[0].opened&&r.touch[1].closed&&r.checks.atMax&&r.checks.receiptRestored);
}
 const r=read('cf4a-'+w),P=r.poses;assert.equal(r.bundle,'d2a335c2fe7397cd1b6993fac8ec11e34a79dfebaafe88af9a0930c8b4393e6e');
 for(const name of ['sketch-refusal-centered','before-valid-download','normal-success','status008-center','natural-bottom','returned-handoff']){
  const p=P[name];assert.equal(p.scrollY,0);assert.equal(p.rowCount,1);assert.equal(p.safe.Top,20);assert.equal(p.safe.Bottom,34);assert.equal(p.row.box.h,44);assert.equal(p.row.box.bottom,p.bb.bottom);assert(p.row.boxSafe&&p.row.lines.every(l=>l.inSafe&&l.onscreenInk===l.safeInk&&l.safeInk>0)&&p.row.hits.every(h=>h.safe&&h.hit));if(name!=='sketch-refusal-centered')assert.deepEqual(ink(p),[631,631]);
 }
 for(const name of ['normal-success','status008-center','natural-bottom']) {const p=P[name];assert(p.receipt.boxSafe&&p.receipt.hits.every(h=>h.hit));for(const key of ['submit','notifications','delivery'])assert(p.controls[key].boxSafe&&p.controls[key].hits.every(h=>h.hit))}
 assert(r.checks.atMax&&r.checks.receiptRestored&&r.checks.checklistBack);assert(r.touch.some(t=>t.opened)&&r.touch.some(t=>t.closed)&&r.touch.some(t=>t.at==='Room checklist after real swipes'&&t.hit));
 assert(P['natural-bottom'].scrollPort.offset>P['status008-center'].scrollPort.offset);assert.equal(P['natural-bottom'].scrollPort.isDocument,false);assert.equal(P['natural-bottom'].scrollPort.offset,P['natural-bottom'].scrollPort.max);assert(P['natural-bottom'].controls.checklist.hits.every(h=>h.hit));if(w===375)assert(P['status008-center'].controls.checklist.hits.every(h=>!h.hit));
 assert.equal(r.downloads.length,1);assert.equal(r.downloads[0].sha256,'ffb6db8e42b8d92cff01c2dc577f3935774913c58a738030495e37329cb04442');assert.deepEqual(r.violations,[]);assert.deepEqual(r.requests.filter(x=>x[0]==='document'),[['document','/app/']]);
}
const wide=read('cf4a-1920'),prior=read('86c5-1920');for(const name of ['normal-success','status008-center','natural-bottom'])assert.equal(wide.poses[name].screenshotSha256,prior.poses[name].screenshotSha256);
assert(!wide.poses['normal-success'].row.boxSafe&&!wide.poses['normal-success'].receipt.boxSafe);assert(wide.poses['status008-center'].row.boxSafe&&wide.poses['status008-center'].receipt.boxSafe);assert.equal(wide.poses['status008-center'].screenshotSha256,'f6e6830b690b0a4ee12857e7c1c1602e9180e88337a66e1bbc0f24af32f4a41a');assert(wide.checks.receiptRestored&&wide.touch[0].opened&&wide.touch[1].closed&&wide.downloads.length===1);console.log('Pinned phone improvement, baseline reds, short-phone below-pane limitation, and unchanged wide results verified.');
