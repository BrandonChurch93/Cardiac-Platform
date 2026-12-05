import {useLayoutEffect} from 'react';
import config from '../../config/showcase.json';
import css from '../ui/room.module.css';

// A wing of a wave screen turns about its outer edge at a depth that is a share of its own
// width (room.module.css, --wing-depth), so its far edge keeps one ratio to its near edge at
// every window. A style sheet cannot read a box's own width, so this hook writes it on each
// wing as --wing-width: the width as laid out, not as a turned wing shows it. Where nothing
// is written the turn's rule has no value and the wing lies flat; no width is guessed.
export const wingWidthVar='--wing-width';
export const wingWidth=(laidPx:number):string|null=>Number.isFinite(laidPx)&&laidPx>0?laidPx+'px':null;

// A turned wing slants its lines: one that lies y from the wing's middle rises by
// tan(slant) = y * tan(turn) / (depth * width), so the farther a line is from the middle the
// more it slants, and a taller wing carries lines farther out. A wing therefore never stands
// taller than its text can bear: the farthest a line may lie from the middle is where its
// slant meets the kit's limit (layout.text.maxSlantDeg), and the wing's greatest height is
// twice that reach and its own edge (border and padding, where no text is) on each side.
// The turn is the sheet's (room.module.css, rotateY); wing-fit.test.ts holds the two equal.
export const wingTurnDeg=12;
export const wingDepthVar='--wing-depth';
export const wingMostVar='--wing-most';
const rad=Math.PI/180;
export function wingMost(laidPx:number,depth:number,edgePx:number,maxSlantDeg:number=config.layout.text.maxSlantDeg,turnDeg:number=wingTurnDeg):string|null{
  if(![laidPx,depth,edgePx,maxSlantDeg,turnDeg].every(Number.isFinite)||laidPx<=0||depth<=0||edgePx<0||maxSlantDeg<=0||turnDeg<=0||turnDeg>=90)return null;
  // Whole px, rounded down: the height is never over what the limit allows.
  return Math.floor(2*(laidPx*depth*Math.tan(maxSlantDeg*rad)/Math.tan(turnDeg*rad)+edgePx))+'px';
}

type Style={setProperty(name:string,value:string):void,removeProperty(name:string):void,getPropertyValue(name:string):string};
export type Wing={readonly offsetWidth:number,readonly style:Style};

// Tells one wing its width and, where `most` gives one, its greatest height; says whether
// anything was written. Both are news of the layout, not a move, so the wing must not be seen
// swinging to them: its transition (which is for the lift under the pointer) is off while
// `settle` makes the browser take the new turn, and is the sheet's own again after.
export function tellWing(wing:Wing,settle:(wing:Wing)=>void,most:string|null=null):boolean{
  const width=wingWidth(wing.offsetWidth),height=width?most:null;
  if(wing.style.getPropertyValue(wingWidthVar)===(width??'')&&wing.style.getPropertyValue(wingMostVar)===(height??''))return false;
  wing.style.setProperty('transition','none');
  if(width)wing.style.setProperty(wingWidthVar,width);else wing.style.removeProperty(wingWidthVar);
  if(height)wing.style.setProperty(wingMostVar,height);else if(wing.style.getPropertyValue(wingMostVar))wing.style.removeProperty(wingMostVar);
  settle(wing);
  wing.style.removeProperty('transition');
  return true;
}

// What the browser holds for one wing: the sheet's depth, and the wing's own edge above and
// below (the lesser of the two, as the wing stands centred on its middle).
const px=(value:string)=>Number.parseFloat(value)||0;
function mostOf(wing:HTMLElement):string|null{
  const held=getComputedStyle(wing),depth=Number.parseFloat(held.getPropertyValue(wingDepthVar));
  const edge=Math.min(px(held.borderTopWidth)+px(held.paddingTop),px(held.borderBottomWidth)+px(held.paddingBottom));
  return wingMost(wing.offsetWidth,depth,edge);
}

// While `on`, each wing in the row is told its width and its greatest height: in the commit
// that mounts the row, so before the first picture; again when a wing changes size; and when
// the row's parts change (a panel opened or closed). When `on` ends, or the row goes, both
// are taken away.
export function useWingFit(row:HTMLElement|null,on:boolean){
  useLayoutEffect(()=>{
    if(!row||!on)return;
    const wings=()=>[...row.querySelectorAll<HTMLElement>(`:scope>.${css.layerWing},:scope>.${css.rightWing}`)];
    const settle=(wing:Wing)=>{void getComputedStyle(wing as HTMLElement).transform};
    const fit=()=>{for(const wing of wings())tellWing(wing,settle,mostOf(wing))};
    const sizes=typeof ResizeObserver==='undefined'?null:new ResizeObserver(fit);
    const told=new Set<HTMLElement>();
    const watch=()=>{sizes?.disconnect();for(const wing of wings()){sizes?.observe(wing);told.add(wing)}fit()};
    const parts=typeof MutationObserver==='undefined'?null:new MutationObserver(watch);
    parts?.observe(row,{childList:true});watch();
    return()=>{sizes?.disconnect();parts?.disconnect();for(const wing of told){wing.style.removeProperty(wingWidthVar);wing.style.removeProperty(wingMostVar)}};
  },[row,on]);
}
