import {config} from '../app/routes';

// The two standing FI-4 wings already yaw about opposite physical edges.
// Supply the existing lift with row 3's dwell, asymmetric timings and
// forward distance. No duplicate pointer tracker, event loop or light.
const row=config.motion.interactions.find(x=>x.n===3)!;
const spring=config.motion.tokens[row.tokens.turn as 'S-follow'];
const half=spring.damping/(2*spring.mass),root=Math.sqrt(half*half-spring.stiffness/spring.mass);
const a=half-root,b=half+root;
const response=(t:number)=>1-(b*Math.exp(-a*t)-a*Math.exp(-b*t))/(b-a);
function curve(ms:number){
  const end=response(ms/1000);
  return 'linear('+Array.from({length:17},(_,i)=>(response(ms*i/16000)/end).toFixed(5)).join(',')+')';
}
const vars={
  '--wing-arrive':row.ms.turn+'ms','--wing-back':row.ms.back+'ms','--wing-dwell':row.ms.dwell+'ms',
  '--wing-arrive-curve':curve(row.ms.turn!),'--wing-back-curve':curve(row.ms.back!),
  '--wing-fade':config.motion.reduced.fadeMs+'ms'
};
export function registerWingOptics(figure:HTMLElement){
  const rowEl=figure.parentElement;
  if(!rowEl||!figure.closest('main[data-room][data-wave]'))return;
  for(const [k,v] of Object.entries(vars))rowEl.style.setProperty(k,v);
  // For a plane facing the visitor, camera distance d and forward travel z
  // project to a uniform scale d/(d-z). Keep the stage's own projection alone.
  let sides:HTMLElement[]=[];
  function measure(){
    for(const side of sides){
      const distance=parseFloat(getComputedStyle(side).getPropertyValue('--wing-depth'))*side.offsetWidth;
      const z=row.values.forwardPx!;
      const next=Number.isFinite(distance)&&distance>z?String(distance/(distance-z)):'';
      if(side.style.getPropertyValue('--wing-forward')!==next){
        if(next)side.style.setProperty('--wing-forward',next);else side.style.removeProperty('--wing-forward');
      }
    }
  }
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(measure);
  function bind(){
    const next=Array.from(rowEl!.children).filter((el):el is HTMLElement=>el instanceof HTMLElement&&el!==figure&&!!el.id);
    for(const side of sides)if(!next.includes(side)){observer?.unobserve(side);side.style.removeProperty('--wing-forward')}
    for(const side of next)if(!sides.includes(side))observer?.observe(side);
    sides=next;measure();
  }
  bind();const membership=typeof MutationObserver==='undefined'?null:new MutationObserver(bind);
  membership?.observe(rowEl,{childList:true});
  return ()=>{membership?.disconnect();observer?.disconnect();for(const k of Object.keys(vars))rowEl.style.removeProperty(k);for(const side of sides)side.style.removeProperty('--wing-forward')};
}
