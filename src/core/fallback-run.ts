import {decide,type FallbackConfig,type FallbackKind,type FallbackLevel,type FallbackStep} from './rate-fallback';

export interface FallbackLogEntry {step:number;kind:FallbackKind;from:number;to:number;atFrame:number}
export interface FallbackHooks {
  /** The pixel ratio in use, and the reflection's long side in device px, or null when no reflection is being drawn. */
  level():{pixelRatio:number;reflectionPx:number|null};
  /** Applies one step, draws a frame with it, and returns that frame's index. */
  apply(step:FallbackStep):number;
}

/** The least an interval can count for once the envelope's work has been taken off it, in ms. */
export const LEAST_INTERVAL_MS=.001;

/** Feeds the pure decision and keeps the ordered log. It holds no clock and
 * no timer: the scene's own animation loop calls `frame` once a callback.
 *
 * A window is the run of intervals since the last whole window, or since the
 * scene last began to animate without a break. Intervals from before a step
 * are never reused. A step is taken only after `ladder.confirmWindows` windows
 * in a row were under the rate; a break (`restart`) or a window that was not
 * under starts that count again, and so does a step.
 *
 * Work that is not the scene's own load (the envelope's slices) is given to
 * `frame` in ms and taken off the interval it fell in, so the callbacks it ran
 * in stay in the window. What is taken off is the work's own time. On a screen
 * with a fixed refresh the work can cost more than that: it can push a
 * callback past a refresh, and then the interval is a whole refresh longer.
 * So a scene within the work's ms of missing a refresh can still look slower
 * here than it is, by up to one refresh an interval. The log is append-only, and its array order is the order of
 * the steps. `atFrame` is the index of the first frame drawn with the step
 * applied. While no reflection is being drawn there is no reflection step to
 * take, and none is logged. */
export function fallbackRun(config:FallbackConfig,hooks:FallbackHooks){
  const log:FallbackLogEntry[]=[];
  let intervals:number[]=[],prior:number|null=null,underRun=0;
  const fresh=()=>{intervals=[];prior=null;},restart=()=>{fresh();underRun=0;};
  return {
    log:log as readonly FallbackLogEntry[],
    /** Forget the window: the scene stopped, was hidden, left the screen or changed size. */
    restart,
    /** `now` is the animation callback's time in ms. `animating` is false whenever this callback is not one of an unbroken run of
     * animated ones. `workMs` is the time, since the callback before this one began, spent on work that is not the scene's load. */
    frame(now:number,animating:boolean,workMs=0){
      if(!animating||!Number.isFinite(now)){restart();return null;}
      if(prior!==null&&now>prior)intervals.push(Math.max(LEAST_INTERVAL_MS,now-prior-(Number.isFinite(workMs)&&workMs>0?workMs:0)));
      prior=now;
      const at=hooks.level(),floor=at.reflectionPx!==null;
      const level:FallbackLevel={pixelRatio:at.pixelRatio,reflectionPx:at.reflectionPx??1};
      const decision=decide(intervals,floor?config:{...config,ladder:{...config.ladder,reflectionPx:[]}},level,log.length,underRun);
      if(!decision.ready)return null;
      // A whole window: the next one starts with the next callback. The count of under windows in a row goes on, or starts again.
      fresh();underRun=decision.under?underRun+1:0;
      if(!decision.next)return null;
      underRun=0;
      const entry={...decision.next,atFrame:hooks.apply(decision.next)};
      log.push(entry);
      return entry;
    }
  };
}
