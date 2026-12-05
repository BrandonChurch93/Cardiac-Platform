/** A press that starts on a dwell spot over the heart: a press, or a turn of the heart.
 *
 * The spots are buttons drawn over the canvas by the label layer (`[data-hairline-layer] [data-hairline-spot]`), so a press on one never
 * reaches the canvas. kit/02-SUBJECT.md line 73: "Turn the heart by dragging it, throw it, let it coast." A hand that happens to start
 * on a spot is still dragging the heart. The kit gives no distance that separates a press from a drag; these are the lead's to change:
 *
 * - PRESS_SLOP_PX: with a mouse or a pen, a pointer that has moved this many CSS px or more ACROSS from the press point is dragging.
 * - PRESS_SLOP_TOUCH_PX: the same for a finger.
 * - The distance is read across only (lead, 10:00 PM MT, 4 December 2026: "'turned' must be true"): only movement across turns the
 *   heart (visitor-runtime.ts), so a slide up or down, however long, is not a turn. It stays a press: if the browser takes it to
 *   scroll the page the press ends as cancelled; if it is let go it ends as lifted or left.
 * - Under that distance it stays a press, nothing turns, and the spot's own click goes through untouched.
 * - The turn counts from the point where the distance was crossed, so the heart does not jump by the slop, and the same move turns
 *   the heart by what lies past it: a flick the page hears as one long move turns the heart and can throw it.
 * - CLICK_AFTER_TURN_MS: the click the browser sends when a turn is let go is the turn's, not a choice of the spot. One pointer click
 *   inside this time of the release is to be cancelled by the caller (`swallows`). A click from the keyboard is never cancelled.
 * - That click comes with no press before it. Any new press, anywhere on the page, ends the wait (`pressed`): a finger's turn sends
 *   no click of its own, and the tap that follows it on another control is that control's.
 *
 * This module holds no element and listens to nothing: the scene's runtime feeds it pointer events. */
export const PRESS_SLOP_PX=6,PRESS_SLOP_TOUCH_PX=10,CLICK_AFTER_TURN_MS=500;
export const SPOT_SELECTOR='[data-hairline-layer] [data-hairline-spot]';

export interface PressPoint {pointerId:number;clientX:number;clientY:number;pointerType?:string;timeStamp?:number}
export interface PressHooks {
  /** The heart's turn now, in radians. */
  azimuth():number;
  /** The press has become a turn. Called once, before the first `turnTo`, with the time of the last event before the distance was
   * crossed: the heart was still where it is at that time. */
  begin?(sinceMs:number):void;
  /** Turn the heart to this angle and draw it. */
  turnTo(azimuth:number):void;
}

/** `hold`: the hand takes hold of the heart at `from`, the point where the distance was crossed, at the press's own height. It gives
 * the heart's turn, in radians of `azimuth`, for a hand now at `clientX`: nought at `from`. Asked once, as the press becomes a turn,
 * and kept for that turn (heart-drag.ts, `takeHold`). */
export function spotPress(hooks:PressHooks,hold:(from:PressPoint)=>(clientX:number)=>number){
  let press:{id:number;x:number;at:PressPoint;slop:number;from:number|null;base:number;perPx:number;t:number}|null=null,swallowUntil=-Infinity;
  // The hold of the turn in hand: taken as a press becomes a turn, and read by that turn alone. (The press's `perPx` is read by
  // nothing now. It is left, so that no line a press runs through is changed while the cause of a slow press is still being read:
  // lead, 2:38 PM MT, 5 December 2026.)
  let turned:(clientX:number)=>number=()=>0;
  const mine=(e:PressPoint)=>press!==null&&e.pointerId===press.id;
  return {
    /** A press began on a spot. */
    down(e:PressPoint){
      press={id:e.pointerId,x:e.clientX,at:{pointerId:e.pointerId,clientX:e.clientX,clientY:e.clientY,pointerType:e.pointerType},slop:e.pointerType==='touch'?PRESS_SLOP_TOUCH_PX:PRESS_SLOP_PX,from:null,base:0,perPx:0,t:e.timeStamp??0};swallowUntil=-Infinity;
    },
    /** A press began somewhere on the page, on a spot or not: the click of an earlier turn is no longer waited for. */
    pressed(){swallowUntil=-Infinity;},
    /** The pointer moved. 'began' on the move that made the press a turn, 'turned' on each move after it, null otherwise. Both turn the heart. */
    move(e:PressPoint):'began'|'turned'|null{
      if(!mine(e)||!press)return null;
      if(press.from===null){
        const dx=e.clientX-press.x;
        if(Math.abs(dx)<press.slop){press.t=e.timeStamp??press.t;return null;}
        // Where the pointer left the slop, across: the turn counts from there.
        press.from=press.x+Math.sign(dx)*press.slop;press.base=hooks.azimuth();turned=hold({...press.at,clientX:press.from});hooks.begin?.(press.t);
        hooks.turnTo(press.base+turned(e.clientX));return 'began';
      }
      hooks.turnTo(press.base+turned(e.clientX));return 'turned';
    },
    /** The pointer was let go, or the browser took the gesture away. True when the press had become a turn. */
    up(e:PressPoint,cancelled=false):boolean{
      if(!mine(e)||!press)return false;
      const turned=press.from!==null;press=null;
      if(turned&&!cancelled)swallowUntil=(e.timeStamp??0)+CLICK_AFTER_TURN_MS;
      return turned;
    },
    /** A press that has not become a turn is given up (another pointer came down, the pointer or the page was lost): nothing turns
     * for it, and no click is waited for. A turn already begun goes on. True when a press was given up. */
    drop():boolean{
      if(!press||press.from!==null)return false;
      press=null;return true;
    },
    /** The heart is taken from this press (a second finger came down, and the two zoom): the press is over, turned or not. Nothing
     * turns for it again, its lift throws nothing, and no click is waited for. */
    stop(){press=null;},
    /** True while a press that began on a spot is turning the heart. */
    turning:()=>press!==null&&press.from!==null,
    /** True, once, for the pointer click that follows a turn: the caller cancels that click so the spot is not chosen. */
    swallows(click:{timeStamp:number;detail:number}):boolean{
      const yes=click.detail>0&&click.timeStamp<=swallowUntil;
      if(yes)swallowUntil=-Infinity;
      return yes;
    }};
}
