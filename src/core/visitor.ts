import config from '../../config/showcase.json';
import {SceneCore} from './SceneCore';
import {makeAtlasHeart} from '../world/heart';
import {createHeartFloor} from '../world/room/heart-floor';
import {installCaseAtlasSource} from './caseAtlasPreview';
import {isFloorRoute, visitorFloorPass} from './visitorFloor';

type Level='low'|'balanced'|'high'|'ultra';
export function createProbeDriver(canvas:HTMLCanvasElement,level:Level){
  const core=new SceneCore(canvas,makeAtlasHeart,level==='ultra'||level==='high');
  core.setTier(level);core.size(canvas.width,canvas.height,'visitor');
  return {draw:(f:number)=>core.draw(f),info:()=>core.info(),dispose:()=>core.dispose()};
}
/** The element is physically reparented by the UI. Do not mount a scene per route. */
export function mountLiveHeart(host:HTMLElement) {
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-label','Atlas-derived beating heart. Drag to turn the study.');
  canvas.style.cssText='display:block;width:100%;height:100%;min-height:0;touch-action:pan-y;mix-blend-mode:lighten;cursor:grab';
  host.prepend(canvas);
  const floorGate=matchMedia('(min-width: 1440px) and (min-height: 1080px)');
  const floorEligible=()=>isFloorRoute(host.dataset.screen,host.dataset.section,floorGate.matches);
  const core=new SceneCore(canvas,(t,scene,cfg,options)=>{
    const atlas=makeAtlasHeart(t,scene,cfg,options);
    const floor=visitorFloorPass(()=>createHeartFloor(scene,atlas.organ),floorEligible);
    return {...atlas,beforeSample:floor.beforeSample,dispose:()=>{floor.dispose();atlas.dispose();}};
  },false);
  core.setTier('balanced');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),freeze=new URLSearchParams(location.search).get('studyFrame');
  const fixed=freeze!==null&&Number.isFinite(Number(freeze))?Number(freeze):null;
  let t=0,last=0,raf=0,onScreen=true,drag:number|null=null,baseAz=0;
  const frame=()=>fixed??Math.floor(t*config.film.fps);
  const fit=()=>{const r=host.getBoundingClientRect();if(r.width<2||r.height<2)return;
    const dpr=Math.min(devicePixelRatio,config.perf.tiers.find(t=>t.id==='balanced')!.pixelRatioMax);
    core.size(Math.round(r.width*dpr),Math.round(r.height*dpr),'visitor');
    core.draw(frame());const info=core.info();host.dataset.heartReady='true';
    host.dataset.fixture=String(info.fixture.id);host.dataset.frame=String(info.frame);host.dataset.triangles=String(info.fixture.triangles??0);};
  let priorFloorRoute=floorEligible();
  const refreshFloor=()=>{
    const next=floorEligible();
    if(next===priorFloorRoute)return;
    priorFloorRoute=next;
    if(host.dataset.heartReady==='true')core.draw(frame());
  };
  const beat=()=>{core.setBeat(config.heart.beat.restBpm);host.dataset.renderedState='study';refreshFloor();};
  floorGate.addEventListener('change',refreshFloor);
  host.addEventListener('priorbeat:scene',beat);beat();
  const ro=new ResizeObserver(fit);ro.observe(host);
  const io=new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;last=0;});io.observe(canvas);
  function tick(now:number){
    if(onScreen&&!document.hidden&&!reduced.matches&&fixed===null&&now-last>=1000/config.film.fps-1){
      if(last)t+=Math.min(.2,(now-last)/1000);
      core.draw(frame());last=now;
    }
    raf=requestAnimationFrame(tick);
  }
  canvas.onpointerdown=e=>{drag=e.clientX;baseAz=core.azimuth;canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';};
  canvas.onpointermove=e=>{if(drag!==null){core.azimuth=baseAz+(e.clientX-drag)*.008;core.draw(frame());}};
  canvas.onpointercancel=canvas.onpointerup=()=>{drag=null;canvas.style.cursor='grab';};
  canvas.tabIndex=0;
  canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;e.preventDefault();core.azimuth=e.key==='Home'?0:core.azimuth+(e.key==='ArrowRight'?.09:-.09);core.draw(frame());};
  fit();raf=requestAnimationFrame(tick);
  const removePreview=installCaseAtlasSource(()=>new Promise<Blob>((resolve,reject)=>{
    // Same renderer, atlas fixture, camera and material pipeline. Draw a
    // straight-on frame-zero study once, never from tick. Restore the stage
    // before the browser paints; toBlob snapshots at invocation.
    const w=canvas.width,h=canvas.height,az=core.azimuth,f=core.lastFrame;
    try{
      core.azimuth=0;core.size(192,192,'case-preview');core.draw(0);
      canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Gallery preview unavailable')),'image/png');
    }finally{core.azimuth=az;core.size(w,h,'visitor');core.draw(f)}
  }));
  return ()=>{removePreview();cancelAnimationFrame(raf);ro.disconnect();io.disconnect();floorGate.removeEventListener('change',refreshFloor);host.removeEventListener('priorbeat:scene',beat);core.dispose();};
}
