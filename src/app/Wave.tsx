import React,{useEffect,useRef,useState} from 'react';
import {flushSync} from 'react-dom';
import {config,screenPath,type Case} from './routes';
import {display} from '../copy/record';
import css from '../ui/room.module.css';
import {fixed,hairlineSource,type Marker} from './panelLayout';
import {beatHeld,speeds} from './beat';
import {followDrawn} from '../core/drawn-time';
import {ResetView} from './hairlines/ResetView';

const w=config.cases.wren;
export const layerNames=['Wave','Scar','Channels','Vessels','Fat'];
function control(detail:Record<string,unknown>){document.getElementById('priorbeat-heart')?.dispatchEvent(new CustomEvent('priorbeat:controls',{bubbles:true,detail}))}
export {LayerIcon,Layers} from './LayerPanel';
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
export const schematic='M0 33 C32 32 41 36 66 33 S107 33 132 32 C148 31 150 24 160 26 S172 36 182 32 L202 32 210 37 217 25 223 42 233 4 240 51 245 37 255 33 C283 34 301 36 320 32 S348 19 365 23 S389 33 411 33 S462 35 493 32 S550 34 585 32 S637 33 669 33 S731 32 766 33 S880 33 1000 32';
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
  function setPlay(v:boolean){setPlaying(v);control({transport:v?'play':'pause',positionMs:Math.round(time.current),speed})}
  return <section className={css.waveTransport} aria-label="Wave playback study" {...fixed('chrome')}><div className={css.rate}><span>{w.patient.restingRate.value}</span> {w.patient.restingRate.unit}<small>Resting rate</small></div>
    <div className={css.signal}><div className={css.signalTitle}><span>Lead II <b>/</b> schematic trace</span>{/* The time's words change as it plays; its box does not: the longest time stands under it, unseen, in the same cell. */}<span className={css.readout} data-follows-time="words"><span aria-hidden="true">{duration} ms</span><span>{Math.round(position)} ms</span></span></div>
    <div className={css.plot}><svg viewBox="0 0 1000 56" preserveAspectRatio="none" aria-hidden="true"><path d={schematic}/></svg>{/* The playhead: no words, one size, and a place that follows the time. */}<i data-follows-time="place" style={{left:percent+'%'}}/></div>
    <label className={css.scrub}><span className={css.sr}>Scrub wave time in milliseconds</span><input type="range" min="0" max={duration} value={Math.round(position)} onChange={e=>{const value=Number(e.target.value);setPlaying(false);setPosition(value);control({transport:'pause',positionMs:value,speed})}}/></label><div className={css.edges}><span>0</span><span>{duration} ms</span></div></div>
    <div className={css.transportTools}><button onClick={()=>setPlay(!playing)} aria-label={playing?'Pause wave':'Play wave'}>{/* The word follows time: "Pause" while the wave plays, "Play" on a held frame. One element holds it, and that element fills a cell in which both words also stand unseen, so its box and the button's are those of the longer word whichever shows, and the trace beside it does not move when it is pressed. */}<span data-follows-time="words">{playing?'Pause':'Play'}</span><span aria-hidden="true">Pause</span><span aria-hidden="true">Play</span></button><label><span className={css.sr}>Playback speed</span><select value={speed} onChange={e=>{setSpeed(+e.target.value);control({speed:+e.target.value})}}>{speeds.map(n=><option key={n} value={n}>{n}×</option>)}</select></label><ResetView className={css.resetView}/></div>
  </section>;
}
