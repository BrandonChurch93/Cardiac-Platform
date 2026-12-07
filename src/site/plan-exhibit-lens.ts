import {useLayoutEffect,type RefObject} from 'react';
import {levelHorizon,slabLens,slabYaw} from '../app/roomLens';

// The story's heart lives in its persistent stage, not in the app's wing row.
// Both wings are centred on the real canvas horizon and use one shared lens.
export function usePlanExhibitLens(ref:RefObject<HTMLDivElement|null>,active:boolean){
  useLayoutEffect(()=>{
    const row=ref.current,story=row?.closest('main');
    if(!row||!story||!active)return;
    const host=story.querySelector<HTMLElement>('#priorbeat-heart');
    const frame=host?.closest<HTMLElement>('.pb-frame');
    if(!host||!frame)return;
    const wings=Array.from(row.querySelectorAll<HTMLElement>('[data-plan-wing]'));
    let surface:HTMLElement|null=null,vertical:string|null=null;
    const fit=()=>{
      if(vertical===null||!surface)return;
      const box=surface.getBoundingClientRect(),sides=wings.map(el=>[el.offsetWidth,el.offsetHeight]);
      if(!box.height||!sides.every(([w,h])=>w>0&&h>0))return;
      const horizon=levelHorizon(box.top,box.height);
      const lens=Math.max(...sides.map(([w,h])=>slabLens(w,horizon-h/2,horizon+h/2,horizon)));
      row.style.setProperty('--plan-horizon',horizon+'px');row.style.setProperty('--plan-lens',lens+'px');
      row.style.setProperty('--plan-yaw',slabYaw+'deg');row.dataset.fitted='';
    };
    const ro=typeof ResizeObserver==='undefined'?null:new ResizeObserver(fit);
    for(const el of wings)ro?.observe(el);
    // Story writes the slot before paint. Read its inline inputs (not layout)
    // first: horizontal travel and repeated writes cannot change the horizon.
    const sync=()=>{
      const next=host.querySelector('canvas')??host;
      const key=frame.hasAttribute('data-case-slot')?
        frame.style.getPropertyValue('--case-y')+'|'+frame.style.getPropertyValue('--case-h'):null;
      if(next===surface&&key===vertical)return;
      if(next!==surface){if(surface)ro?.unobserve(surface);surface=next;ro?.observe(next)}
      vertical=key;if(key===null)delete row.dataset.fitted;else fit();
    };
    const mo=new MutationObserver(sync);
    mo.observe(frame,{attributes:true,attributeFilter:['style','data-case-slot']});
    mo.observe(host,{childList:true});sync();
    if(!ro)window.addEventListener('resize',fit);
    return ()=>{mo.disconnect();ro?.disconnect();if(!ro)window.removeEventListener('resize',fit);delete row.dataset.fitted;};
  },[active,ref]);
}
