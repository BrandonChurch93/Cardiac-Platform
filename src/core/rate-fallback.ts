/** The frame-rate fallback's decision, with no scene, clock, DOM or renderer.
 *
 * config/showcase.json, limit `performance`: "When the frame rate drops, lower
 * the pixel ratio first, then the size of the floor's reflection. Never give
 * up the sharpness of text." kit/02-SUBJECT.md, Performance: "auto-probe
 * `perf.probeFrames` frames, step down below `perf.minFps`".
 *
 * Measured animation-frame intervals and the config go in; the next step, or
 * none, comes out. The scene applies that step and appends it to its ordered
 * log. Steps only go down and never repeat. Text is not an input and no step
 * names it: interface text is laid out by the browser at the device's own
 * pixel ratio and is outside this ladder. */

export type FallbackKind='pixel-ratio'|'reflection-size';
export interface FallbackLadder {
  /** Pixel ratios to try, highest first. Values at or above the ratio in use are skipped. */
  pixelRatios:readonly number[];
  /** Long side of the floor reflection in device px, largest first. Values at or above the size in use are skipped. */
  reflectionPx:readonly number[];
  /** Fewest intervals a window ended by time may hold. */
  minIntervals:number;
  /** Slack on the frame interval in ms. A screen that refreshes at exactly the
   * minimum rate reports intervals that sit a hair either side of it; without
   * slack half of such windows would read as under. The scene's own draw loop
   * already allows the same 1 ms (visitor-runtime.ts, `1000/fps-1`). */
  toleranceMs:number;
  /** How many windows in a row must be under the rate before a step is taken. One slow window (a page still loading, a tab
   * just shown) is not yet a slow machine. */
  confirmWindows:number;
}
export interface FallbackConfig {minFps:number;probeFrames:number;ladder:FallbackLadder}
export interface FallbackLevel {pixelRatio:number;reflectionPx:number}
export interface FallbackStep {step:number;kind:FallbackKind;from:number;to:number}
export interface FallbackDecision {
  /** True when the intervals make a whole window. A decision is final only then. */
  ready:boolean;
  /** Mean rate of the window in frames a second; null while there is nothing to measure. */
  fps:number|null;
  under:boolean;
  /** The step to take now. Null when the window is not under the rate, when no step is left, and when the window is under
   * but fewer than `confirmWindows` windows in a row have been. */
  next:FallbackStep|null;
  /** True when the rate is under the minimum and no step is left. */
  exhausted:boolean;
}

/** Used for any value `perf.fallback` does not give. Proposed to the lead with these values. */
export const proposedLadder:FallbackLadder={pixelRatios:[1,.75,.5],reflectionPx:[256,192,128],minIntervals:5,toleranceMs:1,confirmWindows:2};

const positive=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n)&&n>0;
function descending(values:readonly number[],below:number){
  return [...new Set(values.filter(positive))].sort((a,b)=>b-a).filter(v=>v<below);
}
function check(config:FallbackConfig){
  if(!positive(config.minFps)||!positive(config.probeFrames)||!Number.isInteger(config.probeFrames))throw RangeError('Invalid fallback rate settings');
  if(!positive(config.ladder.minIntervals)||!Number.isInteger(config.ladder.minIntervals))throw RangeError('Invalid fallback window');
  if(!Number.isFinite(config.ladder.toleranceMs)||config.ladder.toleranceMs<0)throw RangeError('Invalid fallback tolerance');
  if(!positive(config.ladder.confirmWindows)||!Number.isInteger(config.ladder.confirmWindows))throw RangeError('Invalid fallback confirmation');
}

/** Every step that can still be taken from `level`, in the order it is taken:
 * all pixel ratios, then all reflection sizes. `taken` numbers them after the
 * steps already logged. */
export function remainingSteps(config:FallbackConfig,level:FallbackLevel,taken=0):FallbackStep[]{
  check(config);
  if(!positive(level.pixelRatio)||!positive(level.reflectionPx)||!Number.isInteger(taken)||taken<0)throw RangeError('Invalid fallback level');
  const out:FallbackStep[]=[];let from=level.pixelRatio;
  for(const to of descending(config.ladder.pixelRatios,level.pixelRatio)){out.push({step:taken+out.length+1,kind:'pixel-ratio',from,to});from=to;}
  from=level.reflectionPx;
  for(const to of descending(config.ladder.reflectionPx,level.reflectionPx)){out.push({step:taken+out.length+1,kind:'reflection-size',from,to});from=to;}
  return out;
}

