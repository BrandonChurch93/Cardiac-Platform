import config from '../../config/showcase.json';
import {cubicBezier} from './heart-turn';
import {initial,station} from './structure-measure';

// 160 authored stations; the centre of station 160 is half a station below
// the foremost vertex. At the outer boundary use the original uncut skin.
export const sectionCount=160,whole=sectionCount+.5;
const row=config.motion.interactions.find(r=>r.n===23)!;
export const surfaceMs=row.ms.surface!;
const ease=cubicBezier(config.motion.tokens[row.tokens.change as 'E-std'].values);
type Route={caseId?:string;section?:string;heartState?:string;screen?:string};
const wave=(a:Route)=>!a.section&&a.screen==='FI-4'&&a.heartState==='wave';
const slice=(a:Route)=>!a.section&&a.screen==='FI-9'&&a.heartState==='slice';
const supported=new Set(config.cases.list.filter(c=>c.screens.includes('FI-4')&&c.screens.includes('FI-9')).map(c=>c.slug));
export function surfacePair(a:Route,b:Route){
  return !!a.caseId&&a.caseId===b.caseId&&supported.has(a.caseId)&&((wave(a)&&slice(b))||(slice(a)&&wave(b)));
}

// Only picture() advances the plane. No simulation clock, route timer or RAF.
// Retargeting takes the last plane actually offered to the renderer, not a
// theoretical point the renderer never drew while the browser was busy.
export function caseSurface(){
  let shown=whole,from=whole,to=whole,start:number|null=null,travels=false,depth=initial.depth,lastMs:number|null=null;
  const aim=(next:number,travel:boolean)=>{
    if(travel&&travels&&next===to)return;
    from=shown;to=next;start=null;travels=travel&&from!==to;
  };
  return {
    route(a:Route,b:Route,cause:unknown,atOnce:boolean){
      if(a.screen===b.screen&&a.caseId===b.caseId&&a.heartState===b.heartState&&a.section===b.section)return;
      const pair=surfacePair(a,b);
      // An interrupted close keeps its still-visible peeled depth; a completed
      // departure starts the next visit at the tool's ordinary default.
      if(!pair||shown===whole&&!travels)depth=initial.depth;
      aim(slice(b)?station(depth):whole,pair&&cause==='pointer'&&!atOnce);
    },
    peel(value:number,pointer:boolean){
      const sliding=travels&&pointer;
      depth=value;const next=station(value);
      if(sliding&&to===next)return;
      aim(next,pointer);
      // Continuous range input can arrive before every frame. Rebase at the
      // last drawn picture so a held drag does not keep postponing its start.
      if(sliding&&travels)start=lastMs;
    },
    depth:()=>depth,
    moving:()=>travels,
    closing:()=>travels&&to===whole,
    picture(ms:number,atOnce:boolean,hand:boolean){
      lastMs=ms;
      if(!travels||atOnce){travels=false;start=null;return shown=to;}
      // Turning or pinching under the hand holds the drawn cut. On release
      // the remaining distance is traversed from that exact cut, not caught up.
      if(hand){from=shown;start=null;return shown;}
      start??=ms;
      const part=(ms-start)/surfaceMs;
      if(part>=1){travels=false;start=null;return shown=to;}
      return shown=from+(to-from)*ease(Math.max(0,part));
    },
  };
}
export type CaseSurface=ReturnType<typeof caseSurface>;
