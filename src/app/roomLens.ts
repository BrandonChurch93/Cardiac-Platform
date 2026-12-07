import {useLayoutEffect} from 'react';
import {config} from './routes';

const rad=Math.PI/180;
export const slabYaw=16;
export const levelHorizon=(top:number,height:number)=>top+height/2;
// The home camera is level. Its principal point belongs to the whole canvas,
// not the cropped figure. Oppositely yawed slabs share that vanishing line.
export function slabLens(width:number,top:number,bottom:number,horizon:number) {
  const [least]=config.layout.panel.farEdgeRatio,turn=slabYaw*rad;
  const reach=Math.max(Math.abs(top-horizon),Math.abs(bottom-horizon));
  const slant=(config.layout.text.maxSlantDeg-.15)*rad;
  return Math.max(reach*Math.tan(turn)/Math.tan(slant),width*Math.sin(turn)*least/(1-least));
}
// Reconstruct the signed standing Wave room's layout on a sibling screen.
// The screen's own footer and record must not replace the key-screen optics.
// Dimensions are CSS pixels, on Chromium's 1/64 px layout grid. Heights
// and grid tracks use the same rules as the Wave slab and transport.
export function standingKeyLens(w:number,h:number,horizon:number){
  const px=(v:number)=>Math.round(v*64)/64,down=(v:number)=>Math.floor(v*64)/64;
  const angle=slabYaw*rad,slope=(config.layout.text.maxSlantDeg-.15)*rad;
  const largest=config.layout.panel.farEdgeRatio[1]-.001;
  const left=Math.round(Math.min(.2345*w,542));
  const taper=Math.max(0,Math.min(h-.59*w,.65*w-h,.0225*w)),right=Math.round(.275*w-taper);
  const reach=(Math.min(left,right)-1)*Math.sin(angle)*largest/(1-largest)*Math.tan(slope)/Math.tan(angle);
  const primary=px(Math.max(64,Math.min(70,.0612*h)));
  const trim=h<1080?0:Math.round(4*Math.max(0,Math.min(12,174-.15*h)))/4;
  const rowTop=54,row=h-rowTop-primary-44-2-8+trim;
  const height=px(Math.min(.61*h,row-.02*h,2*reach)),margin=px(.15*h);
  const top=down(rowTop+(row-margin-height)/2),mid=top+height/2,room=Math.max(0,reach-height/2);
  const shift=Math.max(horizon-room,Math.min(horizon+room,mid))-mid;
  return slabLens(Math.max(left,right),top+shift,top+height+shift,horizon);
}
export function useRoomLens(row:HTMLElement|null,on:boolean){
  useLayoutEffect(()=>{
    if(!row||!on)return;
    const root=row.closest('main')!.parentElement!;
    const panels=()=>Array.from(row.querySelectorAll<HTMLElement>(':scope>[data-slab]'));
    // Keep references to what this effect writes: by cleanup time the
    // slab's identifying attribute or the echo itself can be gone.
    const owned=new Map<HTMLElement,Set<string>>();
    const write=(el:HTMLElement,name:string,v:string)=>{
      if(!owned.has(el))owned.set(el,new Set());owned.get(el)!.add(name);
      if(el.style.getPropertyValue(name)!==v)el.style.setProperty(name,v);
    };
    const forget=(el:HTMLElement)=>{for(const name of owned.get(el)??[])el.style.removeProperty(name);owned.delete(el)};
    const put=(el:HTMLElement,name:string,n:number)=>write(el,name,n.toFixed(3)+'px');
    const fit=()=>{
      for(const el of owned.keys())if(!root.contains(el))forget(el);
      const canvas=row.querySelector('#priorbeat-heart canvas'),sides=panels();
      if(!canvas||!sides.length)return;
      const c=canvas.getBoundingClientRect();if(!(c.height>0))return;
      const horizon=levelHorizon(c.top,c.height);
      // At a tall, narrow aspect, distance cannot grow indefinitely: the
      // far edge would flatten. Fit both ends inside its available reach.
      // Leave a margin for the fractional grid width behind offsetWidth.
      const ratio=config.layout.panel.farEdgeRatio[1]-.001,angle=slabYaw*rad;
      const reach=(Math.min(...sides.map(el=>el.offsetWidth))-1)*Math.sin(angle)*ratio/(1-ratio)
        *Math.tan((config.layout.text.maxSlantDeg-.15)*rad)/Math.tan(angle);
      for(const el of sides)put(el,'--slab-high',2*reach);
      for(const el of sides){
        const box=el.getBoundingClientRect(),old=parseFloat(el.style.getPropertyValue('--slab-offset'))||0;
        const mid=(box.top+box.bottom)/2-old,allow=Math.max(0,reach-box.height/2);
        put(el,'--slab-offset',Math.max(horizon-allow,Math.min(horizon+allow,mid))-mid);
      }
      const measures=sides.map(el=>({el,box:el.getBoundingClientRect()}));
      // Short-room tracks can bind the lower edge-ratio limit. offsetWidth
      // rounds to a whole pixel (422.4 → 422); use the actual border-box
      // width there, reserving one subpixel for CSS/distance serialisation.
      // The original seven keep their original, measured integer lens.
      const short=root.querySelector('main[data-compact-wave]')!==null;
      const laid=(el:HTMLElement)=>short?parseFloat(getComputedStyle(el).width)+1/64:el.offsetWidth;
      const distance=Math.max(...measures.map(({el,box})=>slabLens(laid(el),box.top,box.bottom,horizon)));
      for(const {el,box} of measures){
        const side=el.dataset.slab!;
        put(el,'--slab-hinge',horizon-box.top);put(el,'--slab-lens',distance);
        const ratio=distance/(distance+laid(el)*Math.sin(slabYaw*rad));
        const projected=el.getBoundingClientRect(),drop=(projected.bottom-horizon)*(1-ratio);
        // A level yaw leaves the inner edge vertical. Keep the entire
        // luminous stroke on its heart side, not at a fixed canvas x.
        const ray=root.querySelector<HTMLElement>('[data-slab-ray="'+side+'"]');
        if(ray){
          const innerTop=horizon+(projected.top-horizon)*ratio;
          put(ray,'--ray-x',side==='left'?projected.right+9:projected.left-10);
          put(ray,'--ray-y',innerTop+7);put(ray,'--ray-h',Math.max(0,projected.height*ratio-14));
        }
        const echo=root.querySelector<HTMLElement>('[data-slab-echo="'+side+'"]');
        if(echo){
          put(echo,'--ex',projected.left);put(echo,'--ey',projected.bottom+(side==='left'?0:-drop)+3);
          put(echo,'--ew',projected.width);put(echo,'--eh',Math.min(68,projected.height*.115));
          write(echo,'--ea',(Math.atan2(drop,projected.width)*(side==='left'?-1:1))+'rad');
        }
      }
    };
    const ro=typeof ResizeObserver==='undefined'?null:new ResizeObserver(fit);
    const bind=()=>{ro?.disconnect();const c=row.querySelector('canvas');if(c)ro?.observe(c);
      ro?.observe(row);for(const el of panels())ro?.observe(el);fit()};
    const mo=typeof MutationObserver==='undefined'?null:new MutationObserver(records=>{
      if(records.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>n instanceof Element&&(n.matches('canvas,[data-slab]')||n.querySelector('canvas,[data-slab]')))))bind();
    });
    // Observe the stage's changing contents, not labels animating in its sibling.
    mo?.observe(row,{childList:true});
    const stage=row.querySelector('[data-layout-role="stage"]');if(stage)mo?.observe(stage,{childList:true,subtree:true});
    bind();window.addEventListener('resize',fit);
    return ()=>{ro?.disconnect();mo?.disconnect();window.removeEventListener('resize',fit);
      for(const el of owned.keys())forget(el)};
  },[row,on]);
}
