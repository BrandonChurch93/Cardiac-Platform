import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {config,demo,screenPath} from './routes';
import {recordSig,type Action,type Session} from './caseSession';
import {flags,selectedContour,type Flag} from './intake';
import {contourId,outside,pixels,type Slice,type Segment} from './sliceMesh';
import {Dialog} from '../ui/chrome';
import {chooseOutlineDock} from './outlineDock';
import room from '../ui/room.module.css';
import css from '../ui/session.module.css';

const w=config.cases.wren,m=w.scans.mri,count=m.slices.value;
type Props={s:Session,dispatch:React.Dispatch<Action>,code:string};
const labels={correct:'Reconstructed edge',keep:'Proposed outline',hold:'Held for recheck'};
const proposalKey='Amber: proposed outline',referenceKey='Mint: reconstructed edge';
const decisionHelp='“Review next flagged item” applies the reconstructed edge and advances. Keep the proposal instead, or hold the item to block signing.';
const samples=Array.from({length:config.scanStack.fallbackSlices},(_,i)=>1+Math.round(i*(count-1)/(config.scanStack.fallbackSlices-1)));
function Sheet({index,flag,dispatch,onReady,onPaint}:{index:number,flag?:Flag,dispatch:Props['dispatch'],onReady?:(ready:boolean)=>void,onPaint?:(n:number)=>void}){
  const [data,setData]=useState<Slice|null>(null),[error,setError]=useState(false),[layer,setLayer]=useState('both');const canvas=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{let alive=true;setError(false);import('./loadSlice').then(m=>{if(alive)setData(m.localSlice(index,count))}).catch(()=>{if(alive)setError(true)});return()=>{alive=false}},[index]);
  const slice=data?.index===index?data:null;
  useLayoutEffect(()=>{onReady?.(false);if(!slice||!canvas.current)return;
    const ctx=canvas.current.getContext('2d');if(!ctx){setError(true);return}
    const size=canvas.current.width,img=ctx.createImageData(size,size);img.data.set(pixels(slice,size));ctx.putImageData(img,0,0);
    if(flag){const lines=slice.lines[flag.mesh]??[];if(!lines.length){setError(true);return}
      const shift=lines.map(([a,b,c,d])=>[a+flag.dx,b+flag.dz,c+flag.dx,d+flag.dz] as Segment);
      const paint=(list:Segment[],color:string,pattern:number[])=>{const scale=size/(2*slice.rad);ctx.save();ctx.translate(size/2,size/2);ctx.scale(scale,scale);ctx.strokeStyle=color;ctx.lineWidth=1.5/scale;ctx.setLineDash(pattern);ctx.beginPath();
        for(const [a,b,c,d] of list){ctx.moveTo(a,b);ctx.lineTo(c,d)}ctx.stroke();ctx.restore()};
      if(layer!=='image'){if(layer!=='reference')paint(shift,'#e7a26e',[]);if(layer!=='proposal')paint(lines,'#a9ead7',[])}
      dispatch({type:'seen',e:{id:flag.id,slice:index,mesh:flag.mesh,segments:lines.length,hash:contourId(lines),proposalHash:contourId(shift)}});
    }onReady?.(true);onPaint?.(index);
  },[slice,flag,layer,dispatch]);
  return <figure className={css.sliceFrame}><div><span>Atlas section</span><strong>Synthetic</strong></div>
    <canvas ref={canvas} width="176" height="176" data-slice={slice?.index} data-exterior={slice&&contourId(slice.lines[outside])} role="img" aria-label={'Synthetic cross-section '+index+(flag?', '+flag.label+' outlines':'')}/>
    <figcaption>{error?'Section unavailable. No review decision can be made.':slice?'Slice '+index+' / '+count+' · rest plane y '+slice.y.toFixed(2)+' mm':'Computing atlas cross-section…'}</figcaption>
    {flag&&<label className={css.field}>Outline display<select value={layer} onChange={e=>setLayer(e.target.value)}><option value="both">Compare both outlines</option><option value="reference">Reconstructed edge only</option><option value="proposal">Proposed outline only</option><option value="image">Grayscale section only</option></select></label>}
  </figure>;
}
export function ReviewLog({s}:{s:Session}){
  if(!Object.keys(s.intake.decisions).length)return null;
  return <details className={css.disclosure}><summary>Outline decisions from this sitting</summary><ol className={css.flagLog}>{flags.map(f=>{const r=s.intake.decisions[f.id];return <li key={f.id}>{f.id} · Slice {f.slice} · {f.label}<br/>{r?r.history.map(x=>labels[x]).join(' → ')+' · '+(selectedContour(r)??'unresolved'):'Not yet reviewed'}</li>})}</ol></details>;
}
export function TwinIntake({s,dispatch,code}:Props){
  const [ready,setReady]=useState(false),scan=s.intake.series==='mri',f=flags.find(f=>f.id===s.intake.flag)!;
  const [replay,setReplay]=useState(-1),[painted,setPainted]=useState(0);
  const [alternatives,setAlternatives]=useState(false),choiceTrigger=useRef<HTMLButtonElement>(null);
  const notes=useRef<HTMLDivElement>(null),restoreY=useRef<number|null>(null);
  const openChoices=()=>{restoreY.current=window.scrollY;setAlternatives(true)};
  const dockChoices=(dialog:HTMLDialogElement)=>{
    const legend=notes.current,trigger=choiceTrigger.current,canvas=legend?.parentElement?.querySelector('canvas'),header=document.querySelector('.'+room.context);
    if(!legend||!trigger||!canvas||!header||!window.matchMedia('(max-width:650px)').matches)return;
    dialog.dataset.outlineDock='upper';const upper=dialog.getBoundingClientRect();dialog.dataset.outlineDock='lower';
    const lower=dialog.getBoundingClientRect(),scroll=window.scrollY;
    const place=chooseOutlineDock({safe:{top:header.getBoundingClientRect().bottom,bottom:lower.bottom},upper,lower,
      protected:[canvas,...legend.children].map(el=>el.getBoundingClientRect()),trigger:trigger.getBoundingClientRect(),scroll,
      maxScroll:Math.max(0,(document.scrollingElement?.scrollHeight??innerHeight)-document.documentElement.clientHeight)});
    dialog.dataset.outlineDock=place.side;
    if(place.delta)window.scrollTo({top:scroll+place.delta,behavior:'instant'});
  };
  const dismissChoices=()=>{const y=restoreY.current;restoreY.current=null;setAlternatives(false);requestAnimationFrame(()=>{
    if(y!==null&&window.scrollY!==y)window.scrollTo({top:y,behavior:'instant'});choiceTrigger.current?.focus({preventScroll:true});
  })};
  useEffect(()=>{if(replay<0||s.twin!=='scan'||s.intake.slice!==samples[replay]||painted!==samples[replay])return;
    const timer=setTimeout(()=>{if(replay+1===samples.length){setReplay(-1);return}setReplay(replay+1);dispatch({type:'slice',index:samples[replay+1]})},140);return()=>clearTimeout(timer)
  },[replay,painted,s.twin,s.intake.slice,dispatch]);
  function chooseSlice(index:number){setReplay(-1);dispatch({type:'slice',index})}
  const go=(code:string,text:string)=><a className={css.actionLink} href={screenPath(code,demo)}>{text} →</a>;
  if(code==='TW-1'||code==='TW-2')return <>
    {code==='TW-2'?<><p>{demo.patient} · {demo.id}</p><dl>{[['Demo procedure',w.patient.procedure.value],['Pumping strength',w.patient.pumpingStrength.value+w.patient.pumpingStrength.unit],['Recorded rhythm',w.patient.badRhythmBeatLength.value+' '+w.patient.badRhythmBeatLength.unit],['Last month’s shocks',w.patient.shocksLastMonth.value],['Medication history',w.patient.drugs.value.join(' · ')]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></>:null}
    <h3>{m.type.value}</h3><p>{count} slices · {m.sharpness.value} {m.sharpness.unit} recorded sharpness · {w.scans.taken.value}</p><p>Recorded coverage: whole heart. Demo verdict: usable.</p>
    <p>{m.deviceGlareSlices.label}. The record does not identify their indices. The viewer reconstructs synthetic sections from this app’s heart mesh; it contains no patient images.</p>
    <details className={css.disclosure}><summary>Supporting series: {w.scans.ct.type.value}</summary><p>{w.scans.ct.purpose.value}. Description only; no CT volume is supplied.</p></details>
    {s.twin==='scan'&&scan?<p role="status">Demo MRI selected for this working copy.</p>:<button className={css.action} onClick={()=>dispatch({type:'useMRI'})}>{s.twin==='scan'?'Select demo MRI series':'Start new MRI intake in this tab'}</button>}
    {code==='TW-1'&&go('TW-2','Read case brief')}{scan&&s.twin==='scan'&&go('TW-3','Reconstruct a synthetic slice')}
  </>;
  if(!scan)return <>{go('TW-1','Select the demo MRI series first')}</>;
  if(s.twin==='signed'){const sig=recordSig('twin-signed');return <><p role="status">{[sig.what,sig.who,sig.when].join('. ')}</p><ReviewLog s={s}/>{go('FI-1','Open findings')}</>}
  if(s.twin==='scan')return <><Sheet index={s.intake.slice} dispatch={dispatch} onReady={setReady} onPaint={setPainted}/>
    <label className={css.field}>Reconstructed slice · {s.intake.slice} / {count}<input aria-label="Reconstructed slice" type="range" min="1" max={count} value={s.intake.slice} onChange={e=>chooseSlice(Number(e.target.value))}/></label>
    <div className={css.sliceButtons}><button disabled={s.intake.slice<=1} onClick={()=>chooseSlice(s.intake.slice-1)}>Previous slice</button><button disabled={s.intake.slice>=count} onClick={()=>chooseSlice(s.intake.slice+1)}>Next slice</button>
    <button onClick={()=>{if(replay>=0)setReplay(-1);else{setReplay(0);dispatch({type:'slice',index:samples[0]})}}}>{replay<0?'Replay sample stack':'Stop sample replay'}</button></div>
    <p>{replay<0?'Replay samples '+samples.length+' representative sections from the full stack.':'Sample '+(replay+1)+' of '+samples.length+' · playback waits for each computed section.'}</p>
    <p>Computed from the exterior and chamber meshes at rest. Gray levels are invented, not MRI measurements.</p>
    <button data-guide-target="open-review" disabled={!ready} className={css.action} onClick={()=>dispatch({type:'openReview'})}>Open recorded review</button></>;
  const correctionOnly=flags.every(x=>s.intake.decisions[x.id]?.decision==='correct');
  const offsetNote=`. The proposal is deliberately offset by (${f.dx}, ${f.dz}) mm in this model plane.`;
  return <div className={css.reviewFlow}><dl className={css.reviewCounts}><div><dt>Recorded accepted</dt><dd>{w.twinReview.accepted.value}</dd></div><div><dt>Still to review</dt><dd>{s.remaining}</dd></div></dl>
    {code==='TW-3'&&go('TW-4','Continue to twin review')}
    <p className={css.fixtureNote}>Four authored review fixtures. The record gives a count, not the individual slice indices or errors.</p>
    <label className={css.field}>Inspect flagged outline<select value={f.id} onChange={e=>dispatch({type:'focusFlag',id:e.target.value})}>{flags.map(x=><option key={x.id} value={x.id}>{x.id} · Slice {x.slice} · {x.label}</option>)}</select></label>
    <Sheet key={f.id} index={f.slice} flag={f} dispatch={dispatch} onReady={setReady}/>
    <div role="group" aria-label="Outline decisions" aria-describedby="outline-decision-help" className={css.sliceButtons}>
      <button disabled={!ready||!s.intake.seen[f.id]} data-guide-target="review-item" onClick={()=>dispatch({type:'decide',id:f.id,decision:'correct'})}>Review next flagged item</button>
      {/* Opening a description is not a decision. Keep this focus-return
          target mounted and enabled while the next section paints. */}
      <button ref={choiceTrigger} className={css.phoneAlternative} aria-label="Keep/hold alternatives" aria-haspopup="dialog" aria-expanded={alternatives} onClick={openChoices}>Keep/hold</button>
      {([['keep','Keep proposed outline'],['hold','Hold for recheck']] as const).map(([decision,text])=><button key={decision} className={css.wideAlternative} disabled={!ready||!s.intake.seen[f.id]} onClick={()=>dispatch({type:'decide',id:f.id,decision})}>{text}</button>)}
    </div>
    {alternatives&&<Dialog title="Other outline decisions" close={dismissChoices} onShow={dockChoices} describedBy="outline-choice-context outline-choice-notes">
      <p id="outline-choice-context">{f.id} · Slice {f.slice} · {f.label}. Keep the proposal, or leave this outline unresolved for recheck.</p>
      <span hidden id="outline-choice-notes">{`${proposalKey} · ${referenceKey}${offsetNote} ${decisionHelp}`}</span>
      <div className={css.sliceButtons+' '+css.choiceDialog}>{([['keep','Keep proposed outline'],['hold','Hold for recheck']] as const).map(([decision,text])=><button key={decision} disabled={!ready||!s.intake.seen[f.id]} onClick={()=>{dismissChoices();dispatch({type:'decide',id:f.id,decision})}}>{text}</button>)}</div>
    </Dialog>}
    <div ref={notes} className={css.reviewNotes}><p id="outline-legend"><span className={css.proposed}>{proposalKey}</span>{' · '}<span className={css.reference}>{referenceKey}</span>{offsetNote}</p>
    <p id="outline-decision-help">{decisionHelp}</p></div>
    <ReviewLog s={s}/>
    {!s.remaining&&<><p>{correctionOnly?'All four reconstructed outlines were accepted. No signature has been added.':'A shifted proposal was kept. Reinspect it before applying the recorded four-correction sign-off.'}</p>{correctionOnly&&<><p>Uses the original demo sign-off: {recordSig('twin-signed').who} · {recordSig('twin-signed').when}.</p><button data-guide-target="load-twin-record" className={css.action} onClick={()=>dispatch({type:'signTwin'})}>Sign off the twin</button></>}</>}
  </div>;
}
