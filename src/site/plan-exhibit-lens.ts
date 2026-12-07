import {useLayoutEffect,type RefObject} from 'react';
import {levelHorizon,slabLens,slabYaw} from '../app/roomLens';

// The story's heart lives in its persistent stage, not in the app's wing row.
// Both wings are centred on the real canvas horizon and use one shared lens.
export function usePlanExhibitLens(ref:RefObject<HTMLDivElement|null>,active:boolean){
  useLayoutEffect(()=>{
    const row=ref.current,story=row?.closest('main');
    if(!row||!story||!active)return;
    const host=story.querySelector<HTMLElement>('#priorbeat-heart');
    const frame=host?.closest('.pb-frame');
    const wings=Array.from(row.querySelectorAll<HTMLElement>('[data-plan-wing]'));
    const fit=()=>{
      if(!frame?.hasAttribute('data-case-slot'))return;
      const box=(host?.querySelector('canvas')??host)?.getBoundingClientRect();
      if(!box||!box.height||!wings.every(el=>el.offsetWidth>0))return;
      const horizon=levelHorizon(box.top,box.height);
      const lens=Math.max(...wings.map(el=>slabLens(el.offsetWidth,horizon-el.offsetHeight/2,horizon+el.offsetHeight/2,horizon)));
      row.style.setProperty('--plan-horizon',horizon+'px');row.style.setProperty('--plan-lens',lens+'px');
      row.style.setProperty('--plan-yaw',slabYaw+'deg');row.dataset.fitted='';
    };
    fit();const ro=typeof ResizeObserver==='undefined'?null:new ResizeObserver(fit);
    if(host)ro?.observe(host);for(const el of wings)ro?.observe(el);
    // The parent's layout effect writes the parked or ordinary canvas slot
    // after its children mount. Fit that change before the browser paints.
    const mo=new MutationObserver(fit);
    if(frame)mo.observe(frame,{attributes:true,attributeFilter:['style','data-case-slot']});
    if(host)mo.observe(host,{childList:true});
    window.addEventListener('resize',fit);window.addEventListener('scroll',fit,{passive:true});
    return ()=>{mo.disconnect();ro?.disconnect();window.removeEventListener('resize',fit);window.removeEventListener('scroll',fit);delete row.dataset.fitted;};
  },[active,ref]);
}
