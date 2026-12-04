import assert from 'node:assert/strict';import {readFileSync,writeFileSync} from 'node:fs';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import {subject,dist,sha,floorSource} from './common.mjs';
export const plan=[['launch','FI-4','',1920,1080,true],['sibling','FI-3','',1920,1080,false],['site','','S-4',1920,1080,false],['belowWidth','FI-4','',1439,1080,false],['belowHeight','FI-4','',1920,1079,false],['return','FI-4','',1920,1080,true]];
const equal=(a,b)=>assert.deepEqual(a,b);const sum=arr=>arr.reduce((s,n)=>s+n,0);
const paths={'FI-4':'/app/case/c-0417/findings/rhythm/wave/','FI-3':'/app/case/c-0417/findings/rhythm/channels/','':'/'};
function frameCheck(f,on){equal(f.issues,[]);equal(f.glError,0);equal(f.targets.default,{calls:1,triangles:2});assert.equal(f.dpr,1);
 const direct=f.submissions.filter(s=>s.mode===4&&s.method==='drawElements'&&s.count===448500&&s.instances===1);equal(direct.length,1);assert.notEqual(direct[0].fbo,'default');
 const cap=f.submissions.filter(s=>s.count===33159);if(on){equal(cap.length,1);equal([cap[0].indexType,cap[0].fbo],[5125,f.mirror[0]?.fbo]);}else equal(cap,[]);
 const ids=new Map(f.live);equal(f.framePeak,sum(f.framePeakList.map(a=>a[1])));assert(f.framePeak>=sum(f.live.map(a=>a[1])));
 const hits=Object.entries(f.targets).filter(([,v])=>v.calls===1&&v.triangles===11053);
 if(!on){equal(f.mirror,[]);equal(hits,[]);return null;}
 equal(f.mirror.length,1);const [m]=f.mirror;equal(hits.map(x=>x[0]),[m.fbo]);assert(m.fbo!=='default'&&m.indexBuffer);
 equal([m.mode,m.count,m.instances,m.method],[4,33159,1,'drawElements']);assert(m.color?.kind==='2D'&&m.depth?.kind==='2D');assert(m.color.id!==m.depth.id);
 for(const a of [m.color,m.depth]){assert(a.storage.length===1&&a.storage[0][0]>0);equal(ids.get(a.id),a.storage[0][3]);}
 equal(m.color.storage[0].slice(0,2),m.depth.storage[0].slice(0,2));equal(m.color.storage[0][2],'RGBA16F');assert(/^DEPTH_/.test(m.depth.storage[0][2]));
 assert(f.bufferPayload.some(([id,n])=>id===m.indexBuffer&&n===33159*4),'mirror did not bind the measured 11,053-triangle Uint32 index buffer');
 return m.fbo;
}
export function project(r,inputBytes){
 equal(r.subject,subject);equal(r.dist,dist);equal(r.schema,'private-native-frames/v1');assert(r.completed&&!r.failure);equal(r.errors,[]);equal(r.external,[]);equal(r.lost,false);equal(r.contexts,1);equal(r.encodes,0);
 equal(r.navigationDocuments.length,1);const origin=new URL(r.navigationDocuments[0]).origin;assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/);equal(new URL(r.navigationDocuments[0]).pathname,paths['FI-4']);
 equal(r.routeSteps.map(x=>x.stage),plan.map(x=>x[0]));equal(r.ledger.length,1);equal(r.ledger[0].issues,[]);
 const [f0]=r.frames;assert(f0);const resources=r.ledger[0].resources;const resourceIds=new Set(resources.map(x=>x.id));equal(resourceIds.size,resources.length);
 const allSeen=new Map(),buffers=new Map();let allPeak=0;for(const [i,f] of r.frames.entries()){equal(f.n,i);assert(f.docId&&f.contextId&&f.canvasId);equal([f.docId,f.contextId,f.canvasId],[r.docId,f0.contextId,f0.canvasId]);
 for(const [op,id,n] of f.bufferOps){assert(id&&Number.isSafeInteger(n)&&n>=0);if(op==='allocated')buffers.set(id,n);else{equal(op,'deleted');equal(buffers.get(id),n);buffers.delete(id);}}equal([...buffers],f.bufferPayload);
 equal(f.issues,[]);equal(f.glError,0);equal(new URL(f.url).origin,origin);assert(!new URL(f.url).search,'not a clean visitor URL');
 let stepPeak=sum([...allSeen.values()]),stepPeakList=[...allSeen].filter(x=>x[1]);
 for(const [op,id,kind,...v] of f.operations){assert(resourceIds.has(id));if(op==='delete'){equal(allSeen.get(id)??0,v[0]);allSeen.delete(id);}else{equal(op,'allocate');const [key,fmt,w,h,d,samples,bytes,old]=v;assert(w>0&&h>0&&d>0&&samples>=1);allSeen.set(id,(allSeen.get(id)??0)+bytes-old);}const cur=sum([...allSeen.values()]);allPeak=Math.max(allPeak,cur);if(cur>stepPeak){stepPeak=cur;stepPeakList=[...allSeen].filter(x=>x[1]);}}
 const byId=(a,b)=>a[0]-b[0];equal(stepPeak,f.framePeak);equal(stepPeakList.sort(byId),[...f.framePeakList].sort(byId));
 equal([...allSeen].filter(a=>a[1]).sort((a,b)=>a[0]-b[0]),[...f.live].sort((a,b)=>a[0]-b[0]));equal(allPeak,f.allTimePeak);}
 const rows=[],meta=[];let priorEnd=-1,launchMirror;
 for(const [i,[stage,screen,section,w,h,on]] of plan.entries()){
  const step=r.routeSteps[i];assert(step.end>priorEnd);const segment=r.frames.slice(priorEnd+1,step.end+1);priorEnd=step.end;
  const frames=segment.filter(f=>f.stageMarker===stage&&f.screen===screen&&f.section===section&&f.viewport[0]===w&&f.viewport[1]===h);
  assert(frames.length>=3,stage+': missing settled native frames');if(stage==='launch')assert(frames[0].n===0,'cold context draw preceded eligible launch: do not relabel a warm draw');
  for(const f of frames){const u=new URL(f.url);equal(u.pathname,paths[screen]);if(stage==='site'){equal(u.hash,'#s-4');equal(f.heartState,'wave');}
   frameCheck(f,on);}
  const first=frames[0],last=frames.at(-1),warm=frames.slice(-2);equal(last.buffer,last.box.slice(2).map(Math.round));const id=frameCheck(first,on);
  for(const f of warm){equal(f.buffer,last.buffer);equal(f.targets,warm[0].targets);equal(frameCheck(f,on),id);
   const vs=Object.values(f.targets);equal([sum(vs.map(v=>v.calls)),sum(vs.map(v=>v.triangles))],on?[5,160559]:[3,149504]);}
  // All observed matching frames contribute to state peak, including transitions, not only the warm pair.
  const high=frames.reduce((a,b)=>a.framePeak>=b.framePeak?a:b);const selected=[first,...warm];assert(new Set(selected.map(f=>f.n)).size===3);
  rows.push({stage,screen,section,viewportCss:last.viewport,backingPx:last.buffer,width:last.buffer[0],height:last.buffer[1],contextId:last.contextId,
   mirrorFbo:id,frames:3,cold:first.targets,warmSignatures:[{n:2,targets:warm[0].targets}],peakBytes:high.framePeak,peakList:high.framePeakList,resources,issues:[]});
  if(i===0)launchMirror=last.mirror[0];const images=new Map(last.live),buffers=new Map(last.bufferPayload);
  meta.push({stage,launchMirrorLifetime:{colorId:launchMirror.color.id,colorBytesStillAllocated:images.get(launchMirror.color.id)??0,depthId:launchMirror.depth.id,depthBytesStillAllocated:images.get(launchMirror.depth.id)??0,indexId:launchMirror.indexBuffer,indexBytesStillAllocated:buffers.get(launchMirror.indexBuffer)??0,currentlySubmittedMirror:last.mirror[0]?.fbo??null},
    firstDrawReason:i===0?'actual context cold, first eligible physical presentation':'first in this route/viewport on already-live context; not context-cold',rawFirst:first.n,firstBacking:first.buffer,rawWarm:warm.map(f=>f.n),observedMatchingFrameCount:frames.length,rawPeak:high.n,peakAtAnyMatchingFrame:true,
    frameEndImageBytes:sum(last.live.map(a=>a[1])),geometryAndOtherBufferBytes:sum(last.bufferPayload.map(a=>a[1])),mirrorResources:last.mirror,href:last.url,docId:last.docId,canvasId:last.canvasId});}
 return {schema:'ordinary-wide-floor/native-v1',subject,distTreeSha256:dist,carrierSHA:'923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc',floorSourceSHA:floorSource,tier:'balanced',samples:1,external:[],errors:[],rawTraceSHA256:sha(inputBytes),states:rows,selection:meta};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){const [from,to]=process.argv.slice(2);assert(from&&to&&resolve(from)!==resolve(to));
 const bytes=readFileSync(from);writeFileSync(to,JSON.stringify(project(JSON.parse(bytes),bytes),null,2)+'\n',{flag:'wx'});}
