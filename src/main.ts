import './lab.css';
import cfg from '../config/showcase.json';
import {SceneCore} from './core/SceneCore';
import {makeTimingFixture} from './core/timing-fixture';
const params=new URLSearchParams(location.search);
const mode=params.get('mode')??'live',capture=mode==='capture';
const isTiming=params.get('fixture')==='timing';
if(capture) document.documentElement.classList.add('capturing');
const canvas=document.querySelector<HTMLCanvasElement>('#canvas')!;
const fallback=document.querySelector<HTMLElement>('#fallback')!, play=document.querySelector<HTMLButtonElement>('#play')!;
const turn=document.querySelector<HTMLInputElement>('#turn')!,reset=document.querySelector<HTMLButtonElement>('#reset')!;
const sources=import.meta.glob('./scenes/proof/index.ts');
let core:SceneCore;
let cursor=0,prior:number|undefined,running=!capture&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
const seek=(f:number)=>{core.draw(f);cursor=f;return core.info();};
const ready=(async()=>{
  const source=sources['./scenes/proof/index.ts'];
  const factory=params.get('fixture')==='atlas'?(await import('./world/heart')).makeAtlasHeart:!isTiming&&source?(await source() as any).makeProof:makeTimingFixture;
  core=new SceneCore(canvas,factory,params.get('load')==='film');
  const fmt=params.get('format') as keyof typeof cfg.formats;
  const size=()=>{if(capture&&fmt&&cfg.formats[fmt])core.setFormat(fmt);else{let b=canvas.parentElement!.getBoundingClientRect();const ratio=capture?1:Math.min(devicePixelRatio,1);core.size(b.width*ratio,b.height*ratio);}if(!(capture&&params.get('defer')==='1'))core.draw(Math.round(cursor));};
  if(params.get('tier'))core.setTier(params.get('tier')!);
  size();if(!capture)new ResizeObserver(size).observe(canvas.parentElement!);
  play.textContent=running?'Pause':'Play';play.ariaLabel=running?'Pause study':'Play study';
  document.documentElement.dataset.ready='true';
  if(!capture){
    function tick(now:number){if(running&&!document.hidden&&prior!==undefined){cursor+=Math.min(.1,(now-prior)/1000)*cfg.film.fps;core.draw(Math.floor(cursor));}prior=now;requestAnimationFrame(tick);}requestAnimationFrame(tick);
  }
  return true;
})().catch(err=>{fallback.hidden=false;fallback.textContent='The 3D study could not start. This prototype requires WebGL2. The reference review remains available separately.';document.documentElement.dataset.error=String(err);throw err;});
(window as any)[cfg.capture.global]={ready,info:()=>core.info(),caps:()=>core.caps(),settle:()=>ready,render:seek,seek,setView:(v:Parameters<SceneCore['setView']>[0])=>core.setView(v),setFormat:(name:keyof typeof cfg.formats)=>core.setFormat(name),setTier:(name:string)=>core.setTier(name),setDiagnostic:(name:string)=>{if(name!=='none')throw Error('This capture scene has no diagnostic painter for '+name);core.diagnostic=name;return core.info().standins;},state:(frame:number)=>({frame,seconds:frame/cfg.film.fps,scene:params.get('fixture')??'proof'}),film:()=>({status:'planning grid only, not a film',fps:cfg.film.fps,frames:cfg.film.fps*cfg.film.length.planningSeconds,shots:cfg.film.shots}),filmState:(frame:number)=>({frame,seconds:frame/cfg.film.fps,status:'not blocked out'}),pixels:()=>canvas.toDataURL('image/png').split(',')[1]};
play.onclick=()=>{running=!running;prior=undefined;play.textContent=running?'Pause':'Play';play.ariaLabel=running?'Pause study':'Play study';};
turn.oninput=()=>{core.azimuth=Number(turn.value)*Math.PI/180;core.draw(Math.floor(cursor));};
reset.onclick=()=>{turn.value='0';core.azimuth=0;seek(0);};
