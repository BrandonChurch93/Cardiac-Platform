import {createContext,createElement,useContext,useEffect,useMemo,useSyncExternalStore,type ReactNode} from 'react';
import {config,type Case} from './routes';
import {control,heartHostId} from './sceneControls';
import {BEAT_LENGTH_MS} from '../core/beat-length';
import {followDrawn} from '../core/drawn-time';
// The bottom line's one time axis: where the beat is, how fast it plays, whether
// it runs. The trace, the scrubber, the play control and the readout in the sheet
// all read this one state, and every change goes to the scene as the same event
// the wave transport sends.
// Whose clock (the lead's order of 5 December 2026, 8:48 AM MT). Where a heart's host
// stands on the page, the line keeps no clock of its own: while it plays, its place is
// the time of the picture last drawn, read from the scene's drawn event. A hand on the
// line (press, scrub, keys) moves it at once and the scene follows the hand. Where no
// heart's host stands, and where the line is held, it runs on its own clock, as before.
// Never both on one page.
export type BeatState={position:number,speed:number,playing:boolean};
export type BeatSetup={duration:number,start:number,speed:number,speeds:number[],rate?:{value:number,unit:string}};
export type Beat=ReturnType<typeof createBeat>;
const w=config.cases.wren;

// The demo case has a recorded beat length, resting rate and playhead: its line
// starts from that playhead, at the playhead's speed. Any other case, and a screen
// with no case, has no rate to show: the trace still runs, one beat at the heart's
// resting rate (heart.beat.restBpm), from its start at full speed.
// One beat is one length at every case and size: the scene's own, BEAT_LENGTH_MS
// (60000 / heart.beat.restBpm, not a whole number). The line wraps on it unrounded;
// what the page shows and what the scrubber steps in are whole milliseconds.
// Playback speeds: the recorded one from config, then half and full speed. The two
// have no config key yet (the lead is collecting keys); they are typed here once,
// and the wave transport at wide and medium (Wave.tsx) imports this list.
export const speeds:number[]=[w.playhead.speed.value,.5,1];
export function beatSetup(patient?:Case):BeatSetup{
  return patient?.data==='wren'
    ?{duration:BEAT_LENGTH_MS,start:w.playhead.position.value,speed:w.playhead.speed.value,speeds,rate:w.patient.restingRate}
    :{duration:BEAT_LENGTH_MS,start:0,speed:1,speeds};
}
// Held: where the scene holds one frame (?studyFrame=N, read as the scene reads it)
// and in the film (capture mode or a fixture, where no room is mounted at all). There
// the line neither runs nor speaks to the scene until the visitor works it.
export function beatHeld(search:string=typeof location==='undefined'?'':location.search):boolean{
  const q=new URLSearchParams(search),frame=q.get('studyFrame');
  return (frame!==null&&Number.isFinite(Number(frame)))||q.get('mode')==='capture'||q.has('fixture');
}
export function createBeat(setup:BeatSetup,held:boolean=beatHeld()){
  // On an ordinary visit the line runs from the moment it mounts, so it reads as
  // running from its first picture; `start` sets it going and tells the scene.
  let state:BeatState={position:setup.start,speed:setup.speed,playing:!held},frame=0,last=0,started=false,unhear=()=>{};
  // True from the mount on a page where a heart's host stands: the pictures' times, no clock here.
  let follows=false;
  const heard=new Set<()=>void>();
  const set=(next:Partial<BeatState>)=>{state={...state,...next};heard.forEach(tell=>tell())};
  const tick=(now:number)=>{
    if(last)set({position:(state.position+(now-last)*state.speed)%setup.duration});
    last=now;frame=requestAnimationFrame(tick);
  };
  const halt=()=>{if(frame)cancelAnimationFrame(frame);frame=0;last=0};
  const stop=()=>{halt();unhear();unhear=()=>{}};
  // Where the line is and whether it runs, as the one transport payload.
  const tell=()=>control({transport:state.playing?'play':'pause',positionMs:Math.round(state.position),speed:state.speed});
  const play=(on:boolean,position?:number,speed?:number)=>{
    halt();set({playing:on,...(position===undefined?{}:{position}),...(speed===undefined?{}:{speed})});
    if(on&&!follows&&typeof requestAnimationFrame==='function')frame=requestAnimationFrame(tick);
    tell();
  };
  // Called once, by the line when it mounts. Held, it does nothing. Otherwise it
  // plays from where it stands and sends the play event. On a first load the scene
  // may not be listening yet: the line says where it is once more when the heart is
  // first drawn, with the same payload.
  const start=()=>{
    if(started||held)return;started=true;
    const host=typeof document==='undefined'?null:document.getElementById(heartHostId);
    // No heart's host on this page: the line's own clock.
    if(!host||typeof host.addEventListener!=='function'){play(true);return}
    follows=true;play(true);
    // Has the scene heard where the line is? A scene that is ready at mount has, just now.
    let told=host.dataset?.heartReady==='true';
    // While the line plays, each picture's time is the line's place. A stopped line stands
    // where the hand or the Pause left it: the scene holds that place, and a picture drawn
    // there (the heart turned, a layer on its way) moves nothing. A picture drawn before the
    // scene heard the line carries the scene's own time from before, and is not taken.
    const unfollow=followDrawn(host,ms=>{if(told&&state.playing)set({position:ms})});
    if(told){unhear=unfollow;return}
    // Heard after the one above, so the first picture is passed over there and answered
    // here. The scene draws its answer at once, at the line's own place.
    const again=()=>{told=true;play(state.playing)};
    host.addEventListener('priorbeat:drawn',again,{once:true});unhear=()=>{unfollow();host.removeEventListener('priorbeat:drawn',again)};
  };
  const setSpeed=(speed:number)=>{set({speed});control({speed})};
  // The wide strip's play, pause, scrub and speed writes use this same
  // transport. Apply the visitor's intent before sending the single message:
  // the scene may draw its answer synchronously inside dispatchEvent.
  const command=(d:{transport?:'play'|'pause';positionMs?:number;speed:number})=>{
    if(d.transport)play(d.transport==='play',d.positionMs,d.speed);else setSpeed(d.speed);
  };
  return {
    setup,held,start,
    read:()=>state,
    listen:(tell:()=>void)=>{heard.add(tell);return()=>{heard.delete(tell)}},
    play,
    // Scrubbing holds the beat where the hand puts it: a whole millisecond, as the
    // scrubber steps, from 0 to the beat's length. One move is one message: the stop
    // and the new place go to the scene together, as the one transport payload, so
    // the scene draws one picture, at the new place.
    seek:(ms:number)=>{halt();set({playing:false,position:Math.round(Math.min(setup.duration,Math.max(0,ms)))});tell()},
    setSpeed,command,
    stop,
  };
}
export const useBeatState=(beat:Beat):BeatState=>useSyncExternalStore(beat.listen,beat.read,beat.read);
// Product owns just the current continuous case visit, outside the per-screen
// key. No case history, persistent storage, independent timer or copied clock.
const VisitBeat=createContext<Beat|null>(null);
export function BeatVisit({patient,restart,children}:{patient?:Case;restart:number;children:ReactNode}){
  const held=beatHeld();
  const beat=useMemo(()=>!patient||held?null:createBeat(beatSetup(patient),false),[patient?.slug,restart,held]);
  useEffect(()=>()=>beat?.stop(),[beat]);
  // A change into or out of a held address is a fresh strip even if the
  // screen code did not change. There is no shared session on a held page.
  return createElement(VisitBeat.Provider,{key:held?'held':'live',value:beat},children);
}
// A visit-owned listener outlives either strip. A standalone or held line
// still owns (and cleans up) its local transport just as on first arrival.
export function useBeat(patient?:Case):Beat{
  const visit=useContext(VisitBeat);
  const beat=useMemo(()=>visit??createBeat(beatSetup(patient)),[visit,patient?.slug]);
  useEffect(()=>()=>{if(!visit)beat.stop()},[beat,visit]);
  return beat;
}
