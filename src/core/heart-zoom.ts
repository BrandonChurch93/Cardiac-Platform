import config from '../../config/showcase.json';
import {TURN,cubicBezier} from './heart-turn';

/** Two fingers and the wheel zoom the heart.
 *
 * kit/02-SUBJECT.md line 62: "On the site a finger on the page scrolls the page and never grabs the heart, except in the section that
 * holds the live application. In the application one finger turns the heart, two fingers zoom, and a sheet is dragged by its handle."
 * Line 73: "Turn the heart by dragging it, throw it, let it coast. Zoom with the wheel or two fingers. Press the reset control or `R`
 * to bring it back."
 *
 * WHERE (lead, 9:06 PM MT, 4 December 2026). The heart's element says where it is: `data-screen` with an empty `data-section` is the
 * application; a `data-section` is the site, and the section that holds the live application is the one config's `site.sections`
 * gives an `opensOn` (S-6).
 * - The application: one finger turns, two fingers zoom, the wheel over the heart zooms. The page is not scrolled from the heart.
 * - The live section of the site: one finger turns, two fingers zoom. A plain wheel scrolls the page, always: the page is never
 *   held. The wheel with Ctrl or the Command key held, which is also how a trackpad's pinch arrives, zooms the heart, and the page
 *   does not scale.
 * - The rest of the site: a finger is the page's and never grabs the heart; two fingers are the browser's own; no wheel zooms.
 * A mouse or a pen drags the heart everywhere, as before.
 *
 * The zoom is a number: how many times larger than the approved view the heart is drawn, about the heart's centre for fingers and
 * wheel alike. The kit and the config give no nearest and no farthest distance, so these are stated here (PROVISIONAL, the lead's):
 * - ZOOM_FARTHEST, 1: the approved view. The heart is never drawn smaller than that.
 * - ZOOM_NEAREST, about 2.035: tan(max/2)/tan(min/2) of the two angles in `camera.fovDeg` (30 and 15 degrees), the size the heart
 *   would have if the lens went from its widest to its narrowest. The lens itself is not changed: the camera comes nearer, from
 *   about 341 mm to about 168 mm from the heart's centre.
 * - The nearest is bound by a rule under that cap (lead, 12:02 AM MT, 5 December 2026: "no hard cut edge may ever be shown ... the
 *   heart stays whole inside the canvas box at the nearest zoom, at every layout, through the whole beat and at any turn"):
 *   `turnReach` and `nearestWhole`, below. ZOOM_NEAREST is the cap above it. PROVISIONAL until the look sample.
 * - A plain clamp at both ends. The heart's size follows the fingers one to one: twice as far apart, twice as large, held between
 *   the two limits. Fingers that have gone past a limit come back the same distance before the size changes again.
 * - PINCH_MIN_PX: two fingers nearer each other than this at the start are measured as this far apart, so a pinch that starts with
 *   the fingers together does not jump.
 * - WHEEL_PX_PER_DOUBLING: this much plain wheel doubles the heart's size (toward the visitor: larger). PINCH_WHEEL_PX_PER_DOUBLING:
 *   the same for the wheel with Ctrl or Command, which a trackpad's pinch sends in much smaller numbers. WHEEL_LINE_PX and
 *   WHEEL_PAGE_PX turn a wheel that counts lines or pages into px. All four are stand-ins, named here only; none is tuned.
 * - The way back (the reset control, the key `R`) is the turn's: at once by the key and under reduced motion, else in
 *   `TURN.resetMs` on `TURN.resetEase` (config: motion.interactions, n 11, ms.reset and tokens.reset), so the turn and the zoom
 *   arrive together. Config has no time of the zoom's own.
 *
 * This module moves nothing itself. It is told how far apart the fingers are, or what the wheel said, and answers the zoom;
 * `fieldWidthMm` turns a zoom into the width SceneCore's `setView` takes. Times are ms on the page's clock. */
