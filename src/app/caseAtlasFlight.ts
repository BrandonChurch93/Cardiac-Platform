import {config} from './routes';
type FlightSource={url:string,box:DOMRect,href:string};
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const timing=config.motion.interactions.find(i=>i.n===22)!.ms;
export function caseAtlasSource(link:HTMLAnchorElement):FlightSource|null{
  const img=link.querySelector<HTMLImageElement>('img[data-case-atlas-image]'),rail=link.closest('[role="region"]');
  if(!img?.complete||!img.naturalWidth||!rail||reduced())return null;
  const b=img.getBoundingClientRect(),r=rail.getBoundingClientRect();
  if(b.left<Math.max(0,r.left)||b.top<Math.max(0,r.top)||b.right>Math.min(innerWidth,r.right)||b.bottom>Math.min(innerHeight,r.bottom))return null;
  return{url:img.currentSrc,box:b,href:link.href};
}
/** Product-only screen-space movement. Never a film registration, mesh
 * contact or patient-specific geometry. Native destination interactions and
 * H1 focus remain available throughout; interruption removes the overlay. */
export function flyCaseAtlas(from:FlightSource,host:HTMLElement){
  if(location.href!==from.href||reduced()||typeof host.animate!=='function')return;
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
