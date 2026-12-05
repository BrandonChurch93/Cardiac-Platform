import {useLayoutEffect} from 'react';
import css from '../ui/room.module.css';

// A wing of a wave screen turns about its outer edge at a depth that is a share of its own
// width (room.module.css, --wing-depth), so its far edge keeps one ratio to its near edge at
// every window. A style sheet cannot read a box's own width, so this hook writes it on each
// wing as --wing-width: the width as laid out, not as a turned wing shows it. Where nothing
// is written the turn's rule has no value and the wing lies flat; no width is guessed.
export const wingWidthVar='--wing-width';
export const wingWidth=(laidPx:number):string|null=>Number.isFinite(laidPx)&&laidPx>0?laidPx+'px':null;

type Style={setProperty(name:string,value:string):void,removeProperty(name:string):void,getPropertyValue(name:string):string};
export type Wing={readonly offsetWidth:number,readonly style:Style};

// Tells one wing its width; says whether anything was written. The width is news of the
// layout, not a move, so the wing must not be seen swinging to it: its transition (which is
// for the lift under the pointer) is off while `settle` makes the browser take the new turn,
// and is the sheet's own again after.
export function tellWing(wing:Wing,settle:(wing:Wing)=>void):boolean{
  const width=wingWidth(wing.offsetWidth);
  if(wing.style.getPropertyValue(wingWidthVar)===(width??''))return false;
  wing.style.setProperty('transition','none');
  if(width)wing.style.setProperty(wingWidthVar,width);else wing.style.removeProperty(wingWidthVar);
  settle(wing);
  wing.style.removeProperty('transition');
  return true;
}

// While `on`, each wing in the row is told its width: in the commit that mounts the row, so
// before the first picture; again when a wing changes size; and when the row's parts change
// (a panel opened or closed). When `on` ends, or the row goes, the widths are taken away.
export function useWingFit(row:HTMLElement|null,on:boolean){
  useLayoutEffect(()=>{
    if(!row||!on)return;
    const wings=()=>[...row.querySelectorAll<HTMLElement>(`:scope>.${css.layerWing},:scope>.${css.rightWing}`)];
    const settle=(wing:Wing)=>{void getComputedStyle(wing as HTMLElement).transform};
    const fit=()=>{for(const wing of wings())tellWing(wing,settle)};
    const sizes=typeof ResizeObserver==='undefined'?null:new ResizeObserver(fit);
    const told=new Set<HTMLElement>();
    const watch=()=>{sizes?.disconnect();for(const wing of wings()){sizes?.observe(wing);told.add(wing)}fit()};
    const parts=typeof MutationObserver==='undefined'?null:new MutationObserver(watch);
    parts?.observe(row,{childList:true});watch();
    return()=>{sizes?.disconnect();parts?.disconnect();for(const wing of told)wing.style.removeProperty(wingWidthVar)};
  },[row,on]);
}
