import React,{useState} from 'react';
import css from '../ui/phone.module.css';
import {control} from './sceneControls';
// The layer marks: one switch for each layer the Layers panel lists, in its
// order, standing in the room between the heart and the bottom line. Each has
// its picture, an on or off dot and its name, and tells the scene what the
// panel's switch tells it. They are controls in the room, not a panel: no glass,
// no heading, no panel marker.
export type LayerMark={name:string,icon:React.ReactNode};
export function LayerMarks({layers}:{layers:LayerMark[]}){
  const [on,setOn]=useState(()=>layers.map(()=>true));
  return <div className={css.marks} role="group" aria-label="Layers" data-layer-marks={layers.length}>
    {layers.map(({name,icon},i)=><button key={name} type="button" aria-pressed={on[i]} onClick={()=>{
      const next=on.map((v,j)=>j===i?!v:v);setOn(next);control({layer:name,enabled:next[i]});
    }}>{icon}<span className={css.markName}><i aria-hidden="true"/>{name}</span></button>)}
  </div>;
}
