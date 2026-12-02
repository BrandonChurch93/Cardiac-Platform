// Offline witness audit. Does not launch a browser, render, or change a product input.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const dir=process.argv[2]??'out/work/phase-2-evidence/picking-study';
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const receipt=join(dir,'result.json'),r=json(receipt),c=json('config/showcase.json');
assert.equal(sha(receipt),'bbf93dccfe9b2e5d8992e6f235b063f869d3226dc94b0a9e3c2e7231ac7f5861');
assert.equal(r.commit,'301f72abc0b80168628b63e4a18c534fcecb9d7c');
assert.equal(sha('src/world/heart/cardiac-atlas.glb'),r.glbSha256,'Different geometry: obtain a new pick witness');
assert(r.passed);assert.deepEqual(r.external,[]);assert.deepEqual(r.errors,[]);
assert.deepEqual(r.results.map(g=>[g.layout,g.viewport.width,g.viewport.height,g.dpr,g.attempts.length]),[
  ['wide',960,850,1,10],['small',390,844,2,9]]);
let n=0,photos=0,maxWorld=0,maxGpuMirror=0;
for(const g of r.results){
  assert.deepEqual([g.info.W,g.info.H],[720,536]);assert.equal(g.info.pin.glbSha256,r.glbSha256);
  assert.equal(g.info.sites.length,26);assert.deepEqual(g.info.sites.filter(x=>x.ok).map(x=>x.id),[14,15,18,19,22,23]);
  const by=label=>{const a=g.attempts.find(a=>a.label===label);assert(a,`No ${label}`);return a;};
  for(const a of g.attempts){
    const h=a.hit;n++;assert(h.trusted&&h.pointerType==='mouse'&&h.gpuCpuAgree);
    if(h.gpu){
      assert.equal(h.gpu.mesh,h.cpu.best.mesh);assert.equal(h.gpu.face,h.cpu.best.face);
      assert(h.gpuMirrorLocalMm>=0&&h.gpuMirrorLocalMm<c.checks.beatMirrorMm);
      maxGpuMirror=Math.max(maxGpuMirror,h.gpuMirrorLocalMm);
    }else{assert.equal(h.cpu.best,null);assert.equal(h.chart,null);}
    if(a.actualDeformedWorldErrorMm!==undefined)maxWorld=Math.max(maxWorld,a.actualDeformedWorldErrorMm);
    if(h.status==='accepted'){
      assert.equal(h.chart.face,h.gpu.face);assert.deepEqual(h.chart.indices,h.indices);
      assert(Math.abs(h.chart.bary.reduce((s,v)=>s+v,0)-1)<1e-8);
    }else assert.equal(h.chart,null);
  }
  const under=by('front-facing-registered-surface-with-branch-off').hit;
  const oc=by('same-pixel-with-real-branch-covering'),over=oc.hit;
  assert.deepEqual(under.pixel,over.pixel);assert.deepEqual(under.client,over.client);
  assert.equal(under.status,'accepted');assert.equal(over.status,'visible-unregistered-mesh');
  assert.equal(under.gpu.face,88661);assert.equal(over.gpu.face,583);assert.equal(over.gpu.mesh,'FJ2655 Coronary sinus');
  assert(oc.depthGapMm>0&&Math.abs(under.hitDistanceMm-over.hitDistanceMm-oc.depthGapMm)<1e-8);
  assert.equal(by('near-sheet-occludes-known-site-14').hit.engineReason,'outside-patch');
  assert.equal(by('solid-visible-unmapped').hit.engineReason,'back-face');
  assert.equal(by('background').hit.status,'background');
  assert.deepEqual(by('known-site-14').hit.chart,by('reseek-site-14').hit.chart);
  for(const f of g.images){assert(!f.file.includes('/')&&!f.file.includes('\\'));assert.equal(sha(join(dir,f.file)),f.sha256);photos++;}
}
assert.equal(photos,4);
console.log(`Verified ${n} trusted fixture inputs and ${photos} original stills; max observed target world error ${maxWorld.toFixed(6)} demo mm, GPU/mirror difference ${maxGpuMirror.toFixed(6)} demo mm. Not a product editor or a length pass.`);