const half=(deg:number)=>Math.tan(deg*Math.PI/360);
export const ZOOM_FARTHEST=1;
export const ZOOM_NEAREST=half(config.camera.fovDeg.max)/half(config.camera.fovDeg.min);
export const PINCH_MIN_PX=24;
export const WHEEL_PX_PER_DOUBLING=400;
export const PINCH_WHEEL_PX_PER_DOUBLING=100*Math.LN2;
export const WHEEL_LINE_PX=16;
export const WHEEL_PAGE_PX=400;
/** CSS px kept between the heart and the canvas's edge at the nearest zoom, on every side: a stand-in, not tuned. The picture's
 * samples are taken a part of a px apart, and a box measured in px is rounded. */
export const ZOOM_EDGE_PX=1;
/** How finely the heart's reach is kept by height, and how many sides stand for a circle going round. Both only make the rule
 * more or less careful; neither can make it wrong: a band's reach is never too small, and the sides lie outside the circle. */
export const REACH_BANDS=64;
export const REACH_SIDES=48;
export const ZOOM={farthest:ZOOM_FARTHEST,nearest:ZOOM_NEAREST,pinchMinPx:PINCH_MIN_PX,resetMs:TURN.resetMs,resetEase:TURN.resetEase as readonly number[]};

/** Where the heart is: the application, the section of the site that holds the live application, or the rest of the site. */
export type HeartPlace='application'|'live-section'|'site';
/** The section of the site that holds the live application: the one config gives an `opensOn`. */
export const LIVE_SECTION=((config.site.sections as readonly {code:string;opensOn?:string}[]).find(s=>typeof s.opensOn==='string')?.code)??'';
/** From the heart element's `data-screen` and `data-section`. An element that says neither is the site: nothing is grabbed. */
export function heartPlace(screen:string|undefined,section:string|undefined):HeartPlace{
  if(typeof section==='string'&&section!=='')return LIVE_SECTION!==''&&section===LIVE_SECTION?'live-section':'site';
  return typeof screen==='string'&&screen!==''?'application':'site';
}
/** Whether a finger on the heart is the heart's there (one turns, two zoom) or the page's. */
export const fingersHoldHeart=(place:HeartPlace)=>place!=='site';
/** What the browser may do with a finger that comes down on the heart's canvas, as the canvas's `touch-action`
 * (kit/02-SUBJECT.md line 62; lead, 12:02 AM MT, 5 December 2026).
 * - The application: nothing. One finger turns the heart, two fingers zoom; no page movement starts on the heart.
 * - The live section of the site: the page goes up and down from the heart, so a phone's visitor can always scroll past the
 *   section; a finger moved across turns the heart, two fingers zoom it.
 * - The rest of the site: the page goes up and down from the heart and the browser's own pinch is left to it; the heart never
 *   has the finger. */
export const TOUCH_ACTION:Readonly<Record<HeartPlace,string>>={application:'none','live-section':'pan-y',site:'pan-y pinch-zoom'};
/** Whether this wheel over the heart zooms it there. Where it does not, the wheel is left to the page untouched. */
export const wheelZoomsHeart=(place:HeartPlace,keys:{ctrlKey?:boolean;metaKey?:boolean})=>
  place==='application'||(place==='live-section'&&(keys.ctrlKey===true||keys.metaKey===true));
/** The zoom after a wheel: `deltaY` under 0 (the wheel pushed away, fingers spread on a trackpad) makes the heart larger. `held` is
 * Ctrl or Command. What is not a number changes nothing. */
export function zoomAfterWheel(zoom:number,wheel:{deltaY:number;deltaMode?:number;ctrlKey?:boolean;metaKey?:boolean},numbers:{farthest:number;nearest:number}=ZOOM):number{
  if(!Number.isFinite(wheel.deltaY))return heldZoom(zoom,numbers);
  const px=wheel.deltaY*(wheel.deltaMode===1?WHEEL_LINE_PX:wheel.deltaMode===2?WHEEL_PAGE_PX:1);
  const perDoubling=wheel.ctrlKey===true||wheel.metaKey===true?PINCH_WHEEL_PX_PER_DOUBLING:WHEEL_PX_PER_DOUBLING;
  return heldZoom(heldZoom(zoom,numbers)*2**(-px/perDoubling),numbers);
}

/** The zoom held between the two limits; anything that is not a number is the approved view. */
export const heldZoom=(zoom:number,numbers:{farthest:number;nearest:number}=ZOOM)=>
  Number.isFinite(zoom)?Math.min(numbers.nearest,Math.max(numbers.farthest,zoom)):numbers.farthest;

