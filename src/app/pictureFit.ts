import {useCallback,useRef} from 'react';

// A figure is never taller than the window it scrolls in. What is not picture (the caption,
// a control, the frame) keeps its height; the square picture takes what is left, in whole
// pixels rounded down, and nothing when nothing is left. The figure stands at least one
// whole pixel under its window (the lead's ruling of 10:00 PM MT, 4 December 2026): a
// scroll rests on whole pixels and the figure's place in it has a fraction, so without the
// spare pixel an edge could stand a part of a pixel outside.
const sparePx=1;
export const pictureSide=(windowPx:number,figurePx:number,picturePx:number)=>Math.max(0,Math.floor(windowPx-sparePx-(figurePx-picturePx)));

// A box's height as laid out, with its fraction, not as a turned wing shows it. `inside`
// leaves out the box's own border: the height its content scrolls in.
function tall(e:Element,inside=false){
  const c=getComputedStyle(e),n=(k:string)=>parseFloat(c.getPropertyValue(k))||0;
  const edge=n('border-top-width')+n('border-bottom-width'),pad=n('padding-top')+n('padding-bottom');
  return n('height')+(c.boxSizing==='border-box'?(inside?-edge:0):(inside?pad:pad+edge));
}

// While `on`, every figure in the window that holds a canvas picture is told, as
// --picture-side, the side that picture may take; it is told again when the window or the
// figure changes size and when the window's parts change (a control joining the figure).
// The window is whatever element is given the returned ref, from the commit that mounts it.
// Its height is its own as it stands, unless `windowOf` says otherwise (the sheet below the medium
// breakpoint: its body as high as it is with the sheet raised, PhoneSheet.tsx).
export function usePictureFit(on:boolean,windowOf?:(box:HTMLElement)=>number){
  const stop=useRef<(()=>void)|undefined>(undefined),room=useRef(windowOf);room.current=windowOf;
  return useCallback((box:HTMLElement|null)=>{
    stop.current?.();stop.current=undefined;
    if(!on||!box||typeof ResizeObserver==='undefined'||typeof MutationObserver==='undefined')return;
    const figures=()=>[...box.querySelectorAll<HTMLElement>('figure>canvas')].map(picture=>[picture.parentElement!,picture] as const);
    const fit=()=>{for(const [figure,picture] of figures()){
      const side=pictureSide(room.current?room.current(box):tall(box,true),tall(figure),tall(picture))+'px';
      if(figure.style.getPropertyValue('--picture-side')!==side)figure.style.setProperty('--picture-side',side);}};
    const sizes=new ResizeObserver(fit);
    const watch=()=>{sizes.disconnect();sizes.observe(box);for(const [figure] of figures())sizes.observe(figure);fit()};
    const parts=new MutationObserver(watch);parts.observe(box,{childList:true,subtree:true});watch();
    stop.current=()=>{sizes.disconnect();parts.disconnect()};
  },[on]);
}
