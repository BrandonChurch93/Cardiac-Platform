import {carriesLight,cubicBezier,dwell,fadeLevel,fadeTo,isGlass,nearestGlass,noDwell,noFade,type Box,type Dwell,type Edge,type Fade,type PanelMark} from './pointer-light';

/** The pointer's light: what is remembered between frames, and the order in
 * which the pure decisions of pointer-light.ts are applied. It holds no DOM
 * and no renderer; it reaches both through `hooks`, so it runs on a CPU.
 *
 * It starts no timer. `frame(now)` is called from the scene's own animation
 * callback and does nothing while there is no pointer and nothing is fading. */

export interface PointerLightSettings {
  /** CSS px beyond a panel's box within which its nearest edge is still lit. 0: only a pointer over the glass lights it, as the kit
   * says ("Over glass it lights the nearest edge"). */
  reachPx:number;
  /** Brightness the other panels lose while one holds the pointer (motion.interactions row 3, values.othersDim). */
  othersDim:number;
  /** Row 3: ms.dwell, then the dim comes in ms.turn and goes in ms.back. */
  dwellMs:number;dimInMs:number;dimOutMs:number;
  /** Row 9, "Heart hover": ms.in and ms.out, for the tissue light and the glass edge alike. */
  inMs:number;outMs:number;
  ease:(t:number)=>number;
}
interface Motion {tokens:Record<string,{type:string;values?:number[]}|undefined>;interactions:{n:number;ms:object;values:object;tokens:object}[]}
/** Every time and amount comes from config; only the reach is passed in. */
export function settingsFrom(motion:Motion,reachPx:number):PointerLightSettings{
  const row=(n:number)=>{const found=motion.interactions.find(i=>i.n===n);if(!found)throw Error('No interaction row '+n);return found;};
  const number=(value:unknown,name:string)=>{if(typeof value!=='number'||!Number.isFinite(value)||value<0)throw Error('Bad '+name);return value;};
  const of=(part:object,key:string)=>(part as Record<string,unknown>)[key];
  const turn=row(3),hover=row(9),name=of(hover.tokens,'fade'),token=typeof name==='string'?motion.tokens[name]:undefined,v=token?.type==='cubic-bezier'?token.values:undefined;
  return {reachPx:number(reachPx,'reach'),othersDim:number(of(turn.values,'othersDim'),'othersDim'),
    dwellMs:number(of(turn.ms,'dwell'),'dwell'),dimInMs:number(of(turn.ms,'turn'),'turn'),dimOutMs:number(of(turn.ms,'back'),'back'),
    inMs:number(of(hover.ms,'in'),'in'),outMs:number(of(hover.ms,'out'),'out'),
    ease:v&&v.length===4?cubicBezier(v[0],v[1],v[2],v[3]):t=>t};
}

/** One marked panel as the page reports it, with whatever the page needs to find it again. */
export interface LivePanel<E> extends PanelMark {element:E}
export interface GlassLight<E> {element:E;
  /** The panel's box when the pointer last moved, and which of its edges is lit. */
  box:Box;edge:Edge;
  /** The lit point as a share of the panel's box, 0..1 from its left and its top. */
  x:number;y:number;
  /** 0..1. */
  strength:number}
export interface PointerLightHooks<E> {
  /** Every element that carries `data-layout-role`, read now. */
  panels():LivePanel<E>[];
  /** Where the view ray through this viewport point meets the tissue: a point of the heart at rest, mm; null when it misses. */
  tissue(x:number,y:number):readonly [number,number,number]|null;
  /** Level 0 takes the light out of the scene. */
  lightTissue(level:number,point:readonly [number,number,number]|null):void;
  /** null takes the light off the glass. */
  lightGlass(light:GlassLight<E>|null):void;
  /** `amount` is the brightness this panel has lost, 0..othersDim; 0 clears it. Each panel comes and goes in its own time. */
  dimPanel(element:E,amount:number):void;
}
export interface PointerLightRead {
  active:boolean;screen:[number,number]|null;onTissue:boolean;
  nearestPanel:string|null;nearestPanelBox:[number,number,number,number]|null;othersDim:number;
}

