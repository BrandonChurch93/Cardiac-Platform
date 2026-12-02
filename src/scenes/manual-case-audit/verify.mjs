// Verify the two original local export files independently against the UI journals.
// node verify.mjs /tmp/manual-phone-... /tmp/manual-wide-...
import {readFileSync} from 'node:fs';import {join} from 'node:path';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const sha=b=>createHash('sha256').update(b).digest('hex'),read=(dir,name)=>readFileSync(join(dir,name));
const records=[];const words={'Reconstructed edge':'correct','Proposed outline':'keep','Held for recheck':'hold'};
for(const dir of process.argv.slice(2)){
 const journalBytes=read(dir,'journal.json'),r=JSON.parse(journalBytes),raw=read(dir,'priorbeat-c-0417-v2-demo-handoff.json'),file=JSON.parse(raw);
 assert.deepEqual(r.emptyContext,{cookies:[],origins:[]});assert.deepEqual(r.errors,[]);assert.deepEqual(r.external,[]);assert(r.sameHeart);
 const docs=r.requests.filter(x=>x[2]==='document');assert.deepEqual(docs,[['GET','/app/','document']]);assert(r.requests.every(x=>x[0]==='GET'));
 assert.equal(r.downloads.length,1);assert.equal(r.downloads[0].sha256,sha(raw));assert.deepEqual(r.downloads[0].content,file);assert.deepEqual(r.actions.filter(x=>x.cmd[0]==='button'&&x.cmd[1]==='Download demo handoff').length,3);
 assert.match(r.shiftedOutstanding.text,/A shifted proposal was kept/);assert.match(r.unsigned.text,/No signature has been added/);
 assert.match(r.twinSign.text,/Twin v3 signed. R. Castell. Mon 16:10/);
 const rows=[...r.findings.text.matchAll(/^([A-D]) · Slice (\d+) · ([^\n]+)\n([^\n]+) · ([a-f0-9]{8})$/gm)].map(([,id,index,structure,sequence,selectedContour])=>{
  const history=sequence.split(' → ').map(x=>words[x]);assert(history.every(Boolean));return {id,slice:Number(index),structure,decision:history.at(-1),history,selectedContour}});
 assert.equal(rows.length,4);assert.deepEqual(file.twin.syntheticOutlineReview,rows);
 assert.match(r.chart.text,/User sketch · 2 lines/);assert.match(r.result.text,/Before · 3 loops from 26 sites/);assert.equal(r.workers.length,2);
 assert.match(r.sketchTeamReview.text,/Only the approved recorded version can be signed/);assert.match(r.sketchRefusal.text,/A wall sketch cannot be signed or exported/);assert(!r.sketchRefusal.controls.some(c=>c[1]==='Download demo handoff'));
 assert.match(r.recordedSheet.text,/wall sketch is separate and cannot be signed or exported/);assert.match(r.recordedSheet.text,/Signed in this sitting. A. Lund./);
 for(const refusal of ['wrongID','wrongSurname']){assert.match(r[refusal].text,/Nothing was downloaded/);assert.equal(r.actions.find(x=>x.cmd[0]==='snapshot'&&x.cmd[1]===refusal).downloads,0)}
 assert.deepEqual(file.identity,{name:'Tobias Vellquern',caseId:'C-0417'});assert.equal(file.plan.version,'v2');assert.equal(file.plan.provenance,'recorded demo plan');assert.equal(file.twin.signoff.source,'recorded');assert.equal(file.approval.source,'this sitting');assert.equal(file.approval.when,null);assert.equal(file.transfer.recordedTime,null);assert.match(r.notices.text,/Received by Room 2/);assert.deepEqual([file.plan.lines,file.plan.lengthMm,file.plan.points],[2,46,14]);
 for(const s of r.shots)assert.equal(sha(read(dir,s.file)),s.sha256);
 records.push({size:r.size,viewport:r.viewport,journalSha256:sha(journalBytes),originalFile:{name:r.downloads[0].name,sha256:sha(raw),bytes:raw.length},trueRoutes:r.routes,workerPaths:r.workers,study:r.result.text.split('Last completed calculation\n')[1].split('\n\n')[0],firstRefusal:r.sketchTeamReview.text.match(/Only the approved recorded version can be signed for handoff\./)[0],transferRefusal:r.sketchRefusal.text.match(/A wall sketch cannot be signed or exported\. Select the approved recorded plan for handoff\./)[0],sameSittingContours:rows,approval:file.approval,selectedPlan:{version:file.plan.version,provenance:file.plan.provenance,lines:file.plan.lines,lengthMm:file.plan.lengthMm,points:file.plan.points},downloads:1,externalRequests:0,documentRequests:docs,wrongIdentityRefusals:2,sameHeart:true,shots:r.shots});
}
assert.equal(records.length,2);assert.notEqual(records[0].originalFile.sha256,records[1].originalFile.sha256);assert.notDeepEqual(records[0].sameSittingContours.map(x=>x.history),records[1].sameSittingContours.map(x=>x.history));
console.log(JSON.stringify({product:'e296b86764d9491a31f6548abb65cf432a8618ac',bundle:'34b5e7e5a34d82f4ca344766a4f8bd3e02e6a11acf0cfd0496fe674ff3207b5e',verified:true,scope:'Two manual chooser-to-recorded-plan local exports. Neither is an export of the visitor-drawn sketch, a clinical finding, a full gate, or a hosted result.',records},null,2));
