import {useEffect,useMemo,useSyncExternalStore} from 'react';
import {config,type Case} from './routes';
import {control} from './sceneControls';
// The bottom line's one time axis: where the beat is, how fast it plays, whether
// it runs. The trace, the scrubber, the play control and the readout in the sheet
// all read this one state, and every change goes to the scene as the same event
// the wave transport sends.
export type BeatState={position:number,speed:number,playing:boolean};
export type BeatSetup={duration:number,start:number,speed:number,speeds:number[],rate?:{value:number,unit:string}};
export type Beat=ReturnType<typeof createBeat>;
const w=config.cases.wren,msPerMinute=60000;

// The demo case has a recorded beat length, resting rate and playhead. Any other
// case, and a screen with no case, has no rate to show: the trace still runs, one
// beat at the heart's resting rate (heart.beat.restBpm), from its start.
// Playback speeds: the recorded one from config, then half and full speed. The two
// have no config key yet (the lead is collecting keys); they are typed here once,
// and the wave transport at wide and medium (Wave.tsx) imports this list.
export const speeds:number[]=[w.playhead.speed.value,.5,1];
export function beatSetup(patient?:Case):BeatSetup{
  return patient?.data==='wren'
    ?{duration:w.patient.beatLength.value,start:w.playhead.position.value,speed:w.playhead.speed.value,speeds,rate:w.patient.restingRate}
    :{duration:Math.round(msPerMinute/config.heart.beat.restBpm),start:0,speed:w.playhead.speed.value,speeds};
}
export function createBeat(setup:BeatSetup){
  let state:BeatState={position:setup.start,speed:setup.speed,playing:false},frame=0,last=0;
  const heard=new Set<()=>void>();
  const set=(next:Partial<BeatState>)=>{state={...state,...next};heard.forEach(tell=>tell())};
  const tick=(now:number)=>{
    if(last)set({position:(state.position+(now-last)*state.speed)%setup.duration});
    last=now;frame=requestAnimationFrame(tick);
  };
  const stop=()=>{if(frame)cancelAnimationFrame(frame);frame=0;last=0};
  const play=(on:boolean)=>{
    stop();set({playing:on});
    if(on&&typeof requestAnimationFrame==='function')frame=requestAnimationFrame(tick);
    control({transport:on?'play':'pause',positionMs:Math.round(state.position),speed:state.speed});
  };
  return {
    setup,
    read:()=>state,
    listen:(tell:()=>void)=>{heard.add(tell);return()=>{heard.delete(tell)}},
    play,
    // Scrubbing holds the beat where the hand puts it.
    seek:(ms:number)=>{play(false);const position=Math.min(setup.duration,Math.max(0,ms));set({position});control({positionMs:position})},
    setSpeed:(speed:number)=>{set({speed});control({speed})},
    stop,
  };
}
export const useBeatState=(beat:Beat):BeatState=>useSyncExternalStore(beat.listen,beat.read,beat.read);
// The one beat of a screen, for whichever bottom line the size mounts: made once per
// case, stopped when the screen leaves. It sends nothing until it is played, sought
// or given a speed.
export function useBeat(patient?:Case):Beat{
  const beat=useMemo(()=>createBeat(beatSetup(patient)),[patient?.slug]);
  useEffect(()=>()=>beat.stop(),[beat]);
  return beat;
}
