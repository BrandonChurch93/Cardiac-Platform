import config from '../../config/showcase.json';
import {cubicBezier} from './heart-turn';
import {initial,station} from './structure-measure';

// 160 authored stations; the centre of station 160 is half a station below
// the foremost vertex. At the outer boundary use the original uncut skin.
export const sectionCount=160,whole=sectionCount+.5;
export const subdivisions=65;
// FI-9's range ends at the original shallow/deep stations. Between them the
// absolute hand value is rounded once, to the cut face's own fine lattice.
export const handStation=(value:number)=>Math.round((station(0)+(station(100)-station(0))*value/100)*subdivisions)/subdivisions;
const row=config.motion.interactions.find(r=>r.n===23)!;
export const surfaceMs=row.ms.surface!;
const ease=cubicBezier(config.motion.tokens[row.tokens.change as 'E-std'].values);
type Route={caseId?:string;section?:string;heartState?:string;screen?:string};
const wave=(a:Route)=>!a.section&&a.screen==='FI-4'&&a.heartState==='wave';
const slice=(a:Route)=>!a.section&&a.screen==='FI-9'&&a.heartState==='slice';
const flow=(a:Route)=>!a.section&&a.screen==='FI-7'&&a.heartState==='flow';
const supported=new Set(config.cases.list.filter(c=>c.screens.includes('FI-4')&&c.screens.includes('FI-9')).map(c=>c.slug));
export function surfacePair(a:Route,b:Route){
  if(!a.caseId||a.caseId!==b.caseId||!supported.has(a.caseId))return false;
  const companion=(v:Route)=>wave(v)||flow(v)&&config.cases.list.some(c=>c.slug===a.caseId&&c.screens.includes('FI-7'));
  return slice(a)&&companion(b)||slice(b)&&companion(a);
}
type Crest={mix:number;reveal:number};

// Only picture() advances the plane. No simulation clock, route timer or RAF.
// Reversing the route takes the last plane actually offered to the renderer, not a
// theoretical point the renderer never drew while the browser was busy.
export function caseSurface(){
  let shown=whole,from=whole,to=whole,start:number|null=null,travels=false,depth=initial.depth;
  let owned=false,last:Crest={mix:0,reveal:1},begin=last,end=last,crest=last;
  const aim=(next:number,travel:boolean)=>{
    from=shown;to=next;start=null;
    travels=travel&&(from!==to||owned&&(begin.mix!==end.mix||begin.reveal!==end.reveal));
  };
  return {
    route(a:Route,b:Route,cause:unknown,atOnce:boolean){
      if(a.screen===b.screen&&a.caseId===b.caseId&&a.heartState===b.heartState&&a.section===b.section)return;
      // Going to Flow while a Slice cut is still closing on Wave is a
      // handoff of that visible cut, not a stable Wave-to-Flow crossover.
      const unfinishedSlice=travels&&to===whole&&shown<whole&&wave(a)&&flow(b)&&
        surfacePair({...a,screen:'FI-9',heartState:'slice'},b);
      const pair=surfacePair(a,b)||unfinishedSlice;
      // Only a supported crossing takes Flow from its private entry wipe.
      // Reverse from what its material actually drew, including a half-drawn crest.
      owned=pair&&(flow(a)||flow(b)||owned&&last.mix>0);
      begin=last;end={mix:flow(b)?1:0,reveal:flow(b)?1:last.reveal};crest=begin;
      // An interrupted close keeps its still-visible peeled depth; a completed
      // departure starts the next visit at the tool's ordinary default.
      if(!pair||shown===whole&&!travels)depth=initial.depth;
      aim(slice(b)?handStation(depth):whole,pair&&cause==='pointer'&&!atOnce);
    },
    peel(value:number,pointer:boolean){
      depth=value;const next=handStation(value);
      // Row 13 is live. Only an entry already under way has a clock: a hand
      // takes its destination, never its start, curve or end time. After its
      // original deadline each new hand value lands on the very next picture.
      if(pointer&&travels&&to!==whole){to=next;return;}
      aim(next,false);
    },
    depth:()=>depth,
    crest:()=>owned?crest:undefined,
    drewCrest(mix:number,reveal:number){
      const visible=mix===0?1:reveal;
      if(last.mix!==mix||last.reveal!==visible)last={mix,reveal:visible};
    },
    moving:()=>travels,
    closing:()=>travels&&to===whole,
    picture(ms:number,atOnce:boolean,hand:boolean){
      if(!travels||atOnce){travels=false;start=null;crest=end;return shown=to;}
      // Turning or pinching under the hand holds the drawn cut. On release
      // the remaining distance is traversed from that exact cut, not caught up.
      if(hand){from=shown;begin=crest;start=null;return shown;}
      start??=ms;
      const part=(ms-start)/surfaceMs;
      if(part>=1){travels=false;start=null;crest=end;return shown=to;}
      const progress=ease(Math.max(0,part));
      if(owned)crest={mix:begin.mix+(end.mix-begin.mix)*progress,reveal:begin.reveal+(end.reveal-begin.reveal)*progress};
      return shown=from+(to-from)*progress;
    },
  };
}
export type CaseSurface=ReturnType<typeof caseSurface>;
