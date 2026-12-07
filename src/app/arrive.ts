import {useLayoutEffect} from 'react';
import {config,resolveRoute} from './routes';
import css from '../ui/room.module.css';
import {sheetMotion} from './phoneMotion';
import {reducedMotion} from '../core/reduced-motion';
import {wingTurnDeg} from './wingFit';

// A change from one application screen to another. entry.tsx keys the workspace by screen, so a change is one
// unmount and one mount in the same commit; this file gives that commit a leaving and an arriving, and touches
// neither the heart nor the top line.
//
// The old leaves first and the new comes after it. The old is seen to leave, over the frames of a view switch, and
// the press is still answered at once: half of the old is gone in the first twenty-fifth of a second.
// Leaving: as the old workspace unmounts its panels are still in the page. A copy of the old main area is taken
// then (a plain box, no ids, names or roles, hidden from readers and from the pointer), only its glass panels are
// shown, it stands where the old one stood, and it fades and turns away on row 23's time and curve. Never two
// copies: a new change takes the older copy away at once.
// Arriving: once the old has gone each new panel turns in from its own side on top of its resting turn (the move
// is added to the sheet's own transform, never in place of it) and fades in, on row 1; its rows follow, one
// after another. Until the old has gone the new panels take no press (they cannot be seen yet); that is given
// back when the old ends, and whenever the change is cut short.
// By key, in the guided replay and on first load nothing moves. With reduced motion both are a short fade, the
// old one first and then the new one.
//
// Every time and curve is config motion's (motion.rules: no move is timed by hand):
//   row 23 "View switch": ms.interface on tokens.change, a curve that starts and ends on screen: the old panels'
//          fade and turn away.
//   row 1  "Panel opens": ms.open on tokens.move (a spring) for the turn in, tokens.fade for the panel's and a
//          row's fade, ms.rowStagger between rows, values.scaleFrom, values.startFarEdgeRatio.
//   row 23 again: ms.interface, the time one row takes to come.
//   motion.reduced.fadeMs.
type Row={n:number,ms:Record<string,number>,values:Record<string,number>,tokens:Record<string,string>};
const row=(n:number)=>(config.motion.interactions as unknown as Row[]).find(r=>r.n===n)!;
const tokens=config.motion.tokens as unknown as Record<string,{values?:number[]}>;
const bezier=(name:string)=>'cubic-bezier('+tokens[name].values!.join(',')+')';
const opens=row(1),switches=row(23);
export const arriveMotion={
  leave:{ms:switches.ms.interface,easing:bezier(switches.tokens.change)},   // row 23: the old panels' fade and turn away
  open:sheetMotion.rise,                                   // {ms, easing}: row 1 on its spring, the turn in
  fade:bezier(opens.tokens.fade),                          // row 1's fade, for a panel and for a row
  rowMs:switches.ms.interface,rowStagger:opens.ms.rowStagger,
  scaleFrom:opens.values.scaleFrom,startRatio:opens.values.startFarEdgeRatio,
  turnDeg:wingTurnDeg,                                     // the wings' own resting turn, the angle a panel turns in by
  reducedMs:sheetMotion.fadeMs,
};

// When each row starts after its panel does. They come rowStagger apart, and none starts so late that it would
// still be coming after the panel has settled: the rows past that moment come together with the last one.
export function rowDelays(count:number,m=arriveMotion):number[]{
  const last=Math.max(0,Math.floor((m.open.ms-m.rowMs)/m.rowStagger));
  return Array.from({length:count},(_,i)=>Math.min(i,last)*m.rowStagger);
}

// A panel's far edge over its near edge, as its transform draws it. `transform` is the computed value (none, a
// matrix or a matrix3d), the box is the panel as laid out and the origin is its transform origin in that box.
export function edgeRatio(transform:string,width:number,height:number,originX:number,originY:number):number{
  const n=(transform.slice(transform.indexOf('(')+1).match(/-?[\d.]+(?:e-?\d+)?/g)??[]).map(Number);
  if(!transform.startsWith('matrix3d(')||n.length!==16)return 1;
  // Column-major: x' = m11 x + m21 y + m41, y' = m12 x + m22 y + m42, w' = m14 x + m24 y + m44.
  const y=(px:number,py:number)=>{const x=px-originX,v=py-originY,w=n[3]*x+n[7]*v+n[15];return (n[1]*x+n[5]*v+n[13])/w};
  const left=Math.abs(y(0,height)-y(0,0)),right=Math.abs(y(width,height)-y(width,0));
  return Math.max(left,right)>0?Math.min(left,right)/Math.max(left,right):1;
}

