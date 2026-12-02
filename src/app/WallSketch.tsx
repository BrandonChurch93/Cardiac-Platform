import React,{useEffect,useMemo,useRef,useState} from 'react';
import {fixturePaths,inspectWall} from '../engine/index.mjs';
import type {PlanPaths,WallPoint} from '../engine/index.mjs';
import {demo,screenPath} from './routes';
import type {Action,Session} from './caseSession';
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
export function WallSketch({session:s,dispatch}:{session:Session,dispatch:React.Dispatch<Action>}){
  const [expanded,setExpanded]=useState(false);
  return <section className={css.study}><h3>Wall-chart sketch</h3>
    <button data-guide-target={expanded?'close-chart':'open-chart'} className={css.action} aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?'Close':'Open'} wall chart</button>
    {expanded&&<Editor session={s} dispatch={dispatch}/>}
  </section>;
}
function Editor({session:s,dispatch}:{session:Session,dispatch:React.Dispatch<Action>}){
  const {width,height,zones}=useMemo(diagram,[]);
  const field=useRef<SVGSVGElement>(null);
  const [start,setStart]=useState<WallPoint|null>(null),[coords,setCoords]=useState(['','','','']),[notice,say]=useState('');
  const paths=useMemo(()=>s.selected==='sketch'?s.sketch!:fixturePaths(s.selected==='none'?'baseline':s.selected),[s.selected,s.sketch]);
  useEffect(()=>{setStart(null);setCoords(['','','','']);say('')},[s.selected]);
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
  return <><p>A flat, invented wall in millimetres. Light bands mark its channels. These coordinates are not positions on the 3D heart.</p>
    <div data-wall-editor={s.selected==='sketch'?'editable':undefined} className={css.editor}>
    <svg data-guide-target="wall-chart" className={css.chart} ref={field} viewBox={[-.5,-.5,width,height].join(' ')} onPointerUp={tap} role="img" aria-label="Invented wall chart with channels and selected strokes">
      <path d={zones[1]} fill="#504c41"/><path d={zones[2]} fill="#a29470"/>
      {paths.map((path,i)=><polyline key={i} points={path.map(p=>p.join(',')).join(' ')} fill="none" stroke="#f4d0aa" strokeLinecap="round" strokeWidth="1.1"/>)}
      {start&&<circle cx={start[0]} cy={start[1]} r="1.5" fill="#eee7da"/>}
    </svg>
    {s.selected==='sketch'&&<form id="wall-endpoints" onSubmit={e=>{e.preventDefault();const n=coords.map(Number);save([n[0],n[1]],[n[2],n[3]])}}>
        <div className={css.coordinates}>{['Start u','Start v','End u','End v'].map((name,i)=><label className={css.field} key={name}>{name} (mm)<input type="number" min={0} max={i%2?height-1:width-1} required step="1" value={coords[i]} onChange={e=>setCoords(c=>c.map((v,j)=>j===i?e.target.value:v))}/></label>)}</div>
        <p className={css.endpointHelp}>Tap the start and end on the chart, or enter both points above. Only this sketch changes.</p>
      </form>}</div>
    {s.selected!=='sketch'?<>{s.sketch?<button className={css.action} onClick={()=>dispatch({type:'choose',version:'sketch'})}>Continue wall sketch</button>:<button data-guide-target="edit-chart" className={css.action} onClick={()=>edit(paths)}>Make an editable sketch</button>}</>:<>
      <button form="wall-endpoints" type="submit" className={css.action}>Add line to sketch</button>
      {start&&<button className={css.action} onClick={()=>{setStart(null);say('Unfinished line cancelled.')}}>Cancel unfinished line</button>}
      {paths.length>0&&<button className={css.action} onClick={()=>{edit(paths.slice(0,-1));setStart(null);say('Last line removed.')}}>Remove last line</button>}
      <p role="status">{notice||'Editable sketch · '+paths.length+' lines'}</p><a href={screenPath('PL-3',demo)}>Test this sketch →</a>
    </>}
  </>;
}
