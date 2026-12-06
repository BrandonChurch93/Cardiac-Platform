import React,{useState} from 'react';
import css from '../ui/phone.module.css';
import {control} from './sceneControls';
// A caller that supplies state owns it: the tap asks, the heart answers. A
// name-and-icon-only mark keeps its original local, initially-on contract.
export type LayerMark={name:string,icon:React.ReactNode,state?:'on'|'off'|'not-switchable'};
export function sceneMarks(layers:LayerMark[],{available,off}:{available:string,off:string}):LayerMark[]{
  const live=new Set(available.split(' ')),disabled=new Set(off.split(' '));
  return layers.map(layer=>({...layer,state:!live.has(layer.name)?'not-switchable':disabled.has(layer.name)?'off':'on'}));
}
export function LayerMarks({layers}:{layers:LayerMark[]}){
  const [on,setOn]=useState(()=>layers.map(()=>true));
  return <div className={css.marks} role="group" aria-label="Layers" data-layer-marks={layers.length}>
    {layers.map(({name,icon,state},i)=>{
      if(state==='not-switchable')return <span key={name} className={css.markReference} title="Not switchable">{icon}<span className={css.markName}>{name}</span><span className={css.sr}>Not switchable</span></span>;
      const pressed=state===undefined?on[i]:state==='on';
      return <button key={name} type="button" aria-pressed={pressed} onClick={()=>{
        if(state===undefined)setOn(values=>values.map((v,j)=>j===i?!v:v));
        control({layer:name,enabled:!pressed});
      }}>{icon}<span className={css.markName}><i aria-hidden="true"/>{name}</span></button>;
    })}
  </div>;
}