/** The width of the view at the heart's centre, in mm, for a zoom: what SceneCore's `setView({fieldWidthMm})` takes. `restHeightMm` is
 * the height of the approved view there (read from the camera as it was drawn at zoom 1) and `aspect` the picture's width over its
 * height. Null at zoom 1: the approved view is SceneCore's own, and is asked for by asking for nothing. */
export function fieldWidthMm(zoom:number,aspect:number,restHeightMm:number):number|null{
  const held=heldZoom(zoom);
  if(held===ZOOM_FARTHEST||!(aspect>0)||!(restHeightMm>0))return null;
  return aspect*restHeightMm/held;
}

/** How far the heart reaches from the upright line it is turned round, height by height. Band b holds the heights from
 * `low+b*step` to `low+(b+1)*step` (mm above the point the eye looks at); `reach[b]` is the farthest from the line that anything
 * at those heights comes (mm), under 0 where there is nothing. */
export interface TurnReach {low:number;step:number;reach:Float64Array}
/** The reach of a heart given as balls: x, y, z and radius, four numbers a ball, in mm about the point the eye looks at, y up.
 * The balls are the envelope's own (heart-envelope.ts): each holds a small piece of the heart through the whole beat. Turning the
 * heart is the eye going round the upright line through that point, so what the eye can ever see of a ball is the ring it sweeps
 * round the line. A ball reaches no farther from the line than its centre's distance plus its radius, at any height it touches. */
export function turnReach(balls:ArrayLike<number>,bands=REACH_BANDS):TurnReach{
  let low=Infinity,high=-Infinity;
  for(let i=0;i+3<balls.length;i+=4){const y=balls[i+1],r=balls[i+3];if(y-r<low)low=y-r;if(y+r>high)high=y+r;}
  if(!(high>=low))return {low:0,step:0,reach:new Float64Array(0)};
  const count=high>low?Math.max(1,Math.floor(bands)):1,step=(high-low)/count,reach=new Float64Array(count).fill(-1);
  for(let i=0;i+3<balls.length;i+=4){
    const y=balls[i+1],r=balls[i+3],far=Math.hypot(balls[i],balls[i+2])+r;
    const from=step>0?Math.max(0,Math.min(count-1,Math.floor((y-r-low)/step))):0,to=step>0?Math.max(0,Math.min(count-1,Math.floor((y+r-low)/step))):0;
    for(let b=from;b<=to;b++)if(far>reach[b])reach[b]=far;
  }
  return {low,step,reach};
}
/** The envelope's balls as `turnReach` takes them. `whole` is one list a mesh (x, y, z, radius in the mesh's own space), `stands`
 * is where each mesh stands (its world matrix, sixteen numbers, columns first) and `centre` the point the eye looks at. A mesh
 * that is drawn larger than it is has its balls made larger by the most it is stretched along any of its own axes. */
export function ballsAbout(whole:readonly ArrayLike<number>[],stands:readonly ArrayLike<number>[],centre:readonly number[]):Float64Array{
  let count=0;for(const balls of whole)count+=balls.length>>2;
  const out=new Float64Array(4*count);let at=0;
  whole.forEach((balls,m)=>{
    const e=stands[m],scale=Math.max(Math.hypot(e[0],e[1],e[2]),Math.hypot(e[4],e[5],e[6]),Math.hypot(e[8],e[9],e[10]));
    for(let i=0;i+3<balls.length;i+=4,at+=4){
      const x=balls[i],y=balls[i+1],z=balls[i+2];
      out[at]=e[0]*x+e[4]*y+e[8]*z+e[12]-centre[0];out[at+1]=e[1]*x+e[5]*y+e[9]*z+e[13]-centre[1];out[at+2]=e[2]*x+e[6]*y+e[10]*z+e[14]-centre[2];
      out[at+3]=balls[i+3]*scale;
    }
  });
  return out;
}
/** The nearest zoom at which the heart is whole inside the picture at every turn, through the whole beat: never past
 * `numbers.nearest` (ZOOM_NEAREST), never under `numbers.farthest` (the approved view, which this rule does not judge).
 *
 * Each band of the reach is a drum round the upright line. A drum is whole in the picture when its two rims are, and a rim is
 * inside when the many-sided figure drawn round it is. For one corner of that figure, standing `across` to the eye's right,
 * `up` above the middle of the picture and `toward` nearer the eye than the point it looks at, the eye must be at least
 * `toward + max(|across|/(aspect*halfTan*kx), |up|/(halfTan*ky))` from that point; the nearest the eye may come is the greatest
 * of these, and the zoom is the approved distance over it. `kx` and `ky` keep ZOOM_EDGE_PX clear on every side.
 *
 * `view`: the picture's width over its height, the tangent of half the lens's upright angle, the eye's elevation (radians), the
 * eye's distance in the approved view (mm), and the picture's size in CSS px. With no reach (the shape is not known yet) or a view
 * that is not one, the answer is the approved view: nothing zooms. */
