import config from '../../../config/showcase.json';
import {type Pt,type Rect,point,rect,inside,fits,overlaps,same,hits,separation,grow,right,bottom} from './geometry';
export type {Pt,Rect};
const L=config.layout,stroke=L.hairlines.widthPx;
export const modeFor=(width:number)=>width>=L.breakpoints.wide?'wings':width>=L.breakpoints.medium?'single-panel':'flat-sheet';
export type Panel={id:string,role:'main'|'supporting',opened:number,box:Rect,presentation?:'wing'|'list'|'document'|'facing'};
export type Projection={kind:'unavailable',reason:string}|{kind:'projected',frame:string,heart:Rect,
  anchors:{id:string,point:Pt,front:boolean,label:{w:number,h:number}}[]};
export type Frame={key:string,viewport:Rect,safe:Rect,reserved:Rect[],panels:Panel[],expectedCallouts:string[],projection:Projection};
export type Callout={id:string,box:Rect,line:[Pt,Pt],width:number};
export type Placement={panels:{id:string,box:Rect}[],parked:string[],labels:Callout[]};
const byId=(a:string,b:string)=>a<b?-1:a>b?1:0;
const unique=(ids:string[])=>ids.every(x=>typeof x==='string'&&x.trim()!=='')&&new Set(ids).size===ids.length;
const sorted=(s:string[])=>[...s].sort(byId);
const equalIds=(a:string[],b:string[])=>a.length===b.length&&sorted(a).every((s,i)=>s===sorted(b)[i]);
const validSize=(s:{w:number,h:number})=>!!s&&Number.isFinite(s.w)&&Number.isFinite(s.h)&&s.w>0&&s.h>0;
const frameShape=(f:Frame)=>!!f&&!!f.viewport&&!!f.safe&&Array.isArray(f.panels)&&f.panels.every(p=>!!p&&!!p.box)&&Array.isArray(f.reserved)&&Array.isArray(f.expectedCallouts)&&!!f.projection&&(f.projection.kind==='unavailable'||(f.projection.kind==='projected'&&!!f.projection.heart&&Array.isArray(f.projection.anchors)&&f.projection.anchors.every(a=>!!a&&!!a.point)));
function frameIssues(f:Frame){
  const out:string[]=[];
  if(!f.key||!rect(f.viewport)||!rect(f.safe)||!fits(f.safe,f.viewport))out.push('invalid:viewport-or-safe');
  if(!f.reserved.every(rect)||!f.panels.length||!unique(f.panels.map(p=>p.id))||f.panels.some(p=>!rect(p.box)||!Number.isFinite(p.opened)||!['main','supporting'].includes(p.role))||!f.panels.some(p=>p.role==='main'))out.push('invalid:panel-inventory');
  if(!unique(f.expectedCallouts)||!f.expectedCallouts.length)out.push('unavailable:callout-inventory');
  const p=f.projection;
  if(p.kind==='unavailable')out.push('unavailable:projected-heart-and-anchors');
  else{
    if(!p.frame||p.frame!==f.key)out.push('invalid:stale-projection');
    if(!rect(p.heart)||!fits(p.heart,f.safe))out.push('invalid:heart-envelope');
    if(modeFor(f.viewport.w)==='flat-sheet'&&bottom(p.heart)>f.safe.y+f.safe.h*L.phone.heartTopShare)out.push('heart-below-top-reserve');
    if(!unique(p.anchors.map(a=>a.id))||!equalIds(p.anchors.map(a=>a.id),f.expectedCallouts))out.push('invalid:anchor-inventory');
    if(p.anchors.some(a=>!point(a.point)||!inside(a.point,p.heart)||typeof a.front!=='boolean'||!validSize(a.label)))out.push('invalid:anchor-or-label-size');
  }
  return out;
}
function inventory(f:Frame){
  // Recency first within role: the oldest supporting panel folds first.
  const rank=[...f.panels].sort((a,b)=>Number(b.role==='main')-Number(a.role==='main')||b.opened-a.opened||byId(a.id,b.id));
  const main=rank.filter(p=>p.role==='main').slice(0,L.panels.main),support=modeFor(f.viewport.w)==='wings'?rank.filter(p=>p.role==='supporting').slice(0,L.panels.supporting):[];
  return [...main,...support];
}
const lineErrors=(c:Callout,others:Callout[],obstacles:Rect[],safe:Rect):string[]=>{
  const [a,b]=c.line,errs:string[]=[],half=stroke/2;
  // The endpoint touches the label's vertical edge at its middle. The
  // incoming segment must arrive from OUTSIDE that edge, never through text.
  if(!(b.y===c.box.y+c.box.h/2&&((b.x===c.box.x&&a.x<b.x)||(b.x===right(c.box)&&a.x>b.x))))errs.push('label-port');
  if(![a,b].every(p=>inside(p,grow(safe,-half))))errs.push('leader-outside-safe');
  if(obstacles.some(r=>hits(a,b,grow(r,half))))errs.push('leader-over-obstacle');
  if(others.some(o=>hits(a,b,grow(o.box,half))||hits(...o.line,grow(c.box,half))))errs.push('leader-over-text');
  if(others.some(o=>separation(a,b,...o.line)<=stroke))errs.push('leaders-touch-or-cross');
  return errs;
};
/** Audits what the caller supplied, not what the solver might have painted. */
export function evaluate(f:Frame,s:Placement){
  if(!frameShape(f)||!s||!Array.isArray(s.panels)||!s.panels.every(x=>!!x&&!!x.box)||!Array.isArray(s.parked)||!Array.isArray(s.labels)||!s.labels.every(x=>!!x))return {scope:'spatial-geometry-only' as const,mode:'unknown' as const,ok:false,issues:['invalid:frame-or-placement']};
  const issues=frameIssues(f),mode=modeFor(f.viewport.w),p=f.projection;
  if(issues.some(code=>code.startsWith('invalid:')))return {scope:'spatial-geometry-only' as const,mode,ok:false,issues:sorted(issues)};
  const add=(code:string,id='')=>issues.push(id?code+':'+id:code);
  const all=[...s.panels.map(p=>p.id),...s.parked];
  if(!unique(all)||!equalIds(all,f.panels.map(p=>p.id)))add('panel-inventory-mismatch');
  if(!equalIds(inventory(f).map(p=>p.id),s.panels.map(p=>p.id)))add('responsive-panel-inventory');
  if(s.parked.length>L.chips.max)add('chip-budget');
  const occupied:Rect[]=[];
  for(const x of s.panels){
    const orig=f.panels.find(o=>o.id===x.id);
    if(!rect(x.box)||!orig){add('invalid-panel',x.id);continue;}
    if(x.box.w!==orig.box.w||x.box.h!==orig.box.h)add('resized-panel',x.id);
    if(!fits(x.box,f.safe))add('panel-outside-safe',x.id);
    if([...f.reserved,...occupied].some(o=>overlaps(o,x.box)))add('panel-overlap',x.id);
    if(p.kind==='projected'&&overlaps(x.box,p.heart))add('panel-over-heart',x.id);
    if(p.kind==='projected'&&mode==='wings'&&!(right(x.box)<=p.heart.x||x.box.x>=right(p.heart)))add('not-in-wing',x.id);
    if(mode==='flat-sheet'&&x.box.y<f.safe.y+f.safe.h*L.phone.heartTopShare)add('sheet-above-reserve',x.id);
    occupied.push(x.box);
  }
  if(s.labels.length>L.hairlines.max)add('hairline-budget');
  if(!unique(s.labels.map(c=>c.id)))add('duplicate-label');
  if(p.kind==='projected'&&!equalIds(s.labels.map(c=>c.id),p.anchors.filter(a=>a.front).map(a=>a.id)))add('visible-anchor-coverage');
  const valid:Callout[]=[];
  for(const c of s.labels){
    if(!rect(c.box)||!Array.isArray(c.line)||c.line.length!==2||!c.line.every(point)||same(...c.line)||c.width!==stroke){add('invalid-callout',c.id);continue;}
    const a=p.kind==='projected'&&p.anchors.find(x=>x.id===c.id);
    if(!a||!a.front||!same(a.point,c.line[0])||a.label.w!==c.box.w||a.label.h!==c.box.h)add('wrong-dot-or-label',c.id);
    if(!fits(c.box,f.safe))add('text-outside-safe',c.id);
    if([...occupied,...f.reserved,...valid.map(o=>o.box),...(p.kind==='projected'?[p.heart]:[])].some(r=>overlaps(r,c.box)))add('text-overlap',c.id);
    for(const code of lineErrors(c,valid,[...occupied,...f.reserved],f.safe))add(code,c.id);
    valid.push(c);
  }
  return {scope:'spatial-geometry-only' as const,mode,ok:!issues.length,issues:sorted([...new Set(issues)])};
}

