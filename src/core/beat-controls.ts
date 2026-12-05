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
 * clamped to the beat, because the scrubber's end is the beat's end. */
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
  return {
    state:():ClockState=>({...state,layersOff:[...state.layersOff]}),
    playing:()=>state.playing,
    /** Scene seconds that pass in `seconds` of real time: none while paused. */
    advance:(seconds:number)=>state.playing?seconds*state.speed:0,
    /** Applies one event's detail. Returns what changed; all false for an event that changed nothing. */
    apply(detail:unknown):ClockChange{
      const change:ClockChange={transport:false,layers:false,time:false};
      if(!detail||typeof detail!=='object')return change;
      const d=detail as Record<string,unknown>;
      if(d.transport==='play'||d.transport==='pause'){
        const playing=d.transport==='play';change.time=true;
        if(playing!==state.playing){state.playing=playing;change.transport=true;}
      }
      if(finite(d.speed)&&d.speed>0&&d.speed<=1){change.time=true;if(d.speed!==state.speed){state.speed=d.speed;change.transport=true;}}
      if(finite(d.positionMs)){change.time=true;change.seekSeconds=Math.min(beatMs,Math.max(0,d.positionMs))/1000;}
      if(typeof d.layer==='string'&&typeof d.enabled==='boolean'&&(LAYERS as readonly string[]).includes(d.layer)){
        const layer=d.layer as Layer,off=state.layersOff.includes(layer);
        if(d.enabled===off){
          state.layersOff=LAYERS.filter(l=>l===layer?!d.enabled:state.layersOff.includes(l));change.layers=true;
        }
      }
      return change;
    }};
}
