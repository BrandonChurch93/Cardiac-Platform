// CSS viewport pixels. Projected envelopes are conservative, not silhouettes.
export type Pt={x:number,y:number};
export type Rect=Pt&{w:number,h:number};
export const point=(p:Pt)=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
export const rect=(r:Rect)=>point(r)&&Number.isFinite(r.w)&&Number.isFinite(r.h)&&r.w>0&&r.h>0&&Number.isFinite(r.x+r.w)&&Number.isFinite(r.y+r.h);
export const right=(r:Rect)=>r.x+r.w,bottom=(r:Rect)=>r.y+r.h;
export const inside=(p:Pt,r:Rect)=>p.x>=r.x&&p.x<=right(r)&&p.y>=r.y&&p.y<=bottom(r);
export const fits=(b:Rect,r:Rect)=>inside(b,r)&&inside({x:right(b),y:bottom(b)},r);
export const overlaps=(a:Rect,b:Rect)=>a.x<right(b)&&b.x<right(a)&&a.y<bottom(b)&&b.y<bottom(a);
export const same=(a:Pt,b:Pt)=>a.x===b.x&&a.y===b.y;
export const grow=(r:Rect,d:number)=>({x:r.x-d,y:r.y-d,w:r.w+2*d,h:r.h+2*d});
const cross=(a:Pt,b:Pt,c:Pt)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const on=(a:Pt,b:Pt,c:Pt)=>cross(a,b,c)===0&&Math.min(a.x,b.x)<=c.x&&c.x<=Math.max(a.x,b.x)&&Math.min(a.y,b.y)<=c.y&&c.y<=Math.max(a.y,b.y);
export function intersects(a:Pt,b:Pt,c:Pt,d:Pt){
  return on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b)||(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0);
}
const nearest=(p:Pt,a:Pt,b:Pt)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)||0));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)};
export const separation=(a:Pt,b:Pt,c:Pt,d:Pt)=>intersects(a,b,c,d)?0:Math.min(nearest(a,c,d),nearest(b,c,d),nearest(c,a,b),nearest(d,a,b));
export function hits(a:Pt,b:Pt,r:Rect){
  const c=[{x:r.x,y:r.y},{x:right(r),y:r.y},{x:right(r),y:bottom(r)},{x:r.x,y:bottom(r)}];
  return inside(a,r)||inside(b,r)||c.some((p,i)=>intersects(a,b,p,c[(i+1)%4]));
}
