import React,{useEffect,useRef,useState} from 'react';
import {flushSync} from 'react-dom';
import {config,screenPath,type Case} from './routes';
import {display} from '../copy/record';
import css from '../ui/room.module.css';
import {fixed,hairlineSource,type Marker} from './panelLayout';
import {beatHeld,speeds} from './beat';
import {followDrawn} from '../core/drawn-time';
import {ResetView} from './hairlines/ResetView';
import look from '../ui/beat.module.css';
import {AxisTip,axisVars,useAxisPointer} from './BeatAxis';
import {leadTrace} from './beat-trace';

const w=config.cases.wren;
export const layerNames=['Wave','Scar','Channels','Vessels','Fat'];
function control(detail:Record<string,unknown>){document.getElementById('priorbeat-heart')?.dispatchEvent(new CustomEvent('priorbeat:controls',{bubbles:true,detail}))}
export function LayerIcon({n}:{n:number}) {
  const paths=[
    'M3 19 C10 19 13 24 20 24 S32 12 41 16 M4 17 C12 17 14 21 21 21 S32 10 40 14',
    'M6 22 C9 15 13 14 17 15 S23 11 28 13 S33 20 39 22 M8 25 Q15 18 21 21 T36 25 M12 14 L18 11 L22 13 M26 17 L32 18',
    'M3 25 C10 13 14 10 20 18 S31 30 41 16 M3 22 C10 10 16 8 22 17 S33 26 41 13',
    'M21 31 Q18 18 27 4 M20 24 L12 18 L7 18 M21 18 L31 13 L34 7 M22 14 L15 11 L12 7 M29 14 L36 14 M15 20 L11 12',
    'M6 24 Q4 18 10 16 Q8 10 15 11 Q19 5 24 10 Q30 8 33 14 Q40 16 37 22 Q39 27 31 27 Q23 30 18 26 Q11 29 6 24 Z M10 19 Q14 16 17 19 M20 14 Q24 12 26 16 M24 22 Q27 17 31 20'
  ];
  return <svg className={css.layerIcon} viewBox="0 0 44 36" aria-hidden="true"><path d={paths[n]}/></svg>;
}
export function Layers({layout}:{layout?:Marker}){
  const [values,setValues]=useState(layerNames.map(()=>true));
  return <section className={css.layers} aria-label="Layer switches" {...layout}><div className={css.instrument}><i className={css.light}/> Display study</div><h2>Layers</h2>{layerNames.map((name,i)=><button key={name} type="button" aria-pressed={values[i]} onClick={()=>{const val=values.map((v,j)=>j===i?!v:v);setValues(val);control({layer:name,enabled:val[i]})}}><LayerIcon n={i}/><span>{name}</span><i/></button>)}</section>;
}
export function Findings({patient,layout}:{patient:Case,layout?:Marker}) {
  const channel=w.channels[0];
  const items=[
    ['Pumping strength',display(w.patient.pumpingStrength)],['Scar',display(w.scar.total)],['Dense scar',display(w.scar.denseScar)],['Border zone',display(w.scar.borderZone)],
    ['Channels',display(w.channelCount)],[channel.name,channel.length.value+' × '+channel.width.value+' '+channel.width.unit],
    ['Speed in channel',display(w.speeds.channel1)],['Thinnest wall',display(w.wall.thinnest)],['Recorded rhythm',display(w.patient.badRhythmBeatLength)],['Nearest artery',display(w.safety.nearestArtery)]
  ];
  const sig=w.signoffs.find(s=>s.id==='twin-signed')!;
  return <section className={css.findings} aria-label="Wave findings" {...layout}><div className={css.instrument}>Twin record / Rhythm</div><h2>Findings</h2><dl>{items.map(([a,b])=><div key={a} data-highlight={a===channel.name} data-hairline-source={a===channel.name?hairlineSource(channel):undefined}><dt>{a}</dt><dd>{b}</dd></div>)}</dl><footer><span>{sig.what} · {sig.who}</span><a href={screenPath('SY-1',patient)}>Model limits</a></footer></section>;
}
// A deliberately schematic signal, not a medical trace or a simulated case result.
// One trace for both bottom lines, made from the heart's own beat (beat-trace.ts): the small wave where the upper chambers
// begin to squeeze, the spike where the lower ones do, the slow wave ending where they have let go.
export const schematic=leadTrace;
// One time per drawn event (lead, 8:05 PM MT, 4 December 2026): the scene publishes the time it drew the heart with, in the detail
// of `priorbeat:drawn` (`frame.timeMs`, not wrapped), and this line shows that time as a place in the beat. It keeps no clock of its
// own. The read is src/core/drawn-time.ts, the one any part of the page uses.
export function WaveTransport() {
  const duration=w.patient.beatLength.value;const [position,setPosition]=useState(Number(w.playhead.position.value)),[speed,setSpeed]=useState(Number(w.playhead.speed.value)),[playing,setPlaying]=useState(()=>!beatHeld());
  const time=useRef(position);time.current=position;
  // The line plays from the moment it mounts and tells the scene so, with the event
  // the beat line sends; held under a study frame and in the film (beatHeld). On a
  // first load the scene may not be listening yet: it is told once more, where the
  // line then stands, when the heart is first drawn. The scene starts its clock at
  // the next animation callback after the event, so the line's own mark starts afresh too.
  const live=useRef({playing,speed});live.current={playing,speed};
  const mark=useRef(0);
  useEffect(()=>{
    if(beatHeld())return;
    const tell=()=>{mark.current=0;control({transport:live.current.playing?'play':'pause',positionMs:Math.round(time.current),speed:live.current.speed})};
    tell();
    const host=document.getElementById('priorbeat-heart');
    if(!host||host.dataset.heartReady==='true')return;
    host.addEventListener('priorbeat:drawn',tell,{once:true});return()=>host.removeEventListener('priorbeat:drawn',tell);
  },[]);
  const percent=position/duration*100;
  useEffect(()=>{
    // The number, the marker and the scrubber show the time of the heart's last drawn picture, written to the page inside that
    // drawn event (flushSync), so that no picture of the page holds a number and a heart from two times. Not where the line is held.
    if(beatHeld())return;
    const host=document.getElementById('priorbeat-heart');if(!host)return;
    return followDrawn(host,ms=>flushSync(()=>setPosition(ms)));
  },[]);
  // The pointer over the axis (BeatAxis.tsx): the time under it at once; a press to a place, and the head glides there; a
  // drag, and it follows the hand. It keeps no time: the place shown is still the heart's drawn time, read above.
  const axis=useAxisPointer(duration);
  function setPlay(v:boolean){setPlaying(v);control({transport:v?'play':'pause',positionMs:Math.round(time.current),speed})}
  return <section className={css.waveTransport+' '+look.wave} aria-label="Wave playback study" {...fixed('chrome')} style={axisVars(position/duration,duration)} data-beat-glide={axis.glide&&!playing?'true':undefined} data-beat-over={axis.hover?'true':undefined} data-beat-press={axis.pressed?'true':undefined}><div className={css.rate}><span>{w.patient.restingRate.value}</span> {w.patient.restingRate.unit}<small>Resting rate</small></div>
    <div className={css.signal+' '+look.signal} {...axis.handlers}><div className={css.signalTitle}><span>Lead II <b>/</b> schematic trace</span>{/* The time's words change as it plays; its box does not: the longest time stands under it, unseen, in the same cell. */}<span className={css.readout+' '+look.time} data-follows-time="words"><span aria-hidden="true">{duration} ms</span><span>{Math.round(position)} ms</span></span></div>
    <div className={css.plot+' '+look.plot}><svg viewBox="0 0 1000 56" preserveAspectRatio="none" aria-hidden="true"><path d={schematic}/></svg><svg className={look.lit} viewBox="0 0 1000 56" preserveAspectRatio="none" aria-hidden="true"><path d={schematic}/></svg>{/* The playhead: no words, one size, and a place that follows the time. */}<i data-follows-time="place" style={{left:percent+'%'}}/></div>
    <label className={css.scrub}><span className={css.sr}>Scrub wave time in milliseconds</span><span className={look.rail} aria-hidden="true"/><span className={look.ticks} aria-hidden="true"/><input type="range" min="0" max={duration} value={Math.round(position)} onChange={e=>{const value=Number(e.target.value);setPlaying(false);setPosition(value);control({transport:'pause',positionMs:value,speed})}}/></label><div className={css.edges+' '+look.fade}><span>0</span><span>{duration} ms</span></div><AxisTip hover={axis.hover}/></div>
    <div className={css.transportTools+' '+look.tools}><button onClick={()=>setPlay(!playing)} aria-label={playing?'Pause wave':'Play wave'}>{/* The word follows time: "Pause" while the wave plays, "Play" on a held frame. One element holds it, and that element fills a cell in which both words also stand unseen, so its box and the button's are those of the longer word whichever shows, and the trace beside it does not move when it is pressed. */}<span data-follows-time="words">{playing?'Pause':'Play'}</span><span aria-hidden="true">Pause</span><span aria-hidden="true">Play</span></button><label><span className={css.sr}>Playback speed</span><select value={speed} onChange={e=>{setSpeed(+e.target.value);control({speed:+e.target.value})}}>{speeds.map(n=><option key={n} value={n}>{n}×</option>)}</select></label><ResetView className={css.resetView}/></div>
  </section>;
}
