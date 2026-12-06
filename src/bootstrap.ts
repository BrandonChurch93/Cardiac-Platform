import config from '../config/showcase.json';
import {unavailableCaseAtlas} from './core/caseAtlasPreview';
import {startEarlyHero} from './core/early-hero';
import {linkFirstBeat} from './site/linked-beat';
const params=new URLSearchParams(location.search);
const target=document.getElementById('product')!;
if(!document.documentElement.hasAttribute('data-first-site')){document.getElementById('pb-first-line')?.remove();target.replaceChildren();target.removeAttribute('data-static-site');}
const probeEntries=import.meta.glob('./probe/entry.ts');
if(params.get('mode')==='capture'||params.has('fixture')){
  const template=document.querySelector<HTMLTemplateElement>('#lab-template')!;
  target.replaceWith(template.content.cloneNode(true));
  void import('./main');
}else if(location.pathname.replace(/\/$/,'')===config.routes.probe.replace(/\/$/,'')||params.get('mode')==='probe'){
  const start=probeEntries['./probe/entry.ts'];
  if(start)void Promise.all([start(),import('./core/visitor')]).then(([module,heart])=>
    (module as {mountProbe:Function}).mountProbe(target,heart.createProbeDriver));
  else target.textContent='Device test in preparation. No device performance result is available yet.';
}else{
  void import('./app/commands/install').then(({installCommands})=>installCommands(target));
  const opening=document.documentElement.hasAttribute('data-first-site')&&location.pathname==='/'&&(!location.hash||location.hash==='#s-1');
  const slot=opening&&target.hasAttribute('data-static-site')?target.querySelector<HTMLElement>('[data-first-heart-slot]'):null;
  const line=document.getElementById('pb-first-line');
  function failed(element:HTMLElement){
    line?.remove();unavailableCaseAtlas();element.setAttribute('role','status');
    element.textContent='The moving heart could not start on this browser. The demo screens remain available.';
  }
  const beat=opening?linkFirstBeat(line):undefined;
  const earlyHero=slot?startEarlyHero(slot,()=>import('./core/first-heart'),failed,beat):undefined;
  void import('./app/entry').then(({mountProduct})=>
    mountProduct(target,{earlyHero,onHeartMount:element=>{
      const start=beat?import('./core/first-heart').then(m=>beat.ready(()=>{
        try{m.mountFirstHeart(element,beat.light);}catch{beat.dispose();failed(element);}
      })):
        import('./core/visitor').then(m=>m.mountLiveHeart(element));
      if(!opening)line?.remove();
      void start.catch(()=>{beat?.dispose();failed(element);});
    }})).catch(error=>{earlyHero?.dispose();throw error;});
}
