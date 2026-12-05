/** One place that answers "is motion reduced?" for the whole product.
 *
 * kit/02-SUBJECT.md, "Reduced motion": "with the system setting on, or the switch on the settings screen, travel becomes
 * a fade of `motion.reduced.fadeMs`, the camera does not fly, scroll no longer drives the camera on the site, and nothing
 * turns by itself. The heart still beats and the wave still runs, because they are the content."
 *
 * So the answer is yes when either is on:
 * - the system setting, `(prefers-reduced-motion: reduce)`;
 * - the product's own switch, which is the attribute `data-reduced-motion` on the html element. Present means on; its
 *   value is not read. The switch sets it with `setReducedMotionSwitch`, which also sends the one event below.
 *
 * The event: `priorbeat:reduced-motion` on `document`, detail `{reduced}`, sent only when the answer changes. `watch`
 * hears it and the system setting's own change, so a reader needs nothing else.
 *
 * Nothing here stores the choice; where the switch keeps it is the switch's business. CSS reads the same two things:
 * `@media (prefers-reduced-motion: reduce)` and `html[data-reduced-motion]`. */
export const REDUCED_MOTION_ATTRIBUTE='data-reduced-motion';
export const REDUCED_MOTION_EVENT='priorbeat:reduced-motion';
const QUERY='(prefers-reduced-motion: reduce)';

const system=()=>typeof matchMedia==='function'&&matchMedia(QUERY).matches===true;
const root=()=>typeof document==='undefined'?undefined:document.documentElement as HTMLElement|undefined;
/** The product's own switch alone. */
export const reducedMotionSwitch=():boolean=>root()?.hasAttribute?.(REDUCED_MOTION_ATTRIBUTE)===true;
/** True when motion is reduced: the system setting or the product's switch. Read it when it is needed; do not keep it. */
export const reducedMotion=():boolean=>system()||reducedMotionSwitch();

/** For the switch on the settings screen. Sets or clears the attribute, and sends the event if the answer changed (it
 * does not change when the system setting is already on). */
export function setReducedMotionSwitch(on:boolean):void{
  const html=root();if(!html)return;
  const before=reducedMotion();
  if(on)html.setAttribute(REDUCED_MOTION_ATTRIBUTE,'');else html.removeAttribute(REDUCED_MOTION_ATTRIBUTE);
  const reduced=reducedMotion();
  if(reduced!==before&&typeof CustomEvent==='function')document.dispatchEvent(new CustomEvent(REDUCED_MOTION_EVENT,{detail:{reduced}}));
}

/** Calls `changed` whenever the answer changes, from the switch or from the system setting; never with the same answer
 * twice running, and not at the start. Returns the way to stop. */
export function watchReducedMotion(changed:(reduced:boolean)=>void):()=>void{
  let last=reducedMotion();
  const check=()=>{const now=reducedMotion();if(now!==last){last=now;changed(now);}};
  const media=typeof matchMedia==='function'?matchMedia(QUERY):undefined;
  media?.addEventListener?.('change',check);
  if(typeof document!=='undefined')document.addEventListener?.(REDUCED_MOTION_EVENT,check);
  return ()=>{media?.removeEventListener?.('change',check);if(typeof document!=='undefined')document.removeEventListener?.(REDUCED_MOTION_EVENT,check);};
}
