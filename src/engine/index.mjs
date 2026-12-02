import config from '../../config/showcase.json' with {type:'json'};
import spec from './wall.json' with {type:'json'};
import {checkedPaths,measurePath} from './geometry.mjs';
import {makeGrid,arrival} from './grid.mjs';

const demo=config.cases.wren;
export const caseId=demo.patient.caseNumber.value.toLowerCase();
export const space=spec.space;
export const fixturePaths=name=>{
  if(name==='baseline')return [];
  if(!Object.hasOwn(spec.planPaths,name))throw new RangeError('Unknown fixture');
  return structuredClone(spec.planPaths[name]);
};

// Deterministic stratified placement on the healthy part of the unwrapped
// patch. Stable even if a visitor puts a stroke exactly on a pacing site.
export function pacingSites() {
  let state=config.seed>>>0;
  const next=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  const count=demo.twinTest.pacingPoints.value, cols=4, rows=Math.ceil(count/cols);
  return Array.from({length:count},(_,i)=>({
    id:i, u:Math.floor(((i%cols+next())/cols)*(spec.healthySlabLastX+1)),
    v:Math.floor(((Math.floor(i/cols)+next())/rows)*spec.size[1]), layer:0
  }));
}

function leg(grid,a,b,allowed) {
  const parent=new Int32Array(grid.n).fill(-1),d=arrival(grid,a,allowed,b,parent);
  if(d[b]===-1)return null;
  const cells=[],ticks=[];
  for(let p=b;p!==-1;p=parent[p]){cells.push(p);ticks.push(d[p]);}
  return {cells:cells.reverse(),ticks:ticks.reverse(),duration:d[b]};
}

function circuits(grid) {
  const loops=[];
  for(const c of grid.circuits) {
    const {left,right,ordinal}=c;
    const through=leg(grid,left,right,v=>grid.channel[v]===ordinal ||
      v%grid.plane===left || v%grid.plane===right);
    if(!through)continue;
    const back=leg(grid,right,left,v=>grid.channel[v]===0);
    if(!back)continue;
    const durationTicks=through.duration+back.duration;
    if(durationTicks*spec.tickMs<=spec.recoveryMs)continue;
    loops.push({id:ordinal, channel:c.name,name:demo.twinTest.loops[ordinal-1].name,
      entry:left,durationTicks,ms:Math.round(durationTicks*spec.tickMs),
      cells:through.cells.concat(back.cells.slice(1)),
      ticks:through.ticks.concat(back.ticks.slice(1).map(t=>t+through.duration))});
  }
  return loops;
}

// Only this built-in, invented case is supported. Input is a list of drawn
// coordinate paths, not a plan name or a table of desired outcomes.
export function engine(id,paths=[],options={},onProgress=()=>{}) {
  if(id!==caseId)throw new RangeError('Only the built-in showcase case is supported');
  const sites=pacingSites(), {siteId=null,mapSiteId=null}=options;
  for(const i of [siteId,mapSiteId])if(i!==null&&(!Number.isInteger(i)||i<0||i>=sites.length))
    throw new RangeError('Unknown demo pacing site');
  if(siteId!==null&&mapSiteId!==null&&siteId!==mapSiteId)throw new RangeError('Map site was not paced');
  const g=makeGrid(config,spec,checkedPaths(paths,spec.size)), possible=circuits(g), found=new Set();
  const tested=[], selected=siteId===null ? sites : [sites[siteId]];
  let map=null;
  for(const s of selected){
    const field=arrival(g,g.id(s.u,s.v,s.layer)),hits=[];
    for(const c of possible)if(field[c.entry]>=0){hits.push({loopId:c.id,entryTick:field[c.entry]});found.add(c.id);}
    tested.push({site:s,sourceAlive:field[g.id(s.u,s.v,s.layer)]===0,hits});
    if(s.id===mapSiteId)map={siteId:s.id,ticks:field};
    onProgress({done:tested.length,total:selected.length,siteId:s.id});
  }
  const lines=paths.map(p=>measurePath(p,config.plan.maxPointGapMm)),loops=possible.filter(c=>found.has(c.id));
  return {version:1,caseId:id,space,tickMs:spec.tickMs,dimensions:spec.size.slice(),layerSpacingMm:g.dz,
    disclaimer:config.brand.footLine,demoLabel:config.cases.wording.find(w=>w.id==='demo-data').text,
    channels:g.circuits.map(c=>({id:c.ordinal,name:c.name,...c.footprint})),
    lines,totalLengthMm:lines.reduce((n,l)=>n+l.lengthMm,0),pointCount:lines.reduce((n,l)=>n+l.points.length,0),
    loops,tested,map};
}

export function inspectWall(id,paths=[]) {
  if(id!==caseId)throw new RangeError('Unknown showcase case');
  const g=makeGrid(config,spec,checkedPaths(paths,spec.size));
  return {space,dimensions:spec.size.slice(),layerSpacingMm:g.dz,tissue:g.tissue,
    channel:g.channel,cut:g.blocked,speedsMmPerMs:g.speeds.slice()};
}
