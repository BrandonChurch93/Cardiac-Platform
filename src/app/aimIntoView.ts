// The guide points at a place on a chart. The chart can be taller than the part of its scrolling
// box that is in view (a phone sheet's body), and then the place may stand outside that part, where
// the guide's pointer would land on something else. Before the pointer is placed, the place with the
// pointer's ring is brought whole into view by the least movement of that box (the lead, 5:03 AM MT,
// 5 December 2026, PL-2). A place already whole in view moves nothing. No clearance is added: the
// product has no key for one, so the least movement stands.

// The least movement along one line that puts the stretch from `lo` to `hi` whole between `boxLo`
// and `boxHi`: nothing when it is whole inside already. A stretch longer than the box keeps its
// start in view.
export function leastMove(lo:number,hi:number,boxLo:number,boxHi:number):number{
  if(lo<boxLo||hi-lo>boxHi-boxLo)return lo-boxLo;
  return hi>boxHi?hi-boxHi:0;
}
// A box scrolls by whole pixels; a movement is rounded outward so the edge is still cleared.
export const wholeMove=(by:number):number=>by<0?Math.floor(by):Math.ceil(by);
// The box that scrolls an element: its nearest ancestor that can scroll up and down and has
// somewhere to scroll.
export function scrollBoxOf(el:Element):HTMLElement|null{
  for(let p=el.parentElement;p;p=p.parentElement){
    if(/auto|scroll/.test(getComputedStyle(p).overflowY)&&p.scrollHeight>p.clientHeight)return p;
  }
  return null;
}
// Brings the place `xy` on the page, with the pointer's ring as it will stand there, whole into the
// visible part of the box that scrolls `el`: the box's inner height, cut at the window's edges. The
// ring's height and its margin are read from the ring itself; the place is rounded as the pointer is
// placed. Says whether the box moved; the caller then reads the place again.
export function bringIntoView(el:Element,xy:{x:number,y:number},ring:HTMLElement):boolean{
  const box=scrollBoxOf(el);if(!box)return false;
  const top=box.getBoundingClientRect().top+box.clientTop,lo=Math.round(xy.y)+parseFloat(getComputedStyle(ring).marginTop);
  const by=wholeMove(leastMove(lo,lo+ring.offsetHeight,Math.max(top,0),Math.min(top+box.clientHeight,window.innerHeight)));
  if(!by)return false;
  const from=box.scrollTop;box.scrollTop=from+by;
  return box.scrollTop!==from;
}
