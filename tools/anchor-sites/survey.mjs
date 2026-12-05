// Measures the label sites from the model. `beat` is the product's own beat formula, handed in by the
// caller: beat(restXYZ, seconds) -> XYZ in heart-local millimetres (src/world/heart/beat.ts).
// Run through the test with ANCHOR_SITES_WRITE=1 to write sites.json again.
import * as M from './model.mjs';

const {config}=M,w=config.cases.wren;
const round=(x,n)=>+x.toFixed(n),r4=a=>a.map(x=>round(x,4));

/** The labels the two screens carry, and where each number lives in config. `tissue` is the engine's tissue code. */
export const labels=[
  {id:'speed-healthy',screen:'FI-4',show:'load',value:'cases.wren.speeds.healthyMuscle',tissue:1},
  {id:'speed-channel',screen:'FI-4',show:'load',value:'cases.wren.speeds.channel1',tissue:4},
  {id:'wall-thinnest',screen:'FI-4',show:'load',value:'cases.wren.wall.thinnest'},
  {id:'speed-channel-entrance',screen:'FI-4',show:'dwell',value:'cases.wren.speeds.channel1Entrance',tissue:3},
  {id:'speed-channel-2',screen:'FI-4',show:'dwell',value:'cases.wren.speeds.channel2',tissue:5},
  {id:'speed-channel-3',screen:'FI-4',show:'dwell',value:'cases.wren.speeds.channel3',tissue:6},
  {id:'artery-nearest',screen:'PL-5',show:'load',value:'cases.wren.safety.nearestArtery'},
  {id:'nerve-breathing',screen:'PL-5',show:'load',value:'cases.wren.safety.breathingNerve'},
];
export const metricAt=path=>path.split('.').reduce((o,k)=>o?.[k],config);

/**
 * How far a label's number may stand from the model's value at its site: half a unit of the last digit the
 * label prints, so the label is true as printed (0.65 m/s -> 0.005; 2.1 mm -> 0.05; 11 mm -> 0.5), and for a
 * length never more than `checks.measureToleranceMm`, the kit's own rule for every distance on screen
 * (kit/02-SUBJECT.md, Scale and dimensions).
 */
export function toleranceFor(metric){
  const text=metric.display??String(metric.value),decimals=(text.split('.')[1]??'').length,half=.5*10**-decimals;
  return metric.unit==='mm'?Math.min(half,config.checks.measureToleranceMm):half;
}

/** The canvas boxes read on this branch from the BUILT page (npm run build, served dist, `priorbeatReadout().canvas.cssBox`
 * under ?studyFrame=0; see README.md), CSS px [left,top,width,height]. Local merge of subject ed1d764, 5 December 2026. */
export const measuredCanvas={
  'FI-4':{'1920x1080':[490,-93,940,1058],'390x844':[0,72,390,455]},
  'PL-4':{'1920x1080':[490,-93,940,1058],'390x844':[0,72,390,455]},
  'PL-5':{'1920x1080':[490,-93,940,1058],'390x844':[0,72,390,455]},
};

