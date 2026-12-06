import React,{createContext,useContext,useEffect,useRef,useState} from 'react';
import {config,demo,screenPath,word,type Screen} from './routes';
import {approvedPlan,attending,emptyBook,exportBlock,planLabel,prepareHandoff,receivedLabel,recordSig,signatureText,versions,workingPlan,type Action,type Book,type PlanSelection,type Session} from './caseSession';
import css from '../ui/session.module.css';
import room from '../ui/room.module.css';
import {LocalStudy,studyResult} from './LocalStudy';
import {resultFirst} from './paneOrder';
import {WallSketch} from './WallSketch';
import type {WallBook,WallAction} from './wallPoint';
import {TwinIntake} from './TwinIntake';
import {fixed,type Marker} from './panelLayout';
import {usePictureFit} from './pictureFit';
import {ProcedureSheet} from './ProcedureSheet';

const w=config.cases.wren;
export const CaseContext=createContext<{book:WallBook,dispatch:React.Dispatch<WallAction>,phoneChart?:boolean,restoreBeforeGuide?:()=>void}>({book:emptyBook(),dispatch:()=>{}});
const twinLabel=(s:Session)=>s.twin==='signed'?'Twin '+w.versions.current.twin:s.twin==='review'?'Review open':'Scan received';
function Versions({session:s,choose}:{session:Session,choose:(v:PlanSelection)=>void}){
  return <label className={css.field}>Working plan version<select data-guide-target="plan-version" value={s.selected} onChange={e=>choose(e.target.value as PlanSelection)}><option value="none">No plan selected</option>{versions.map(v=><option key={v} value={v}>Plan {v}, recorded {v===approvedPlan?'approved version':'comparison'}</option>)}{s.sketch&&<option value="sketch">Wall sketch, this sitting only</option>}</select></label>;
}
function Facts({rows}:{rows:(readonly [string,string|number])[]}){
  return <dl>{rows.map(([key,val],i)=><div key={i}><dt>{key}</dt><dd>{val}</dd></div>)}</dl>;
}
function DockCard({session:s}:{session:Session}){
  if(!s.lastReceipt)return null;
  const {plan:version}=s.lastReceipt,p=w.plans[version];
  return <aside className={css.receipt} aria-label="Local room dock"><strong>{receivedLabel()}</strong><span>Local demo dock · Plan {version}, Twin {w.versions.current.twin}</span>
    <Facts rows={[[ 'Case',demo.id],['Lines',p.lines.value],['Length',p.length.value+' '+p.length.unit],['Points',p.points?.value??'Not in record']]}/>
  </aside>;
}
function PlanFacts({session:s,detail=false}:{session:Session,detail?:boolean}){
  const p=workingPlan(s);
  return !p?<p>{s.selected==='sketch'?'User sketch · '+s.sketch!.length+(s.sketch!.length===1?' line.':' lines.')+' No recorded plan values apply.':'No treatment lines are selected in this working copy.'}</p>:<>
    <Facts rows={[[ 'Lines',p.lines.value],['Length',p.length.value+' '+p.length.unit],['Points',p.points?.value??'Not in record'],['Recorded result',p.result.value]]}/>
    {detail&&p.lineList&&<details className={css.disclosure}><summary data-guide-target="inspect-lines">Inspect the lines</summary><Facts rows={p.lineList.map(l=>[l.name,l.length.value+' '+l.length.unit+' · '+l.points.value+' points · '+l.place])}/></details>}
  </>;
}
function DownloadForm({session:s,dispatch}:{session:Session,dispatch:React.Dispatch<Action>}){
  const [name,setName]=useState(''),[id,setId]=useState(''),[error,setError]=useState('');
  const [contact,setContact]=useState(false),release=useRef<number|undefined>(undefined);
  const endContact=()=>{clearTimeout(release.current);setContact(false)};
  useEffect(()=>()=>clearTimeout(release.current),[]);
  const blocked=exportBlock(s);
  const submit=(e:React.FormEvent)=>{e.preventDefault();const result=prepareHandoff(s,{name,id});
    if(!result.ok){setError(result.reason);return}
    const url=URL.createObjectURL(new Blob([result.body],{type:'application/json;charset=utf-8'})),a=document.createElement('a');
    a.href=url;a.download=result.filename;document.body.appendChild(a);a.click();a.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),0);
    setError('');setName('');setId('');dispatch({type:'receive',identity:{name,id}});
  };
  return <>
    <p>Use the invented identifiers below, never real patient details. This writes a demo JSON file on this device; no room system is contacted.</p>
    <Facts rows={[[ 'Demo patient',demo.patient],['Case ID',demo.id],['Destination',w.handoff.room.value],['Approval',signatureText(s)]]}/>
    {blocked?<><p role="status">{blocked}</p><a className={css.actionLink} href={screenPath('HO-1',demo)}>Review the plan →</a></>:<form className={css.form} onSubmit={submit} autoComplete="off">
      <label className={css.field}>Confirm demo patient name<input type="text" autoComplete="off" spellCheck={false} value={name} onChange={e=>{setName(e.target.value);setError('')}} required/></label>
      <label className={css.field}>Confirm demo case ID<input type="text" autoComplete="off" spellCheck={false} value={id} onChange={e=>{setId(e.target.value);setError('')}} required/></label>
      <button className={room.primary+' '+css.handoffDownload} type="submit" data-contact={contact||undefined}
        onPointerDown={e=>{if(e.button===0){clearTimeout(release.current);setContact(true)}}}
        onPointerUp={()=>{clearTimeout(release.current);release.current=window.setTimeout(endContact,config.motion.tokens['S-snap'].aboutMs)}}
        onPointerLeave={e=>{if(e.buttons)endContact()}} onPointerCancel={endContact} onBlur={endContact}>Download demo handoff</button>
    </form>}
    {error&&<p role="alert" className={css.alert}>{error}</p>}
    {s.received&&<><DockCard session={s}/><a className={css.actionLink} href={screenPath('IN-4')}>Open notifications →</a></>}
  </>;
}
// `inPanel`: the control stands in a panel's foot, on the panel's glass, or below the medium
// breakpoint in the sheet's foot or strip. There it is that surface's content and carries no
// mark of its own; anywhere else it is a chip.
export function SessionTools({screen,inPanel=false}:{screen:Screen,inPanel?:boolean}){
  const {book,dispatch,restoreBeforeGuide}=useContext(CaseContext);if(!book.current)return null;const s=book.current;
  return <details className={css.tools} {...(inPanel?{}:fixed('chip'))}><summary>Working copy <span>{twinLabel(s)} · {planLabel(s.selected)}</span></summary>
    <p>This copy stays in this tab as you move between screens. Opening an address in a new tab or reloading it starts that screen’s recorded preset.</p>
    <div><button onClick={()=>dispatch({type:'restore',code:screen.code})}>Restore starting state: {screen.name}</button><button disabled={!book.past.length} onClick={()=>dispatch({type:'undo'})}>Undo change</button><button disabled={!book.future.length} onClick={()=>dispatch({type:'redo'})}>Redo change</button></div>
    <p>Restoring or undoing changes the working copy only. It cannot remove a file already downloaded.</p>
    {restoreBeforeGuide&&<button onClick={restoreBeforeGuide}>Restore the session from before playback</button>}
  </details>;
}
export const hasWorkingPanel=(code:string)=>['TW-1','TW-2','TW-3','TW-4','PL-1','PL-2','PL-3','PL-4','PL-5','HO-1','HO-2','HO-3','PO-1','SY-2','IN-4'].includes(code);
// `headed`: the place this panel stands in has a panel head, which carries the screen's
// eyebrow and heading (the room from the medium breakpoint up). There, on the two
// screens whose panel scrolls inside itself (PL-4 and TW-4), the card does not repeat
// them (the lead's ruling C (i), 6:42 PM MT, 4 December 2026).
// `tail`: what the room puts last in this panel's box that scrolls (the working copy, in a short wide window).
export function SessionPanel({screen,layout,headed=false,tail}:{screen:Screen,layout?:Marker,headed?:boolean,tail?:React.ReactNode}){
  const {book,dispatch,phoneChart}=useContext(CaseContext);const s=book.current,code=screen.code;
  const bare=code==='HO-2'||headed&&(code==='PL-4'||code==='TW-4');
  // A figure is never taller than the window it scrolls in: in the room this panel is that window.
  const pane=usePictureFit(headed);
  let title='',content:React.ReactNode=null;
  const choose=(v:PlanSelection)=>dispatch({type:'choose',version:v});
  if(code==='IN-4'){
    title='Activity feed';
    content=<><h3>Recorded notices</h3><Facts rows={[[ 'Twin',word('twin-ready')],['Plan',word('needs-sign-off')]]}/><h3>In this sitting</h3>
      {s?.lastReceipt?<div className={css.receipt}><strong>{receivedLabel()}</strong><span>Local demo download · Plan {s.lastReceipt.plan}</span><a href={screenPath('HO-3',demo)}>Open the handoff →</a></div>:<p>No handoff downloaded in this sitting.</p>}</>;
  }else if(!s)return null;
  else if(code.startsWith('TW-')){
    title=({'TW-1':'Scan intake','TW-2':'Case brief','TW-3':'Synthetic reconstruction','TW-4':'Twin review'}as Record<string,string>)[code];
    content=<TwinIntake s={s} dispatch={dispatch} code={code}/>;
  }else if(code==='HO-2'){
    title='One-page plan';
    content=<ProcedureSheet session={s} controls={<><Versions session={s} choose={choose}/>
      {s.selected===approvedPlan&&s.twinSign==='record'&&!s.signature&&<button data-guide-target="load-plan-record" className={css.action} onClick={()=>dispatch({type:'loadPlanRecord'})}>Use recorded team sign-off</button>}</>}/>;
  }else if(code==='SY-2'){
    title='Version history';const t=w.versions.twin.find(v=>v.v===s.inspectedTwinVersion)!;
    content=<><label className={css.field}>Inspect recorded twin version<select value={s.inspectedTwinVersion} onChange={e=>dispatch({type:'inspectTwin',version:e.target.value})}>{w.versions.twin.map(v=><option key={v.v} value={v.v}>Twin {v.v}</option>)}</select></label><p>{t.what} · {t.when}</p>
      <Versions session={s} choose={choose}/><details className={css.disclosure}><summary>Recorded case clock</summary><Facts rows={config.cases.clock.map(e=>[e.when,e.what])}/></details>
      {s.signature==='sitting'&&<p>{signatureText(s)}</p>}{s.lastReceipt&&<p>{receivedLabel()} · local demo download · Plan {s.lastReceipt.plan}</p>}</>;
  }else{
    const names:Record<string,string>={'PL-1':'Pacing study','PL-2':'Treatment lines','PL-3':'Run study','PL-4':'Before and after','PL-5':'Safety distances','HO-1':'Team review','HO-2':'One-page plan','HO-3':'Export handoff','PO-1':'Room plan'};title=names[code];
    content=<>{resultFirst(code)&&<div className={css.study}>{studyResult(s,code)}</div>}<div className={css.state}>{twinLabel(s)} <b>/</b> {planLabel(s.selected)}</div>
      {code!=='HO-3'&&<Versions session={s} choose={choose}/>}
      {code==='HO-3'?<DownloadForm key={s.selected+String(s.signature)} session={s} dispatch={dispatch}/>:<>
        {code==='PO-1'?<><Facts rows={[[ 'Demo patient',demo.patient],['Demo destination',w.handoff.room.value],...(s.selected===approvedPlan?[['Recorded approach',w.plans.approach.value] as const]:[])]}/>{s.sketch&&s.selected===approvedPlan&&<p>This sheet uses the recorded plan. The wall sketch is separate and cannot be signed or exported.</p>}</>:null}
        {code==='PO-1'&&s.lastReceipt&&<DockCard session={s}/>}
        {code==='PL-5'?<>{s.selected===approvedPlan?<><h3>Recorded safety distances</h3><Facts rows={[[ 'Nearest artery',w.safety.nearestArtery.value+' '+w.safety.nearestArtery.unit],['Breathing nerve',w.safety.breathingNerve.value+' '+w.safety.breathingNerve.unit],['Clot',w.safety.clot.value]]}/><p>From the approved demo record, not a new measurement.</p></>:<p>No safety measurements are available for this selection.</p>}</>:<PlanFacts session={s} detail={code==='PL-2'}/>}
        {code==='PL-1'||code==='PL-3'||code==='PL-4'?<>{workingPlan(s)&&<p>The plan details directly above are recorded values.</p>}<LocalStudy session={s} dispatch={dispatch} code={code}/></>:null}
        {code==='PL-2'&&<WallSketch book={book} session={s} dispatch={dispatch} phone={!!phoneChart}/>}
        {(code==='PL-2'||code==='PL-5')&&s.selected===approvedPlan?<p>{word('through-the-wall')}</p>:null}
        {['HO-1','PO-1'].includes(code)&&<><p role="status">{signatureText(s)}</p>
          {code==='HO-1'&&s.twin==='signed'&&s.selected===approvedPlan&&!s.signature&&<button className={css.action} onClick={()=>dispatch({type:'signPlan'})}>Sign this plan in this sitting</button>}
          {code==='HO-1'&&s.twin!=='signed'&&<a className={css.actionLink} href={screenPath('TW-4',demo)}>Review and sign the twin →</a>}
          {code==='HO-1'&&s.selected!==approvedPlan&&<p>Only the approved recorded version can be signed for handoff.</p>}</>}
      </>}{code==='HO-3'&&<details className={css.disclosure}><summary data-guide-target="recorded-delivery">Inspect recorded delivery</summary><p>{recordSig('plan-confirmed').what} · {recordSig('plan-confirmed').who} · {recordSig('plan-confirmed').when}</p><p>{recordSig('plan-signed').what} · {recordSig('plan-signed').who} · {recordSig('plan-signed').when}</p><p>{receivedLabel()} · {w.handoff.sent.value}</p><p>Historical demo record only. Playback does not fill the form, create a file or send anything.</p></details>}</>;
  }
  return <section ref={pane} className={room.pane+' '+css.panel} aria-label={title} {...layout}>{!bare&&<><div className={room.instrument}><span className={room.light}/>Working copy / {screen.name}</div><h2>{title}</h2></>}{content}{tail}</section>;
}
