import React,{useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {fixturePaths,inspectWall} from '../engine/index.mjs';
import type {PlanPaths,WallPoint} from '../engine/index.mjs';
import {demo,screenPath} from './routes';
import type {Session} from './caseSession';
import {WallPointEditor,type DrawChart} from './WallPointEditor';
import type {WallBook,WallAction} from './wallPoint';
import css from '../ui/session.module.css';

// Draw a compact flat diagram directly from the first engine layer. These
// coordinates are NOT registered to the 3D heart, its UVs or its normals.
function diagram(){
  const {dimensions:[width,height],tissue,channel}=inspectWall(demo.slug);
  const zones=['','',''];
  for(let y=0;y<height;y++)for(let x=0;x<width;){
    const category=(i:number)=>channel[y*width+i]>0?2:tissue[y*width+i]>0?1:0;
    const group=category(x);let end=x+1;while(end<width&&group===category(end))end++;
    if(group)zones[group]+='M'+(x-.5)+' '+(y-.5)+'h'+(end-x)+'v1h-'+(end-x)+'Z';
    x=end;
  }
  return {width,height,zones};
}
const scope='Recorded lines and editable sketches use wall-chart coordinates. They are not drawn on the 3D heart.';
const legend='A flat, invented wall in millimetres. Light bands mark its channels. These coordinates are not positions on the 3D heart.';
type Props={session:Session,book:WallBook,dispatch:React.Dispatch<WallAction>,phone?:boolean};
export function WallSketch({session:s,book,dispatch,phone}:Props){
  const [expanded,setExpanded]=useState(false);
  const workspace=phone&&expanded,trigger=useRef<HTMLButtonElement>(null),returnY=useRef<number|null>(null);
  useLayoutEffect(()=>{if(expanded&&workspace)trigger.current?.focus({preventScroll:true});if(!expanded&&returnY.current!==null){
    window.scrollTo({top:returnY.current,behavior:'instant'});trigger.current?.focus({preventScroll:true});returnY.current=null;
  }},[expanded,workspace]);
  const button=<button ref={trigger} data-guide-target={expanded?'close-chart':'open-chart'} className={css.action} aria-expanded={expanded} onClick={()=>{
    if(!expanded&&phone)returnY.current=window.scrollY;setExpanded(!expanded)
  }}>{expanded?'Close':'Open'} wall chart</button>;
  const title=<h3>Wall-chart sketch</h3>;
  return <>{!workspace&&<p>{scope}</p>}<section data-wall-workspace={workspace?'phone':undefined} className={css.study}>
    {workspace?<><p data-wall-scope="">{scope}</p><header className={css.chartTitle}>{title}{button}</header></>:<>{title}{button}</>}
    {expanded&&<Editor session={s} book={book} dispatch={dispatch} phone={phone}/>}
  </section></>;
}
function Editor({session:s,book,dispatch,phone}:Props){
  const {width,height,zones}=useMemo(diagram,[]);
  const field=useRef<SVGSVGElement>(null);
  const firstEndpoint=useRef<HTMLInputElement>(null),keyboardCopy=useRef(false);
  const [editing,setEditing]=useState<WallBook|null>(null),toggle=useRef<HTMLButtonElement>(null),add=useRef<HTMLButtonElement>(null);
  const [start,setStart]=useState<WallPoint|null>(null),[coords,setCoords]=useState(['','','','']),[notice,say]=useState('');
  const paths=useMemo(()=>s.selected==='sketch'?s.sketch!:fixturePaths(s.selected==='none'?'baseline':s.selected),[s.selected,s.sketch]);
  useEffect(()=>{setStart(null);setCoords(['','','','']);say('')},[s.selected]);
  // Keyboard activation replaces the Make command. Continue at the real
  // first field; touch creates a copy without summoning a numeric keyboard.
  useLayoutEffect(()=>{if(keyboardCopy.current&&s.selected==='sketch'){
    firstEndpoint.current?.focus({preventScroll:true});keyboardCopy.current=false;
  }},[s.selected]);
  const edit=(p:PlanPaths)=>dispatch({type:'editSketch',paths:p});
  const save=(a:WallPoint,b:WallPoint)=>{
    if(a[0]===b[0]&&a[1]===b[1]){say('Choose two different chart points.');return}
    if(paths.length>=64){say('Remove a line before adding another.');return}
    edit([...paths,[a,b]]);setStart(null);setCoords(['','','','']);say('Line added to the sketch.');
  };
  const tap=(e:React.PointerEvent<SVGSVGElement>)=>{
    if(s.selected!=='sketch'||e.button!==0||!e.isPrimary)return;
    const svg=field.current,mat=svg?.getScreenCTM();if(!svg||!mat)return;
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(mat.inverse());
    const at:WallPoint=[Math.max(0,Math.min(width-1,Math.round(p.x))),Math.max(0,Math.min(height-1,Math.round(p.y)))];
    if(!start){setStart(at);say('Start at '+at.join(', ')+'. Choose the end point.')}else save(start,at);
  };
  const draw:DrawChart=(events,shown,marks)=><svg data-guide-target="wall-chart" className={css.chart} ref={field} viewBox={[-.5,-.5,width,height].join(' ')} role="img" aria-label="Invented wall chart with channels and selected strokes" {...events}>
      <path d={zones[1]} fill="#504c41"/><path d={zones[2]} fill="#a29470"/>
      {shown.map((path,i)=><polyline key={i} points={path.map(p=>p.join(',')).join(' ')} fill="none" stroke="#f4d0aa" strokeLinecap="round" strokeWidth="1.1"/>)}{marks}</svg>;
  const finish=(message:string)=>{setEditing(null);say(message);requestAnimationFrame(()=>(toggle.current?.disabled?add.current:toggle.current)?.focus())};
  const point=editing===book&&s.selected==='sketch';
  const test=<a className={phone?css.testSketch:undefined} href={screenPath('PL-3',demo)}>Test this sketch →</a>;
  const chart=draw({onPointerUp:tap},paths,start&&<circle cx={start[0]} cy={start[1]} r="1.5" fill="#eee7da"/>);
  const endpoints=s.selected==='sketch'&&<form id="wall-endpoints" onSubmit={e=>{e.preventDefault();const n=coords.map(Number);save([n[0],n[1]],[n[2],n[3]])}}>
        <div className={css.coordinates}>{['Start u','Start v','End u','End v'].map((name,i)=><label className={css.field} key={name}>{phone?<span>{name} <span className={css.fieldUnit}>(mm)</span></span>:name+' (mm)'}<input ref={i===0?firstEndpoint:undefined} type="number" min={0} max={i%2?height-1:width-1} required step="1" value={coords[i]} onChange={e=>setCoords(c=>c.map((v,j)=>j===i?e.target.value:v))}/></label>)}</div>
        <p className={css.endpointHelp}>Tap the start and end on the chart, or enter both points above. Only this sketch changes.</p>
      </form>;
  const key=<details className={css.chartKey}><summary>Chart key</summary><p>{legend}</p></details>;
  // A native click performs its default action after React's commit. Never
  // recycle a live copy/continue target as the newly associated submitter.
  const actions=s.selected!=='sketch'?<>{s.sketch?<button key="resume" type="button" className={css.action} onClick={e=>{keyboardCopy.current=!!phone&&e.detail===0;dispatch({type:'choose',version:'sketch'})}}>Continue wall sketch</button>:<button key="make" type="button" data-guide-target="edit-chart" className={css.action} onClick={e=>{keyboardCopy.current=!!phone&&e.detail===0;edit(paths)}}>Make an editable sketch</button>}{phone&&key}</>:<>
      <button key="add" ref={add} form="wall-endpoints" type="submit" className={css.action}>Add line to sketch</button>
      {start&&<button className={css.action} onClick={()=>{setStart(null);say('Unfinished line cancelled.')}}>Cancel unfinished line</button>}
      {paths.length>0&&<button className={css.action} onClick={()=>{edit(paths.slice(0,-1));setStart(null);say('Last line removed.')}}>Remove last line</button>}
      <p role="status">{notice||'Editable sketch · '+paths.length+' lines'}</p>{!phone&&test}
      <div className={phone?css.chartExtras:undefined}><button ref={toggle} type="button" className={css.action} disabled={!paths.length} onClick={()=>{setStart(null);setEditing(book)}}>Edit existing point</button>{phone&&key}</div>
    </>;
  const pointEditor=<WallPointEditor book={book} draw={draw} dispatch={dispatch} finish={finish} chartKey={phone?key:null}/>;
  if(phone)return <>{point?pointEditor:<>{chart}<div key="line-controls" className={css.chartControls} data-wall-editor={s.selected==='sketch'?'editable':undefined}>{endpoints}{actions}</div></>}
    <footer className={css.chartFooter}>{s.selected==='sketch'?<><span>{point?'Tests applied lines, not the preview.':'Study the applied sketch.'}</span>{test}</>:<span>{s.selected==='none'?'No plan selected.':'Recorded wall chart.'} {s.sketch?'Continue your sketch to edit.':'Make an editable sketch to add lines.'}</span>}</footer></>;
  return <><p>{legend}</p>{point?<div data-wall-editor="editable" className={css.editor}>{pointEditor}</div>:<>
    <div data-wall-editor={s.selected==='sketch'?'editable':undefined} className={css.editor}>{chart}{endpoints}</div>{actions}</>}</>;
}
