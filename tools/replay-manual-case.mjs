// Recompute the two witnessed visitor sketches from the original taps/field
// edits, not from captions, saved plan names, or the exported recorded plan.
// Usage: node tools/replay-manual-case.mjs <built-e296-worktree> <phone-dir> <wide-dir>
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {staticFingerprint} from './static-fingerprint.mjs';

const [product,...dirs]=process.argv.slice(2);
assert(product && dirs.length===2,'Supply the measured built checkout and both unmodified visit directories');
const sha=b=>createHash('sha256').update(b).digest('hex');
const pic='priorbeat-c-0417-v2-demo-handoff.json';
const pin='e296b86764d9491a31f6548abb65cf432a8618ac';
const bundle='34b5e7e5a34d82f4ca344766a4f8bd3e02e6a11acf0cfd0496fe674ff3207b5e';
const visits=[
  ['phone','27dcff9261b712026752bbe22be87d36c2a603e044117b981791a2c8ff76118d','ffb6db8e42b8d92cff01c2dc577f3935774913c58a738030495e37329cb04442'],
  ['wide','c8635780a44d6f99d3c8c4c299a7b2d0a4b2f3b348d701bf75c1ebf4885c2af5','180b16f170c0e51b36c91c719e6ee66fa6ad7da89b6f4d41f573e9fcec49d64b'],
];
assert.equal(staticFingerprint(join(product,'dist')),bundle,'Wrong production output for these two visits');
for(const [path,sum] of [
  ['config/showcase.json','d639340982e2dc94e14e180a532bb83331e4c3d7d5b0f3375f5969775e14bf94'],
  ['src/engine/index.mjs','d6b8a78f84d7a644dc2eb706a39330924da377fef6dea2663e29b1856373b2e3'],
  ['src/engine/geometry.mjs','4c2ba8ee76f1c696d42a7d34f3e5b2dca9d10c72bc85b5a8936e5f05a8177afe'],
  ['src/engine/grid.mjs','799561900145f25ed30563dfcb74a00d50cb8092e3d21fad5b0c74ffa9f5f2ce'],
  ['src/engine/wall.json','175ee87205a2acde11334ebe54438b07f833de08c79abe7e1e915a1bba6090ac'],
])assert.equal(sha(readFileSync(join(product,path))),sum,path);
const {engine,caseId,fixturePaths}=await import(pathToFileURL(resolve(product,'src/engine/index.mjs')));
const summarize=r=>['Sites tested',r.tested.length,'Loops found',r.loops.length,'Lines',r.lines.length,
  'Length',`${r.totalLengthMm} mm`,'Points',r.pointCount,...r.loops.map(l=>`Loop ${l.id} · ${l.ms} ms`)].join('\n');
const baseline=engine(caseId,[]),recorded=engine(caseId,fixturePaths('v2'));
assert.equal(baseline.loops.length,3);assert.equal(recorded.loops.length,0);
const histories=[];
for(const [i,dir] of dirs.entries()){
  const [size,journalHash,fileHash]=visits[i];
  const data=readFileSync(join(dir,'journal.json')),bytes=readFileSync(join(dir,pic));
  assert.equal(sha(data),journalHash,`${size} journal`);assert.equal(sha(bytes),fileHash,`${size} download`);
  const j=JSON.parse(data),f=JSON.parse(bytes);assert.deepEqual([j.pin,j.bundle,j.size],[pin,bundle,size]);
  assert(j.sameHeart && j.routes.length===19);assert.deepEqual(j.external,[]);assert.deepEqual(j.errors,[]);
  assert.deepEqual(j.requests.filter(x=>x[2]==='document'),[['GET','/app/','document']]);
  assert(j.requests.every(([method,path])=>method==='GET' && path.startsWith('/') && !path.startsWith('//')));
  const lines=[],pending={},twoTaps=[];const keys=['Start u','Start v','End u','End v'];
  for(const {cmd:[verb,...v],screen} of j.actions){
    if(screen!=='PL-2')continue;
    if(verb==='fill' && keys.includes(v[0]))pending[v[0]]=Number(v[1]);
    if(verb==='button' && v[0]==='Add line to sketch'){
      const points=keys.map(k=>pending[k]);assert(points.every(Number.isFinite));
      lines.push([points.slice(0,2),points.slice(2)]);for(const k of keys)delete pending[k];
    }
    if(verb==='chart'){
      assert.equal(v[0].length,2);assert(v[0].every(Number.isFinite));twoTaps.push(v[0]);
      if(twoTaps.length===2)lines.push(twoTaps.splice(0));
    }
  }
  assert.equal(lines.length,2);assert.deepEqual(pending,{});assert.deepEqual(twoTaps,[]);
  const sketch=engine(caseId,lines);
  assert(j.baseline.text.includes(summarize(baseline)),`${size} no-cut result`);
  assert(j.result.text.includes(summarize(sketch)),`${size} visitor-input result`);
  assert.equal(sketch.loops.length,1);assert.notEqual(sketch.totalLengthMm,recorded.totalLengthMm);
  assert.match(j.sketchRefusal.text,/A wall sketch cannot be signed or exported/);
  assert.equal(j.sketchRefusal.controls.some(([,name])=>name==='Download demo handoff'),false);
  function snap(name){const a=j.actions.find(({cmd})=>cmd[0]==='snapshot'&&cmd[1]===name);assert(a);return a;}
  for(const name of ['sketchRefusal','wrongID','wrongSurname'])assert.equal(snap(name).downloads,0);
  assert.equal(j.downloads.length,1);assert.equal(j.downloads[0].sha256,fileHash);
  assert.deepEqual([f.plan.version,f.plan.provenance,f.plan.lengthMm,f.plan.points,f.plan.lines,f.plan.recordedResult],
    ['v2','recorded demo plan',recorded.totalLengthMm,recorded.pointCount,recorded.lines.length,`${recorded.loops.length} loops`]);
  assert.deepEqual([f.twin.signoff.source,f.approval.source,f.transfer.recordedTime],['recorded','this sitting',null]);
  const words={'Proposed outline':'keep','Held for recheck':'hold','Reconstructed edge':'correct'};
  const seen=[...j.findings.text.matchAll(/^([A-D]) · Slice (\d+) · ([^\n]+)\n([^\n]+) · ([a-f0-9]{8})$/gm)].map(([,id,n,structure,seq,selectedContour])=>{
    const history=seq.split(' → ').map(v=>{assert(Object.hasOwn(words,v));return words[v];});
    return {id,slice:Number(n),structure,decision:history.at(-1),history,selectedContour};
  });
  assert.deepEqual(seen.map(x=>x.id),['A','B','C','D']);assert.deepEqual(f.twin.syntheticOutlineReview,seen);
  histories.push(seen.map(x=>x.history));
  console.log(`${size}: replayed ${JSON.stringify(lines)} -> ${sketch.totalLengthMm} fictional chart mm, ${sketch.pointCount} points, ${sketch.loops.length} loop; actual ${bytes.length}-byte file is recorded v2 with four matching outline histories.`);
}
assert.notDeepEqual(histories[0],histories[1]);
console.log('Two different sittings. No renderer, medical interpretation, file transfer or gate promotion.');