export function nearestWhole(reach:TurnReach|null,view:{aspect:number;halfTan:number;elevation:number;restMm:number;widthPx:number;heightPx:number},
  numbers:{farthest:number;nearest:number}=ZOOM):number{
  const {aspect,halfTan,elevation,restMm,widthPx,heightPx}=view,kx=1-2*ZOOM_EDGE_PX/widthPx,ky=1-2*ZOOM_EDGE_PX/heightPx;
  if(!reach||reach.reach.length===0||!(aspect>0)||!(halfTan>0)||!(restMm>0)||!(kx>0)||!(ky>0)||!Number.isFinite(elevation))return numbers.farthest;
  const sides=REACH_SIDES,out=1/Math.cos(Math.PI/sides),c=Math.cos(elevation),s=Math.sin(elevation),wide=aspect*halfTan*kx,tall=halfTan*ky;
  let need=0;
  for(let b=0;b<reach.reach.length;b++){
    if(!(reach.reach[b]>=0))continue;
    const far=reach.reach[b]*out;
    for(const y of [reach.low+b*reach.step,reach.low+(b+1)*reach.step])for(let k=0;k<sides;k++){
      const a=2*Math.PI*k/sides,x=far*Math.cos(a),z=far*Math.sin(a);
      const mm=y*s+z*c+Math.max(Math.abs(x)/wide,Math.abs(y*c-z*s)/tall);
      if(mm>need)need=mm;
    }
  }
  return need>0?heldZoom(restMm/need,numbers):numbers.nearest;
}

export function heartZoom(numbers:typeof ZOOM=ZOOM){
  const ease=cubicBezier(numbers.resetEase);
  let zoom=numbers.farthest;
  // The nearest allowed where the heart is now: `numbers.nearest` until `hold` says less.
  const limits={farthest:numbers.farthest,nearest:numbers.nearest};
  let pinch:{apart:number;from:number}|null=null;
  let run:{t0:number;from:number}|null=null;
  const start=(apartPx:number)=>Math.max(numbers.pinchMinPx,Number.isFinite(apartPx)?apartPx:0);
  return {
    /** The approved view's zoom. */
    farthest:numbers.farthest,
    /** The zoom now. */
    value:()=>zoom,
    /** The nearest allowed here. */
    nearest:()=>limits.nearest,
    /** The nearest the heart may come here (`nearestWhole`): never past the cap, never under the approved view; what is not a
     * number is the approved view. A zoom nearer than that comes back to it at once. Returns the zoom. */
    hold(nearest:number):number{
      limits.nearest=heldZoom(nearest,numbers);
      if(zoom>limits.nearest)zoom=limits.nearest;
      return zoom;
    },
    /** Two fingers are on the heart, this many CSS px apart. A way back that was running stops where it is. */
    begin(apartPx:number){run=null;pinch={apart:start(apartPx),from:zoom};},
    /** The two fingers are now this far apart. Returns the zoom, held between the limits. */
    move(apartPx:number):number{
      if(!pinch||!Number.isFinite(apartPx))return zoom;
      zoom=heldZoom(pinch.from*Math.max(0,apartPx)/pinch.apart,limits);return zoom;
    },
    /** A finger lifted, or the browser took the gesture away: the zoom stays where it is. */
    end(){pinch=null;},
    /** The wheel spoke. A way back that was running stops where it is. Returns the zoom. */
    wheel(event:{deltaY:number;deltaMode?:number;ctrlKey?:boolean;metaKey?:boolean}):number{run=null;if(!pinch)zoom=zoomAfterWheel(zoom,event,limits);return zoom;},
    /** True while two fingers hold the zoom. */
    pinching:()=>pinch!==null,
    /** Back to the approved view. Returns the zoom to show now: the farthest when it is at once (the key, or reduced motion) or the
     * view is already there, else the present zoom, from which `at` goes back. */
    reset(timeMs:number,atOnce:boolean):number{
      pinch=null;
      if(atOnce||zoom===numbers.farthest){run=null;zoom=numbers.farthest;return zoom;}
      run={t0:timeMs,from:zoom};return zoom;
    },
    /** True while a way back is still to be shown. */
    moving:()=>run!==null,
    /** The zoom at this time on the way back. Null when nothing moves it. Its last answer is the approved view. */
    at(timeMs:number):number|null{
      if(!run)return null;
      const ms=Math.max(0,timeMs-run.t0);
      if(ms>=numbers.resetMs){run=null;zoom=numbers.farthest;return zoom;}
      // The size goes back evenly to the eye: by ratio, not by difference.
      zoom=heldZoom(numbers.farthest*(run.from/numbers.farthest)**(1-ease(ms/numbers.resetMs)),limits);return zoom;
    }};
}