const beatSamples=240;
/** One site on the drawn heart: the triangle it rides, its normal, whether it faces the default camera, its travel in a beat. */
export function measureSite(model,ext,beat,anchor,seconds){
  const cam=M.defaultCamera(),[a,b,c]=ext.tri(anchor.faceIndex),bary=anchor.bary,rest=anchor.rest;
  const normal=ext.faceNormal(anchor.faceIndex),cosRest=M.dot(normal,M.unit(M.sub(cam.position,rest)));
  let travel=0,span=0,cosMin=Infinity,cosMax=-Infinity;const path=[];
  for(let i=0;i<beatSamples;i++){
    const t=seconds*i/beatSamples,tri=[a,b,c].map(v=>beat(v,t)),p=[0,1,2].map(k=>bary[0]*tri[0][k]+bary[1]*tri[1][k]+bary[2]*tri[2][k]);
    const n=M.unit(M.cross(M.sub(tri[1],tri[0]),M.sub(tri[2],tri[0]))),cos=M.dot(n,M.unit(M.sub(cam.position,p)));
    cosMin=Math.min(cosMin,cos);cosMax=Math.max(cosMax,cos);travel=Math.max(travel,M.dist(p,rest));path.push(p);
  }
  for(let i=0;i<path.length;i++)for(let j=0;j<i;j++)span=Math.max(span,M.dist(path[i],path[j]));
  // The camera's turn (about the heart's upright axis) over which the rest normal looks at it: SceneCore puts
  // the camera at (z sin a, 0, z cos a). Listed in whole degrees.
  const z=cam.position[2],facingAt=[];
  for(let d=-180;d<180;d++){const r=d*Math.PI/180,eye=[z*Math.sin(r),0,z*Math.cos(r)];if(M.dot(normal,M.unit(M.sub(eye,rest)))>0)facingAt.push(d);}
  return {normal:r4(normal),facingCosAtDefaultView:round(cosRest,4),facesDefaultCamera:cosRest>0,
    facingCosOverBeat:[round(cosMin,4),round(cosMax,4)],facesDefaultCameraAtAnyMomentOfTheBeat:cosMax>0,
    travelFromRestMm:round(travel,3),travelSpanMm:round(span,3),facingAzimuthDeg:ranges(facingAt)};
}
/** Whole-degree lists as inclusive runs, joined across the -180/179 seam. */
function ranges(list){
  if(!list.length)return [];
  const runs=[];let start=list[0],prev=list[0];
  for(const d of list.slice(1)){if(d!==prev+1){runs.push([start,prev]);start=d;}prev=d;}
  runs.push([start,prev]);
  if(runs.length>1&&runs[0][0]===-180&&runs.at(-1)[1]===179){const last=runs.pop();runs[0]=[last[0],runs[0][1]+360];}
  return runs;
}

