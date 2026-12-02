import React,{useEffect,useId,useRef,useState} from 'react';
import type {PlanPaths,WallPoint} from '../engine/index.mjs';
import {changedPaths,lineLength,pickPoint,wallWidth,wallHeight,type Change,type PointPick,type WallBook,type WallAction} from './wallPoint';
import css from '../ui/session.module.css';

type SvgProps=React.SVGProps<SVGSVGElement>;
export type DrawChart=(events:SvgProps,paths:PlanPaths,marks?:React.ReactNode)=>React.ReactNode;
type Draft={pick:PointPick,u:string,v:string};
const draft=(pick:PointPick):Draft=>({pick,u:String(pick.point[0]),v:String(pick.point[1])});
const destination=(d:Draft):WallPoint|null=>{
  if(!d.u.trim()||!d.v.trim())return null;
  const u=Number(d.u),v=Number(d.v);return Number.isFinite(u)&&Number.isFinite(v)&&u>=0&&v>=0&&u<=wallWidth-1&&v<=wallHeight-1?[u,v]:null;
};
const mm=(n:number)=>String(Math.round(n*100)/100);
export function WallPointEditor({book,draw,dispatch,finish,chartKey}:{book:WallBook,draw:DrawChart,dispatch:React.Dispatch<WallAction>,finish:(s:string)=>void,chartKey:React.ReactNode}){
  const paths=book.current!.sketch!;
  const [d,set]=useState<Draft|null>(null),[msg,say]=useState(''),drag=useRef<{id:number,x:number,y:number,before:Draft|null,pick:PointPick,moved:boolean}|null>(null);
  const selector=useRef<HTMLSelectElement>(null),controlId=useId();
  useEffect(()=>{selector.current?.focus();return()=>{drag.current=null}},[]);
  const target=d&&destination(d),moved=d&&target&&changedPaths(book,d.pick,{kind:'move',to:target});
  const preview=moved||paths;
  function apply(change:Change){
    if(!d||!changedPaths(book,d.pick,change))return;
    dispatch({type:'pointEdit',pick:d.pick,change});
    finish(change.kind==='move'?'Point moved in the sketch.':d.pick.path.length===2?'Point and line removed from the sketch.':'Point removed from the sketch.');
  }
  const position=(e:React.PointerEvent<SVGSVGElement>)=>{
    const m=e.currentTarget.getScreenCTM();if(!m)return null;
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());
    return [Math.round(Math.max(0,Math.min(wallWidth-1,p.x))),Math.round(Math.max(0,Math.min(wallHeight-1,p.y)))] as WallPoint;
  };
  function down(e:React.PointerEvent<SVGSVGElement>){
    if(e.button!==0||!e.isPrimary||drag.current)return;
    const m=e.currentTarget.getScreenCTM();if(!m)return;
    const hits=preview.flatMap((p,l)=>p.map(([u,v],i)=>{const a=new DOMPoint(u,v).matrixTransform(m);return{l,i,r:Math.hypot(a.x-e.clientX,a.y-e.clientY)}})).filter(h=>h.r<=22).sort((a,b)=>a.r-b.r);
    if(!hits.length||hits[1]&&Math.abs(hits[0].r-hits[1].r)<0.25){say('Choose a marked point, or use the Control point list.');return}
    const h=hits[0],pick=pickPoint(book,h.l,h.i);if(!pick)return;
    e.preventDefault();selector.current?.focus({preventScroll:true});
    drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,before:d,pick,moved:false};e.currentTarget.setPointerCapture(e.pointerId);
    if(d?.pick.point!==pick.point)set(draft(pick));say('');
  }
  function move(e:React.PointerEvent<SVGSVGElement>){
    const g=drag.current;if(!g||g.id!==e.pointerId)return;
    if(!g.moved&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<3)return;
    const p=position(e);if(!p)return;g.moved=true;set({pick:g.pick,u:String(p[0]),v:String(p[1])});
  }
  function cancel(e:React.PointerEvent<SVGSVGElement>){
    const g=drag.current;if(!g||g.id!==e.pointerId)return;
    drag.current=null;set(g.before);say('Drag cancelled. No point was changed.');
  }
  const chart=draw({style:{touchAction:'none'},onPointerDown:down,onPointerMove:move,onPointerCancel:cancel,onLostPointerCapture:cancel,onPointerUp:e=>{
      if(drag.current?.id!==e.pointerId)return;move(e);drag.current=null;
      if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
    }},preview,preview.flatMap((path,l)=>path.map(([u,v],i)=><circle key={l+':'+i} cx={u} cy={v} r={d?.pick.line===l&&d.pick.index===i?1.7:1.15} stroke="#292722" strokeWidth=".45" fill={d?.pick.line===l&&d.pick.index===i?'#a9ead7':'#f4d0aa'}/>)));
  const cancelEdit=<button className={css.action} onClick={()=>finish('Point edit cancelled.')}>Cancel point edit</button>;
  const select=<select id={controlId} ref={selector} value={d?d.pick.line+':'+d.pick.index:''} onChange={e=>{
      const [l,i]=e.target.value.split(':').map(Number),p=pickPoint(book,l,i);set(p?draft(p):null);say('');
    }}><option value="">Choose a point</option>{paths.map((path,l)=><optgroup key={l} label={'Line '+(l+1)+' · '+mm(lineLength(path))+' mm'}>{path.map(([u,v],i)=><option key={i} value={l+':'+i}>{'Line '+(l+1)+', point '+(i+1)+' · ('+u+', '+v+') mm'}</option>)}</optgroup>)}</select>;
  const controls=<>{chartKey?<><p><label htmlFor={controlId}>Control point</label> · Tap a mark or choose from the list. Drag or enter U and V, then apply.</p><div className={css.field}>{select}</div></>:<><p>Choose an authored point on the flat chart or from the list. Drag it or enter coordinates, then apply the move.</p><label className={css.field}>Control point{select}</label></>}
    {d&&<><div className={css.pointCoords}>{(['u','v'] as const).map((a,i)=><label key={a} className={css.field}>{a.toUpperCase()} (mm)<input type="number" step="any" min={0} max={(i?wallHeight:wallWidth)-1} value={d[a]} onChange={e=>set({...d,[a]:e.target.value})}/></label>)}</div>
      <p>{chartKey?'Line '+(d.pick.line+1)+': '+mm(lineLength(d.pick.path))+(moved?' → '+mm(lineLength(moved[d.pick.line])):'')+' mm · U 0–'+(wallWidth-1)+', V 0–'+(wallHeight-1)+' mm.':<>Line {d.pick.line+1}: {mm(lineLength(d.pick.path))} mm{moved?' → '+mm(lineLength(moved[d.pick.line]))+' mm':''}. Wall bounds: U 0–{wallWidth-1}, V 0–{wallHeight-1} mm.</>}</p>
      {(!target||!moved&&target.some((v,i)=>v!==d.pick.point[i]))&&<p role="status">Use coordinates inside the wall, distinct from the neighbouring point.</p>}
      <button className={css.action} disabled={!moved} onClick={()=>target&&apply({kind:'move',to:target})}>Apply move</button>
      <button className={css.action} disabled={!changedPaths(book,d.pick,{kind:'remove'})} onClick={()=>apply({kind:'remove'})}>{d.pick.path.length===2?'Remove point and line':'Remove point'}</button></>}
    {chartKey?<div className={css.chartExtras}>{cancelEdit}{chartKey}</div>:cancelEdit}
    {msg&&<p role="status">{msg}</p>}</>;
  return <section aria-label="Edit sketch control point" className={css.pointEditor} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();drag.current=null;finish('Point edit cancelled.')}}}>{chart}
    {chartKey?<div className={css.chartControls}>{controls}</div>:controls}</section>;
}
