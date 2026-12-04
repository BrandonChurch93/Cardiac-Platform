import {decide,type FallbackConfig,type FallbackKind,type FallbackLevel,type FallbackStep} from './rate-fallback';

export interface FallbackLogEntry {step:number;kind:FallbackKind;from:number;to:number;atFrame:number}
export interface FallbackHooks {
  /** The pixel ratio in use, and the reflection's long side in device px, or null when no reflection is being drawn. */
  level():{pixelRatio:number;reflectionPx:number|null};
  /** Applies one step, draws a frame with it, and returns that frame's index. */
  apply(step:FallbackStep):number;
}

/** Feeds the pure decision and keeps the ordered log. It holds no clock and
 * no timer: the scene's own animation loop calls `frame` once a callback.
 *
 * A window is the run of intervals since the last step, or since the scene
 * last began to animate without a break. Intervals from before a step are
 * never reused. The log is append-only, and its array order is the order of
 * the steps. `atFrame` is the index of the first frame drawn with the step
 * applied. While no reflection is being drawn there is no reflection step to
 * take, and none is logged. */
export function fallbackRun(config:FallbackConfig,hooks:FallbackHooks){
  const log:FallbackLogEntry[]=[];
  let intervals:number[]=[],prior:number|null=null;
  const restart=()=>{intervals=[];prior=null;};
  return {
    log:log as readonly FallbackLogEntry[],
    /** Forget the window: the scene stopped, was hidden, left the screen or changed size. */
    restart,
    /** `now` is the animation callback's time in ms. `animating` is false whenever this callback is not one of an unbroken run of animated ones. */
    frame(now:number,animating:boolean){
      if(!animating||!Number.isFinite(now)){restart();return null;}
      if(prior!==null&&now>prior)intervals.push(now-prior);
      prior=now;
      const at=hooks.level(),floor=at.reflectionPx!==null;
      const level:FallbackLevel={pixelRatio:at.pixelRatio,reflectionPx:at.reflectionPx??1};
      const decision=decide(intervals,floor?config:{...config,ladder:{...config.ladder,reflectionPx:[]}},level,log.length);
      if(!decision.ready)return null;
      restart();
      if(!decision.next)return null;
      const entry={...decision.next,atFrame:hooks.apply(decision.next)};
      log.push(entry);
      return entry;
    }
  };
}
