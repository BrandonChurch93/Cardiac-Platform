/** A press that starts on a dwell spot over the heart: a press, or a turn of the heart.
 *
 * The spots are buttons drawn over the canvas by the label layer (`[data-hairline-layer] [data-hairline-spot]`), so a press on one never
 * reaches the canvas. kit/02-SUBJECT.md line 73: "Turn the heart by dragging it, throw it, let it coast." A hand that happens to start
 * on a spot is still dragging the heart. The kit gives no distance that separates a press from a drag; these are the lead's to change:
 *
 * - PRESS_SLOP_PX: with a mouse or a pen, a pointer that has moved this many CSS px or more from the press point is dragging.
 * - PRESS_SLOP_TOUCH_PX: the same for a finger.
 * - Under that distance it stays a press, nothing turns, and the spot's own click goes through untouched.
 * - The turn counts from the point where the distance was crossed, so the heart does not jump by the slop.
 * - CLICK_AFTER_TURN_MS: the click the browser sends when a turn is let go is the turn's, not a choice of the spot. One pointer click
 *   inside this time of the release is to be cancelled by the caller (`swallows`). A click from the keyboard is never cancelled.
 *
 * This module holds no element and listens to nothing: the scene's runtime feeds it pointer events. */
export const PRESS_SLOP_PX=6,PRESS_SLOP_TOUCH_PX=10,CLICK_AFTER_TURN_MS=500;
export const SPOT_SELECTOR='[data-hairline-layer] [data-hairline-spot]';

export interface PressPoint {pointerId:number;clientX:number;clientY:number;pointerType?:string;timeStamp?:number}
export interface PressHooks {
  /** The heart's turn now, in radians. */
  azimuth():number;
  /** Turn the heart to this angle and draw it. */
  turnTo(azimuth:number):void;
}

export function spotPress(hooks:PressHooks,radiansPerPx:number){
  let press:{id:number;x:number;y:number;slop:number;from:number|null;base:number}|null=null,swallowUntil=-Infinity;
  const mine=(e:PressPoint)=>press!==null&&e.pointerId===press.id;
  return {
    /** A press began on a spot. */
    down(e:PressPoint){
      press={id:e.pointerId,x:e.clientX,y:e.clientY,slop:e.pointerType==='touch'?PRESS_SLOP_TOUCH_PX:PRESS_SLOP_PX,from:null,base:0};swallowUntil=-Infinity;
    },
    /** The pointer moved. 'began' on the move that made the press a turn, 'turned' on each move after it, null otherwise. */
    move(e:PressPoint):'began'|'turned'|null{
      if(!mine(e)||!press)return null;
      if(press.from===null){
        if(Math.hypot(e.clientX-press.x,e.clientY-press.y)<press.slop)return null;
        press.from=e.clientX;press.base=hooks.azimuth();return 'began';
      }
      hooks.turnTo(press.base+(e.clientX-press.from)*radiansPerPx);return 'turned';
    },
    /** The pointer was let go, or the browser took the gesture away. True when the press had become a turn. */
    up(e:PressPoint,cancelled=false):boolean{
      if(!mine(e)||!press)return false;
      const turned=press.from!==null;press=null;
      if(turned&&!cancelled)swallowUntil=(e.timeStamp??0)+CLICK_AFTER_TURN_MS;
      return turned;
    },
    /** True while a press that began on a spot is turning the heart. */
    turning:()=>press!==null&&press.from!==null,
    /** True, once, for the pointer click that follows a turn: the caller cancels that click so the spot is not chosen. */
    swallows(click:{timeStamp:number;detail:number}):boolean{
      const yes=click.detail>0&&click.timeStamp<=swallowUntil;
      if(yes)swallowUntil=-Infinity;
      return yes;
    }};
}
