import React,{useRef,useState} from 'react';
import {config} from './routes';
import look from '../ui/beat.module.css';
import {springPath} from './phoneMotion';
import {tickShare} from './beat-trace';

// What the two bottom lines share: the wave screen's transport (Wave.tsx) and the beat line of every other
// screen (BeatLine.tsx). One look (src/ui/beat.module.css), one set of times and curves, one way the pointer
// is read. Each line keeps its own native range input, its own words and its own marks.

// Every time and curve the lines move by, from config motion; none is typed here (motion.rules).
type Row={n:number,ms:Record<string,number>,values:Record<string,number>,tokens:Record<string,string>};
type Spring={mass:number,stiffness:number,damping:number};
const row=(n:number)=>(config.motion.interactions as unknown as Row[]).find(r=>r.n===n)!;
const tokens=config.motion.tokens as unknown as Record<string,{type:string,values?:number[]}&Partial<Spring>>;
// How many straight pieces a spring's curve is drawn with. Not a time and not a size.
const pieces=32;
const curve=(name:string)=>{
  const t=tokens[name];
  if(t.type==='cubic-bezier')return 'cubic-bezier('+t.values!.join(',')+')';
  if(t.type==='spring')return 'linear('+springPath(t as Spring,pieces).map(v=>+v.toFixed(4)).join(',')+')';
  return 'linear';
};
const hover=row(5),press=row(6),drag=row(18),tip=row(34);
export const beatMotion={
  // Row 18, "Scrubber drag": pressed to a new place, the head settles there; dragged, it follows the hand one to one.
  '--beat-settle':drag.ms.settle+'ms','--beat-settle-curve':curve(drag.tokens.settle),
  // Row 6, "Press": down, then the release.
  '--beat-down':press.ms.down+'ms','--beat-down-curve':curve(press.tokens.down),
  '--beat-release':press.ms.release+'ms','--beat-release-curve':curve(press.tokens.release),'--beat-press':press.values.scale,
  // Row 5, "Control hover": the light comes, and fades a little slower than it came.
  '--beat-light-in':hover.ms.in+'ms','--beat-light-out':hover.ms.out+'ms','--beat-light':hover.values.brighten,
  // Row 34, "Tooltip", without its dwell: the time under the pointer shows at once.
  '--beat-tip-in':tip.ms.in+'ms','--beat-tip-curve':curve(tip.tokens.fade),'--beat-tip-rise':tip.values.risePx+'px',
} as React.CSSProperties;

/** What a line hands its axis: where the head stands, as a share of the axis, and how far apart the ticks are. */
export const axisVars=(share:number,lengthMs:number)=>({...beatMotion,'--beat-at':+(share*100).toFixed(4)+'%','--beat-tick':+(tickShare(lengthMs)*100).toFixed(4)+'%'}) as React.CSSProperties;

export type AxisHover={share:number,ms:number};
// A press that moves less than this is a press to a place; more, and it is a drag.
const dragPx=3;
/**
 * Reads the pointer over an axis. `max` is the range input's own greatest value, so the time shown under the
 * pointer is the time a press there sets. It keeps no clock: it answers events only.
 * - hover: the time under the pointer, from the first event over the axis; nothing when the pointer has left.
 * - glide: true from a press to a place until a drag, a key or a new press: the head travels to the place
 *   pressed. A drag follows the hand one to one, and a key moves the head with no motion.
 * - pressed: while the pointer is down.
 */
export function useAxisPointer(max:number){
  const [hovered,setHover]=useState<AxisHover|null>(null),[glide,setGlide]=useState(false),[pressed,setPressed]=useState(false);
  const downAt=useRef<number|null>(null);
  const read=(e:React.PointerEvent<HTMLElement>):AxisHover=>{
    const box=e.currentTarget.getBoundingClientRect(),share=box.width>0?Math.max(0,Math.min(1,(e.clientX-box.left)/box.width)):0;
    return {share,ms:Math.round(share*max)};
  };
  const handlers={
    onPointerEnter(e:React.PointerEvent<HTMLElement>){if(e.pointerType!=='touch')setHover(read(e))},
    onPointerMove(e:React.PointerEvent<HTMLElement>){
      if(e.pointerType==='touch'&&downAt.current===null)return;
      setHover(read(e));
      if(downAt.current!==null&&Math.abs(e.clientX-downAt.current)>dragPx)setGlide(false);
    },
    onPointerDown(e:React.PointerEvent<HTMLElement>){downAt.current=e.clientX;setPressed(true);setGlide(true);setHover(read(e))},
    onPointerUp(e:React.PointerEvent<HTMLElement>){
      // A drag may end outside the axis: the input held the pointer, so no leave was told.
      const box=e.currentTarget.getBoundingClientRect(),inside=e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom;
      downAt.current=null;setPressed(false);if(e.pointerType==='touch'||!inside)setHover(null);
    },
    onPointerCancel(){downAt.current=null;setPressed(false);setHover(null)},
    onPointerLeave(){if(downAt.current===null)setHover(null)},
    onKeyDown(){setGlide(false)},
  };
  return {hover:hovered,glide,pressed,handlers};
}

/** The time under the pointer, above the axis. It is drawn only while the pointer is over the axis, and is not read out:
 * the range input says the time. */
export function AxisTip({hover:h}:{hover:AxisHover|null}){
  return h?<span className={look.tip} aria-hidden="true" style={{left:+(h.share*100).toFixed(3)+'%'}}>{h.ms} ms</span>:null;
}
