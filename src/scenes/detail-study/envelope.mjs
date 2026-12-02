// CPU triangle intersections only. Run at repo root: node src/scenes/detail-study/envelope.mjs
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Vector3 as V} from 'three';
import {config,glbSha,stats,Surface,samples} from './envelope-mesh.mjs';
const out=process.argv[2];if(!out)throw Error('Provide a receipt output path.');
const sourcePin='836e8c14d6558e4de0c4bb6f8f83db386a1273e6';
execFileSync('git',['diff','--exit-code',sourcePin,'--','src/world/heart','src/core/SceneCore.ts','src/core/sampling.ts','src/film/atlas-camera.ts','src/film/blocking.ts','config/showcase.json']);
const aspect=16/9,rad=Math.PI/180,restPhase=.72,peakPhase=.265;
const rest=new Surface(restPhase),peak=new Surface(peakPhase);
const original=rest.hit(new V(4,-5,300),new V(0,0,-1));assert.equal(original.triangle,58230);assert(Math.abs(original.point.z-46.02387211944642)<1e-8);
const steps=(a,b,s)=>Array.from({length:Math.floor((b-a)/s)+1},(_,i)=>a+s*i);
function axes(az,el){
  const a=az*rad,e=el*rad,n=new V(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)),right=new V(Math.cos(a),0,-Math.sin(a));
  return {n,right,up:new V().crossVectors(n,right)};
}
function anchor(view,u,v){
  const basis=axes(...view),{n,right,up}=basis,o=new V().addScaledVector(right,u).addScaledVector(up,v).addScaledVector(n,300);
  const h=rest.hit(o,n.clone().negate());if(!h)return null;return {...basis,view,u,v,target:h.point,triangle:h.triangle};
}
function cam(h,w,fov){
  const d=w/(2*aspect*Math.tan(fov*rad*.5));return {...h,w,fov,d,o:h.target.clone().addScaledVector(h.n,d)};
}
const dir=new V();
function ray(c,mesh,x,y){
  dir.copy(c.n).multiplyScalar(-c.d).addScaledVector(c.right,x*c.w).addScaledVector(c.up,y*c.w/aspect).normalize();
  return mesh.hit(c.o,dir,true,1/-dir.dot(c.n));
}
function count(c,m,nx,ny,edges,margin=1){
  let hits=0;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=edges?i/(nx-1):(i+.5)/nx,y=edges?j/(ny-1):(j+.5)/ny;
    if(ray(c,m,(x-.5)*margin,(y-.5)*margin))hits++;
  }return hits;
}
function form(c){return {az:c.view[0],el:c.view[1],lensDeg:c.fov,widthMm:c.w,u:c.u,v:c.v,point:c.target.toArray(),face:c.triangle,distanceMm:c.d};}
const all=[],groups={},views=[...steps(0,330,30).flatMap(a=>[-60,-30,0,30,60].map(e=>[a,e])),[-8,4],[-3,5]];
for(const a of steps(0,330,30))for(const e of [-82,-45,45,82])views.push([a+15,e]);
const widths=[80.25,82,84,88,96],lenses=[15,30],us=steps(-24,24,8),vs=steps(-32,16,8);
let tried=0;
const desc=(a,b)=>b.min-a.min||b.sum-a.sum;
function measure(h,w,f){
  const c=cam(h,w,f),n=7*5,r=count(c,rest,7,5,true),p=count(c,peak,7,5,true);
  let trackedFull=false;
  if(r===n){
    const target=peak.track(rest,h.triangle,h.target),follow=cam({...h,target},w,f);
    trackedFull=count(follow,peak,7,5,true)===n;
  }
  return {c,r,p,min:Math.min(r,p)/n,sum:(r+p)/n,coarseAll:r===n&&p===n,trackedFull};
}
for(const view of views)for(const u of us)for(const v of vs){
  const h=anchor(view,u,v);if(!h)continue;
  for(const w of widths)for(const f of lenses){
    const row=measure(h,w,f);all.push(row);tried++;
    const key=w+'-'+f;const g=groups[key]??={tried:0,coarseAll:0,best:null};
    g.tried++;if(row.coarseAll)g.coarseAll++;if(!g.best||desc(row,g.best)<0)g.best=row;
  }
}
all.sort(desc);console.error('coarse done',tried,all.filter(x=>x.coarseAll).length);
// Refine each group's best and the top 18 independent coarse anchors, as well as both opening view directions.
const seeds=[],seen=new Set();for(const row of [...Object.values(groups).map(g=>g.best),...all.filter(x=>x.c.view[0]<0).slice(0,10),...all]){
  const c=row.c,key=[...c.view,c.u,c.v].join('/');if(seen.has(key))continue;seen.add(key);seeds.push(c);if(seeds.length===22)break;
}
const refine=[];for(const seed of seeds)for(const du of [-4,0,4])for(const dv of [-4,0,4])for(const da of [-8,0,8])for(const de of [-6,0,6]){
  const h=anchor([seed.view[0]+da,seed.view[1]+de],seed.u+du,seed.v+dv);if(!h)continue;
  for(const f of lenses)refine.push(measure(h,widths[0],f));
}
refine.sort(desc);console.error('refinement done',refine.length,refine.filter(x=>x.coarseAll).length);
const deepList=[...all.filter(x=>x.coarseAll),...refine.filter(x=>x.coarseAll),...all.slice(0,40),...refine.slice(0,40),...Object.values(groups).map(g=>g.best)];
for(const view of [[-8,4],[-3,5],[0,0]])deepList.push(all.filter(i=>i.c.view[0]===view[0]&&i.c.view[1]===view[1]&&i.c.fov===15&&i.c.w===80.25)[0]);
const deep=new Map();for(const row of deepList){const c=row.c,key=JSON.stringify(form(c));if(deep.has(key))continue;
  const r=count(c,rest,33,19,true),p=count(c,peak,33,19,true),n=33*19;
  deep.set(key,{c,r,p,min:Math.min(r,p)/n,sum:(r+p)/n,all:r===n&&p===n});
}
const ranked=[...deep.values()].sort(desc),full=ranked.filter(x=>x.all);console.error('dense done',ranked.length,full.length);
const selected=ranked.slice(0,7);for(const view of [[-8,4],[-3,5],[0,0]]){
  const row=ranked.find(r=>r.c.view[0]===view[0]&&r.c.view[1]===view[1]&&r.c.fov===15&&r.c.w===80.25);if(row&&!selected.includes(row))selected.push(row);
}
const details=[];for(const row of selected){
  const c=row.c,n=129*73,ra=count(c,rest,129,73,false),pa=count(c,peak,129,73,false);
  const corners=[[-.5,-.5],[-.5,.5],[.5,-.5],[.5,.5]];
  details.push({...form(c),areaSites:n,areaHitsRest:ra,areaHitsPeak:pa,areaRest:ra/n,areaPeak:pa/n,
    cornersRest:corners.map(([x,y])=>!!ray(c,rest,x,y)),cornersPeak:corners.map(([x,y])=>!!ray(c,peak,x,y)),
    expandedScreen2Percent:{sites:33*19,rest:count(c,rest,33,19,true,1.02),peak:count(c,peak,33,19,true,1.02)}});
}
// A near-peak extremum falling between exposure windows is not itself a captured sample.
// Check the initial actual capture quarter-cycle and deep-rest shutters as well; evaluate the exact
// setViewOffset offsets, nearest-to-edge pixel centers, and a recentered surface-tracking alternative.
const picked=[ranked[0].c,...[[-8,4,[0,9,10]],[-3,5,[4,4,11]]].map(([a,e,p])=>{
  const b=axes(a,e),q=new V(...p);return cam(anchor([a,e],q.dot(b.right),q.dot(b.up)),80.25,15);
})];
const shutter=picked.map(c=>({pose:form(c),frames:[]}));
const moving=new Surface(0);
for(const frame of [6,7,18]){
  const ss=samples(frame,config.capture.tiers.final.samples,config.film.fps,config.capture.shutterDeg);
  const rows=picked.map(()=>({frame,sampleCount:ss.length,phaseMin:Infinity,phaseMax:-Infinity,fixedMin:Infinity,fixedMax:-1,trackedMin:Infinity,trackedMax:-1,
    fixedSamplesWithBackground:0,trackedSamplesWithBackground:0,sites:17*11}));
  for(const s of ss){
    const phase=s.t*config.heart.beat.restBpm/60;moving.refit(phase);
    for(let i=0;i<picked.length;i++){
      const c=picked[i],r=rows[i],follow=cam({...c,target:moving.track(rest,c.triangle,c.target)},c.w,c.fov);
      let n=0,nt=0;for(let j=0;j<11;j++)for(let k=0;k<17;k++){
        const x=(.5+k*(3839/16)+s.x)/3840-.5,y=.5-(.5+j*(2159/10)+s.y)/2160;
        if(ray(c,moving,x,y))n++;if(ray(follow,moving,x,y))nt++;
      }
      r.phaseMin=Math.min(r.phaseMin,phase);r.phaseMax=Math.max(r.phaseMax,phase);
      r.fixedMin=Math.min(r.fixedMin,n);r.fixedMax=Math.max(r.fixedMax,n);r.trackedMin=Math.min(r.trackedMin,nt);r.trackedMax=Math.max(r.trackedMax,nt);
      if(n<r.sites)r.fixedSamplesWithBackground++;if(nt<r.sites)r.trackedSamplesWithBackground++;
    }
  }for(let i=0;i<picked.length;i++)shutter[i].frames.push(rows[i]);
}
// Full-cycle verification of qualifying survivors only, using the capture sampler's real temporal offsets.
// A 2% expanded grid at all frame centers is a finite margin check, not a continuous geometric certificate.
const finalists=[];if(full.length){
  const cand=full.slice(0,6).map(x=>({c:x.c,min:Infinity,failed:null})),s=new Surface(0);
  const framesPerBeat=config.film.fps*60/config.heart.beat.restBpm,phases=new Set([restPhase,peakPhase]);
  // Start at beat two to avoid sampling.ts's clamp before frame zero. Wrap to one beat, retaining actual jitter offsets.
  for(let f=framesPerBeat;f<2*framesPerBeat;f++)for(const samp of samples(f,16,config.film.fps,config.capture.shutterDeg))
    phases.add((samp.t*config.heart.beat.restBpm/60)%1);
  let checked=0;for(const t of phases){const remaining=cand.filter(c=>!c.failed);if(!remaining.length)break;s.refit(t);checked++;
    for(const c of remaining){let hits=count(c.c,s,17,11,true,1.02);c.min=Math.min(c.min,hits);
      if(hits!==17*11)c.failed={phase:t,hits,sites:17*11};}
  }
  for(const c of cand)finalists.push({...form(c.c),failed:c.failed,minHits:c.min,sitesPerPhase:17*11,phasesAvailable:phases.size,phasesVisitedTotal:checked});
}
const compactGroups=Object.fromEntries(Object.entries(groups).map(([k,g])=>[k,{tried:g.tried,coarseAll:g.coarseAll,bestMinCoarseHits:Math.round(g.best.min*35),best:form(g.best.c)}]));
const receipt={scope:'CPU geometry only; no image, simulated image, mask file, WebGL session, film, score or field authorization',source:sourcePin,specimen:'e8dc96cb37d2b080af810800cc7ad5e7076f9dd4',glbSha,stats,keys:config.keys.map(k=>[k.id,k.sha256]),referenceRay:{point:original.point.toArray(),triangle:original.triangle},aspect,restPhase,peakPhase,widths,lenses,
  search:{views,us,vs,coarseGrid:'7x5 edge-inclusive',coarsePoses:tried,coarseFull:all.filter(x=>x.coarseAll).length,localizedSeeds:seeds.length,
    refinePoses:refine.length,refineFull:refine.filter(x=>x.coarseAll).length,coarseRestFull:all.filter(x=>x.r===35).length,refineRestFull:refine.filter(x=>x.r===35).length,
    coarseWouldPassWithTracking:all.filter(x=>x.trackedFull).length,refineWouldPassWithTracking:refine.filter(x=>x.trackedFull).length,
    deepGrid:'33x19 edge-inclusive',deepCount:ranked.length,deepFull:full.length,
    areaGrid:'129x73 area cell midpoints; no hole fill; hit shares are samples, not exact continuous silhouette areas',cornerOrder:'bottom-left, top-left, bottom-right, top-right'},
  compactGroups,details,shutter,finalists,configRecommendation:{'film.closeUp.minFieldMm':null,reason:'Geometry cannot authorize a material close view.'}};
writeFileSync(out,JSON.stringify(receipt,null,2)+'\n');console.error('written',out);
