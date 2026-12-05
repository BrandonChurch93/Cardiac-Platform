import {useLayoutEffect} from 'react';
// Limit "smallerScreens", below the medium breakpoint: the heart keeps the top
// layout.phone.heartTopShare of the screen and the one open panel is a flat sheet
// in the rest of it. The style sheet does the sums from that share. It needs two
// lengths only the browser knows: how far down the screen the stage starts, and,
// when the page scrolls inside a box of its own (under the guide bar or the
// handoff strip on a phone), how tall that box is. This hook writes both on the
// row that holds the stage and the sheet, and marks the row once they are there.
export const heartShareVar='--heart-share';
export const stageTopVar='--stage-top',screenVar='--screen',fitMark='data-fit';

// The two lengths, from what the browser reports. at: the top of the stage in the
// window. box: the box the page scrolls in, if it is not the window itself.
export type ScrollBox={top:number,scrolled:number,height:number};
export const sheetFit=(at:number,box:ScrollBox|null,pageScrolled:number):{stageTop:number,screen:number|null}=>
  ({stageTop:Math.max(0,box?at-box.top+box.scrolled:at+pageScrolled),screen:box?box.height:null});

const scrollBox=(el:HTMLElement)=>{
  for(let p=el.parentElement;p&&p!==el.ownerDocument.body;p=p.parentElement){
    const flow=getComputedStyle(p).overflowY;
    if(flow==='auto'||flow==='scroll')return p;
  }
  return null;
};

export function useSheetFit(row:HTMLElement|null,on:boolean){
  useLayoutEffect(()=>{
    if(!row)return;
    const clear=()=>{row.style.removeProperty(stageTopVar);row.style.removeProperty(screenVar);row.removeAttribute(fitMark)};
    if(!on){clear();return}
    const measure=()=>{
      const box=scrollBox(row),at=(row.querySelector(':scope>figure')??row).getBoundingClientRect().top;
      const fit=sheetFit(at,box&&{top:box.getBoundingClientRect().top,scrolled:box.scrollTop,height:box.clientHeight},window.scrollY);
      row.style.setProperty(stageTopVar,fit.stageTop+'px');
      if(fit.screen===null)row.style.removeProperty(screenVar);else row.style.setProperty(screenVar,fit.screen+'px');
      row.setAttribute(fitMark,'');
    };
    measure();
    // Everything above the stage, and every box around it, can change where it starts.
    const watch=typeof ResizeObserver==='undefined'?null:new ResizeObserver(measure);
    for(let el:Element|null=row;watch&&el&&el!==row.ownerDocument.body;el=el.parentElement){
      if(el!==row)watch.observe(el);
      for(let s=el.previousElementSibling;s;s=s.previousElementSibling)watch.observe(s);
    }
    window.addEventListener('resize',measure);
    return()=>{watch?.disconnect();window.removeEventListener('resize',measure);clear()};
  },[row,on]);
}