export function pointerLightRun<E>(settings:PointerLightSettings,hooks:PointerLightHooks<E>){
  let pointer:[number,number]|null=null,overCanvas=false,bare=false,moved=false,again=false;
  let hit:readonly [number,number,number]|null=null;
  // The panel whose edge is lit; kept while its light fades away.
  let lit:{panel:LivePanel<E>;x:number;y:number;strength:number;edge:Edge}|null=null;
  // The glass panels other than the one that holds the pointer, as the page stood when the pointer last moved.
  let others:readonly E[]=[];
  // Every panel that is dimmed or on its way back, with the amount last handed to the page.
  const dims=new Map<E,{fade:Fade;shown:number}>();
  let rest:Dwell<E>=noDwell<E>(),tissue:Fade=noFade(),glass:Fade=noFade();
  // What was last handed to the hooks, so that nothing is written twice.
  let shownTissue=0,shownPoint:readonly [number,number,number]|null=null;
  let shownGlass='',shownElement:E|null=null;
  const idle=()=>pointer===null&&!moved&&shownTissue===0&&shownGlass===''&&dims.size===0;
  const to=(fade:Fade,level:number,now:number,inMs:number,outMs:number)=>fadeTo(fade,level,now,inMs,outMs,settings.ease);

  /** A pointer moved. Only remembered here; the work is done in `frame`. `onBare`: the canvas itself is what the pointer is on, with
   * no element of the page over it (for the ring; the light does not ask). */
  function move(x:number,y:number,pointerType:string,onCanvas:boolean,onBare=false){
    if(!carriesLight(pointerType)||!Number.isFinite(x)||!Number.isFinite(y)){leave();return;}
    pointer=[x,y];overCanvas=onCanvas;bare=onCanvas&&onBare;moved=true;
  }
  /** The pointer left the window, or a finger took over. */
  function leave(){if(pointer!==null){pointer=null;moved=true;}}
  /** The page scrolled or changed size under a pointer that stood still. */
  function stale(){if(pointer!==null)moved=true;}
  /** A screen commit removed its old DOM owners. A mounted panel may fade
   * when the pointer leaves; a removed panel has no surface for that fade. */
  function screenChanged(connected:(element:E)=>boolean){
    if(lit&&!connected(lit.panel.element)){
      lit=null;glass=noFade();shownGlass='';shownElement=null;hooks.lightGlass(null);
    }
    if(rest.holder!==null&&!connected(rest.holder))rest=noDwell<E>();
    others=others.filter(connected);
    for(const [element,entry] of dims)if(!connected(element)){
      if(entry.shown!==0)hooks.dimPanel(element,0);
      dims.delete(element);
    }
    stale(); // Keep the parked pointer; the next callback samples the new glass.
  }
  /** The heart turned under a pointer that stood still: only the point on the tissue is looked for again, the page is not read. */
  function sceneMoved(){if(pointer!==null&&overCanvas&&rest.holder===null)again=true;}

  /** Returns true when the scene's own light changed, so that the scene needs a draw. */
  function frame(now:number):boolean{
    if(idle())return false;
    if(moved){
      moved=false;
      let holder:E|null=null,found=false;hit=null;
      if(pointer){
        const panels=hooks.panels(),edge=nearestGlass(pointer,panels,settings.reachPx),panel=edge?panels[edge.index]:undefined;
        if(edge&&panel){
          const [l,t,r,b]=panel.box;found=true;
          lit={panel,x:(edge.at[0]-l)/(r-l),y:(edge.at[1]-t)/(b-t),strength:edge.strength,edge:edge.edge};
          if(edge.inside){holder=panel.element;others=panels.filter(p=>isGlass(p)&&p.element!==holder).map(p=>p.element);}
        }
        // Glass lies over the tissue: a pointer that is on a panel is not on the heart.
        if(overCanvas&&holder===null)hit=hooks.tissue(pointer[0],pointer[1]);
      }
      rest=dwell(rest,holder,now,settings.dwellMs);
      glass=to(glass,found?1:0,now,settings.inMs,settings.outMs);
      tissue=to(tissue,hit?1:0,now,settings.inMs,settings.outMs);
    }else{
      if(again&&pointer){hit=hooks.tissue(pointer[0],pointer[1]);tissue=to(tissue,hit?1:0,now,settings.inMs,settings.outMs);}
      if(rest.holder!==null)rest=dwell(rest,rest.holder,now,settings.dwellMs);
    }
    again=false;
    // A panel that holds the pointer may move under it (it turns to the visitor and comes forward; that is not this module's work),
    // so while one does, the page is read again at each callback. The lit edge stays on the panel's edge as it moves.
    if(pointer!==null&&rest.holder!==null)moved=true;

    const tissueLevel=fadeLevel(tissue,now,settings.ease),point=hit??shownPoint;
    const changed=tissueLevel!==shownTissue||(tissueLevel>0&&point!==shownPoint);
    if(changed){shownTissue=tissueLevel;shownPoint=tissueLevel>0?point:null;hooks.lightTissue(tissueLevel,shownPoint);}

    const glassLevel=fadeLevel(glass,now,settings.ease);
    // Gone only once it has faded away, not while it is still on its way in.
    if(glass.to===0&&!(glassLevel>0))lit=null;
    const strength=lit?lit.strength*glassLevel:0,glassKey=lit?lit.edge+' '+lit.panel.box.join(' ')+' '+lit.x+' '+lit.y+' '+strength:'';
    if(glassKey!==shownGlass||(lit?lit.panel.element:null)!==shownElement){
      shownGlass=glassKey;shownElement=lit?lit.panel.element:null;
      hooks.lightGlass(lit?{element:lit.panel.element,box:lit.panel.box,edge:lit.edge,x:lit.x,y:lit.y,strength}:null);
    }

    // The others dim while one panel has held the pointer for the dwell time; each comes in ms.turn and goes back in ms.back.
    if(rest.dim)for(const element of others)if(!dims.has(element))dims.set(element,{fade:noFade(),shown:0});
    for(const [element,entry] of dims){
      entry.fade=to(entry.fade,rest.dim&&others.includes(element)?1:0,now,settings.dimInMs,settings.dimOutMs);
      const amount=settings.othersDim*fadeLevel(entry.fade,now,settings.ease);
      if(amount!==entry.shown){entry.shown=amount;hooks.dimPanel(element,amount);}
      if(entry.fade.to===0&&!(amount>0))dims.delete(element);
    }
    return changed;
  }

  /** For the read-only readout: what is applied now. It reads nothing from the page and changes nothing. */
  function read():PointerLightRead{
    const box:Box|null=lit?lit.panel.box:null;
    return {active:pointer!==null,screen:pointer?[pointer[0],pointer[1]]:null,onTissue:hit!==null,
      nearestPanel:lit?lit.panel.id:null,nearestPanelBox:box?[box[0],box[1],box[2],box[3]]:null,
      othersDim:Math.max(0,...[...dims.values()].map(entry=>entry.shown))};
  }
  /** For the ring, read after `frame`: where the pointer is (the same array until it moves again), whether it is on the bare canvas
   * and on no glass, and the point of the tissue under it. It reads nothing from the page and changes nothing. */
  function where():{at:readonly [number,number]|null;bare:boolean;hit:readonly [number,number,number]|null}{
    return {at:pointer,bare:pointer!==null&&bare&&rest.holder===null,hit:pointer!==null?hit:null};
  }
  /** Everything off, at once. */
  function dispose(){
    pointer=null;moved=false;again=false;hit=null;lit=null;others=[];rest=noDwell<E>();tissue=noFade();glass=noFade();
    if(shownTissue!==0){shownTissue=0;shownPoint=null;hooks.lightTissue(0,null);}
    if(shownGlass!==''){shownGlass='';shownElement=null;hooks.lightGlass(null);}
    for(const [element,entry] of dims)if(entry.shown!==0)hooks.dimPanel(element,0);
    dims.clear();
  }
  return {move,leave,stale,screenChanged,sceneMoved,frame,read,where,dispose};
}