/** The window's length in ms when it is ended by time: what `probeFrames`
 * frames take at exactly the minimum rate. */
export const windowMs=(config:FallbackConfig)=>config.probeFrames/config.minFps*1000;

/** The window's mean interval in ms: its length in time over its count of
 * intervals, which is what "frames a second" means. One long stall inside a
 * window therefore counts in full; the scene guards against the common ones
 * by starting a new window whenever it is hidden, off screen, resized or
 * still. Intervals that are not positive finite numbers are ignored. */
export function meanMs(intervalsMs:readonly number[]):number|null{
  const ok=intervalsMs.filter(positive);
  return ok.length?ok.reduce((a,b)=>a+b,0)/ok.length:null;
}
export function meanFps(intervalsMs:readonly number[]):number|null{
  const mean=meanMs(intervalsMs);
  return mean===null?null:1000/mean;
}
/** The rate, in frames a second, under which a step is taken: the minimum
 * rate less the timer slack on its interval. With `toleranceMs` 0 it is
 * `minFps` itself. */
export const stepBelowFps=(config:FallbackConfig)=>config.ladder.toleranceMs?1000/(1000/config.minFps+config.ladder.toleranceMs):config.minFps;

/** One decision. Call it with the intervals gathered since the last whole
 * window (or since the scene last started to animate). While `ready` is false
 * the caller keeps gathering. When `ready` is true the caller starts a new
 * window, and applies `next` if there is one. `underBefore` is how many whole
 * windows just before this one, with no break and no step between, were under
 * the rate: a step is taken by the window that makes `confirmWindows` in a row. */
export function decide(intervalsMs:readonly number[],config:FallbackConfig,level:FallbackLevel,taken=0,underBefore=0):FallbackDecision{
  check(config);
  const ok=intervalsMs.filter(positive),total=ok.reduce((a,b)=>a+b,0);
  const ready=ok.length>=config.probeFrames||(ok.length>=config.ladder.minIntervals&&total>=windowMs(config));
  const mean=ok.length?total/ok.length:null,fps=mean===null?null:1000/mean;
  if(!ready||mean===null)return {ready:false,fps,under:false,next:null,exhausted:false};
  // Under the minimum rate means a longer mean interval than the minimum rate's, by more than the slack.
  const under=mean>1000/config.minFps+config.ladder.toleranceMs;
  const left=under?remainingSteps(config,level,taken)[0]??null:null;
  return {ready,fps,under,next:underBefore+1>=config.ladder.confirmWindows?left:null,exhausted:under&&!left};
}

/** The level after a step. */
export function applyStep(level:FallbackLevel,step:FallbackStep):FallbackLevel{
  return step.kind==='pixel-ratio'?{...level,pixelRatio:step.to}:{...level,reflectionPx:step.to};
}

/** The ladder from the config's `perf.fallback`, value by value, with the proposed value where the config has none. */
export function ladderFrom(perf:unknown):FallbackLadder{
  const given=(perf as {fallback?:Partial<Record<keyof FallbackLadder,unknown>>}|null|undefined)?.fallback;
  const list=(value:unknown,fallback:readonly number[])=>Array.isArray(value)&&value.every(positive)?value as number[]:fallback;
  return {pixelRatios:list(given?.pixelRatios,proposedLadder.pixelRatios),reflectionPx:list(given?.reflectionPx,proposedLadder.reflectionPx),
    minIntervals:positive(given?.minIntervals)&&Number.isInteger(given.minIntervals)?given.minIntervals:proposedLadder.minIntervals,
    toleranceMs:typeof given?.toleranceMs==='number'&&Number.isFinite(given.toleranceMs)&&given.toleranceMs>=0?given.toleranceMs:proposedLadder.toleranceMs,
    confirmWindows:positive(given?.confirmWindows)&&Number.isInteger(given.confirmWindows)?given.confirmWindows:proposedLadder.confirmWindows};
}
