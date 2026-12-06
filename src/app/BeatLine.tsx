import React,{useEffect} from 'react';
import css from '../ui/phone.module.css';
import look from '../ui/beat.module.css';
import {AxisTip,axisVars,beatMotion,useAxisPointer} from './BeatAxis';
import {fixed} from './panelLayout';
import {useBeatState,type Beat} from './beat';
import {ResetView} from './hairlines/ResetView';
import {useRateWords} from './hairlines/beat-scale';
// The bottom line in one row: the heartbeat trace and the time scrubber on one
// time axis, with play, pause and speed, and the resting rate where the record
// has one. The scrubber is a native range input laid over the trace, so the hand,
// the keyboard and a screen reader all work the same axis. It takes no size from
// the band it is in: it fills the row it is given.
// The scale (the trace and the scrubber) keeps a least width (config layout.phone.beatScaleMinPx). Where the row cannot
// hold that and the rate's words, the words are not drawn and the scale takes their room: the row measures itself
// (hairlines/beat-scale.ts), before its first picture and again when its width changes. Not drawn, the words stay in
// the row for a screen reader, under the sheet's rule for such words.
const figure=(n:number)=>String(Math.round(n));
// From the medium breakpoint the line is itself the bottom band and carries the
// band's mark. Where it stands in a band that holds more than the line (the phone
// room's, with the layer row above it), that band carries the one mark and the
// line, told `inBand`, carries none.
export function BeatLine({beat,trace,inBand=false}:{beat:Beat,trace:string,inBand?:boolean}){
  const {position,speed,playing}=useBeatState(beat),{duration,rate,speeds}=beat.setup;
  const share=position/duration,words=useRateWords(rate?rate.value+' '+rate.unit:null);
  // The line runs from the moment it mounts, and tells the scene so; held under a study frame.
  useEffect(()=>{beat.start()},[beat]);
  // The pointer over the axis: the time under it, a press to a place (the head glides there) and a drag (it follows the hand).
  const axis=useAxisPointer(Math.round(duration));
  return <section className={css.beat} aria-label="Wave playback" data-beat-line={playing?'playing':'paused'} {...(inBand?undefined:fixed('chrome'))}>
    <button type="button" className={css.beatPlay} style={beatMotion} onClick={()=>beat.play(!playing)} aria-label={playing?'Pause wave':'Play wave'}>
      <svg viewBox="0 0 24 24" aria-hidden="true">{playing?<path d="M8 5v14M16 5v14"/>:<path d="M8 5l11 7-11 7z"/>}</svg>
    </button>
    <label className={css.beatAxis}>
      <span className={css.sr}>Scrub wave time in milliseconds</span>
      {/* The axis: everything in it but the range input is drawn for the eye and not read out. The time under the head
          changes its words and their place inside a box that does not change; the head changes its place only. */}
      <span className={css.beatScale+' '+look.scale} style={axisVars(share,duration)} data-beat-glide={axis.glide&&!playing?'true':undefined} data-beat-over={axis.hover?'true':undefined} data-beat-press={axis.pressed?'true':undefined} {...axis.handlers}>
        <svg className={css.beatTrace} viewBox="0 0 1000 56" preserveAspectRatio="none" aria-hidden="true"><path d={trace}/></svg>
        <svg className={css.beatTrace+' '+look.lit} viewBox="0 0 1000 56" preserveAspectRatio="none" aria-hidden="true"><path d={trace}/></svg>
        <span className={look.rail} aria-hidden="true"/><span className={look.ticks} aria-hidden="true"/>
        <span className={look.ends+' '+look.fade} aria-hidden="true"><span>0</span><span>{figure(duration)} ms</span></span>
        <span className={look.at} aria-hidden="true" data-follows-time="words">{figure(position)} ms</span>
        <i className={css.beatHead} aria-hidden="true" data-follows-time="place" style={{left:share*100+'%'}}/>
        <input type="range" min="0" max={figure(duration)} step="1" value={Math.round(position)} aria-valuetext={figure(position)+' of '+figure(duration)+' ms'}
          onChange={e=>beat.seek(Number(e.target.value))}/>
        <AxisTip hover={axis.hover}/>
      </span>
    </label>
    {rate&&<span ref={words.words} className={words.drawn?css.beatRate:css.beatRate+' '+css.sr} data-beat-rate="true">{rate.value} {rate.unit}</span>}
    <label className={css.beatSpeed}><span className={css.sr}>Playback speed</span>
      <select value={speed} onChange={e=>beat.setSpeed(+e.target.value)}>{speeds.map(n=><option key={n} value={n}>{n}×</option>)}</select>
    </label>
    <ResetView className={css.beatReset}/>
  </section>;
}
// What the wide transport says beside its trace and the one row has no place for.
// It stands in the sheet: what the trace is, where the beat is on it, and the rate by name.
export function BeatFacts({beat}:{beat:Beat}){
  const {position}=useBeatState(beat),{duration,rate}=beat.setup;
  return <section className={css.beatFacts} aria-label="Wave playback readout" data-beat-facts="true">
    <h2>Heartbeat trace</h2>
    <dl>
      <div><dt>Trace</dt><dd>Lead II, schematic</dd></div>
      <div><dt>Position</dt><dd>{figure(position)} ms</dd></div>
      <div><dt>Scale</dt><dd>0 to {figure(duration)} ms</dd></div>
      {rate&&<div><dt>Resting rate</dt><dd>{rate.value} {rate.unit}</dd></div>}
    </dl>
  </section>;
}
