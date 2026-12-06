import React from 'react';
import {config,demo} from './routes';
import {approvedPlan,planLabel,signatureText,workingPlan,type Session} from './caseSession';
import {display} from '../copy/record';
import css from './ProcedureSheet.module.css';

const w=config.cases.wren;
export function ProcedureSheet({session:s,controls}:{session:Session,controls:React.ReactNode}){
  const plan=workingPlan(s),approved=s.selected===approvedPlan;
  return <div className={css.desk}>
    <article data-procedure-sheet="true" className={css.paper} aria-label="Procedure plan">
      <header className={css.folio}><span>Working copy · Demo plan</span><span>{demo.id} / {planLabel(s.selected)}</span></header>
      <h2>Procedure plan</h2>
      <p className={css.identity}>{demo.patient} <span>·</span> {demo.procedure}</p>
      <p className={css.schedule}>{demo.day} {demo.time} <span>·</span> {w.handoff.room.value}</p>
      {plan?<><dl className={css.totals}>{[['Lines',display(plan.lines)],['Length',display(plan.length)],['Points',plan.points?display(plan.points):'Not in record']].map(([label,value])=>
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <div className={css.body}>
          <div className={css.column}><h3>Treatment targets</h3>
            {plan.lineList?<details open key={s.selected} className={css.targets}><summary data-guide-target="inspect-lines">Inspect the lines</summary>
              <ol>{plan.lineList.map(l=><li key={l.name}><strong>{l.name}</strong> {l.place}<small>{display(l.length)} · {l.points.value} points</small></li>)}</ol>
            </details>:<p>The comparison does not list individual targets.</p>}
            {approved&&<><h3>Recorded approach</h3><p>{w.plans.approach.value}</p></>}
          </div>
          <div className={css.column}>{approved&&<><h3>Recorded distances</h3><dl className={css.numbers}>
            <div><dt>Nearest artery</dt><dd>{display(w.safety.nearestArtery)}</dd></div>
            <div><dt>Breathing nerve</dt><dd>{display(w.safety.breathingNerve)}</dd></div>
            <div><dt>Thinnest wall</dt><dd>{display(w.wall.thinnest)}</dd></div>
          </dl></>}
            <h3>Recorded result</h3><p>{plan.result.value}</p>
            <p className={css.note}>{approved?'From the demo record, not a new measurement.':'Historical comparison, not the approved handoff version.'}</p>
          </div>
          {approved&&<div className={css.column}><h3>Case figures</h3><dl className={css.numbers}>
            {([['Pumping strength',w.patient.pumpingStrength],['Scar',w.scar.total],['Channels',w.channelCount],['Recorded rhythm',w.patient.badRhythmBeatLength]] as const).map(([label,metric])=>
              <div key={label}><dt>{label}</dt><dd>{display(metric)}</dd></div>)}
          </dl></div>}
        </div></>:<p className={css.unselected}>{s.selected==='sketch'?'Wall sketch · '+s.sketch!.length+(s.sketch!.length===1?' line.':' lines.')+' No recorded plan values apply. A wall sketch cannot be signed or exported.':'No treatment lines are selected in this working copy.'}</p>}
      {s.sketch&&approved&&<p className={css.note}>This sheet uses the recorded plan. The wall sketch is separate and cannot be signed or exported.</p>}
      <footer className={css.signature}><span>Plan sign-off</span><p role="status">{signatureText(s)}</p></footer>
    </article>
    <div className={css.controls}>{controls}</div>
  </div>;
}
