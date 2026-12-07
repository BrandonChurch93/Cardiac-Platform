import React,{useContext,useEffect,useLayoutEffect,useRef,useState,useSyncExternalStore} from 'react';
import {byCode,config,demo,patients,screens,screenPath,word,type Case,type Screen} from './routes';
import {display,record,recordedRingCount,signed} from '../copy/record';
import {RingSchematic} from './RingSchematic';
import {initial,reading,STRUCTURE_SET,STRUCTURE_STATE,type Reading,type Settings} from '../core/structure-measure';
import {illustrativeBandEnabled} from '../core/illustrative-switch';
import {approvedPlan} from './caseSession';
import {Mark,Arrow,DemoChip,Stage} from '../ui/chrome';
import {Layers,Findings,WaveTransport,layerNames,LayerIcon,schematic} from './Wave';
import {PhoneRoom} from './PhoneRoom';
import {BeatLine} from './BeatLine';
import {useBeat} from './beat';
import {CaseCard,CaseRail} from './CaseRail';
import {CaseContext,hasWorkingPanel,SessionPanel,SessionTools} from './SessionPanels';
import {ReviewLog} from './TwinIntake';
import css from '../ui/room.module.css';
import {arrange,chipRoom,fixed,focusOpened,marker,placeId,raise,settle,waveMinHeight,type Marker,type Open} from './panelLayout';
import {sentence} from '../ui/glass-text';
import {useBand} from './useBand';
import {useSheetFit} from './useSheetFit';
import {useWingFit} from './wingFit';
import followUp from './FollowUpChecks.module.css';
import structure from './StructureStack.module.css';
import {CaseReadings,CaseStory,StudyEntrances} from './CaseHome';
import {useArrive} from './arrive';
import {RoomAir} from './RoomAir';
import {useRoomLens} from './roomLens';
import {useKeyFamilyRoom} from './keyRoom';
import './key-room.css';
import './findings-room.css';
import './plan-room.css';
import './handoff-room.css';

