import {config} from './routes';
type FlightSource={url:string,box:DOMRect,href:string};
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const timing=config.motion.interactions.find(i=>i.n===22)!.ms;
export function caseAtlasSource(link:HTMLAnchorElement):FlightSource|null{
  const img=link.querySelector<HTMLImageElement>('img[data-case-atlas-image]'),rail=link.closest('[role="region"]');
  if(!img?.complete||!img.naturalWidth||!rail||reduced())return null;
  const b=img.getBoundingClientRect(),r=rail.getBoundingClientRect();
  const left=Math.max(0,r.left),top=Math.max(0,r.top),right=Math.min(innerWidth,r.right),bottom=Math.min(innerHeight,r.bottom);
  // The phone room: the whole picture inside the strip, as it was. The wide rooms: the picture's middle in view. A card under
  // the pointer grows and tilts, and the edge of its picture then stands a px or so over the strip's: at 1920x1080 the first
  // and the last card gave no flight on some presses. The live heart starts whole on the picture's box as it is read here.
  if(link.closest('[data-phone-room]')){if(b.left<left||b.top<top||b.right>right||b.bottom>bottom)return null;}
  else{const x=b.left+b.width/2,y=b.top+b.height/2;if(x<left||x>right||y<top||y>bottom)return null;}
  return{url:img.currentSrc,box:b,href:link.href};
}
/** The mark the heart's own element carries while it flies from a card, and at no other time. */
export const TRANSIT='data-case-atlas-transit';
const STOPS=['resize','wheel','pointerdown','keydown','popstate'];
type Box={x:number,y:number,width:number,height:number};
/** The live heart's way from a card to its place, as the canvas's own transform about its middle. `card` is the card picture's
 * box as read at the press (no size is assumed), `rest` the canvas's box where it stands. The heart stays on the card for the
 * lift, then crosses and grows on the flight's curve; it is never larger than it stands at rest, so it is never shown from a
 * backing smaller than its size. Null where the card's picture is not smaller than the heart: no flight, a plain change. */
export function heartFlight(card:Box,rest:Box){
  // Relative to our square neutral resting atlas: the visitor uses the same
  // vertical FOV, reducing organ scale for aspects narrower than 0.79.
  const side=Math.min(rest.height,rest.width/.79),scale=card.width/side;
  if(!(scale>0&&scale<1))return null;
  const x=card.x+card.width/2-rest.x-rest.width/2,y=card.y+card.height/2-rest.y-rest.height/2;
  const duration=timing.lift!+timing.flight!,start='translate('+x+'px,'+y+'px) scale('+scale+')';
  const curve='cubic-bezier('+config.motion.tokens['E-std'].values.join(',')+')';
  return{duration,scale,frames:[{offset:0,transform:start,pointerEvents:'none'},{offset:timing.lift!/duration,transform:start,pointerEvents:'none',easing:curve},
    {offset:1,transform:'translate(0px,0px) scale(1)',pointerEvents:'none'}]};
}
/** Product-only screen-space movement. Never a film registration, mesh
 * contact or patient-specific geometry. Native destination interactions and
 * H1 focus remain available throughout; interruption ends the flight.
 * In the wide room the live heart itself flies: its canvas is shrunk onto the card and grows to its place, so the visitor sees
 * one heart from the press to rest and never a picture of it. The canvas is moved, not the heart's element: the scene sizes
 * its backing from that element's box, which therefore never changes. The flight begins just after the scene has fitted the
 * heart to its new place, in the same frame, before anything is painted. For the flight only, the clip of the heart's element
 * and of its figure is lifted and the figure stands above the panels, by held animations that leave nothing in any style.
 * An engine that does not lift a clip by an animation would cut the flying heart at an edge: once the held animations are
 * made, what the browser holds for the overflow of the two is read. Where either is still clipped, that one is opened by its
 * own style for the flight and both are read again; the live heart flies on, and every end of the flight puts the style back
 * as it stood. Only where a clip is still shut after that does the live flight end, before anything is painted, and that
 * visitor gets the picture flight instead. No engine is named; the browser's own word decides. The phone room keeps the
 * flown picture as it was. */
const clipped=(e:Element)=>{const held=getComputedStyle(e);return[held.overflowX,held.overflowY].some(v=>!!v&&v!=='visible');};
/** Opens an element's clip by its own style, with no priority, and gives the way back: each of the two overflows as it stood
 * in that style, and no style attribute where none stood. The attribute is read before it is taken off: a browser may not have
 * written it yet, and would then leave an empty one behind (measured in Chromium). Null for an element with no style of its own. */
