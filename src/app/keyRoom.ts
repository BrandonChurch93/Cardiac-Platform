import {useLayoutEffect,useState} from 'react';
import {config} from './routes';
import {levelHorizon,slabYaw,standingKeyLens} from './roomLens';
import {wingMost,wingDepthVar,wingMostVar} from './wingFit';

// The caller supplies an actual canvas and its stationary row. Geometry is
// measured with the family fit off, not from rectangles the fit itself wrote.
export function mountKeyRoom(root:HTMLElement,row:HTMLElement,changed:(on:boolean)=>void){
  if(getComputedStyle(root).getPropertyValue('--key-room-opt-in').trim()!=='1'){changed(false);return()=>{}}
  let active=true;
  const glass=()=>Array.from(row.querySelectorAll<HTMLElement>('[data-key-side][data-key-role]'));
  const owned=new Set<HTMLElement>(),props=['--key-width','--key-height','--key-hinge-y','--key-lens','--key-max-height'];
  const reset=()=>{delete root.dataset.keyRoom;for(const p of owned)for(const k of props)p.style.removeProperty(k);owned.clear()};
  const fit=()=>{
    if(!active)return;
    const on=getComputedStyle(root).getPropertyValue('--key-room-opt-in').trim()==='1'&&!root.querySelector('[data-wall-editor="editable"]');
    // Only the persistent renderer host is a valid pre-canvas measurement.
    // Once its drawing surface exists, all geometry comes from that surface.
    const host=row.querySelector('#priorbeat-heart'),surface=host?.querySelector(':scope>canvas')??host;
    const canvas=surface?.getBoundingClientRect(),sides=glass();
    reset();
    if(!on||!canvas?.height||!sides.length){changed(false);return}
    const horizon=levelHorizon(canvas.top,canvas.height),d=standingKeyLens(innerWidth,innerHeight,horizon);
    const angle=slabYaw*Math.PI/180,min=d*(1/config.layout.panel.farEdgeRatio[1]-1)/Math.sin(angle);
    const reach=d*Math.tan(config.layout.text.maxSlantDeg*Math.PI/180)/Math.tan(angle);
    // Keep the joined room's height and outer edge, including its tall-window
    // record cap, even when the old observation hook is no longer running.
    root.dataset.keyMeasuring='';
    const depth=parseFloat(getComputedStyle(row).getPropertyValue(wingDepthVar));
    const base=sides.map(g=>{const cs=getComputedStyle(g),old=g.style.getPropertyValue(wingMostVar);
      const edge=Math.min(parseFloat(cs.paddingTop)+parseFloat(cs.borderTopWidth),parseFloat(cs.paddingBottom)+parseFloat(cs.borderBottomWidth));
      const cap=g.dataset.keySide==='right'&&wingMost(g.offsetWidth,depth,edge);
      if(cap)g.style.setProperty(wingMostVar,cap);
      const r=g.getBoundingClientRect(),p={g,top:r.top,h:r.height,w:parseFloat(cs.width)};
      if(cap){if(old)g.style.setProperty(wingMostVar,old);else g.style.removeProperty(wingMostVar)}
      return p});
    delete root.dataset.keyMeasuring;
    for(const {g,top,h,w} of base){owned.add(g);
      g.style.setProperty('--key-width',w<min?(Math.ceil(min*64)+1)/64+'px':'100%');
      g.style.setProperty('--key-height',h+'px');g.style.setProperty('--key-max-height',2*reach+'px');
      // The signed FI-4 hook writes its CSS length with three decimal places.
      g.style.setProperty('--key-lens',d.toFixed(3)+'px');g.style.setProperty('--key-hinge-y',horizon-top+'px');
    }
    root.dataset.keyRoom='';changed(true);
  };
  const sizes=new ResizeObserver(fit);
  const bind=()=>{sizes.disconnect();sizes.observe(row);const host=row.querySelector('#priorbeat-heart'),surface=host?.querySelector(':scope>canvas')??host;if(surface)sizes.observe(surface);fit()};
  const relevant='#priorbeat-heart,canvas,[data-key-side],[data-wall-editor]';
  const parts=new MutationObserver(rs=>{if(rs.some(r=>r.type==='attributes'||[...r.addedNodes,...r.removedNodes].some(n=>n instanceof Element&&(n.matches(relevant)||n.querySelector(relevant)))))bind()});
  parts.observe(row,{childList:true,subtree:true,attributes:true,attributeFilter:['data-wall-editor']});bind();
  row.addEventListener('toggle',fit,true);window.addEventListener('resize',fit);document.fonts.ready.then(fit);
  return ()=>{active=false;sizes.disconnect();parts.disconnect();row.removeEventListener('toggle',fit,true);window.removeEventListener('resize',fit);reset()};
}
export function useKeyFamilyRoom(row:HTMLElement|null,eligible:boolean,route:string){
  const [on,setOn]=useState(false);
  useLayoutEffect(()=>{const root=row?.closest('main');if(!row||!root||!eligible){setOn(false);return}
    return mountKeyRoom(root,row,setOn);
  },[row,eligible,route]);
  return eligible&&on;
}
