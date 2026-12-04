// DOM ownership only. No UI, atlas, renderer or asset imports on other routes.
export function makeHeartHost(className:string){
  const host=document.createElement('div');host.id='priorbeat-heart';host.className=className;
  host.setAttribute('role','group');host.setAttribute('aria-label','Persistent three-dimensional heart study');
  return host;
}
type Mount=(host:HTMLElement,firstLight?:()=>void)=>()=>void;
type Source={mountFirstHeart:Mount,prepareFirstHeart?:()=>{mountFirstHeart:Mount,dispose():void}};
import type {OpeningLink} from '../site/linked-beat';
// A ref callback can run repeatedly, or receive a different route's slot.
// Never remount, and never detach/reinsert a canvas that's already in place.
const moves=new WeakMap<HTMLElement,()=>void>();
export function onHeartMove(host:HTMLElement,fn:()=>void){
  moves.set(host,fn);return ()=>{if(moves.get(host)===fn)moves.delete(host);};
}
export function attachHeart(slot:HTMLElement,host:HTMLElement){
  if(host.parentNode!==slot){slot.appendChild(host);moves.get(host)?.();}
}
export function startEarlyHero(slot:HTMLElement,load:()=>Promise<Source>,failed:(host:HTMLElement)=>void,opening?:OpeningLink){
  const host=makeHeartHost(slot.dataset.firstHeartSlot!);
  attachHeart(slot,host);
  let live=true,stop:(()=>void)|undefined,abandon:(()=>void)|undefined;
  const releasePrep=()=>{const fn=abandon;abandon=undefined;fn?.();};
  const hide=(e:PageTransitionEvent)=>{if(!e.persisted)dispose();};
  function dispose(){
    if(!live)return;live=false;window.removeEventListener('pagehide',hide);
    try{releasePrep();opening?.dispose();stop?.();}finally{host.remove();}
  }
  window.addEventListener('pagehide',hide);
  const fail=()=>{if(live){releasePrep();opening?.dispose();failed(host);}};
  void load().then(source=>{
    if(!live)return;
    const prep=opening&&'prepareFirstHeart' in source?source.prepareFirstHeart?.():undefined;
    abandon=prep?.dispose;
    const mountFirstHeart=prep?.mountFirstHeart??source.mountFirstHeart;
    const mount=()=>{if(!live)return;if(!host.isConnected){dispose();return;}
      try{stop=opening?mountFirstHeart(host,opening.light):mountFirstHeart(host);}catch{fail();}finally{releasePrep();}};
    if(opening)opening.ready(mount);else mount();
  }).catch(fail);
  return {host,dispose,get disposed(){return !live;}};
}
export type HeartHooks={earlyHero?:ReturnType<typeof startEarlyHero>,onHeartMount?:(el:HTMLElement)=>void};
export function placeProductHeart(slot:HTMLElement,previous:HTMLElement|null,hooks:HeartHooks,className:string,stampClass:string){
  const host=previous??hooks.earlyHero?.host??makeHeartHost(className);
  if(hooks.earlyHero?.disposed)return host;
  attachHeart(slot,host);
  if(!previous&&!hooks.earlyHero){
    if(hooks.onHeartMount)hooks.onHeartMount(host);
    else{const stamp=document.createElement('span');stamp.className=stampClass;stamp.textContent='Awaiting 3D study';host.append(stamp);}
  }
  return host;
}
