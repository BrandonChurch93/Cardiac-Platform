import React from 'react';
import {config,screenPath,type Case} from './routes';
import {display, type Row} from '../copy/record';
import room from '../ui/room.module.css';
import style from './CaseHome.module.css';

// Only the fully authored case gets this composition. These are record
// readings, not samples taken at a screen coordinate on the live mesh.
const w=config.cases.wren;
function StoryNotes({patient}:{patient:Case}){
  return <><p>{w.patient.heartAttackYearsAgo.label}.</p>
    <p>{w.patient.device.label}. {w.patient.shocksLastMonth.label}.</p>
    <p>{patient.procedure} <span>·</span> {patient.day} {patient.time}</p></>;
}
export function CaseStory({patient,children}:{patient:Case,children:React.ReactNode}){
  return <div className={style.history}>
    <div className={style.pump}><span>{w.patient.pumpingStrength.label}</span><strong>{display(w.patient.pumpingStrength)}</strong></div>
    <div className={style.story} data-room-glass="left"><h2>Case story</h2><StoryNotes patient={patient}/>
      <details className={style.directory}><summary>All findings views</summary>{children}</details>
    </div>
  </div>;
}
export function CaseReadings({rows,patient,children,column=false}:{rows:Row[],patient:Case,children?:React.ReactNode,column?:boolean}){
  const findings=[{key:'Recorded rhythm',value:display(w.patient.badRhythmBeatLength)},...rows];
  return <div className={style.summary}>
    <div className={room.instrument}><span className={room.light}/><span>Record / {patient.patient}</span></div>
    <h2>Key findings</h2>
    <dl className={style.readings} data-case-readings={column||undefined}>{findings.filter(r=>!column||r.key!==w.patient.pumpingStrength.label).map(r=>
      <div key={r.key} data-pump={r.key===w.patient.pumpingStrength.label||undefined} data-case-reading={column?r.key.toLowerCase().replaceAll(' ','-'):undefined}><dt>{r.key}</dt><dd>{r.value}</dd></div>)}</dl>
    <details className={style.compactStory}><summary>Case story</summary><StoryNotes patient={patient}/></details>{children}
  </div>;
}
const portals=[['Rhythm','FI-4'],['Flow','FI-7'],['Structure','FI-9']] as const;
// The three study symbols are navigation, not medical imagery or samples.
function Emblem({view}:{view:typeof portals[number][0]}){
  return <svg viewBox="0 0 76 60" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <defs><radialGradient id={'study-shade-'+view} cx=".32" cy=".22" r=".86">
      <stop stopColor="currentColor" stopOpacity=".95"/><stop offset=".18" stopColor="currentColor" stopOpacity=".48"/>
      <stop offset=".61" stopColor="currentColor" stopOpacity=".06"/><stop offset=".81" stopColor="currentColor" stopOpacity=".28"/><stop offset="1" stopColor="currentColor" stopOpacity=".72"/>
    </radialGradient></defs>
    <ellipse cx="38" cy="55" rx="20" ry="2" fill="currentColor" stroke="none" opacity=".14"/>
    {view==='Rhythm'?<><circle cx="38" cy="29" r="22" fill="url(#study-shade-Rhythm)"/><ellipse cx="38" cy="29" rx="21.5" ry="12" transform="rotate(-24 38 29)" opacity=".34"/><path d="M12 32h14l4-7 5 15 7-25 5 17h17" strokeWidth="1.7"/></>
      :view==='Flow'?<><path d="M39 54c-3-10 5-16 0-22S31 16 32 6m8 34c4-10 14-13 18-21m-20 8c-5-3-12-5-15-13m18 24c-9 0-14-2-21-9" strokeWidth="2.6"/><path d="m32 18 7-7 2-7m-9 12-6-4-4-5m30 19 8-1 6-4m-9 1-1-8 3-7M25 21l-8-4-4-5m17 24-2-7m-7 2-6 1-6-3m36 8 9 2 7-3" opacity=".8"/></>
      :<><path d="m16 20 15-12h28v30L44 51H16z" fill="url(#study-shade-Structure)" opacity=".88"/><path d="M16 20h28v31m0-31L59 8M31 8v29h28m-28 0L16 51"/><path d="m22 27 15-10h16v16L38 44H22z" opacity=".25"/></>}
  </svg>;
}
export function StudyEntrances({patient}:{patient:Case}){
  return <nav className={style.entrances} data-case-entrance-band="" aria-label="Explore the case">{portals.filter(([,code])=>patient.screens.includes(code)).map(([label,code])=>
    <a key={code} href={screenPath(code,patient)} data-finding-link={label}><Emblem view={label}/><span>{label}</span></a>)}</nav>;
}
