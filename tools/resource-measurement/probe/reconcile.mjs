import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {reviewedVisibility} from './visibility.mjs';
import {versionedInputs} from './inputs.mjs';

// Reconcile an already-completed browser capture; never opens a browser or edits its
// raw receipt. The reviewed source hash fixes the visibility policy, not the reported
// numbers. Re-read indexed counts and field layouts from the independently pinned Git blobs.
const [input,output]=process.argv.slice(2);
assert(input&&output&&resolve(input)!==resolve(output),'Provide distinct input and output paths.');
const raw=readFileSync(input),r=JSON.parse(raw),hash=b=>createHash('sha256').update(b).digest('hex');
assert(/^[a-f0-9]{40}$/.test(r.subject));
const blob=p=>execFileSync('git',['show',r.subject+':'+p],{maxBuffer:24e6});
import {subject,dist} from '../platform.mjs';
assert.equal(r.subject,subject);assert.equal(r.distTreeSha256,dist);
const source=blob('src/world/heart/atlas-scene.ts'),policy=reviewedVisibility(source),sourceHash=policy.hash;
const b=blob('src/world/heart/cardiac-atlas.glb');
assert.equal(hash(b),r.atlasPreflight.sha256);assert.equal(b.readUInt32LE(0),0x46546c67);
const doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12))),groups={};
for(const m of doc.meshes)for(const p of m.primitives){
  assert.equal(p.mode??4,4);const n=doc.accessors[p.indices].count;assert.equal(n%3,0);
  const g=groups[m.extras.layer]??={primitives:0,triangles:0};g.primitives++;g.triangles+=n/3;
}
const scene=Object.entries(groups).filter(([k])=>!policy.hidden.includes(k)).reduce((a,[,v])=>({calls:a.calls+v.primitives,triangles:a.triangles+v.triangles}),{calls:0,triangles:0});
const fields=policy.fields.map(name=>{
  const f=blob('src/world/heart/'+name+'.field');let w=f.readUInt16LE(0),h=f.readUInt16LE(2),bytes=0,levels=0;
  assert.equal(inflateSync(f.subarray(4)).length,w*h*4);
  const result={name,sha256:hash(f),width:w,height:h,format:'RGBA8'};
  while(true){bytes+=w*h*4;levels++;if(w===1&&h===1)break;w=Math.max(1,w>>1);h=Math.max(1,h>>1);}
  return {...result,bytes,levels};
});
const cfg=JSON.parse(blob('config/showcase.json')),tiers=cfg.perf.tiers,ceil=(n,q)=>Math.ceil(n/q)*q;
assert.equal(r.route,cfg.routes.probe);assert.equal(r.framesRequested,cfg.perf.probeFrames);assert.equal(r.code.slice(0,3),'P1-');
assert.match(r.label,/Check complete/);assert.deepEqual(r.external,[]);assert.deepEqual(r.errors,[]);
assert.deepEqual(r.rows.map(x=>x.tier),tiers.map(x=>x.id));assert.equal(r.rows.length,4);
const results=r.rows.map((v,i)=>{
  const t=tiers[i],n=t.samples,ratio=Math.min(r.deviceScaleFactor,t.pixelRatioMax),pixels=v.width*v.height;
  assert.deepEqual(v.issues,[]);assert.equal(v.width,Math.floor(r.stageCss.width*ratio));assert.equal(v.height,Math.floor(r.stageCss.height*ratio));
  assert.equal(v.frames,r.framesRequested+1);
  const us=/(\d+) samples?\/frame/.exec(r.ui[i]),ut=/([\d.,]+) specimen triangles/.exec(r.ui[i]);
  assert.equal(Number(us?.[1]),n);assert.equal(Number(ut?.[1].replace(/[,\.]/g,'')),scene.triangles);
  assert.equal(v.warmSignatures.reduce((a,f)=>a+f.n,0),r.framesRequested);
  const total=f=>Object.values(f).reduce((a,p)=>({calls:a.calls+p.calls,triangles:a.triangles+p.triangles}),{calls:0,triangles:0});
  const signatures=v.warmSignatures.map(f=>{
    const sceneFbo=Object.entries(f.targets).filter(([id,x])=>id!=='default'&&x.triangles>2*x.calls);
    assert.equal(sceneFbo.length,1);const [,s]=sceneFbo[0];assert.equal(s.calls,n*scene.calls);assert.equal(s.triangles,n*scene.triangles);
    assert.deepEqual(f.targets.default,{calls:1,triangles:2});const sum=total(f.targets);
    assert.equal(sum.calls-s.calls,n+1);assert.equal(sum.triangles-s.triangles,2*(n+1));return sum;
  });
  const warm=signatures[0];for(const s of signatures)assert.deepEqual(s,warm);
  const cold=total(v.cold);assert(cold.calls>=warm.calls&&cold.triangles>=warm.triangles);
  const live=v.peakList.map(([id,bytes])=>{const x=v.resources.find(z=>z.id===id);assert(x);assert.equal(x.bytes,bytes);return x;});
  assert.equal(live.length,v.resources.length,'This source expects every resource live at the combined peak');
  assert.equal(live.reduce((sum,z)=>sum+z.bytes,0),v.peakBytes);
  const targets=live.filter(z=>z.attached&&z.width===v.width&&z.height===v.height);
  assert.deepEqual(targets.map(z=>z.format).sort(),['DEPTH_COMPONENT24','RGBA16F','RGBA16F']);
  const depth=targets.find(z=>z.kind==='renderbuffer').bytes;assert.equal(depth,pixels*3);
  const candidates=live.filter(z=>z.format==='RGBA8'&&!z.attached&&z.kind==='2D');
  let probeOvercountBytes=0;
  for(const f of fields){
    const k=candidates.findIndex(z=>z.width===f.width&&z.height===f.height);assert(k>=0,f.name+' missing allocated mip chain');
    const z=candidates.splice(k,1)[0];
    if(z.images!==f.levels||z.bytes!==f.bytes){
      // The immutable-call wrapper in 65f87cd iterated raw JS (11.58496...) instead
      // of the GLsizei that WebGL actually received (11). It added exactly one extra
      // 1x1 RGBA8 to its own counter. The original trace is preserved verbatim.
      assert.equal(hash(raw),'aa3b6cff0db189ee4c579fe3cc83f4adbb91bd2faf70b66e34ac3ce2e1bf1345','Legacy correction permitted ONLY on the original archived witness raw');
      assert.equal(f.name,'vascular');assert.equal(f.width,1536);assert.equal(f.height,768);
      assert.equal(z.images,Math.ceil(Math.log2(f.width)+1));assert.equal(z.images,f.levels+1);
      assert.equal(z.bytes,f.bytes+4);probeOvercountBytes+=4;
    }
  }
  const nativePeak=v.peakBytes-probeOvercountBytes;
  if(r.ledgerRevision==='native-level-query-v1'){
    assert.equal(probeOvercountBytes,0);assert.equal(r.passing,true);
    assert.deepEqual(r.inputPreflight,versionedInputs(r.subject));
    for(const f of v.nativeTissueFields){
      const record=live.find(x=>x.id===f.textureId);assert(record);assert.equal(record.nativeImmutableLevels,f.expectedLevels);
      assert.equal(record.images,f.nativeImmutableLevels);assert.equal(record.atPeakBytes??record.bytes,f.expectedMipBytes);
    }
    assert.equal(v.nativeTissueFields.length,fields.length);
  }
  const nbytes=targets.reduce((s,z)=>s+z.bytes,0),fixedBytes=nativePeak-nbytes;assert.equal(nbytes,19*pixels);
  const wide=cfg.layout.sizes.wide,widePixels=Math.floor(wide.width*ratio)*Math.floor(wide.height*ratio);
  return {tier:v.tier,samples:n,backing:[v.width,v.height],warmScene:{calls:n*scene.calls,triangles:n*scene.triangles},
    warmPost:{calls:n+1,triangles:2*(n+1)},warm,cold,rawCounterPeakBytes:v.peakBytes,probeOvercountBytes,textureImageBytes:nativePeak-depth,depthRenderbufferBytes:depth,
    explicitPeakBytes:nativePeak,defaultNominalBytes:pixels*(v.defaultBits.colorBits.reduce((a,z)=>a+z,0)+v.defaultBits.depth+v.defaultBits.stencil)/8*Math.max(1,v.defaultBits.samples),fixedBytes,
    ...(r.ledgerRevision?{nativeTissueFields:v.nativeTissueFields}:{}),
    suggested:{warmMaxCalls:ceil(1.25*warm.calls,4),allFrameMaxCalls:ceil(1.25*cold.calls,4),maxTriangles:ceil(1.25*cold.triangles,10000),
      maxTextureMb:ceil(1.30*(fixedBytes+28*widePixels)/1e6,4)}};
});
const reconciled={subject:r.subject,rawSha256:hash(raw),originalRunnerPassing:r.passing,offlineValidation:'PASS',distTreeSha256:r.distTreeSha256,
  route:r.route,chromium:r.chromium,viewport:r.viewport,stageCss:r.stageCss,deviceScaleFactor:r.deviceScaleFactor,framesRequested:r.framesRequested,softwareRenderer:r.rows[0].renderer,
  originalRunnerVisiblePreflight:r.atlasPreflight.visibleTriangles,sceneSourceSha256:sourceHash,atlasSha256:hash(b),hidden:policy.hidden,layerCounts:groups,visible:scene,fields,
  ...(r.ledgerRevision?{ledgerRevision:r.ledgerRevision,productionPackedGeometry:r.inputPreflight.packed}:{}),
  code:r.code,ui:r.ui,results,limitation:'Logical WebGL payload, not physical GPU residency; exact raw trace unmodified. Image budget is a projection for wide DPR caps.'};
writeFileSync(output,JSON.stringify(reconciled,null,2)+'\n');console.log(JSON.stringify({subject:r.subject,rawSha256:hash(raw),visible:scene,fields,results},null,2));