export async function survey(beat){
  const model=await M.loadModel(),ext=M.surface(model.ext,4),seconds=60/config.heart.beat.restBpm,cam=M.defaultCamera();
  const sites=[],measured={},unplaced={};
  for(const l of labels){
    if(l.tissue===undefined)continue;
    const metric=metricAt(l.value),cell=M.deepestCell(model,l.tissue);
    if(!cell){unplaced[l.id]={label:metric.value,unit:metric.unit,why:'No cell of this tissue has a place on the drawn heart.'};continue;}
    const a=model.reg.toSurface([cell.u,cell.v]),value=model.speedAt(cell.u,cell.v),m=measureSite(model,ext,beat,a,seconds);
    sites.push({id:l.id,value:l.value,chart:[cell.u,cell.v],holdsWithinMm:cell.depthCells,face:a.faceIndex,bary:[...a.bary],restMm:r4(a.rest),normal:m.normal});
    const screens={};
    for(const [size,box] of Object.entries(measuredCanvas[l.screen])){const p=M.project(a.rest,box),px=box[3]/(2*p.depth*Math.tan(cam.fovDeg*Math.PI/360));
      screens[size]={facesCamera:m.facesDefaultCamera,restScreenPx:p.screen.map(x=>round(x,1)),insideCanvas:p.inside,pxPerMm:round(px,3),travelSpanPx:round(m.travelSpanMm*px,1)};}
    measured[l.id]={screen:l.screen,show:l.show,label:metric.value,unit:metric.unit,modelValue:value,difference:round(Math.abs(value-metric.value),6),
      tolerance:toleranceFor(metric),tissueCode:l.tissue,cellsOfThisTissueOnTheHeart:cell.cells,
      nearestChamberMm:Object.fromEntries(model.atlas.meshes.filter(x=>x.layer==='cavity').map(x=>[x.name,round(M.surface(x,4).nearest(a.rest).distance,2)])),
      ...m,screens};
  }
  // Every frame of one beat at the film's rate: does each site face the default camera, and is the straight
  // line from the site to the camera clear of the moved outside mesh?
  const frames=Math.round(seconds*config.film.fps),per=Object.fromEntries(sites.map(x=>[x.id,{cos:[],clear:0}]));
  for(let i=0;i<frames;i++){const moved=M.surface(model.ext,4,p=>beat(p,i/config.film.fps));
    for(const x of sites){const p=moved.at(x.face,x.bary);per[x.id].cos.push(M.dot(moved.faceNormal(x.face),M.unit(M.sub(cam.position,p))));
      if(moved.blocked(p,cam.position,x.face)===null)per[x.id].clear++;}}
  for(const x of sites){const q=per[x.id];measured[x.id].frames={count:frames,fps:config.film.fps,leastFacingCos:round(Math.min(...q.cos),4),mostFacingCos:round(Math.max(...q.cos),4),
    facesCameraAtEveryFrame:q.cos.every(c=>c>0),clearLineOfSightFrames:q.clear};}
  // Where the whole outside mesh falls in each measured canvas, so a site can be given as a share of the heart's box.
  const heartBox={};
  for(const [screen,boxes] of Object.entries(measuredCanvas)){heartBox[screen]={};
    for(const [size,box] of Object.entries(boxes)){const P=model.ext.positions;let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
      for(let i=0;i<P.length;i+=3){const q=M.project([P[i],P[i+1],P[i+2]],box).screen;x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]);}
      heartBox[screen][size]=[round(x0,1),round(y0,1),round(x1,1),round(y1,1)];
      for(const x of sites){const q=M.project(x.restMm,box).screen;(measured[x.id].onScreen??={})[screen+' '+size]={restScreenPx:q.map(v=>round(v,1)),shareOfHeartBox:[round((q[0]-x0)/(x1-x0),3),round((q[1]-y0)/(y1-y0),3)]};}}}

  // Where the tissue that is not healthy and the ends of the recorded plan lines fall in each measured canvas, at rest.
  // Not-healthy: every accepted cell of the outer layer whose tissue code is not 1. Middle: the mean of the cells' places on screen.
  const sick=[];for(let v=0;v<model.ny;v++)for(let u=0;u<model.nx;u++){if(model.tissueAt(u,v)===1)continue;const h=model.reg.toSurface([u,v]);if(h.ok)sick.push(h.rest);}
  const planEnds={};for(const plan of ['v1','v2'])planEnds[plan]=model.fixturePaths(plan).map(path=>[path[0],path[path.length-1]].map(uv=>({chart:uv,hit:model.reg.toSurface(uv)})));
  const places={};
  for(const [screen,boxes] of Object.entries(measuredCanvas)){places[screen]={};
    for(const [size,box] of Object.entries(boxes)){const [x0,y0,x1,y1]=heartBox[screen][size],share=q=>[round((q[0]-x0)/(x1-x0),3),round((q[1]-y0)/(y1-y0),3)];
      const px=sick.map(p=>M.project(p,box).screen),mid=[px.reduce((a,q)=>a+q[0],0)/px.length,px.reduce((a,q)=>a+q[1],0)/px.length];
      const lo=[Math.min(...px.map(q=>q[0])),Math.min(...px.map(q=>q[1]))],hi=[Math.max(...px.map(q=>q[0])),Math.max(...px.map(q=>q[1]))];
      places[screen][size]={notHealthy:{cells:sick.length,middlePx:mid.map(v=>round(v,1)),middleShareOfHeartBox:share(mid),boxPx:[...lo,...hi].map(v=>round(v,1)),boxShareOfHeartBox:[...share(lo),...share(hi)]},
        planLineEnds:Object.fromEntries(Object.entries(planEnds).map(([plan,lines])=>[plan,lines.map(ends=>ends.map(e=>{
          if(!e.hit.ok)return {chart:e.chart,placed:false,reason:e.hit.reason};
          const q=M.project(e.hit.rest,box).screen;return {chart:e.chart,placed:true,restPx:q.map(v=>round(v,1)),shareOfHeartBox:share(q)};}))]))};}}

  // How many cells of each labelled tissue face the default camera at rest: can any site of that tissue face it?
  const facingCells={};
  for(const l of labels){if(l.tissue===undefined)continue;let n=0,f=0;
    for(let v=0;v<model.ny;v++)for(let u=0;u<model.nx;u++){if(model.tissueAt(u,v)!==l.tissue)continue;const h=model.reg.toSurface([u,v]);if(!h.ok)continue;n++;
      if(M.dot(ext.faceNormal(h.faceIndex),M.sub(cam.position,h.rest))>0)f++;}
    facingCells[l.id]={onTheHeart:n,facingDefaultCamera:f};}

  // The wall. The engine has one thickness for the whole chart. The drawn heart has chamber shells to measure against.
  const wallMetric=w.wall.thinnest,P=model.ext.positions,chamber={};
  for(const name of ['LV','RV']){
    const s=M.surface(model.atlas.meshes.find(x=>x.name===name&&x.layer==='cavity'),4);let best={distance:Infinity};
    for(let i=0;i<P.length/3;i++){const p=[P[3*i],P[3*i+1],P[3*i+2]];if([0,1,2].some(k=>p[k]<s.lo[k]-12||p[k]>s.hi[k]+12))continue;
      const h=s.nearest(p,Math.min(best.distance,12));if(h.distance<best.distance)best={distance:h.distance,vertex:i,at:p,chamberPoint:h.point};}
    chamber[name]={thinnestMm:round(best.distance,3),outsidePointMm:r4(best.at),chamberPointMm:r4(best.chamberPoint),vertex:best.vertex};
  }
  unplaced['wall-thinnest']={label:wallMetric.value,unit:wallMetric.unit,tolerance:toleranceFor(wallMetric),
    engine:{thicknessMm:model.engineWallThicknessMm,sameAtEveryCell:true,
      note:'src/engine/grid.mjs sets the layer spacing from cases.wren.wall.thinnest for the whole chart. It is one number, not a map: no cell is thinner than another, and healthy muscle gets the same 2.1 mm.'},
    drawnHeart:{mainChamber:chamber.LV,rightChamber:chamber.RV,
      note:'Shortest distance from each outside vertex to the chamber shell in the GLB. Sampled at the vertices of the outside mesh.'},
    difference:round(Math.abs(chamber.LV.thinnestMm-wallMetric.value),3),
    why:'No place on the wall of the main pumping chamber is 2.1 mm thick. Its thinnest drawn wall is '+chamber.LV.thinnestMm+' mm.'};

  // PL-5. The treatment is plan v2's two lines (src/engine/wall.json planPaths.v2), lifted onto the heart by the registration.
  const lines=model.fixturePaths('v2'),points=[];
  lines.forEach((line,li)=>{const [a,b]=line,L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(L/.25);
    for(let i=0;i<=n;i++){const uv=[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n],h=model.reg.toSurface(uv);if(h.ok)points.push({line:li+1,uv,rest:h.rest,face:h.faceIndex});}});
  const vessels=model.atlas.meshes.filter(x=>x.layer==='artery'),perMesh=[];
  for(const mesh of vessels){const s=M.surface(mesh,3);let best={distance:Infinity};
    for(const p of points){const h=s.nearest(p.rest);if(h.distance<best.distance)best={distance:h.distance,p,to:h.point};}
    perMesh.push({mesh:mesh.name,distanceMm:round(best.distance,3),line:best.p.line,chart:best.p.uv.map(x=>round(x,2)),fromMm:r4(best.p.rest),toMm:r4(best.to)});}
  perMesh.sort((a,b)=>a.distanceMm-b.distanceMm);
  const artery=w.safety.nearestArtery,nerve=w.safety.breathingNerve;
  unplaced['artery-nearest']={label:artery.value,unit:artery.unit,tolerance:toleranceFor(artery),
    measures:'The shortest distance from the treatment (the two lines of plan v2) to an artery.',
    modelValue:perMesh[0].distanceMm,difference:round(Math.abs(perMesh[0].distanceMm-artery.value),3),nearest:perMesh.slice(0,6),
    linePointsOnTheHeart:points.length,arteryMeshes:vessels.length,
    why:'Plan v2 line 1, where the registration puts it on the heart, runs over an artery of the GLB. The model distance is '+perMesh[0].distanceMm+' mm, not 11 mm.'};
  const names=model.atlas.meshes.map(x=>x.name),layers=[...new Set(model.atlas.meshes.map(x=>x.layer))].sort();
  unplaced['nerve-breathing']={label:nerve.value,unit:nerve.unit,tolerance:toleranceFor(nerve),
    measures:'The shortest distance from the treatment to the breathing nerve.',modelValue:null,
    layersInTheHeartFile:layers,nerveMeshes:names.filter(n=>/nerve|phrenic/i.test(n)),
    why:'The model holds no nerve: no mesh, no path and no point. There is nothing to measure 23 mm to.'};

  const arteries={meshes:vessels.length,veins:model.atlas.meshes.filter(x=>x.layer==='vein').length,
    where:'src/world/heart/cardiac-atlas.glb, meshes with extras.layer "artery" and "vein"; loaded into the hidden group "Isolated registered coronary constituents" (src/world/heart/atlas-scene.ts).',
    kind:'Closed tube surfaces in heart-local millimetres. No centre line, radius, branch order or flow score is stored with them.',
    mislabelled:names.filter(n=>/sinus|vein/i.test(n)&&model.atlas.meshes.find(x=>x.name===n).layer==='artery')};
  // The camera turn (whole degrees, level) at which the least-facing site faces the camera most, and
  // whether the straight line from each site to that camera is clear of the heart's outside.
  const eyeAt=d=>[cam.position[2]*Math.sin(d*Math.PI/180),0,cam.position[2]*Math.cos(d*Math.PI/180)];
  const cosAt=(x,d)=>M.dot(x.normal,M.unit(M.sub(eyeAt(d),x.restMm)));
  let turn={leastFacingCos:-Infinity};
  for(let d=-180;d<180;d++){const least=Math.min(...sites.map(x=>cosAt(x,d)));if(least>turn.leastFacingCos)turn={azimuthDeg:d,leastFacingCos:least};}
  const bestTurn={azimuthDeg:turn.azimuthDeg,azimuthRad:round(turn.azimuthDeg*Math.PI/180,4),leastFacingCos:round(turn.leastFacingCos,4),
    sites:Object.fromEntries(sites.map(x=>[x.id,{facingCos:round(cosAt(x,turn.azimuthDeg),4),clearLineOfSight:ext.blocked(x.restMm,eyeAt(turn.azimuthDeg),x.face)===null}])),
    note:'Rest pose. Not a product view: no screen has its own camera pose in config today.'};
  const hidden=Object.fromEntries(sites.map(x=>[x.id,ext.blocked(x.restMm,cam.position,x.face)!==null]));
  return {model,ext,sites,measured,unplaced,facingCells,arteries,
    view:{bestTurn,hiddenBehindTheHeartAtDefaultView:hidden,camera:{fovDeg:cam.fovDeg,positionMm:r4(cam.position),targetMm:cam.target,azimuthDeg:0,elevationDeg:0},canvas:measuredCanvas,heartBoxPx:heartBox,places,
      beat:{bpm:config.heart.beat.restBpm,strength:config.heart.beat.referencePumpingStrength,samples:beatSamples}}};
}

