import {outside,type Slice,type Segment} from '../app/sliceMesh';
import {sectionNormal} from './atlas-section';
export type Mode='slice'|'measure';
export type Settings={depth:number;a:number;b:number};
export const initial:Readonly<Settings>=Object.freeze({depth:46,a:52,b:40});
export const STRUCTURE_SET='priorbeat:structure-set',STRUCTURE_STATE='priorbeat:structure-state';
export type Reading=Settings&{mode:Mode;mm:number|null;ready:boolean};
const latest=new WeakMap<EventTarget,Reading>();
export function reading(host:EventTarget){return latest.get(host);}
export function publish(host:EventTarget,next?:Reading){
  const prev=reading(host);
  if(!next&&!prev||next&&prev&&next.mode===prev.mode&&next.ready===prev.ready&&next.mm===prev.mm&&
     next.depth===prev.depth&&next.a===prev.a&&next.b===prev.b)return;
  if(next)latest.set(host,next);else latest.delete(host);
  host.dispatchEvent(new Event(STRUCTURE_STATE,{bubbles:true}));
}
export const station=(depth:number)=>Math.round(139-46*depth/100);
export function setting(s:Settings,k:unknown,value:unknown):Settings{
  return (k==='a'||k==='b'||k==='depth')&&typeof value==='number'&&Number.isFinite(value)
    ?{...s,[k]:Math.min(100,Math.max(0,Math.round(value)))}:s;
}
export type Point=[number,number,number];
// Choose the largest intersected chamber by its section area (the even/odd
// fill on each horizontal interval), never an endpoint from a case record.
// Bounds alone could prefer a long sliver over a genuinely open chamber.
function across(lines:Segment[],y:number){
  const xs:number[]=[];
  for(const [x0,y0,x1,y1]of lines)if((y0<=y)!==(y1<=y))xs.push(x0+(x1-x0)*(y-y0)/(y1-y0));
  return xs.sort((a,b)=>a-b);
}
function extent(lines:Segment[]){let lo=Infinity,hi=-Infinity;for(const [,a,,b]of lines){lo=Math.min(lo,a,b);hi=Math.max(hi,a,b);}return {lo,hi};}
export function measuringRim(cut:Slice){
  let best:{lines:Segment[];lo:number;hi:number}|undefined,area=0;
  for(const [name,lines]of Object.entries(cut.lines)){
    if(name===outside||!lines.length)continue;
    const {lo,hi}=extent(lines),step=(hi-lo)/24;let score=0;
    for(let i=0;i<24;i++){const xs=across(lines,lo+(i+.5)*step);for(let j=1;j<xs.length;j+=2)score+=(xs[j]-xs[j-1])*step;}
    if(score>area){area=score;best={lines,lo,hi};}
  }
  if(!best)return null;
  const {lines,lo,hi}=best,[nx,,nz]=sectionNormal;
  return (v:number,right:boolean):Point|null=>{
    const y=lo+(hi-lo)*(.15+.70*v/100),xs=across(lines,y);
    if(xs.length<2)return null;
    // At a split rim use the widest continuous interval, not a jump over a second cavity.
    let l=xs[0],r=xs[1];for(let j=3;j<xs.length;j+=2)if(xs[j]-xs[j-1]>r-l){l=xs[j-1];r=xs[j];}
    const x=right?r:l;
    return [nz*x+nx*cut.y,y,-nx*x+nz*cut.y];
  };
}