// The distance to look from so that a turn of `deg` about the origin leaves the far edge `share` of the near
// edge: with the near edge `near` px from the origin and the far edge `far` px, (d - near*s)/(d + far*s) = share.
// Null where no turn is wanted (the panel already stands that steep, or it has no side).
export function lookFrom(near:number,far:number,share:number,deg:number):number|null{
  if(!(share>0&&share<1)||!(near+far>0))return null;
  const s=Math.sin(deg*Math.PI/180);
  return s*(near+share*far)/(1-share);
}

type Turn={side:number,from:string,to:string}|null;
// The move added to a panel: from a steeper turn toward its own side, and smaller, to nothing added.
function turnOf(el:HTMLElement,mid:number,m=arriveMotion):Turn{
  const r=el.getBoundingClientRect(),style=getComputedStyle(el),w=el.offsetWidth,h=el.offsetHeight;
  const centre=r.left+r.width/2,side=Math.abs(centre-mid)<r.width/8?0:centre<mid?1:-1;
  const grow=(k:number)=>'scale('+k+')';
  if(!side||!w)return {side:0,from:grow(m.scaleFrom),to:grow(1)};
  const [ox,oy]=style.transformOrigin.split(' ').map(parseFloat);
  const rest=edgeRatio(style.transform,w,h,ox,oy),share=m.startRatio/rest;
  // The near edge is the panel's outer one: the left edge of a panel on the left.
  const d=lookFrom(side>0?ox:w-ox,side>0?w-ox:ox,share,m.turnDeg);
  if(d===null)return {side,from:grow(m.scaleFrom),to:grow(1)};
  const turn=(deg:number,k:number)=>'perspective('+d.toFixed(1)+'px) rotateY('+deg+'deg) '+grow(k);
  return {side,from:turn(side*m.turnDeg,m.scaleFrom),to:turn(0,1)};
}

// The glass panels of a main area: the wings beside the heart (not the stage, not the hairlines' layer) and, on
// the case lists, the board.
export const panelsOf=(main:Element):HTMLElement[]=>
  [...main.querySelectorAll<HTMLElement>(':scope>.'+css.wings+'>*,:scope>[data-panel-place]')].filter(e=>!e.matches('.'+css.stage+',[data-hairline-layer]'));

// A panel's rows, top to bottom: a box whose parts stand one under another is opened and its parts are the rows;
// a box whose parts stand side by side is one row.
export function rowsOf(el:Element,depth=0,out:Element[]=[]):Element[]{
  for(const c of el.children){
    const kids=[...c.children].filter(k=>k.getClientRects().length>0);
    if(!c.getClientRects().length)continue;
    const stacked=kids.length>1&&kids[1].getBoundingClientRect().top>=kids[0].getBoundingClientRect().bottom-1;
    if(stacked&&depth<4)rowsOf(c,depth+1,out);else out.push(c);
  }
  return out;
}

