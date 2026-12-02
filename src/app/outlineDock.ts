type Band={top:number;bottom:number};
export type DockInput={safe:Band;upper:Band;lower:Band;protected:Band[];trigger:Band;scroll:number;maxScroll:number};
const overlap=(a:Band,b:Band)=>Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
const clamp=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v));
// Protect only material already on screen before opening. Prefer no scrolling,
// then keeping the inert trigger visible. A one-pixel gap avoids rounded edges.
export function chooseOutlineDock(v:DockInput){
  const bands=v.protected.map(b=>({top:Math.max(v.safe.top,b.top),bottom:Math.min(v.safe.bottom,b.bottom)})).filter(b=>b.bottom>b.top);
  const candidates=(['upper','lower'] as const).flatMap(side=>{
    const box=v[side],slot=side==='upper'?{top:box.bottom+1,bottom:v.safe.bottom}:{top:v.safe.top,bottom:box.top-1};
    const ends=bands.flatMap(b=>[b.bottom-slot.bottom,b.top-slot.top]);
    return [...new Set([0,...ends.flatMap(n=>[Math.floor(n),Math.ceil(n)])].map(n=>clamp(n,-v.scroll,v.maxScroll-v.scroll)))].map(delta=>{
      const shift=(b:Band)=>({top:b.top-delta,bottom:b.bottom-delta});
      const loss=bands.reduce((sum,b)=>sum+b.bottom-b.top-overlap(shift(b),slot),0);
      return{side,delta,loss,triggerOverlap:overlap(shift(v.trigger),box)};
    });
  });
  return candidates.sort((a,b)=>a.loss-b.loss||Math.abs(a.delta)-Math.abs(b.delta)||a.triggerOverlap-b.triggerOverlap)[0];
}
