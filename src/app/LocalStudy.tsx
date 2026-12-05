import React,{useLayoutEffect,useRef,useState} from 'react';
import {fixturePaths,pacingSites} from '../engine/index.mjs';
import {runInWorker} from '../engine/client.mjs';
import type {Progress} from '../engine/index.mjs';
import {demo,screenPath} from './routes';
import {planLabel,type Action,type Session} from './caseSession';
import css from '../ui/session.module.css';
import {validSketch} from './wallPoint';
import {resultFirst} from './paneOrder';

const sites=pacingSites();
export function LocalStudy({session:s,code,dispatch}:{session:Session,code:string,dispatch:React.Dispatch<Action>}){
  const [site,setSite]=useState('all'),[progress,showProgress]=useState<Progress|null>(null);
  const [phase,setPhase]=useState<'idle'|'running'|'cancelled'|'failed'>('idle');
  const active=useRef<AbortController|null>(null);
  useLayoutEffect(()=>{
    setPhase('idle');showProgress(null);
    return ()=>{active.current?.abort();active.current=null};
  },[s,code,site]);
  function cancel(){active.current?.abort();active.current=null;setPhase('cancelled');showProgress(null)}
  async function run(){
    active.current?.abort();const controller=new AbortController();active.current=controller;
    setPhase('running');showProgress(null);
    const siteId=site==='all'?null:Number(site);
    try{
      const paths=s.selected==='sketch'?(s.sketch??[]):fixturePaths(s.selected==='none'?'baseline':s.selected);
      if(!validSketch(paths))throw new Error('Invalid flat wall path');
      const r=await runInWorker({caseId:s.caseId,paths,
        options:{siteId},signal:controller.signal,onProgress:p=>{if(active.current===controller)showProgress(p)}});
      if(active.current!==controller||controller.signal.aborted)return;
      active.current=null;setPhase('idle');
      dispatch({type:'engineResult',from:s,version:s.selected,result:{caseId:r.caseId,version:String(r.version),siteId,space:r.space,lineCount:r.lines.length,lengthMm:r.totalLengthMm,pointCount:r.pointCount,tested:r.tested.length,loops:r.loops.map(l=>({name:l.name,ms:l.ms}))}});
    }catch{if(active.current!==controller)return;active.current=null;setPhase(controller.signal.aborted?'cancelled':'failed')}
  }
  return <section className={css.study} aria-label="Local wall study"><h3>Local wall study</h3>
    <p>{s.selected==='none'?'No-cut baseline':planLabel(s.selected)} · invented wall coordinates, not a patient simulation.</p>
    {code!=='PL-4'?<>
      {code==='PL-1'&&<label className={css.field}>Pacing sites<select value={site} disabled={phase==='running'} onChange={e=>setSite(e.target.value)}><option value="all">All sites</option>{sites.map(p=><option key={p.id} value={p.id}>Site {p.id+1}</option>)}</select></label>}
      {phase==='running'?<><p role="status">{progress?'Tested '+progress.done+' of '+progress.total+' sites':'Starting the local worker…'}</p><progress aria-label="Sites tested" value={progress?.done??0} max={progress?.total??(site==='all'?sites.length:1)}/><button type="button" className={css.action} onClick={cancel}>Cancel run</button></>:<button data-guide-target="run-study" type="button" className={css.action} onClick={run}>Run local study</button>}
      {phase==='cancelled'&&<p role="status">Run cancelled. No new result was saved.</p>}{phase==='failed'&&<p role="alert">The local worker could not finish. No new result was saved.</p>}
    </>:null}
    {!resultFirst(code)&&studyResult(s,code)}
  </section>;
}
// The result of the local wall study: the last completed calculation, or the line that
// says none is saved. It is the last part of the study section, except on the screen where
// paneOrder.ts puts it first in the pane. On PL-4 the line "Before · ... loops" stands directly
// above it and travels with it (paneOrder.ts, firstBlock). A plain function, no state: it
// returns the elements.
export function studyResult(s:Session,code:string){
  const r=s.result,after=code==='PL-4'&&s.selected!=='none';
  return <>{code==='PL-4'&&s.baseline&&s.selected!=='none'&&<p data-guide-target="computed-before">Before · {s.baseline.loops.length} loops from {s.baseline.tested} sites with no treatment lines.</p>}
    {r?<div data-computed-study><h3>{after?'After · Calculated for '+(s.selected==='sketch'?'the applied sketch':'plan '+s.selected):'Last completed calculation'}</h3>
      <dl>{[['Pacing',r.siteId===null?'All sites':'Site '+(r.siteId+1)],['Sites tested',r.tested],['Loops found',r.loops.length],['Lines',r.lineCount],['Length',r.lengthMm+' mm'],['Points',r.pointCount]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {r.loops.length>0&&<ul>{r.loops.map(l=><li key={l.name}>{l.name} · {Math.round(l.ms*1000)/1000} ms</li>)}</ul>}
      <p>{code!=='PL-4'?'Computed from the selected coordinates by the local demo worker.':after?'Result for the selected drawing on a simplified demo wall model.':'Result for a simplified demo wall model with no treatment lines.'}{after&&r.siteId!==null&&<> This result covers Site {r.siteId+1} only.</>}</p>
    </div>:<p>No calculation saved for this selection.{code==='PL-4'&&<> <a href={screenPath('PL-3',demo)}>Open the run screen →</a></>}</p>}</>;
}
