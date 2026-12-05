import config from '../../config/showcase.json';
import {BEAT_LENGTH_MS} from './beat-length';

/** One time per drawn event (lead, 8:05 PM and 8:28 PM MT, 4 December 2026).
 *
 * The scene says what it drew in `priorbeat:drawn` on the heart's element (`#priorbeat-heart`; the event bubbles), once for each
 * picture and inside the call that drew it. Its detail (`DrawnDetail`, scene-readout.ts) carries two times, each read once for that
 * picture, so every reader of one event has the same two:
 * - `frame.timeMs`, the wave's time: the time the heart and the wave were drawn with. Not wrapped at the beat's end.
 * - `pictureMs`, the picture's own time on the page's clock. It goes on while the wave is held.
 * Anything on the page that shows a time, or moves, reads these here and keeps no clock of its own: a number and a heart in one
 * picture are then from one time. A part of the page that needs a picture it has not been sent (it has just been mounted on a held
 * page, a press has to be answered, its own motion is running) asks for one with `askForPicture`. */

/** The event a layer sends on the heart's element to ask for one more picture. No detail. */
export const PICTURE_REQUEST='priorbeat:picture';
export const DRAWN='priorbeat:drawn';
/** A press on a dwell spot over the heart, reported by the scene on the heart's element (both events bubble). `PRESS` is sent inside
 * the browser's pointerdown, before it returns, so a layer can answer the down inside `motion.feedbackMs`; `PRESS_END` when the press
 * is let go, before what follows from it (the browser's click, the first picture of a turn). Every press has exactly one end, and
 * no pointer has two presses open. The scene draws nothing for either: a layer that needs a picture asks for one. */
export const PRESS='priorbeat:press';
export const PRESS_END='priorbeat:press-end';
/** `pointerId` pairs an end with its press. `spot` is the value of the spot's `data-hairline-spot`. `pageMs` is the time of the
 * pointer event on the page's clock, the clock of `pictureMs`: the down's in a press, the end's in an end. */
export interface PressDetail {version:1;pointerId:number;spot:string;pointer:'mouse'|'pen'|'touch';pageMs:number}
/** How a press ended. `lifted`: let go on the spot (the browser's click follows). `turned`: the pointer went past the slop and has
 * the heart from this instant. `left`: let go off the spot. `cancelled`: the browser took the gesture away, another pointer came
 * down, the pointer or the page was lost, or the scene was taken down. */
export type PressEndWhy='lifted'|'turned'|'left'|'cancelled';
export interface PressEndDetail extends PressDetail {why:PressEndWhy}
/** Pictures a layer asks for come no more often than this many a second: the rate of a moving page (`perf.targetFps`, 60), so a
 * layer whose motion is running gets a picture each sixtieth of a second and no more on a faster screen. PROVISIONAL (lead, 8:39 PM MT,
 * 4 December 2026): accepted until the look sample; change it here and nowhere else. */
export const REQUESTED_PICTURES_PER_SECOND=config.perf.targetFps;
/** The least time between two pictures drawn for a request, in ms on the page's clock. PROVISIONAL, as the rate above. */
export const REQUESTED_PICTURE_MS=1000/REQUESTED_PICTURES_PER_SECOND;
type Heard=Pick<EventTarget,'addEventListener'|'removeEventListener'>;

/** Asks the scene for one more picture: the next animation callback at which one is due draws it and sends `priorbeat:drawn`. Many
 * requests before that picture give one picture. A layer whose motion is running asks again from each drawn event until it ends.
 * A page that is drawing anyway draws nothing more for it, and a study frame (?studyFrame=N) is not drawn again. */
export function askForPicture(host:Pick<EventTarget,'dispatchEvent'>):void{
  if(typeof CustomEvent==='function')host.dispatchEvent(new CustomEvent(PICTURE_REQUEST));
}
/** The wave's time of the picture a `priorbeat:drawn` event reports, as a place in the beat, in ms; null when it carries no time. */
export function drawnBeatMs(detail:unknown):number|null{
  const ms=(detail as {frame?:{timeMs?:unknown}}|null|undefined)?.frame?.timeMs;
  if(typeof ms!=='number'||!Number.isFinite(ms))return null;
  const place=ms%BEAT_LENGTH_MS;return place<0?place+BEAT_LENGTH_MS:place;
}
/** The picture's own time on the page's clock, in ms, from a `priorbeat:drawn` event; null when it carries none. */
export function drawnPictureMs(detail:unknown):number|null{
  const ms=(detail as {pictureMs?:unknown}|null|undefined)?.pictureMs;
  return typeof ms==='number'&&Number.isFinite(ms)?ms:null;
}
/** Hands `show` the wave's place in the beat inside each drawn event, before the event returns. Returns the way to stop. */
export function followDrawn(host:Heard,show:(beatMs:number,pictureMs:number|null)=>void):()=>void{
  const heard=(event:Event)=>{const detail=(event as CustomEvent<unknown>).detail,ms=drawnBeatMs(detail);if(ms!==null)show(ms,drawnPictureMs(detail));};
  host.addEventListener(DRAWN,heard);return()=>host.removeEventListener(DRAWN,heard);
}
