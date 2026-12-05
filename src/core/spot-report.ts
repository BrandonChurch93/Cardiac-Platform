import {PRESS,PRESS_END,type PressDetail,type PressEndDetail,type PressEndWhy} from './drawn-time';

/** The report of a press on a dwell spot: its beginning and its letting go (lead, 8:39 PM and 9:06 PM MT, 4 December 2026).
 *
 * kit/02B-SITE-AND-MOTION.md line 32: "Each can be touched, and each answers inside `motion.feedbackMs`." kit/02-SUBJECT.md line 71:
 * "Every action below answers inside `motion.feedbackMs`." kit/07-QUALITY-BAR.md line 54: "| First answer to a press | Within
 * `motion.feedbackMs` | Lag that reads as broken |". config/showcase.json `motion.feedbackMs`: 100. The lead reads the 100 ms from
 * the touch, not from the lift, so the scene says when a press begins.
 *
 * The pairing is a rule:
 * - every press that begins has exactly one end;
 * - no end is sent without a press;
 * - never two presses open: a press that begins while one is open ends the open one as cancelled first, whatever pointer it is.
 * An end's time is never earlier than its press's.
 *
 * This module holds no element and listens to nothing: the scene's runtime tells it what the pointer did, and it sends. */
export type PressSend=(name:typeof PRESS|typeof PRESS_END,detail:PressDetail|PressEndDetail)=>void;
/** The kind of pointer, from a pointer event's `pointerType`: a finger, a pen, and a mouse for everything else. */
export const pointerKind=(pointerType:unknown):PressDetail['pointer']=>pointerType==='touch'?'touch':pointerType==='pen'?'pen':'mouse';

export function pressReport(send:PressSend){
  let open:PressDetail|null=null;
  const end=(pointerId:number,why:PressEndWhy,pageMs:number):boolean=>{
    if(!open||open.pointerId!==pointerId)return false;
    const detail:PressEndDetail={...open,pageMs:Number.isFinite(pageMs)?Math.max(open.pageMs,pageMs):open.pageMs,why};
    // Closed before it is sent: whatever hears the end can begin a press, and cannot end this one twice.
    open=null;send(PRESS_END,detail);return true;
  };
  return {
    /** The pointer whose press is open, or null. */
    open:()=>open?open.pointerId:null,
    /** A press began on a spot. */
    begin(press:{pointerId:number;spot:string;pointer:PressDetail['pointer'];pageMs:number}){
      if(open)end(open.pointerId,'cancelled',press.pageMs);
      open={version:1,pointerId:press.pointerId,spot:press.spot,pointer:press.pointer,pageMs:press.pageMs};
      send(PRESS,{...open});
    },
    /** The press of this pointer ended. True when there was one, and its end has been sent. */
    end,
    /** Whatever press is open ends as cancelled: another pointer came down, the pointer or the page was lost, the scene was taken
     * down. True when there was one. */
    cancel:(pageMs:number):boolean=>open!==null&&end(open.pointerId,'cancelled',pageMs)};
}
