import React,{useState} from 'react';
import css from '../ui/phone.module.css';
import {control} from './sceneControls';
import {layerCaption} from './layerCaption';
// A caller that supplies state owns it: the tap asks, the heart answers. A
// name-and-icon-only mark keeps its original local, initially-on contract.
export type LayerMark={name:string,icon:React.ReactNode,state?:'on'|'off'|'not-switchable',caption?:string|null};
export function sceneMarks(layers:LayerMark[],{available,off,drawn,loading,failed,unconfirmed}:{available:string,off:string,drawn?:string|null,loading?:string,failed?:string,unconfirmed?:string}):LayerMark[]{
  const live=new Set(available.split(' ')),disabled=new Set(off.split(' '));
  return layers.map(layer=>({...layer,state:!live.has(layer.name)?'not-switchable':disabled.has(layer.name)?'off':'on',
    caption:drawn===undefined?undefined:layerCaption(layer.name,drawn,loading,failed,unconfirmed)}));
}
export function LayerMarks({layers}:{layers:LayerMark[]}){
  const [on,setOn]=useState(()=>layers.map(()=>true));
  return <div className={css.marks} role="group" aria-label="Layers" data-layer-marks={layers.length}>
    {layers.map(({name,icon,state,caption='Not switchable'},i)=>{
      if(state==='not-switchable')return <span key={name} className={css.markReference} title={caption||undefined}>{icon}<span className={css.markName}>{name}</span>{caption&&<span className={css.sr}>{caption}</span>}</span>;
      const pressed=state===undefined?on[i]:state==='on';
      return <button key={name} type="button" aria-pressed={pressed} onClick={()=>{
        if(state===undefined)setOn(values=>values.map((v,j)=>j===i?!v:v));
        control({layer:name,enabled:!pressed});
      }}>{icon}<span className={css.markName}><i aria-hidden="true"/>{name}</span></button>;
    })}
  </div>;
}
