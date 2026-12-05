/** The pointer's light: the decisions, with no DOM and no renderer in them.
 *
 * The kit (kit/02-SUBJECT.md, "The pointer"): "Over tissue the ring lies on
 * the surface and lights it softly. Over glass it lights the nearest edge".
 * config/showcase.json, limit `light`: "The pointer carries a soft light
 * across the tissue and the nearest edge of glass. Panels dim when another
 * has the pointer."
 *
 * Everything here is a pure function of its arguments. The scene and the
 * page only apply what these return (pointer-light-run.ts). */

/** [left, top, right, bottom], CSS px in viewport coordinates. */
export type Box=readonly [number,number,number,number];
export type Edge='left'|'top'|'right'|'bottom';
/** One element that carries `data-layout-role`, as the page reports it. */
export interface PanelMark {
  /** The element's own id, or null. */
  id:string|null;
  /** `data-layout-role`. */
  role:string;
  /** `data-layout-opened`: the open order; a later panel lies over an earlier one. 0 when the marker is absent. */
  opened:number;
  box:Box;
}
/** The roles that are panels of glass. A chip, the chrome and a case card are not: a card has its own answer to
 * the pointer (config motion.interactions, "The card lifts and tilts toward the pointer"). */
export const GLASS_ROLES:readonly string[]=['main','supporting','sheet','popover'];
const finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);
export const isGlass=(panel:PanelMark)=>GLASS_ROLES.includes(panel.role)&&panel.box.every(finite)&&
  panel.box[2]>panel.box[0]&&panel.box[3]>panel.box[1];

/** A mouse and a pen carry the light. A finger does not: with no pointer there is no light. */
export const carriesLight=(pointerType:string)=>pointerType==='mouse'||pointerType==='pen';

export interface EdgeLight {
  /** Index into the list that was passed in. */
  index:number;
  /** The pointer is inside this panel's box. */
  inside:boolean;
  /** CSS px from the pointer to the lit point; 0 only when the pointer is on the edge itself. */
  distance:number;
  edge:Edge;
  /** The lit point: the point of that edge nearest the pointer, viewport px. */
  at:[number,number];
  /** 1 while the pointer is over the glass; outside it falls evenly to 0 at `reachPx`. */
  strength:number;
}

/** The one panel whose edge the pointer lights, or null.
 *
 * Over glass: the panel under the pointer (the latest opened when panels
 * overlap), and of its four edges the nearest. Off glass: the panel whose
 * box is nearest, if it is within `reachPx`; the lit point is the nearest
 * point of that box, which lies on its nearest edge. Ties go to the later
 * opened panel, then to the later one in the list. */
export function nearestGlass(pointer:readonly [number,number],panels:readonly PanelMark[],reachPx:number):EdgeLight|null{
  const [x,y]=pointer;
  if(!finite(x)||!finite(y))return null;
  let best:EdgeLight|null=null,bestOpened=-Infinity;
  const better=(next:EdgeLight,opened:number)=>{
    if(!best)return true;
    if(next.inside!==best.inside)return next.inside;
    // Among panels under the pointer the top one wins; off glass the nearest one does.
    if(!next.inside&&next.distance!==best.distance)return next.distance<best.distance;
    return opened>=bestOpened;
  };
  panels.forEach((panel,index)=>{
    if(!isGlass(panel))return;
    const [l,t,r,b]=panel.box,inside=x>=l&&x<=r&&y>=t&&y<=b;
    let next:EdgeLight;
    if(inside){
      const gaps:[Edge,number][]=[['left',x-l],['top',y-t],['right',r-x],['bottom',b-y]];
      const [edge,distance]=gaps.reduce((a,g)=>g[1]<a[1]?g:a);
      next={index,inside,distance,edge,strength:1,at:edge==='left'?[l,y]:edge==='right'?[r,y]:edge==='top'?[x,t]:[x,b]};
    }else{
      const px=Math.min(r,Math.max(l,x)),py=Math.min(b,Math.max(t,y)),dx=x-px,dy=y-py,distance=Math.hypot(dx,dy);
      if(!(reachPx>0)||distance>=reachPx)return;
      // Past a corner the nearest point is the corner; it belongs to the edge the pointer is farther beyond.
      const edge:Edge=Math.abs(dx)>=Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'top':'bottom');
      next={index,inside,distance,edge,strength:1-distance/reachPx,at:[px,py]};
    }
    if(better(next,panel.opened)){best=next;bestOpened=panel.opened;}
  });
  return best;
}

/** Which panel holds the pointer, and since when. `holder` is whatever names a panel for the caller. */
export interface Dwell<K> {holder:K|null;since:number;dim:boolean}
export const noDwell=<K>():Dwell<K>=>({holder:null,since:0,dim:false});
/** The others dim once the pointer has rested inside one panel for `dwellMs`
 * (config motion.interactions row 3: "The pointer rests inside a panel for
 * the dwell time ... The other panels dim."). They stop dimming the moment
 * the pointer leaves that panel. */
export function dwell<K>(state:Dwell<K>,holder:K|null,now:number,dwellMs:number):Dwell<K>{
  if(holder===null)return state.holder===null&&!state.dim?state:{holder:null,since:now,dim:false};
  if(holder!==state.holder)return {holder,since:now,dim:!(dwellMs>0)};
  const dim=now-state.since>=dwellMs;
  return dim===state.dim?state:{holder,since:state.since,dim};
}

/** A timed change of one level between 0 and 1. */
export interface Fade {from:number;to:number;start:number;ms:number}
export const noFade=():Fade=>({from:0,to:0,start:0,ms:0});
/** The level at `now`, eased. */
export function fadeLevel(fade:Fade,now:number,ease:(t:number)=>number=t=>t){
  if(!(fade.ms>0)||now>=fade.start+fade.ms)return fade.to;
  if(now<=fade.start)return fade.from;
  return fade.from+(fade.to-fade.from)*ease((now-fade.start)/fade.ms);
}
/** Turn toward `to`, starting from wherever the level is now. It comes in
 * `inMs` and goes in `outMs` (config motion.interactions row 9: "The light
 * fades in ms.out, a little slower than it came."). */
export function fadeTo(fade:Fade,to:number,now:number,inMs:number,outMs:number,ease?:(t:number)=>number):Fade{
  if(to===fade.to)return fade;
  const from=fadeLevel(fade,now,ease);
  return {from,to,start:now,ms:to>from?inMs:outMs};
}

/** The CSS timing curve cubic-bezier(x1, y1, x2, y2) as a function of time 0..1. */
export function cubicBezier(x1:number,y1:number,x2:number,y2:number){
  const at=(a:number,b:number,s:number)=>3*a*s*(1-s)*(1-s)+3*b*s*s*(1-s)+s*s*s;
  return (t:number)=>{
    if(!(t>0))return 0;
    if(!(t<1))return 1;
    let lo=0,hi=1;
    for(let i=0;i<40;i++){const mid=(lo+hi)/2;if(at(x1,x2,mid)<t)lo=mid;else hi=mid;}
    return at(y1,y2,(lo+hi)/2);
  };
}