/** The fingers on the heart's canvas: which one turns, when two zoom, and what a lift leaves behind.
 *
 * - The first finger down turns the heart ('turn').
 * - A second finger down stops the turn where it is, with no throw, and the two zoom ('pinch'). More fingers change nothing.
 * - While two are down nothing turns. When one of the two lifts, the one left does not turn the heart ('rest'): the heart would
 *   jump to wherever that finger had got to. A finger put down again beside it zooms again. All lifted: the next finger turns.
 * A mouse or a pen is not a finger and is not kept here. */
export type FingerPoint={pointerId:number;clientX:number;clientY:number};
export function fingersOnHeart(){
  const down=new Map<number,{x:number;y:number}>();
  // The two that zoom, in the order they came down; and whether a zoom has been made since the heart was last free of fingers.
  let pair:[number,number]|null=null,zoomed=false;
  const apart=()=>{if(!pair)return 0;const a=down.get(pair[0])!,b=down.get(pair[1])!;return Math.hypot(a.x-b.x,a.y-b.y);};
  return {
    /** A finger came down. 'turn': it is the only one and may turn the heart. 'pinch': it is the second, and the two now zoom from
     * `apartPx`. 'none': it changes nothing. */
    down(e:FingerPoint):{does:'turn'}|{does:'pinch';apartPx:number}|{does:'none'}{
      down.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(down.size===1&&!zoomed)return {does:'turn'};
      if(down.size===2){pair=[...down.keys()] as [number,number];zoomed=true;return {does:'pinch',apartPx:apart()};}
      return {does:'none'};
    },
    /** A finger moved. The distance between the two that zoom when it is one of them, else null. */
    move(e:FingerPoint):number|null{
      const at=down.get(e.pointerId);if(!at)return null;
      at.x=e.clientX;at.y=e.clientY;
      return pair&&pair.includes(e.pointerId)?apart():null;
    },
    /** A finger lifted or was taken away. True when that ended a zoom. */
    up(e:FingerPoint):boolean{
      if(!down.delete(e.pointerId))return false;
      const ended=pair!==null&&pair.includes(e.pointerId);
      if(ended)pair=null;
      if(down.size===0)zoomed=false;
      return ended;
    },
    /** No finger is on the heart any more (a first finger has come down on the page, so any the heart still knew of had gone
     * unheard). True when that ended a zoom. */
    none():boolean{const ended=pair!==null;down.clear();pair=null;zoomed=false;return ended;},
    /** True while two fingers zoom. */
    pinching:()=>pair!==null,
    /** True while this finger is one the heart knows of. */
    has:(pointerId:number)=>down.has(pointerId),
    /** True from a zoom until every finger has lifted: the fingers still down turn nothing. */
    resting:()=>zoomed&&pair===null&&down.size>0,
    count:()=>down.size};
}
