/** The time controls of the heart's own clock: play and pause, scrub to a time in the beat, and speed.
 *
 * The controls on the page send one event, `priorbeat:controls`, on the heart's element (src/app/FLOW.md: "`priorbeat:controls`
 * optionally reports layer switches (`{layer,enabled}`), trace transport (`{transport,positionMs,speed}`), scrub (`{positionMs}`) and
 * playback-rate (`{speed}`) choices."). This module turns each event's detail into a change of the clock. It draws nothing itself.
 *
 * - `{transport:'play'|'pause',positionMs,speed}`: the clock runs or stops; it is set to positionMs and to the speed, when given.
 * - `{positionMs}`: the clock is set to that time in the beat, 0 to the beat's length. It does not start or stop the clock.
 * - `{speed}`: scene time passes at that multiple of real time, more than 0 and no more than 1.
 * - `{layer,enabled}`: kept as a fact (which layers are switched off) and nothing else. The scene has no wave, scar or channel to
 *   draw and no switch for fat or vessels, so a layer event changes no pixel. `layersOff` says what was asked.
 *
 * A value that is not a finite number in range is ignored, not clamped into something the visitor did not choose; positionMs alone is
 * clamped to the beat, because the scrubber's end is the beat's end.
 *
 * THE FOLLOWED CLOCK. From the first transport, scrub or speed event the heart's time is worked from real time, never from a sum of
 * per-frame steps: the position the clock was last given, plus the real time since, times the speed. A long frame, a hidden tab or time
 * off screen therefore costs nothing: the next picture is where the beat has got to.
 *
 * Real time here is the time of animation callbacks (`frame(now)`), the same clock the page's own beat line counts on
 * (src/app/beat.ts), so the two agree to rounding and not to within a callback:
 * - after a play or a position, the clock starts at the first animation callback after the event (the beat line's first callback
 *   only sets its mark);
 * - a change of speed with no position counts from the last animation callback before the event (the beat line applies the new speed
 *   to the whole of its next step);
 * - a pause with no position holds the time the clock had reached at the last animation callback.
 * The time is not wrapped at the beat's end: the heart's beat repeats by itself. */
export const LAYERS=['Wave','Scar','Channels','Vessels','Fat'] as const;
export type Layer=typeof LAYERS[number];
export type ClockState={playing:boolean;speed:number;layersOff:Layer[]};
export type ClockChange={
  /** Scene time to jump to, in seconds, when the event set a position. */
  seekSeconds?:number;
  /** True when the clock's running or its speed changed. */
  transport:boolean;
  /** True when a layer switch was recorded. */
  layers:boolean;
  /** True when the event was a transport, scrub or speed choice the clock can read, changed or not: from the first of these the heart
   * follows the control. */
  time:boolean;
};
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);

export function beatControls(beatMs:number,start:{playing:boolean;speed:number}={playing:true,speed:1}){
  const state:ClockState={playing:start.playing,speed:start.speed,layersOff:[]};
  // The followed clock is at `atMs` at animation time `at`. `at` null: it starts at the next animation callback. `seen`: the last callback.
  let following=false,atMs=0,at:number|null=null,seen:number|null=null;
  const ms=(now:number|null)=>state.playing&&at!==null&&now!==null?atMs+(now-at)*state.speed:atMs;
  /** Records a layer switched off or on again. True when the list of layers that are off changed. */
  const switched=(d:Record<string,unknown>):boolean=>{
    if(typeof d.layer!=='string'||typeof d.enabled!=='boolean'||!(LAYERS as readonly string[]).includes(d.layer))return false;
    const layer=d.layer as Layer,enabled=d.enabled;
    if(enabled!==state.layersOff.includes(layer))return false;
    state.layersOff=LAYERS.filter(l=>l===layer?!enabled:state.layersOff.includes(l));return true;
  };
  return {
    state:():ClockState=>({...state,layersOff:[...state.layersOff]}),
    playing:()=>state.playing,
    /** True from the first transport, scrub or speed event. */
    following:()=>following,
    /** Every animation callback, drawn or not, with the callback's own time in ms. */
    frame(now:number){seen=now;if(following&&state.playing&&at===null)at=now;},
    /** The followed clock's time in seconds at animation time `now`; with no argument, at the last animation callback. Not wrapped. */
    seconds:(now?:number)=>ms(now??seen)/1000,
    /** Applies one event's detail. `ownSeconds` is the heart's own time now: the followed clock starts from it when the first event
     * gives no position. Returns what changed; all false for an event that changed nothing. */
    apply(detail:unknown,ownSeconds=0):ClockChange{
      const change:ClockChange={transport:false,layers:false,time:false};
      if(!detail||typeof detail!=='object')return change;
      const d=detail as Record<string,unknown>,reached=ms(seen);
      if(d.transport==='play'||d.transport==='pause'){
        const playing=d.transport==='play';change.time=true;
        if(playing!==state.playing){state.playing=playing;change.transport=true;}
      }
      if(finite(d.speed)&&d.speed>0&&d.speed<=1){change.time=true;if(d.speed!==state.speed){state.speed=d.speed;change.transport=true;}}
      if(finite(d.positionMs)){change.time=true;change.seekSeconds=Math.min(beatMs,Math.max(0,d.positionMs))/1000;}
      if(change.time){
        if(!following){following=true;atMs=ownSeconds*1000;at=null;}
        if(change.seekSeconds!==undefined){atMs=change.seekSeconds*1000;at=null;}
        else if(change.transport&&at!==null){atMs=reached;at=state.playing?seen:null;}
      }
      change.layers=switched(d);
      return change;
    },
    /** Only the layer switch of an event's detail (`{layer,enabled}`): its transport, position and speed are not read, and the clock is
     * left as it is. This is what a held study frame takes of a control. True when a switch was recorded. */
    layer(detail:unknown):boolean{return !!detail&&typeof detail==='object'&&switched(detail as Record<string,unknown>);}};
}
