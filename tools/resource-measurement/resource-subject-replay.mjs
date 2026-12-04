// CPU readers for the companion only. Callers must authenticate the bytes
// independently; structural consistency is not authority to enroll a capture.
import assert from 'node:assert/strict';
import {localHost} from './platform.mjs';
import {inflateSync} from 'node:zlib';
const eq=assert.deepStrictEqual, sum=a=>a.reduce((s,n)=>s+n,0);
const bytes=a=>sum(a.map(x=>x[1]));
const ordered=a=>Array.from(a).filter(x=>x[1]).sort(([x],[y])=>x-y);
const plan=[
  ['launch','FI-4','',1920,1080,true],['sibling','FI-3','',1920,1080,false],
  ['site','','S-4',1920,1080,false],['belowWidth','FI-4','',1439,1080,false],
  ['belowHeight','FI-4','',1920,1079,false],['return','FI-4','',1920,1080,true],
];
const routes={'FI-4':'/app/case/c-0417/findings/rhythm/wave/', 'FI-3':'/app/case/c-0417/findings/rhythm/channels/', '':'/#s-4'};
function localRoot(url){
  const u=new URL(url);assert.equal(u.protocol,'http:');assert(localHost(u.hostname),'expected local acquisition origin');assert(u.port);
  return u.origin;
}

