// The cause of a change, as the scene is told it. The last thing the visitor did in the page, a pointer press or a key
// going down, goes with the ask entry.tsx sends ('priorbeat:scene'), so that whoever hears the ask can let a change by
// pointer travel and land a change by key at once (motion.rules: by key, nothing moves). The same rule arrive.ts keeps
// for the panels. It is the last act in the page and no more: a press on the browser's own back button is not heard
// here, and the ask then carries the act before it.
export type NavigationCause='pointer'|'key';
type Hears={addEventListener(name:string,heard:()=>void,how:AddEventListenerOptions):void};
/** Watches a page and says what was done in it last; nothing until something is. Heard first and never in a scroll's way. */
export function lastAct(target:Hears):()=>NavigationCause|undefined{
  let last:NavigationCause|undefined;
  target.addEventListener('keydown',()=>{last='key'},{capture:true,passive:true});
  target.addEventListener('pointerdown',()=>{last='pointer'},{capture:true,passive:true});
  return()=>last;
}
/** The ask with its cause. Where there is none (nothing done yet, or the ask is not the visitor's) the field is absent. */
export function withCause<T extends object>(scene:T,cause:NavigationCause|undefined):T&{navigationCause?:NavigationCause}{
  return cause?{...scene,navigationCause:cause}:scene;
}