/** Pure proposal for this camera frame. No DOM writes, label shrinking,
 * synthetic dots, hiding of unsolved front-facing anchors or partial green. */
export function solve(f:Frame){
  if(!frameShape(f))return {kind:'blocked' as const,issues:['invalid:frame']};
  const issues=frameIssues(f),p=f.projection;
  if(p.kind==='unavailable')return {kind:'unavailable' as const,reason:p.reason,issues};
  if(issues.length)return {kind:'blocked' as const,issues};
  const mode=modeFor(f.viewport.w),active=inventory(f),s:Placement={panels:[],parked:sorted(f.panels.filter(q=>!active.includes(q)).map(q=>q.id)),labels:[]};
  const {safe}=f,occ=[...f.reserved],gap=stroke*2;
  for(const q of active){
    const {w,h}=q.box,left=safe.x,r=right(safe)-w;
    const xs=q.role==='main'?[r,left]:[left,r];
    const ys=mode==='flat-sheet'?[bottom(safe)-h]:[safe.y+(safe.h-h)/2,safe.y,bottom(safe)-h,...occ.flatMap(b=>[bottom(b)+gap,b.y-gap-h])];
    const choices=xs.flatMap(x=>ys.map(y=>({x,y,w,h})));
    const b=choices.find(b=>fits(b,safe)&&!occ.some(o=>overlaps(o,b))&&!overlaps(b,p.heart)&&(mode!=='wings'||right(b)<=p.heart.x||b.x>=right(p.heart))&&(mode!=='flat-sheet'||b.y>=safe.y+safe.h*L.phone.heartTopShare));
    if(!b)return {kind:'blocked' as const,issues:['no-measured-panel-slot:'+q.id]};
    s.panels.push({id:q.id,box:b});occ.push(b);
  }
  const front=p.anchors.filter(a=>a.front).sort((a,b)=>a.point.y-b.point.y||byId(a.id,b.id));
  if(front.length>L.hairlines.max)return {kind:'blocked' as const,issues:['hairline-budget']};
  for(const a of front){
    const {w,h}=a.label,left=p.heart.x-gap-w,r=right(p.heart)+gap,nearLeft=a.point.x<=p.heart.x+p.heart.w/2;
    const choices=(nearLeft?[left,r]:[r,left]).flatMap(x=>[0,...front.flatMap((_,i)=>[i+1,-i-1])].map(k=>{
      const box={x,y:a.point.y-h/2+k*(h+gap),w,h},port={x:x===left?right(box):box.x,y:box.y+h/2};
      return {id:a.id,box,line:[a.point,port] as [Pt,Pt],width:stroke};
    }));
    const label=choices.find(c=>fits(c.box,safe)&&![...occ,p.heart,...s.labels.map(l=>l.box)].some(b=>overlaps(b,c.box))&&!lineErrors(c,s.labels,occ,safe).length);
    if(!label)return {kind:'blocked' as const,issues:['no-safe-leader:'+a.id]};
    s.labels.push(label);
  }
  const audit=evaluate(f,s);
  return audit.ok?{kind:'proposal' as const,placement:s,audit}:{kind:'blocked' as const,issues:audit.issues};
}