// Replay every physical presentation, including transition and trailing frames.
// In particular the first eligible draw and the state high-water draw can differ.
function floorTimeline(r){
  const images=new Map(),buffers=new Map(),levels=new Map();
  const ids=new Set(r.ledger[0].resources.map(x=>x.id));let globalPeak=0;
  for(const [i,f] of r.frames.entries()){
    eq([f.n,f.docId,f.contextId,f.canvasId,f.dpr,f.glError,f.issues],
      [i,r.docId,r.frames[0].contextId,r.frames[0].canvasId,1,0,[]]);
    const targets={};
    for(const s of f.submissions){
      eq([s.method,s.mode,s.instances],['drawElements',4,1]);assert(s.count>0&&s.count%3===0);
      const t=targets[s.fbo]??={calls:0,triangles:0};t.calls++;t.triangles+=s.count/3;
    }
    eq(targets,f.targets,'native submissions disagree with per-target totals');
    let high=ordered(images),peak=bytes(high);
    for(const [op,id,,...args] of f.operations){
      assert(ids.has(id));
      if(op==='allocate'){
        const [slot,,,,,,n,old]=args;const slots=levels.get(id)??new Map();
        eq(slots.get(slot)??0,old);slots.set(slot,n);levels.set(id,slots);
        images.set(id,sum([...slots.values()]));
      }else{
        eq(op,'delete');eq(images.get(id)??0,args[0]);levels.delete(id);images.delete(id);
      }
      const total=sum([...images.values()]);if(total>peak){peak=total;high=ordered(images);}
    }
    globalPeak=Math.max(globalPeak,peak);
    eq([peak,high,ordered(images),globalPeak],[f.framePeak,ordered(f.framePeakList),ordered(f.live),f.allTimePeak],'native allocation timeline');
    for(const [op,id,n] of f.bufferOps){
      if(op==='allocated')buffers.set(id,n);
      else{eq(op,'deleted');eq(buffers.get(id),n);buffers.delete(id);}
    }
    eq([...buffers],f.bufferPayload);
  }
}
export function joinFloor(r,p){
  eq([r.schema,r.subject,r.dist,r.completed,r.contexts,r.lost,r.encodes,r.errors,r.external,r.ledger.length],
    ['private-native-frames/v1',p.subject,p.distTreeSha256,true,1,false,0,[],[],1]);
  eq(r.settings,{dpr:1,css:[1920,1080],motion:'ordinary',frameClock:'unmodified',captureQuery:false});
  eq(r.ledger[0].issues,[]);eq(r.navigationDocuments.length,1);const root=localRoot(r.navigationDocuments[0]);
  eq(r.navigationDocuments[0],root+routes['FI-4']);eq(r.routeSteps.map(s=>s.stage),plan.map(s=>s[0]));
  eq([p.states.length,p.selection.length],[plan.length,plan.length]);floorTimeline(r);
  let start=0,launchMirror;
  for(const [i,[stage,screen,section,w,h,on]] of plan.entries()){
    const step=r.routeSteps[i],url=root+routes[screen];eq(step.href,url);
    assert(Number.isSafeInteger(step.end)&&step.end>=start&&step.end<r.frames.length);
    const matched=r.frames.slice(start,step.end+1).filter(f=>f.stageMarker===stage&&f.screen===screen&&f.section===section&&f.viewport[0]===w&&f.viewport[1]===h);
    start=step.end+1;assert(matched.length>=3);
    for(const f of matched){
      eq(f.url,url);if(stage==='site')eq(f.heartState,'wave');
      const main=f.submissions.filter(s=>s.count===448500);eq(main.length,1);assert.notEqual(main[0].fbo,'default');
      const indexed=f.submissions.filter(s=>s.count===33159);eq(indexed.length,on?1:0);eq(f.mirror.length,indexed.length);
      if(on){
        const m=f.mirror[0],live=new Map(f.live);
        eq([m.fbo,m.count,m.mode,m.method,m.instances],[indexed[0].fbo,33159,4,'drawElements',1]);
        eq(indexed[0].indexType,5125);eq(new Map(f.bufferPayload).get(m.indexBuffer),33159*4);
        eq([m.color.storage[0][2],m.depth.storage[0][2]],['RGBA16F','DEPTH_COMPONENT24']);
        eq(m.color.storage[0].slice(0,2),m.depth.storage[0].slice(0,2));
        for(const a of [m.color,m.depth])eq(live.get(a.id),a.storage[0][3]);
      }
    }
    const first=matched[0],last=matched.at(-1),warm=matched.slice(-2);
    const high=matched.reduce((a,b)=>a.framePeak>=b.framePeak?a:b);
    if(!i){eq(first.n,0);launchMirror=last.mirror[0];}
    const mirror=first.mirror[0]?.fbo??null;
    for(const f of warm){eq(f.targets,last.targets);eq(f.buffer,last.buffer);eq(f.mirror[0]?.fbo??null,mirror);}
    const row=p.states[i],s=p.selection[i];
    eq([row.stage,row.screen,row.section,row.viewportCss,row.backingPx,row.contextId,row.mirrorFbo,row.frames,row.cold,row.warmSignatures],
      [stage,screen,section,[w,h],last.buffer,last.contextId,mirror,3,first.targets,[{n:2,targets:last.targets}]]);
    eq([row.peakBytes,row.peakList,row.resources,row.issues],[high.framePeak,high.framePeakList,r.ledger[0].resources,[]]);
    eq([s.stage,s.rawFirst,s.firstBacking,s.rawWarm,s.rawPeak,s.observedMatchingFrameCount,s.peakAtAnyMatchingFrame],
      [stage,first.n,first.buffer,warm.map(f=>f.n),high.n,matched.length,true]);
    eq([s.frameEndImageBytes,s.geometryAndOtherBufferBytes,s.mirrorResources,s.href,s.docId,s.canvasId],
      [bytes(last.live),bytes(last.bufferPayload),last.mirror,url,last.docId,last.canvasId]);
    const images=new Map(last.live),buf=new Map(last.bufferPayload),m=launchMirror;
    eq(s.launchMirrorLifetime,{colorId:m.color.id,colorBytesStillAllocated:images.get(m.color.id)??0,
      depthId:m.depth.id,depthBytesStillAllocated:images.get(m.depth.id)??0,indexId:m.indexBuffer,
      indexBytesStillAllocated:buf.get(m.indexBuffer)??0,currentlySubmittedMirror:last.mirror[0]?.fbo??null});
  }
}