type Props={screen:Screen,patient?:Case,dockedTools:boolean,slot:(el:HTMLElement|null)=>void,open:(type:'index'|'demo',invoker:HTMLButtonElement)=>void,play:()=>void,previousStage:string};
function StructureTools({screen,caseId,glass=false}:{screen:string;caseId:string;glass?:boolean}){
  const [values,set]=useState<Reading|null>(null),measure=screen==='FI-10';
  const pointerStart=useRef<EventTarget|null>(null);
  useEffect(()=>{
    const sync=()=>{const host=document.getElementById('priorbeat-heart'),r=host&&reading(host);
      if(r&&r.mode===(measure?'measure':'slice'))set(r);};
    const down=(e:PointerEvent)=>{pointerStart.current=e.target;};
    document.addEventListener('pointerdown',down,true);document.addEventListener(STRUCTURE_STATE,sync);sync();
    return ()=>{document.removeEventListener('pointerdown',down,true);document.removeEventListener(STRUCTURE_STATE,sync);};
  },[caseId,measure]);
  function slider(key:keyof Settings,label:string){
    return <label style={{display:'grid',gridTemplateColumns:'minmax(75px,auto) 1fr',alignItems:'center',gap:12,minHeight:'var(--touch)',fontSize:'var(--text-min)'}}>
      <span>{label}</span><input aria-label={label} type="range" min="0" max="100" step="1" value={values?.[key]??initial[key]}
        disabled={!values?.ready} style={{width:'100%',minWidth:0,height:'var(--touch)',accentColor:'var(--accent)'}}
        onMouseDownCapture={e=>{
          // A sheet raised on touch-up may put a slider under that same tap's
          // compatibility mousedown. It did not begin an edit on this slider.
          if(typeof PointerEvent!=='undefined'&&e.detail>0&&pointerStart.current!==e.currentTarget)e.preventDefault();
        }}
        onChange={e=>{const value=Number(e.currentTarget.value);set(v=>v?{...v,[key]:value}:v);
          document.getElementById('priorbeat-heart')?.dispatchEvent(new CustomEvent(STRUCTURE_SET,{detail:{screen,caseId,key,value}}));}}/>
    </label>;
  }
  const Glass=glass?'div':'section';
  const title=<div className={css.instrument} style={glass?{letterSpacing:'.01em'}:undefined}>{measure?'Atlas measurement':'Atlas section'}</div>;
  const amount=measure&&<h2 style={glass?{margin:0}:undefined}><span data-atlas-measure="true">{values?.mm!=null?values.mm.toFixed(1)+' mm':values?.ready?'No open rim':'Preparing section'}</span></h2>;
  return <Glass aria-label={measure?'Atlas caliper':'Atlas section'} role={glass?'region':undefined} data-key-side={glass?'left':undefined} data-key-role={glass?'atlas-tool':undefined} data-atlas-tool-glass={glass||undefined} data-room-glass={glass?'left':undefined}
    className={glass?css.pane:undefined} style={glass?{padding:'14px 16px',fontWeight:'var(--weight-glass)'}:{paddingBottom:14,marginBottom:15,borderBottom:'1px solid var(--line)'}}>
    {glass?<div className={css.panelHead} style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',gap:8,flexWrap:'wrap',marginBottom:7}}>{title}{amount}</div>:<>{title}{amount}</>}
    {slider('depth','Peel depth')}
    {measure&&<>{slider('a','Endpoint A')}{slider('b','Endpoint B')}
      <p>Chamber-rim point gap tracks the beat. Pause holds it. Not saved to the case.</p></>}
  </Glass>;
}
function CaseRecordActions(){
  const {book}=useContext(CaseContext);
  return <>{book.current&&<ReviewLog s={book.current}/>}<a className={css.textLink} href={screenPath('TW-1',demo)}>Review this case’s scan series →</a></>;
}
export function RecordPane({screen,patient,layout,toolsElsewhere=false,caseColumn=false,tail}:{screen:Screen,patient?:Case,layout?:Marker,toolsElsewhere?:boolean,caseColumn?:boolean,tail?:React.ReactNode}) {
  const {book}=useContext(CaseContext);
  const {title,rows,note}=record(screen.code,patient);
  const [detail,setDetail]=useState(false),[tab,setTab]=useState(0);
  const options=['Empty','Loading','Interrupted'];
  if(screen.code==='FI-1'&&patient?.slug===demo.slug)return <section className={css.pane} aria-label={title} {...layout}><CaseReadings rows={rows} patient={patient} column={caseColumn}>
    {!caseColumn&&<CaseRecordActions/>}
  </CaseReadings>{tail}</section>;
  return <section className={css.pane} aria-label={title} {...layout}>
    {!toolsElsewhere&&patient?.screens.includes(screen.code)&&(screen.code==='FI-9'||screen.code==='FI-10')&&<StructureTools screen={screen.code} caseId={patient.slug}/>}
    <div className={css.instrument}><span className={css.light}/><span>Record / {patient?.patient??screen.name}</span></div>
    <h2>{title}</h2>
    {screen.code==='SY-1'&&note&&<p>{note}</p>}
    {screen.code==='SY-1'&&illustrativeBandEnabled&&<p>In the Wave view the bright band is illustrative. Its timing follows the simulated channel; its width and path on the heart are not a computed activation front.</p>}
    {screen.code==='PO-3'&&patient?.data!=='card-only'?
      rows.length>0&&<ol className={followUp.checks} role="list" aria-label="Device checks by month" data-follow-up-checks="true">
        {rows.map((r,j)=><li key={j}><span>{r.key}</span>{' '}<strong>{r.value}</strong></li>)}
      </ol>:
      screen.code==='SY-4'?<><div className={css.chips}>{options.map((n,j)=><button key={n} aria-pressed={tab===j} onClick={()=>setTab(j)}>{n}</button>)}</div><p role="status">{['No run has been started.','The twin is being prepared.','The run stopped before it finished.'][tab]}</p>{tab===2&&<button onClick={()=>setTab(1)}>{word('run-again')}</button>}</>:<dl>{rows.map((r,j)=><div key={j}><dt>{r.key}</dt><dd>{r.value}</dd></div>)}</dl>}
    {screen.code==='SY-1'&&patient?.slug===demo.slug&&<section aria-label="Safety check reference">
      <h3>Recorded plan {approvedPlan}: safety reference</h3>
      <p>{config.cases.wren.safety.arteryRule.label}. This is not a clinical cutoff.</p>
      {book.current?.caseId===patient.slug&&book.current.selected===approvedPlan?<><dl>
        <div><dt>Nearest artery</dt><dd>{display(config.cases.wren.safety.nearestArtery)}</dd></div>
        <div><dt>Breathing nerve</dt><dd>{display(config.cases.wren.safety.breathingNerve)}</dd></div>
      </dl><p>These distances are from the approved demo record, not measured on the displayed heart.</p></>:
        <p>No safety distances are available for this selection.</p>}
      <p>The plan is {word('starting-point')}, not a safety assessment of a new sketch.</p>
    </section>}
    {screen.code!=='SY-1'&&note&&<p>{note}</p>}
    {screen.code==='PL-7'&&patient?.data==='calloway'&&patient.slug===screen.case&&<RingSchematic count={recordedRingCount()}/>}
    {screen.code==='PL-2'&&patient?.data==='wren'&&<><button className={css.textLink} aria-expanded={detail} onClick={()=>setDetail(!detail)}>{detail?'Hide line detail':'Inspect the lines'} <span>{detail?'−':'+'}</span></button>{detail&&<dl>{config.cases.wren.plans.v2.lineList.map(l=><div key={l.name}><dt>{l.name}</dt><dd>{l.length.value} {l.length.unit} · {l.place}</dd></div>)}</dl>}</>}
    {tail}
  </section>;
}
// `sheet`: below the medium breakpoint the list stands in the sheet, whose heading
// carries what the head row carries; the count then stands on the pressed tab or the
// filters' first line. From the medium breakpoint up the list is the board's panel: a bare
// section in the place that draws the glass and carries the title and the mark. There IN-2
// keeps its head row; IN-3 has none, the place's title being its one heading, and its count
// is the last thing on the search line.
function Cases({find,play,sheet=false}:{find:boolean,play:()=>void,sheet?:boolean}) {
  const [query,setQuery]=useState(''),[group,setGroup]=useState(find?'all':'upcoming'),[kind,setKind]=useState('all'),[status,setStatus]=useState('all');
  const list=patients.filter(p=>(group==='all'||group===p.group)&&(kind==='all'||kind===p.kind)&&(status==='all'||status===p.status)&&[p.patient,p.id,p.procedure,p.status].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  const count=<span role="status" data-case-count="true">{list.length} {list.length===1?'case':'cases'}</span>;
  return <section className={sheet?css.caseBoard:css.boardPane}>
    {!sheet&&!find&&<div className={css.boardHead}><div><div className={css.eyebrow}>Case directory / {config.cases.today}</div><h2>{group==='upcoming'?'Upcoming':'Finished'} <sup>{String(list.length).padStart(2,'0')}</sup></h2></div>
    <button className={css.primary} onClick={play}><span aria-hidden="true">▷</span> {word('play-the-case')}</button></div>}
    {find?<div className={css.filters}>{sheet&&count}<label>Search cases<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Name or case"/></label>{[[group,setGroup,'Schedule',patients.map(p=>p.group)],[kind,setKind,'View',patients.map(p=>p.kind)],[status,setStatus,'Status',patients.map(p=>p.status)]].map(([value,setter,label,values])=><label key={String(label)}>{String(label)}<select value={String(value)} onChange={e=>(setter as (v:string)=>void)(e.target.value)}><option value="all">All</option>{[...new Set(values as string[])].map(v=><option key={v}>{v}</option>)}</select></label>)}{!sheet&&count}</div>:<div className={css.tabrow}>{[...new Set(patients.map(p=>p.group))].map(g=><button key={g} aria-pressed={group===g} onClick={()=>setGroup(g)}>{g==='upcoming'?'Upcoming':'Finished'}{sheet&&group===g&&<> <sup data-case-count="true">{String(list.length).padStart(2,'0')}</sup></>}</button>)}<a href={screenPath('IN-3')}>Search cases <Arrow/></a></div>}
    {find?<div className={css.caseList}>{list.map((p,j)=><CaseCard key={p.slug} item={p} index={j}/>)}</div>:<CaseRail key={group} list={list}/>}
    {!list.length&&<p role="status">No cases match these filters. <button onClick={()=>{setGroup('all');setKind('all');setStatus('all');setQuery('')}}>Clear filters</button></p>}
  </section>;
}
// The pinned foot in a short wide window. Lead, 6 December 2026: 5:31 AM MT, "yes in principle, for wide windows under
// 940 high only; at 940 and above it stays where the approved picture has it"; 6:10 AM MT, "YES: Working copy out of
// the pinned foot in wide windows under 940 high"; 6:56 AM MT, "Model limits" goes with it: "the foot keeps the act
// (Run it, Safety check); what explains goes with the pane." This reads the height alone; the room asks it together
// with the wide band. It is asked as "not at least 940", so a window a fraction of a pixel under 940 is under it.
// Without a browser (the first document, CPU tests) the window is not short, which is the approved picture.
export const footWholeFromPx=940;
const shortQuery=()=>typeof window!=='undefined'&&typeof window.matchMedia==='function'?window.matchMedia('(min-height:'+footWholeFromPx+'px)'):null;
const watchShort=(notify:()=>void)=>{const m=shortQuery();m?.addEventListener('change',notify);return()=>m?.removeEventListener('change',notify)};
const readShort=()=>{const m=shortQuery();return !!m&&!m.matches};
const useShortWindow=():boolean=>useSyncExternalStore(watchShort,readShort,()=>false);
const waveQuery=()=>typeof window!=='undefined'&&typeof window.matchMedia==='function'?window.matchMedia('(min-width:'+config.layout.breakpoints.wide+'px) and (min-height:'+waveMinHeight+'px)'):null;
const watchWave=(notify:()=>void)=>{const q=waveQuery();q?.addEventListener('change',notify);return()=>q?.removeEventListener('change',notify)};
const readWave=()=>!!waveQuery()?.matches,noWave=()=>false,idle=()=>()=>{};
const useStandingWaveSize=(eligible:boolean)=>useSyncExternalStore(eligible?watchWave:idle,eligible?readWave:noWave,noWave);
export function Workspace({screen:s,patient:p,dockedTools,slot,open,play,previousStage}:Props) {
  const available=p?screens.filter(x=>p.screens.includes(x.code)):screens.filter(x=>!x.case);
  const stage=(g:string)=>config.groups.find(x=>x.code===g)?.lights;
  const lit=s.group==='SY'?previousStage||((p&&stage(byCode(p.opensOn).group))||''):stage(s.group);
  const groupLinks=p?available.filter(x=>x.group===s.group):available;
  const ix=available.indexOf(s),prev=available[ix-1],next=available[ix+1];
  const target=(x:Screen)=>screenPath(x.code,x.case?p:undefined);
  const isList=s.code==='IN-2'||s.code==='IN-3';
  const wave=s.code==='FI-4'&&p?.data==='wren';
  // The Wave pane, System navigation and adjacent workflow steps already
  // link to limits. Never substitute another case's scan or thresholds.
  const needsLimits=p?.screens.includes('SY-1')&&!wave&&s.group!=='SY'&&prev?.code!=='SY-1'&&next?.code!=='SY-1';
  // The panels this screen opens, oldest first; the screen's own panel is the newest.
  const working=hasWorkingPanel(s.code)&&(p?.slug===demo.slug||s.code==='IN-4');
  const left=wave?{id:'layers',name:'Layers'}:{id:'views',name:'Workspace views'},right=wave?{id:'findings',name:'Findings'}:working?{id:'working',name:'Working copy'}:{id:'record',name:'Record'};
  // The two case lists open one panel, the case board, and it is the main panel.
  const board={id:'cases'};
  const [stack,setStack]=useState<Open[]>(isList?[{id:board.id,kind:'main'}]:[{id:left.id,kind:'supporting'},{id:right.id,kind:'main'}]);
  // Chips this screen always shows: Demo data, and the working-copy summary on the demo case.
  const tools=p?.slug===demo.slug&&!dockedTools;
  const normalBand=useBand(),waveSize=useStandingWaveSize(wave),compactWave=waveSize&&normalBand==='medium';
  const band=compactWave?'wide':normalBand,short=useShortWindow(),[wings,setWings]=useState<HTMLDivElement|null>(null);
  useSheetFit(wings,band==='sheet');
  const standingWave=wave&&band==='wide';
  const candidate=band==='wide'&&!isList&&!wave&&!(s.code==='FI-1'&&p?.slug===demo.slug)&&!(s.code==='HO-2'&&working);
  const keyRoom=useKeyFamilyRoom(wings,candidate,s.code+':'+(p?.slug??'none'));
  useRoomLens(wings,standingWave);
  useWingFit(wings,band==='wide'&&!keyRoom&&!wave&&!isList&&!(working&&s.code==='HO-2'));
  const {panels,chips,closed}=arrange(stack,band,config.layout.panels,chipRoom(config.layout.chips.max,tools?2:1));
  useEffect(()=>{if(closed.length)setStack(open=>settle(open,closed))},[closed.map(c=>c.id).join()]);
  // The chip a visitor pressed is gone once its panel is open; focus follows the panel.
  const pressed=useRef<string|null>(null);
  useLayoutEffect(()=>{const id=pressed.current;if(id&&panels.some(x=>x.id===id)){pressed.current=null;focusOpened(document,id)}});
  const shown=(id:string)=>{const x=panels.find(x=>x.id===id);return x&&marker(x)};
  const leftShown=shown(left.id),rightShown=shown(right.id),boardShown=shown(board.id);
  const navStage=[['Cases','IN'],['Twin','TW'],['Findings','FI'],['Plan','PL'],['Handoff','HO']];
  const chosen=p??demo;
  const head=s.name.includes(':')?s.name.split(': ')[1]:s.name;
  const groupTitles:Record<string,string>={IN:'Workspace',TW:'Twin',FI:'Findings',PL:'Plan',HO:'Handoff',PO:'Outcome',SY:'System'};
  // The bottom line's beat: one per case, for whichever line the size mounts (the
  // phone room's below medium). Made here because a hook may not follow the branch below.
  const beat=useBeat(p);
  useArrive(s.code+(p?.slug??''));
  // Below the medium breakpoint the room is PhoneRoom's: its own head, the heart, the
  // layer marks, the one-row bottom line and the sheet. On the two case lists the list is the sheet's content.
  // The sheet is the surface there, so the one "sheet" mark goes to the sheet's own element and the pane
  // inside carries none: the open panel's mark with its opening number, or on the lists the bare role.
  // Where the entry asks for the working copy out of the foot (the handoff on a phone), it is the sheet's
  // last row, under the box that scrolls, and as content of the sheet it carries no mark.
  // (Typed as a plain yes or no so the rows after this branch still read `band` whole.)
  const below:boolean=band==='sheet';
  if(below){
    const views=p&&s.group==='FI'?[['Rhythm','FI-4'],['Flow','FI-7'],['Structure','FI-9']].filter(([,code])=>p.screens.includes(code)).map(([label,code])=>({label,href:screenPath(code,p),current:label.toLowerCase()===s.view})):[];
    const stages=navStage.flatMap(([label,group])=>{const link=group==='IN'?byCode('IN-2'):screens.find(x=>chosen.screens.includes(x.code)&&(x.group===group||(group==='HO'&&x.group==='PO')));return link?[{label,href:screenPath(link.code,link.case?chosen:undefined),current:label===lit}]:[]});
    const panel=isList?<div data-case-board={s.code}><Cases key={s.code} find={s.code==='IN-3'} play={play} sheet/></div>:leftShown?(wave?<Layers/>:<aside className={css.leftWing}><div className={css.eyebrow}>Workspace views</div><div className={css.wingHeading}>{sentence(s.view??groupTitles[s.group])}</div><div className={css.navList}>{groupLinks.map(x=><a href={target(x)} key={x.code} aria-current={x.code===s.code?'page':undefined}><i aria-hidden="true"/><span>{sentence(x.name.split(': ').at(-1)!)}</span></a>)}</div></aside>):
      rightShown?(wave?<Findings patient={p!}/>:working?<SessionPanel screen={s}/>:<RecordPane key={s.code+(p?.slug??'')} screen={s} patient={p}/>):null;
    // The Layers panel's switches stand in the room as the layer marks, so it has no chip there.
    const folded=chips.filter(c=>!(wave&&c.id===left.id)).map(c=>({id:c.id,name:(c.id===left.id?left:right).name,marker:marker(c),open:()=>setStack(raise(stack,c.id))}));
    return <PhoneRoom screen={s} patient={p} stages={stages} views={views} group={groupTitles[s.group]} title={head}
      panelName={isList?head:(leftShown?left:right).name} panel={panel} sheetMark={isList?fixed('sheet'):leftShown??rightShown} chips={folded} list={isList} play={s.code==='IN-2'?play:undefined}
      layers={wave?layerNames.map((name,i)=>({name,icon:<LayerIcon n={i}/>})):[]} trace={schematic}
      previous={isList?undefined:{href:prev?target(prev):screenPath('IN-2'),label:prev?prev.name:'Cases'}}
      next={isList?undefined:{href:s.code==='IN-1'?screenPath('IN-2'):next?target(next):screenPath('IN-2'),label:s.code==='IN-1'?'Enter workspace':next?next.name:'Return to cases'}}
      limits={needsLimits?screenPath('SY-1',p):undefined} tools={tools?<SessionTools screen={s} inPanel/>:null} strip={dockedTools?<SessionTools screen={s} inPanel/>:undefined} beat={beat} slot={slot} open={open}/>;
  }
  // At the medium breakpoint and wider the room is the window: the top line carries
  // the view, the patient, the case number and the Demo data chip; the title is the
  // heading of the open main panel and the links stand in its foot. (Below medium
  // the branch above has already returned the phone room.)
  const stages=<nav aria-label="Case stages">{navStage.map(([label,group])=>{
      const link=group==='IN'?byCode('IN-2'):screens.find(x=>chosen.screens.includes(x.code)&&(x.group===group||(group==='HO'&&x.group==='PO')));
      return link&&<a key={group} href={screenPath(link.code,link.case?chosen:undefined)} aria-current={label===lit?'step':undefined}>{label}</a>})}</nav>;
  const index=<button className={css.indexButton} onClick={e=>open('index',e.currentTarget)} aria-haspopup="dialog"><span className={css.gridIcon} aria-hidden="true"/>Screen index</button>;
  const views=p&&s.group==='FI'&&<nav className={css.viewBar} aria-label="Findings views">{[['Rhythm','FI-4'],['Flow','FI-7'],['Structure','FI-9']].filter(([,code])=>p.screens.includes(code)).map(([label,code])=><a key={code} href={screenPath(code,p)} aria-current={label.toLowerCase()===s.view?'page':undefined}>{label}</a>)}</nav>;
  const limits=needsLimits&&<a className={css.limitsLink} href={screenPath('SY-1',p)}>Model limits</a>;
  // A folded panel's chip says its panel is closed and names the place the panel opens
  // in; that place carries the name as its id while the panel is open.
  const folds=chips.map(c=><button key={c.id} className={css.fold} {...marker(c)} aria-expanded={false} aria-controls={placeId(c.id)} onClick={()=>{pressed.current=c.id;setStack(raise(stack,c.id))}}>{(c.id===left.id?left:right).name} <span aria-hidden="true">+</span></button>);
  const heading=<h1 tabIndex={-1}>{head[0].toUpperCase()+head.slice(1)}</h1>;
  const title=<><div className={css.eyebrow}>{groupTitles[s.group]} <b>/</b> {s.view??'Overview'}</div>{heading}</>;
  const links=!isList&&<div className={css.workflow} data-key-part={candidate?'workflow':undefined}><a className={standingWave?undefined:css.quietLink} href={prev?target(prev):screenPath('IN-2')}><Arrow back/>{prev?prev.name:'Cases'}</a>
        {standingWave&&heading}<a className={standingWave?undefined:css.next} href={s.code==='IN-1'?screenPath('IN-2'):next?target(next):screenPath('IN-2')}>{s.code==='IN-1'?'Enter workspace':next?next.name:'Return to cases'}<Arrow/></a></div>;
  // The open main panel's place carries the heading and the foot, outside the panel's
  // own section; with one panel open, that one's place does.
  const panelHead=!standingWave&&<div className={css.panelHead} data-key-part={candidate?'head':undefined}>{title}{p&&<small>{p.procedure} · {p.status}</small>}</div>;
  // At medium (the lead's rulings of 9:31 and 9:36 PM MT, 4 December 2026) the foot's four
  // items stand, in the markup and in the same order, first in the row under the top line,
  // before the fold chips and ending against them, and the panel has no foot. At wide the
  // foot stays in the panel.
  const footInRow=band==='medium'&&!isList;
  // In a wide window under 940 high, with the main panel open, what explains leaves the pinned foot and ends the box
  // that scrolls in that panel: the working copy, then Model limits last. The foot keeps the screen's two links. At 940
  // and above, in the medium room and where the panel is folded, the foot is as it was.
  const copy=tools&&<SessionTools screen={s} inPanel={!footInRow}/>;
  const caseHome=s.code==='FI-1'&&p?.slug===demo.slug&&band==='wide';
  const explainsInPane=band==='wide'&&short&&!standingWave&&!caseHome&&!isList&&!!rightShown;
  const footItems=<>{links}{!explainsInPane&&limits}{!explainsInPane&&copy}</>;
  const tail=explainsInPane?<>{copy}{needsLimits&&<a className={css.limitsLink} data-pane-limits="true" href={screenPath('SY-1',p)}>Model limits</a>}</>:undefined;
  const panelFoot=footInRow||standingWave||caseHome?undefined:<div className={css.panelFoot} data-key-part={candidate?'foot':undefined}>{footItems}</div>;
  const onLeft=!rightShown,leftHead=onLeft?panelHead:undefined,leftFoot=onLeft?panelFoot:undefined;
  const leftCaliper=s.code==='FI-10'&&band==='wide'&&!!leftShown&&!!rightShown&&p?.screens.includes(s.code);
  const viewLinks=groupLinks.map(x=><a href={target(x)} key={x.code} aria-current={x.code===s.code?'page':undefined}><i aria-hidden="true"/><span>{sentence(x.name.split(': ').at(-1)!)}</span></a>);
  const viewList=<div className={css.navList} data-key-part={candidate?'views-list':undefined} data-structure-links={leftCaliper||undefined}>{leftCaliper?<div>{viewLinks}</div>:viewLinks}</div>;
  const viewsPane=leftShown&&<aside className={css.leftWing} data-key-side={candidate?'left':undefined} data-key-role={candidate?'views':undefined} id={placeId(left.id)} data-panel-place={onLeft?'true':undefined} {...leftShown} data-room-glass={caseHome?undefined:'left'}>{leftHead}{caseHome?<CaseStory patient={p!}>{viewList}</CaseStory>:s.code==='HO-2'&&p?.slug===demo.slug&&rightShown?<details data-sheet-nav="true"><summary>Handoff views</summary>{viewList}</details>:<><div className={css.eyebrow}>Workspace views</div><div className={css.wingHeading} data-key-part={candidate?'views-heading':undefined}>{sentence(s.view??groupTitles[s.group])}</div>{viewList}</>}
    {leftFoot}</aside>;
  const identity=<div className={css.context}>{p&&<><span>{p.patient}</span><span>Case {p.id}</span></>}<DemoChip open={chip=>open('demo',chip)}/></div>;
  return <>
    <header className={css.topline} data-room="true" {...fixed('chrome')}><Mark/>{stages}
      {views}
      {standingWave&&p?<div data-slab-identity=""><small data-slab-status="">{p.procedure} · {p.status}</small>{identity}</div>:identity}
      {index}
      {(footInRow||folds.length>0)&&<div className={css.folds}>{footInRow&&<div className={css.footRow}>{footItems}</div>}{folds}</div>}
    </header>
    <main className={css.workmain} data-key-family={candidate?s.group:undefined} data-key-patient={candidate?(p?.slug??'none'):undefined} data-screen={s.code} data-wave={wave?'true':undefined} data-room="true" data-slab-room={standingWave||undefined} data-compact-wave={compactWave||undefined}>
      {isList?<><div className={css.directoryStage}><Stage mark useSlot={slot} code={s.code} state={s.heartState}/></div>
        {boardShown&&<div className={css.caseBoard} id={placeId(board.id)} data-panel-place="true" data-pointer-glass="true" {...boardShown} data-room-glass="board">{panelHead}<Cases key={s.code} find={s.code==='IN-3'} play={play}/></div>}</>:
      <div className={css.wings} data-key-row={candidate?'':undefined} ref={setWings} data-case-home={caseHome||undefined}>
        {leftShown&&(wave?<div className={css.layerWing} id={placeId(left.id)} data-slab={standingWave?'left':undefined} data-panel-place={onLeft?'true':undefined} {...(onLeft?leftShown:{})}>{leftHead}<Layers layout={onLeft?undefined:leftShown}/>{leftFoot}</div>:leftCaliper?
          <div className={structure.stack} data-structure-stack="true">{viewsPane}<StructureTools screen={s.code} caseId={p!.slug} glass/></div>:viewsPane)}
        <Stage mark useSlot={slot} code={s.code} state={s.heartState}/>
        {rightShown&&<div className={css.rightWing} data-key-side={candidate?'right':undefined} data-key-role={candidate?right.id:undefined} id={placeId(right.id)} data-panel-place="true" data-pointer-glass="true" data-slab={standingWave?'right':undefined} {...rightShown} data-room-glass={wave||caseHome||(working&&s.code==='HO-2')?undefined:'right'}>{panelHead}{wave?<Findings patient={p!} tail={tail}/>:working?<SessionPanel screen={s} headed tail={tail}/>:<RecordPane key={s.code+(p?.slug??'')} screen={s} patient={p} caseColumn={caseHome} toolsElsewhere={leftCaliper} tail={tail}/>}{panelFoot}</div>}
        {caseHome&&<StudyEntrances patient={p!}/>}
      </div>}
      {caseHome&&<section aria-label="Case actions" data-case-utilities=""><CaseRecordActions/>{links}{limits}{copy}</section>}
      {wave?<WaveTransport rail={standingWave?{links,copy}:undefined}/>:<div className={css.beatRow}><BeatLine beat={beat} trace={schematic}/></div>}
    </main>
    <footer className={css.bottomline} {...fixed('chrome')}><span><i/> {p?<>Invented case <b>/</b> {p.id}</>:'Demo workspace'}</span><span>{signed.name} <b>/</b> {signed.role}</span></footer>
    {standingWave&&<RoomAir/>}
  </>;
}