// What a copy carries. Nothing a script, a test or a reader finds a live element by: no id, name, role, link,
// tab stop or label, no data mark and no aria state. The marks the style rules read are carried under another
// name (`data-l-` before the old one), and the style rules are written out once more to answer to those names,
// each bound to the copy alone by `[data-l]`, in their own order and with their own weight.
const never=['id','name','role','for','tabindex','title','alt','placeholder','contenteditable','accesskey','list','form','action'];
const renamed=(name:string,tag:string)=>name.startsWith('data-')||name.startsWith('aria-')||never.includes(name)||(name==='href'&&tag==='a');
const leavingName=(name:string)=>'data-l-'+name;
// One attribute in the copy: its name there, or null where it goes.
export function fate(name:string,tag:string,marks:Set<string>):string|null{
  if(!renamed(name,tag))return name;
  return marks.has(name)?leavingName(name):null;
}
// A rule that names its element by `#name` must reach the copy too, which carries the id under its other name
// (measured on the case home: the right panel is written by `#panel-record`, its copy missed that rule, stood 12 px
// high, and the whole copy was dropped). The answer weighs what the rule weighed: `:where()` weighs nothing and
// `:not(#l)` one id, and no element of the copy carries an id for it to turn away. A `#` inside a value is no id;
// a name written with an escape is left as written.
export function idsAnswered(t:string):string{
  let out='',depth=0,quote='';
  for(let i=0;i<t.length;i++){
    const c=t[i];
    if(quote){out+=c;if(c==='\\')out+=t[++i]??'';else if(c===quote)quote='';continue}
    if(c==='"'||c==="'")quote=c;else if(c==='[')depth++;else if(c===']')depth--;
    const name=c==='#'&&!depth?/^[a-zA-Z_][\w-]*(?![\w-]|\\)/.exec(t.slice(i+1)):null;
    if(name){out+=':where([data-l-id="'+name[0]+'"]):not(#l)';i+=name[0].length}else out+=c;
  }
  return out;
}
// A selector list as the copy answers to it: the marks under their other names, `main` as the plain box the copy
// is, and `[data-l]` on the element each selector ends at (before any `::part` of it), at no weight.
export function leavingSelector(list:string):string{
  const parts:string[]=[];let depth=0,quote='',start=0;
  for(let i=0;i<list.length;i++){
    const c=list[i];
    if(quote){if(c==='\\')i++;else if(c===quote)quote='';continue}
    if(c==='"'||c==="'")quote=c;else if(c==='('||c==='[')depth++;else if(c===')'||c===']')depth--;
    else if(c===','&&!depth){parts.push(list.slice(start,i));start=i+1}
  }
  parts.push(list.slice(start));
  return parts.map(part=>{
    const t=idsAnswered(part.trim().replace(/\[\s*([a-zA-Z][\w-]*)/g,(all,name:string)=>renamed(name,'a')?'['+leavingName(name):all))
      .replace(/(^|[\s>+~,(])main(?=$|[\s>+~,.:[#)])/g,'$1div');
    let at=t.length,d=0;
    for(let i=0;i<t.length;i++){const c=t[i];if(c==='('||c==='[')d++;else if(c===')'||c===']')d--;else if(!d&&c===':'&&t[i+1]===':'){at=i;break}}
    if(at===t.length){const old=/:(before|after|first-line|first-letter)$/.exec(t);if(old)at=old.index}
    return t.slice(0,at)+':where([data-l])'+t.slice(at);
  }).join(',');
}
type Styles={count:number,marks:Set<string>,sheet:CSSStyleSheet};
let styles:Styles|null=null;
const groups=['CSSMediaRule','CSSSupportsRule','CSSContainerRule','CSSLayerBlockRule'];
// The page's style rules, read once per set of style files (a screen's own file may come later).
function stylesOf():Styles|null{
  const count=document.styleSheets.length;
  if(styles?.count===count)return styles;
  try{
    const marks=new Set<string>(),out:string[]=[];
    const read=(rules:CSSRuleList)=>{for(const r of rules){
      const s=(r as CSSStyleRule).selectorText,inner=(r as CSSGroupingRule).cssRules;
      if(typeof s==='string'){
        for(const m of s.matchAll(/\[\s*([a-zA-Z][\w-]*)/g))marks.add(m[1]);
        if(idsAnswered(s)!==s)marks.add('id');
        out.push(leavingSelector(s)+'{'+(r as CSSStyleRule).style.cssText);if(inner?.length)read(inner);out.push('}');
      }else if(inner&&groups.includes(r.constructor.name)){const t=r.cssText;out.push(t.slice(0,t.indexOf('{')+1));read(inner);out.push('}')}
    }};
    for(const sheet of document.styleSheets){try{read(sheet.cssRules)}catch{/* a sheet from elsewhere cannot be read; it styles nothing of ours */}}
    const sheet=new CSSStyleSheet();sheet.replaceSync(out.join(''));
    styles=sheet.cssRules.length?{count,marks,sheet}:null;
  }catch{styles=null}
  return styles;
}
const adopt=(sheet:CSSStyleSheet,on:boolean)=>{
  const now=document.adoptedStyleSheets,has=now.includes(sheet);
  if(on&&!has)document.adoptedStyleSheets=[...now,sheet];else if(!on&&has)document.adoptedStyleSheets=now.filter(x=>x!==sheet);
};

// How one element is drawn: its box, and the looks a pointer over it or a move under way can have changed.
const looks=['display','visibility','opacity','color','backgroundColor','backgroundImage','borderTopColor','borderBottomColor','borderLeftColor','boxShadow','fontWeight','fontSize','fill','stroke','filter','transform','translate','scale'] as const;
type Drawn={box:number[],look:string[]};
const drawn=(el:Element):Drawn=>{const s=getComputedStyle(el),r=el.getBoundingClientRect();return {box:[r.left,r.top,r.width,r.height],look:looks.map(k=>s[k])}};
const within=(p:Element)=>[p,...p.querySelectorAll('*')];
// The old screen's lines to the heart, their dots and their labels: the hairline layer, as it stands in the copy.
// It is not a panel and takes no turn. A box stands where it stood if no side of it is more than a pixel off.
export const linesMark='data-l-lines';
const boxOf=(el:Element):number[]=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.width,r.height]};
export const stands=(now:number[],was:number[]):boolean=>now.every((v,i)=>Math.abs(v-was[i])<=1);
// Where the layer stands is the layer's own. The page's rules for a panel (every child of the wings but the stage
// and the layer) reach the layer's copy, which no longer carries the layer's name, and set it in the row as a panel
// (measured: 548 px right and 27 px up, and every piece with it). What the live layer had of these is written on
// its copy.
const placed=['position','zIndex','gridColumnStart','gridColumnEnd','maxHeight','minHeight'] as const;
type Left={key:string,copy:HTMLElement|null,at:DOMRect|null,stood:Drawn[][],lines?:number[][]};
let left:Left|null=null,copyNow:HTMLElement|null=null,byKey=false,listening=false;

// The style rules are read before a press can need them: at the visitor's first pointer move or first touch, or
// in a quiet moment (the hook asks for one), whichever comes first. Once; the listeners then take themselves away.
// A key is left out: by key nothing moves, so no copy is made and no rules are needed.
export const firstSigns=['pointermove','touchstart'] as const;
type Hears={addEventListener(name:string,heard:()=>void,how:AddEventListenerOptions):void,removeEventListener(name:string,heard:()=>void,how:boolean):void};
export function atFirstSign(target:Hears,read:()=>void){
  const once=()=>{for(const name of firstSigns)target.removeEventListener(name,once,true);read()};
  for(const name of firstSigns)target.addEventListener(name,once,{capture:true,passive:true});
}

function listen(){
  if(listening||typeof window==='undefined')return;listening=true;
  atFirstSign(window,()=>{stylesOf()});
  // The last thing the visitor did: a key, or the pointer. By key nothing moves (motion.rules).
  window.addEventListener('keydown',()=>{byKey=true},{capture:true,passive:true});
  window.addEventListener('pointerdown',()=>{byKey=false},{capture:true,passive:true});
}
// A new panel takes no press while it cannot be seen. Only panels that were open to a press are shut, and the
// same ones are opened again: when the old has gone, and whenever the copy is dropped for any other reason.
// Shut to the pointer only, written on the panel itself. Not `inert`: the heading of the new screen sits in a
// panel and takes the focus right after a change by press, and an inert panel refuses it (measured: the focus
// stayed on the body). The leaving copy keeps its own `inert`.
// THE HOLE: pointer-events is inherited, so a rule that gives it back to something inside a panel
// (`pointer-events:auto`, or any value but none) opens that thing to a press while the panel is shut. No rule in
// src/ui or src/app does so inside a panel today. Whoever writes one must shut that element here too.
// THE OTHER HOLE, left open on purpose: the keyboard is not shut out. After a change by press the heading holds
// the focus at once, inside a panel that is not yet seen, so one Tab before the old has gone (arriveMotion.leave)
// reaches the next control in that panel and Enter would press it. By key nothing moves, so the gap is only a
// pointer press followed by a key inside that time. Closing it means `inert`, and then the heading is heard
// later by every reader and the focus may be taken from a visitor who has moved it; that was weighed and refused.
type Shut={hasAttribute(name:string):boolean,style:{pointerEvents:string}};
export function shut(panels:Shut[]):()=>void{
  const mine=panels.filter(p=>!p.hasAttribute('inert')&&p.style.pointerEvents!=='none').map(p=>({p,was:p.style.pointerEvents}));
  for(const {p} of mine)p.style.pointerEvents='none';
  return()=>{for(const {p,was} of mine.splice(0))p.style.pointerEvents=was};
}
let letIn:(()=>void)|null=null;
const dropCopy=()=>{copyNow?.remove();copyNow=null;if(styles)adopt(styles.sheet,false);letIn?.();letIn=null};
const still=()=>byKey||!!document.querySelector('[data-guided]')||typeof Element.prototype.animate!=='function';

// Where a box inside a panel was scrolled, down or sideways, the copy stands scrolled the same. A copy cannot carry
// a scroll, so each scrolled box is marked with how far, and set there once the copy is in the page. Without the
// sideways half a strip of cards that had been moved stood unmoved in the copy, no box stood where the old one
// did, and the copy was dropped: the panel was gone at once instead of leaving.
export const scrollMark='data-l-scroll';
type Scrolled={readonly scrollLeft:number,readonly scrollTop:number};
type Scrolls={scrollLeft:number,scrollTop:number,getAttribute(name:string):string|null,removeAttribute(name:string):void};
export function noteScroll(live:ArrayLike<Scrolled>,copy:ArrayLike<{setAttribute(name:string,value:string):void}>):void{
  if(live.length!==copy.length)return;
  for(let k=0;k<live.length;k++){const {scrollLeft,scrollTop}=live[k];if(scrollLeft||scrollTop)copy[k].setAttribute(scrollMark,scrollLeft+' '+scrollTop)}
}
export function standScrolled(parts:Iterable<Scrolls>):void{
  for(const e of parts){
    const [left,top]=(e.getAttribute(scrollMark)??'').split(' ').map(Number);
    if(left)e.scrollLeft=left;if(top)e.scrollTop=top;
    e.removeAttribute(scrollMark);
  }
}

// The old main area as it stands, copied for the leaving. Its panels keep the turn they had under the pointer.
function copyOf(main:HTMLElement):Pick<Left,'copy'|'at'|'stood'|'lines'>{
  const none={copy:null,at:null,stood:[]},live=panelsOf(main),known=stylesOf();
  if(!live.length||!known)return none;
  const stood=live.map(p=>within(p).map(drawn));
  // Where each piece of the layer stands now. The layer takes its pieces out after this, in a later cleanup.
  const drawnLines=main.querySelector('[data-hairline-layer]'),lineBoxes=drawnLines?within(drawnLines).map(boxOf):[],linePlace=drawnLines?placed.map(k=>getComputedStyle(drawnLines)[k]):[];
  const clone=main.cloneNode(true) as HTMLElement,copy=document.createElement('div');
  for(const a of [...clone.attributes])copy.setAttribute(a.name,a.value);
  copy.append(...clone.childNodes);
  // A drawing inside a panel keeps its picture. Outside the panels there is no second heart. The lines to the heart
  // stay in the copy as they were last drawn, and leave with the panels: the new screen's layer paints none of them
  // again, so without them here they would cut, and with them painted again they pointed at nothing.
  const drawings=live.map(p=>[...p.querySelectorAll('canvas')]),ghosts=panelsOf(copy);
  if(ghosts.length!==live.length)return none;
  ghosts.forEach(g=>g.setAttribute('data-l-panel',''));
  ghosts.forEach((g,i)=>g.querySelectorAll('canvas').forEach((c,k)=>{c.setAttribute('data-l-kept','');try{c.getContext('2d')?.drawImage(drawings[i][k],0,0)}catch{/* a picture that cannot be read stays blank */}}));
  copy.querySelectorAll('canvas:not([data-l-kept])').forEach(e=>e.remove());
  copy.querySelector<HTMLElement>('[data-hairline-layer]')?.setAttribute(linesMark,'');
  for(const el of within(copy)){
    for(const a of [...el.attributes]){
      const to=a.name==='data-l-kept'?null:a.name==='data-l-panel'||a.name===linesMark?a.name:fate(a.name,el.localName,known.marks);
      if(to===a.name)continue;
      el.removeAttribute(a.name);if(to)el.setAttribute(to,a.value);
    }
    el.setAttribute('data-l','');
  }
  copy.setAttribute('aria-hidden','true');copy.setAttribute('inert','');copy.setAttribute('data-leaving','true');
  const at=main.getBoundingClientRect();
  Object.assign(copy.style,{position:'fixed',left:at.left+'px',top:at.top+'px',width:at.width+'px',height:at.height+'px',minHeight:'0',maxWidth:'none',margin:'0',flex:'none',visibility:'hidden',pointerEvents:'none'});
  live.forEach((p,i)=>{
    const g=ghosts[i];g.style.visibility='visible';
    noteScroll(within(p),within(g));
  });
  const lines=copy.querySelector<HTMLElement>('['+linesMark+']');
  if(lines)lines.style.visibility='visible';
  if(lines)placed.forEach((k,n)=>{lines.style[k]=linePlace[n]});
  return {copy,at,stood,lines:lineBoxes};
}

// What a closed fold-out holds, all but its own summary, is not drawn, and a part that is not drawn cannot stand in
// the wrong place: it is left out of the comparison in `leave`. Measured (Chromium, 1920x1080, 10:37 AM MT,
// 6 December 2026, the tools at the foot of the right panel): once anything had read the page, the first part
// inside the closed fold-out said a box of nothing where its copy said the box it would have had, the copy was
// dropped for it, and both old panels were gone in one picture.
type Part={localName:string,parentElement:Part|null,hasAttribute(name:string):boolean,children:ArrayLike<Part>};
export function undrawn(el:Part):boolean{
  for(let at=el,up=el.parentElement;up;at=up,up=up.parentElement)
    if(up.localName==='details'&&!up.hasAttribute('open')&&at!==Array.from(up.children).find(c=>c.localName==='summary'))return true;
  return false;
}

// What a new screen shows at once, while its panels are still to come: what stands in its main after the panels
// (the foot bar; on the case home the case's actions too). The heart is not among them: panels stand over the heart.
// Measured (the case home to Rhythm: wave, 1920x1080): the copy of the entrance band ended at 999.67 and the new
// foot bar began at 967.9, and for the whole leaving the band's words were read over the bar.
type Kid={matches(selector:string):boolean};
export function shownAtOnce<T extends Kid>(main:{children:ArrayLike<T>}):T[]{
  const kids=Array.from(main.children),last=kids.map(k=>k.matches('.'+css.wings+',[data-panel-place]')).lastIndexOf(true);
  return last<0?[]:kids.slice(last+1);
}
// One box stands over another: more than a pixel of each, both ways. Boxes are left, top, width, height.
export const crosses=(a:number[],b:number[]):boolean=>
  Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0])>1&&Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1])>1;

// Shows the copy and lets it leave. Says how long the arriving waits for it: nothing in a switch; with reduced
// motion the old fade's time, or nothing where the copy could not stand as the old panels stood and is not shown.
function leave(from:Left,main:HTMLElement,reduced:boolean,m=arriveMotion):number{
  const copy=from.copy,known=styles,surface=main.parentElement;if(!copy||!known||!surface)return 0;
  surface.append(copy);copyNow=copy;adopt(known.sheet,true);
  standScrolled(copy.querySelectorAll('['+scrollMark+']'));
  const ghosts=[...copy.querySelectorAll<HTMLElement>('[data-l-panel]')],mid=from.at!.left+from.at!.width/2;
  // Each part is held as it was drawn (under the pointer, or part way through a move), and the copy is shown only
  // if every box in it that is drawn then stands where the old one stood, to the pixel.
  const same=ghosts.length===from.stood.length&&ghosts.every((g,i)=>{
    const parts=within(g) as HTMLElement[],was=from.stood[i];
    if(parts.length!==was.length)return false;
    parts.forEach((e,k)=>{const s=getComputedStyle(e);let held=false;
      looks.forEach((name,n)=>{if(s[name]!==was[k].look[n]){e.style[name]=was[k].look[n];held=true}});
      if(held||!k)e.style.transition='none'});
    return parts.every((e,k)=>{if(undrawn(e))return true;const r=e.getBoundingClientRect(),b=was[k].box;return Math.abs(r.left-b[0])<=1&&Math.abs(r.top-b[1])<=1&&Math.abs(r.width-b[2])<=1&&Math.abs(r.height-b[3])<=1});
  });
  if(!same){dropCopy();return 0}
  // Nothing of the old screen is read over what the new one already shows. A panel that would stand over it is cut
  // at the press: not shown, and given no fade and no turn. The others leave. It keeps its room in the copy, so they
  // stand where they stood. Where no panel is left the copy is dropped, and the lines with it.
  const shown=shownAtOnce(main).map(boxOf),leaving=ghosts.filter(g=>{const over=shown.some(b=>crosses(boxOf(g),b));if(over)g.style.opacity='0';return !over});
  if(!leaving.length){dropCopy();return 0}
  const ms=reduced?m.reducedMs:m.leave.ms,easing=reduced?'linear':m.leave.easing;
  // The lines leave with the panels: the same time, the same curve, opacity only. The layer is a fixed box, placed
  // from whatever above it holds fixed boxes (a room with perspective does), and in the copy other elements stand
  // above it; so it is shown only if every piece stands where it stood, to the pixel. Where one does not, the lines
  // alone are taken out, and cut; the panels still leave.
  const lines=copy.querySelector<HTMLElement>('['+linesMark+']');
  if(lines){
    const parts=within(lines),was=from.lines??[];
    if(parts.length===was.length&&parts.every((e,k)=>stands(boxOf(e),was[k])))lines.animate([{opacity:getComputedStyle(lines).opacity},{opacity:0}],{duration:ms,easing,fill:'forwards'});
    else lines.remove();
  }
  let last:Animation|null=null;
  for(const g of leaving){
    const turn=reduced?null:turnOf(g,mid,m);
    last=g.animate([{opacity:getComputedStyle(g).opacity},{opacity:0}],{duration:ms,easing,fill:'forwards'});
    if(turn)try{g.animate([{transform:turn.to},{transform:turn.from}],{duration:ms,easing,fill:'forwards',composite:'add'})}catch{/* no added moves here: the fade alone */}
  }
  // All that moves in the copy, the lines with the panels, is started from the change's one clock (see `fromOne`).
  moves.push(...(copy.getAnimations?.({subtree:true})??[]));
  const gone=()=>{if(copyNow===copy)dropCopy();else copy.remove()};
  if(last)last.finished.then(gone,gone);else gone();
  return ms;
}

// One clock for a change. A fade made without a start is counted by the browser from the first picture it draws
// with it, and its end is told at the first picture after that. Where pictures came rarely the old panels stood over
// the new screen for seconds (read on software drawing: every strength still 1 at 1987 ms after the press, the copy
// out at 7480). So the time is read once, when the last fade of the change has been made, and every fade and turn
// of the change is started from it: a picture made later than the leaving's time after the change holds nothing of
// the old screen, and the new panels are as far come as the time says. Where no picture is made nothing is seen, so
// no timer is needed, and none is kept. Where pictures come at their ordinary rate the first one shows the leaving
// no further in than the time since the change, less than one picture.
// Which time: the fades are counted on the page's timeline, and between two pictures the timeline still tells the
// time of the last one (measured in Chromium and Firefox; 289 ms old at a press on software drawing, which would
// have ended the leaving before it began). The page's running time is on the same scale (measured in both: equal
// inside a picture) and tells the time now; it is the one read. The timeline's is kept where it is the later of
// the two (a running time told in whole milliseconds), and where the timeline tells none no start is given.
export const startOf=(told:unknown,now:number):number|null=>typeof told==='number'?Math.max(told,now):null;
type Made={startTime:Animation['startTime']};
let moves:Made[]=[];
const move=<T extends Made>(a:T):T=>{moves.push(a);return a};
export function fromOne(at:Animation['startTime'],made:Made[]):void{
  const all=made.splice(0);
  if(at!==null)for(const a of all)a.startTime=at;
}

function come(from:Left,main:HTMLElement,m=arriveMotion){
  const reduced=reducedMotion(),sheet=main.closest('[data-phone-room]')?.querySelector<HTMLElement>('[data-phone-sheet]');
  const wait=sheet?0:leave(from,main,reduced,m);
  const fadeRows=(rows:Element[],after:number)=>rowDelays(rows.length,m).forEach((d,i)=>
    move(rows[i].animate([{opacity:0},{opacity:1}],{duration:m.rowMs,delay:after+d,easing:m.fade,fill:'backwards'})));
  if(sheet){
    // Below the medium breakpoint the panel is the sheet, flat on the bottom edge: it stays, and its rows come.
    if(reduced)move(sheet.animate([{opacity:0},{opacity:1}],{duration:m.reducedMs,easing:'linear'}));else fadeRows(rowsOf(sheet),0);
    return;
  }
  const r=main.getBoundingClientRect(),mid=r.left+r.width/2,panels=panelsOf(main);
  // The copy is in the page for as long as `wait`; dropCopy, which every ending goes through, opens them again.
  if(wait&&copyNow)letIn=shut(panels);
  for(const p of panels){
    if(reduced){move(p.animate([{opacity:0},{opacity:1}],{duration:m.reducedMs,delay:wait,easing:'linear',fill:'backwards'}));continue}
    const turn=turnOf(p,mid,m);
    move(p.animate([{opacity:0},{opacity:1}],{duration:m.open.ms,delay:wait,easing:m.fade,fill:'backwards'}));
    if(turn){
      const timing={duration:m.open.ms,delay:wait,fill:'backwards' as const,composite:'add' as const},frames=[{transform:turn.from},{transform:turn.to}];
      try{move(p.animate(frames,{...timing,easing:m.open.easing}))}catch{try{move(p.animate(frames,{...timing,easing:m.fade}))}catch{/* no added moves here: the fade alone */}}
    }
    fadeRows(rowsOf(p),wait);
  }
}

function arrive(from:Left,m=arriveMotion){
  dropCopy();
  const main=document.querySelector<HTMLElement>('main[data-screen]');
  if(!main||still())return;
  moves=[];
  come(from,main,m);
  fromOne(startOf(document.timeline.currentTime,performance.now()),moves);
}

// The old workspace's take-down, a hook of its own. A workspace's take-downs run in the order its hooks are called,
// and a hook that writes on the panels takes its writing off in its own: the room's lens writes each panel's turn
// (`--slab-lens` and three more) and takes them off. Called after it, this file copied panels that had already lost
// their turn, and the leaving began from flat panels (measured, Rhythm: wave to wall at 1920x1080: 382 px wide under
// the turn at the press, 450.2 px and no transform in the copy). So the workspace calls this before any such hook.
// `useArrive` calls it as well, last: where the workspace has not, the copy is taken there, as it was. One copy for
// a change, the first asked for.
export function useLeave(key:string){
  useLayoutEffect(()=>{
    return()=>{
      if(left)return;
      dropCopy();
      // Only toward another application screen: the address has already changed when this runs.
      if(resolveRoute(location.pathname,location.hash).kind!=='screen')return;
      const main=document.querySelector<HTMLElement>('main[data-screen]');
      const wide=main&&!still()&&!main.closest('[data-phone-room]');
      left={key,...(wide?copyOf(main):{copy:null,at:null,stood:[]})};
      // The new workspace mounts in this same commit and takes it; if none does, it is forgotten.
      queueMicrotask(()=>{left=null});
    };
  },[key]);
}

// One call in the workspace. `key` names the screen and the case; a restart of the same screen is no change.
export function useArrive(key:string){
  useLeave(key);
  useLayoutEffect(()=>{
    listen();
    const from=left;left=null;
    if(from&&from.key!==key)arrive(from);
    // The style rules are read in a quiet moment, not in the change itself (and see atFirstSign: a quiet moment
    // may not come before the first press).
    const quiet=window.requestIdleCallback?.(()=>{stylesOf()});
    return()=>{if(quiet!==undefined)window.cancelIdleCallback?.(quiet)};
  },[key]);
}
