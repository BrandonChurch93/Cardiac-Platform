// Lead, 6 December 2026, 4:38 AM MT: a tip stands at least 8 px clear of the window's inset edge and of any beat figure.
export const tipClearancePx=8;
export type Rect={left:number;right:number;top:number;bottom:number};

/** Place the complete swept box, not just its resting paint. Stay attached to
 * the owner on one axis; don't jump to an unrelated corner of the room. */
export function freeTip(owner:Rect,w:number,h:number,inset:Rect,figures:Rect[],rise:number){
  const gap=tipClearancePx,l=inset.left+gap,r=inset.right-gap-w,t=inset.top+gap,b=inset.bottom-gap-h-rise;
  if(l>r||t>b)return null;
  const clamp=(n:number,a:number,z:number)=>Math.max(a,Math.min(z,n));
  const cx=(owner.left+owner.right-w)/2,cy=(owner.top+owner.bottom-h)/2;
  const xs=[clamp(cx,l,r),...figures.flatMap(f=>[f.left-gap-w,f.right+gap]),l,r];
  const ys=[clamp(cy,t,b),...figures.flatMap(f=>[f.top-gap-h-rise,f.bottom+gap]),t,b];
  const test=(left:number,top:number)=>{
    if(left<l||left>r||top<t||top>b)return null;
    return figures.every(f=>left+w+gap<=f.left||left>=f.right+gap||top+h+rise+gap<=f.top||top>=f.bottom+gap)?{left,top}:null;
  };
  // First try all four centred placements, then slide along the anchor edge.
  // A neighbouring figure may be flush with that edge: step away once
  // before withholding the tip. It still overlaps its owner on the other axis.
  for(const offset of [0,gap])for(const centred of [true,false]){
    for(const top of [owner.bottom+offset,owner.top-h-rise-offset])for(const x of centred?xs.slice(0,1):xs)
      if(x<owner.right&&x+w>owner.left){const p=test(x,top);if(p)return p}
    for(const left of [owner.right+offset,owner.left-w-offset])for(const y of centred?ys.slice(0,1):ys)
      if(y<owner.bottom&&y+h>owner.top){const p=test(left,y);if(p)return p}
  }
  return null;
}