/** The lines proposed for config, and the measurements beside them. */
export function sitesFile(s){
  return {
    about:'Hairline label sites, surveyed from the product\'s own model. "config" holds the exact lines proposed for config/showcase.json. "measured" holds what was measured at each site; "unplaced" holds the labels whose number holds nowhere in the model, with what the model has instead. Written by tools/anchor-sites/sites.test.mjs with ANCHOR_SITES_WRITE=1.',
    config:{
      'cases.wren.sites':{
        about:'Where each hairline label\'s dot sits on the heart. restMm and normal are the heart\'s own millimetres at rest. face is the triangle of the outside mesh the site rides and bary its weights on that triangle\'s three corners: move the three corners with the beat, then mix them with bary. chart is the cell of the conduction model\'s wall (src/engine) whose value the label shows; the value holds for every cell within holdsWithinMm of it. value is the label\'s number in config.',
        space:'heart-local millimetres at rest',mesh:M.pin.mesh,glbSha256:M.pin.glbSha256,chart:M.pin.space,
        list:s.sites},
      'layout.hairlines.labels':{
        'FI-4':s.sites.map(x=>{const l=labels.find(y=>y.id===x.id);return l.show==='dwell'?{id:x.id,anchor:x.id,value:x.value,show:'dwell'}:{id:x.id,anchor:x.id,value:x.value};}),
        'PL-5':[]}},
    measured:{view:s.view,sites:s.measured,cellsFacingTheDefaultCamera:s.facingCells,arteries:s.arteries},
    unplaced:s.unplaced};
}
