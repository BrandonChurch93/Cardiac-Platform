/** The current stage's painted ring, in its canvas's front-reference coordinates:
 * centre (x right, y down) and two radii. Read the actual border box, not copies
 * of the CSS proportions. The phone deliberately has no such ellipse. */
export type RingFootprint=readonly [number,number,number,number];
// Fraction down the actual canvas. Two CSS pixels of air before the band;
// 2 is outside the viewport, so unrelated screens have no fade.
export function directoryReflectionEnd(host:HTMLElement){
  if(host.dataset.screen!=='IN-2')return 2;
  const band=host.closest('[data-phone-room]')?.querySelector('[data-band-rows]');
  if(!band)return 2;
  const h=host.getBoundingClientRect(),b=band.getBoundingClientRect();
  return h.height>0&&b.height>0?(b.top-h.top-2)/h.height:2;
}
export function ringInCanvas(canvas:{left:number;top:number;width:number;height:number},cx:number,cy:number,rx:number,ry:number):RingFootprint|null{
  if(!(canvas.width>0&&canvas.height>0&&rx>0&&ry>0))return null;
  const result=[2*(cx-canvas.left)/canvas.width-1,2*(cy-canvas.top)/canvas.height-1,2*rx/canvas.width,2*ry/canvas.height] as const;
  return result.every(Number.isFinite)&&result[1]>result[3]?result:null;
}
export function paintedRing(host:HTMLElement):RingFootprint|null{
  const slot=host.parentElement;
  if(!slot||!slot.closest('figure')||typeof getComputedStyle!=='function')return null;
  const css=getComputedStyle(slot,'::after');
  if(css.content==='none'||css.content==='normal'||css.display==='none'||!(parseFloat(css.borderTopLeftRadius)>0))return null;
  const n=(v:string)=>parseFloat(v),extra=css.boxSizing==='border-box'?0:1;
  const width=n(css.width)+extra*(n(css.paddingLeft)+n(css.paddingRight)+n(css.borderLeftWidth)+n(css.borderRightWidth));
  const height=n(css.height)+extra*(n(css.paddingTop)+n(css.paddingBottom)+n(css.borderTopWidth)+n(css.borderBottomWidth));
  const r=slot.getBoundingClientRect(),rx=width/2,ry=height/2;
  return ringInCanvas(host.getBoundingClientRect(),r.left+slot.clientLeft+n(css.left)+rx,r.top+slot.clientTop+slot.clientHeight-n(css.bottom)-ry,rx,ry);
}