const WAYS=['overflow-x','overflow-y'];
function openClip(e:Element&{style?:CSSStyleDeclaration}){
  const style=e.style;if(!style)return null;
  const bare=!e.hasAttribute('style'),stood=WAYS.map(way=>[way,style.getPropertyValue(way),style.getPropertyPriority(way)]);
  for(const way of WAYS)style.setProperty(way,'visible');
  return()=>{for(const [way,value,priority] of stood)if(value)style.setProperty(way,value,priority);else style.removeProperty(way);if(bare&&!e.getAttribute('style'))e.removeAttribute('style');};
}
export function flyCaseAtlas(from:FlightSource,host:HTMLElement){
  if(location.href!==from.href||reduced()||typeof host.animate!=='function')return;
  if(host.closest('[data-phone-room]'))return flyPicture(from,host);
  const canvas=host.querySelector('canvas'),end=canvas?.getBoundingClientRect();
  if(!canvas||!end||!end.width||!end.height||end.bottom<=0||end.top>=innerHeight)return;
  const plan=heartFlight(from.box,end);if(!plan)return;
  const figure=host.closest<HTMLElement>('figure'),media=matchMedia('(prefers-reduced-motion: reduce)');
  let held:Animation[]=[],opened:(()=>void)[]=[],watch:ResizeObserver|undefined,over=false,picture:(()=>void)|undefined;
  const stop=()=>{
    // Ended already: what is left to end is the picture flight given in the live one's place, where one was.
    if(over){picture?.();picture=undefined;return;}
    over=true;watch?.disconnect();for(const a of held){a.onfinish=null;a.cancel();}held=[];for(const back of opened)back();opened=[];host.removeAttribute(TRANSIT);
    for(const e of STOPS)window.removeEventListener(e,stop,true);media.removeEventListener('change',stop);
  };
  const begin=()=>{
    // The heart's box changed under a flight: its place is no longer where the way leads.
    if(over||held.length)return stop();
    const open={overflow:'visible'},above=figure?.parentElement?1+Math.max(0,...[...figure.parentElement.children].map(e=>Number(getComputedStyle(e).zIndex)||0)):0;
    held=[canvas.animate(plan.frames,{duration:plan.duration}),host.animate([open,open],{duration:plan.duration})];
    if(figure)held.push(figure.animate([{...open,zIndex:above},{...open,zIndex:above}],{duration:plan.duration}));
    const both=[host,figure].filter((e):e is HTMLElement=>!!e);
    for(const e of both)if(clipped(e)){const back=openClip(e);if(back)opened.push(back);}
    if(both.some(clipped)){stop();picture=flyPicture(from,host);return;}
    held[0].onfinish=stop;
  };
  host.setAttribute(TRANSIT,'');
  for(const e of STOPS)window.addEventListener(e,stop,{capture:true,passive:true});
  media.addEventListener('change',stop);
  if(typeof ResizeObserver==='function'){watch=new ResizeObserver(begin);watch.observe(host);}else begin();
  return stop;
}
/** The phone room's flight, as it was: a copy of the card's picture flown to the heart's place. */
function flyPicture(from:FlightSource,host:HTMLElement){
  const canvas=host.querySelector('canvas'),end=canvas?.getBoundingClientRect();
  if(!canvas||!end||!end.width||!end.height||end.bottom<=0||end.top>=innerHeight)return;
  // Relative to our square neutral resting atlas: the visitor uses the same
  // vertical FOV, reducing organ scale for aspects narrower than 0.79.
  const side=Math.min(end.height,end.width/.79),s=from.box;
  const x=end.x+(end.width-side)/2-s.x,y=end.y+(end.height-side)/2-s.y;
  const token=config.motion.tokens['E-std'].values,duration=timing.lift!+timing.flight!+timing.settle!;
  const image=document.createElement('img');image.alt='';image.setAttribute('aria-hidden','true');image.dataset.caseAtlasTransit='';image.src=from.url;
  Object.assign(image.style,{position:'fixed',left:s.x+'px',top:s.y+'px',width:s.width+'px',height:s.height+'px',borderRadius:'50%',pointerEvents:'none',mixBlendMode:'lighten',transformOrigin:'0 0',zIndex:'5'});
  document.body.append(image);
  const destination='translate('+x+'px,'+y+'px) scale('+side/s.width+')';
  const path=image.animate([{transform:'none',opacity:1},{transform:destination,opacity:1,offset:(timing.lift!+timing.flight!)/duration},{transform:destination,opacity:0}],{duration,easing:'cubic-bezier('+token.join(',')+')'});
  const stage=canvas.animate([{opacity:0},{opacity:0,offset:(timing.lift!+timing.flight!)/duration},{opacity:1}],{duration});
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const stop=()=>{path.onfinish=null;path.cancel();stage.cancel();image.remove();for(const e of ['resize','wheel','pointerdown','keydown','popstate'])window.removeEventListener(e,stop,true);media.removeEventListener('change',stop)};
  for(const e of ['resize','wheel','pointerdown','keydown','popstate'])window.addEventListener(e,stop,{capture:true,passive:true});
  media.addEventListener('change',stop);path.onfinish=stop;return stop;
}