// The only admitted raster formats are the two hash-locked, noninterlaced
// 8-bit RGB(A) originals. Bound decompression by the expected dimensions.
function pixelCount(b,[w,h],channels,box){
  eq(b.subarray(0,8),Buffer.from('89504e470d0a1a0a','hex'));eq(b.toString('ascii',12,16),'IHDR');
  eq([b.readUInt32BE(16),b.readUInt32BE(20),...b.subarray(24,29)],[w,h,8,channels===3?2:6,0,0,0]);
  const chunks=[];for(let i=8;i<b.length;){const n=b.readUInt32BE(i);assert(i+12+n<=b.length);
    if(b.toString('ascii',i+4,i+8)==='IDAT')chunks.push(b.subarray(i+8,i+8+n));i+=12+n;}
  const stride=w*channels,size=(stride+1)*h,raw=inflateSync(Buffer.concat(chunks),{maxOutputLength:size});eq(raw.length,size);
  let count=0;const line=Buffer.alloc(stride),prev=Buffer.alloc(stride);
  for(let y=0;y<h;y++){
    const off=y*(stride+1),filter=raw[off];assert(filter<=4);
    for(let i=0;i<stride;i++){
      const l=i<channels?0:line[i-channels],u=prev[i],ul=i<channels?0:prev[i-channels];
      const p=l+u-ul,a=Math.abs(p-l),c=Math.abs(p-u),d=Math.abs(p-ul);
      const prediction=filter===0?0:filter===1?l:filter===2?u:filter===3?(l+u)>>1:a<=c&&a<=d?l:c<=d?u:ul;
      line[i]=raw[off+1+i]+prediction;
    }
    for(let x=0;x<w;x++){
      if(box&&(x<box.x+4||x>=box.x+box.width-4||y<box.y+4||y>=box.y+box.height-4))continue;
      const i=x*channels,r=line[i],g=line[i+1];
      if(r>(box?65:60)&&r>1.18*g&&(!box||g>0.94*line[i+2]))count++;
    }
    line.copy(prev);
  }
  return count;
}
export function joinGallery(r,png,dom){
  eq([r.passed,r.sameDoc,r.sameInitialCanvas,r.contexts,r.dpr,r.viewport,r.reducedMotion,r.errors,r.issues,r.external],
    [true,true,true,1,1,[1280,720],'reduce',[],[],[]]);
  const root=localRoot(r.htmlUrls[0].url);
  eq(r.htmlUrls.map(v=>[v.step,v.url]),[['entry','/app/cases/find/'],['gallery','/app/cases/'],
    ['card','/app/case/c-0417/findings/'],['return','/app/cases/']].map(([s,path])=>[s,root+path]));
  const g=r.gallery;eq([g.images,g.uniqueUrls,r.pre.encodes,r.pre.contexts,r.encodes.length],[8,1,0,1,1]);
  const [e]=r.encodes;const frame=n=>{const a=r.frames.filter(f=>f.seq===n);eq(a.length,1);return a[0];};
  const before=frame(e.seq-2),mini=frame(e.seq-1),after=frame(e.seq+1);
  eq([r.pre.frame,r.replay.before,r.replay.mini,r.replay.after],[before.seq,before.seq,mini.seq,after.seq]);
  eq([before.href,mini.href,after.href],[r.htmlUrls[0].url,r.htmlUrls[1].url,r.htmlUrls[1].url]);
  eq([e.type,e.w,e.h,e.bytes,g.pngBytes,mini.backing],['image/png',192,192,png.length,png.length,[192,192]]);
  eq([after.backing,after.rgbaFNV32,after.warmPixels],[before.backing,before.rgbaFNV32,before.warmPixels]);
  let replaced=0;
  for(const f of [before,mini,after]){
    eq([f.draws,f.imageHighWater,f.bufferPayload,f.bufWrites,f.bufDeletes],
      [[3,149504],before.imageHighWater,before.bufferPayload,before.bufWrites,before.bufDeletes]);
    eq(f.currentImageBytes,sum(f.allocations.map(a=>a[2])));
  }
  for(const [old,f] of [[before,mini],[mini,after]]){
    const diff=(a,b)=>a.allocations.filter(([id])=>!b.allocations.some(v=>v[0]===id));
    const added=diff(f,old);eq(diff(old,f).length,3);eq(added.map(v=>v[1]).sort(),['2D','2D','renderbuffer']);
    eq(sum(added.map(v=>v[2])),19*f.backing[0]*f.backing[1]);replaced+=added.length;
  }
  const sourceWarm=pixelCount(png,mini.backing,4),paintedWarm=pixelCount(dom,r.viewport,3,g.cardBounds);
  assert(sourceWarm>1000&&paintedWarm>90);eq([sourceWarm,sourceWarm,paintedWarm],[g.warmRasterPixels,mini.warmPixels,g.paintedCardWarmPixels]);
  const facts={pre:before.backing,mini:mini.backing,post:after.backing,encodes:1,newTargets:replaced,
    extraDraws:2,combinedCalls:mini.draws[0]+after.draws[0],combinedTriangles:mini.draws[1]+after.draws[1]};
  eq(facts,r.checks);return {subject:'ordinary gallery only; reduced motion, not the four-tier probe',
    ...facts,viewport:r.viewport,dpr:r.dpr,images:g.images,uniqueUrls:g.uniqueUrls,pngBytes:png.length,sourceWarm,paintedWarm};
}
