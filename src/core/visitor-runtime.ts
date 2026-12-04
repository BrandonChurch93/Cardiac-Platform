import config from '../../config/showcase.json';
import {SceneCore} from './SceneCore';
import type {makeAtlasWith} from '../world/heart/atlas-scene';
import {createHeartFloor} from '../world/room/heart-floor';
import {installCaseAtlasSource} from './caseAtlasPreview';
import {isFloorRoute, visitorFloorPass} from './visitorFloor';
import {visitorDrawStep,type DrawChange} from './first-detail-step';
import {ladderFrom,stepBelowFps,type FallbackStep} from './rate-fallback';
import {fallbackRun} from './fallback-run';
import {readScene,type HeartSource} from './scene-readout';

type Atlas=(t:Parameters<typeof makeAtlasWith>[0],scene:Parameters<typeof makeAtlasWith>[1],cfg:typeof config,options:{heavy:boolean})=>ReturnType<typeof makeAtlasWith>;
/** The element is physically reparented by the UI. Do not mount a scene per route. */
export function mountVisitor(host:HTMLElement,makeAtlasHeart:Atlas,afterDraw?:(queue:(change:DrawChange)=>void)=>void) {
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-label','Atlas-derived beating heart. Drag to turn the study.');
  canvas.style.cssText='display:block;width:100%;height:100%;min-height:0;touch-action:pan-y;mix-blend-mode:lighten;cursor:grab';
  const floorGate=matchMedia('(min-width: 1440px) and (min-height: 1080px)');
  const floorEligible=()=>isFloorRoute(host.dataset.screen,host.dataset.section,floorGate.matches);
  // Kept only so the read-only readout and the frame-rate fallback can reach the objects that draw.
  let heart:HeartSource|undefined,floorPass:ReturnType<typeof visitorFloorPass<ReturnType<typeof createHeartFloor>>>|undefined;
  const core=new SceneCore(canvas,(t,scene,cfg,options)=>{
    const atlas=makeAtlasHeart(t,scene,cfg,options);
    const floor=visitorFloorPass(()=>createHeartFloor(scene,atlas.organ),floorEligible);
    heart=atlas;floorPass=floor;
    return {...atlas,beforeSample:floor.beforeSample,dispose:()=>{floor.dispose();atlas.dispose();}};
  },false);
  const cleanup:(()=>void)[]=[()=>core.dispose()];
  const dispose=()=>{for(const release of cleanup.splice(0).reverse())release();};
  try{
    host.prepend(canvas);cleanup.push(()=>canvas.remove());
    core.setTier('balanced');
    const freeze=new URLSearchParams(location.search).get('studyFrame');
    const fixed=freeze!==null&&Number.isFinite(Number(freeze))?Number(freeze):null;
    let t=0,last=0,raf=0,onScreen=true,drag:number|null=null,baseAz=0;
    // The frame-rate fallback. `ratioCap` only ever falls; `ratio` is what the last sizing applied.
    let ratioCap=Infinity,ratio:number|null=null;
    const frame=()=>fixed??Math.floor(t*config.film.fps);
    const step=visitorDrawStep(),draw=()=>step.draw(()=>core.draw(frame()));
    const reflection=()=>{const painter=floorPass?.painter;return painter?.enabled?painter.resolution:null;};
    const rateConfig={minFps:config.perf.minFps,probeFrames:config.perf.probeFrames,ladder:ladderFrom(config.perf)};
    const rate=fallbackRun(rateConfig,{
      level:()=>({pixelRatio:ratio??1,reflectionPx:reflection()}),
      apply(next:FallbackStep){
        if(next.kind==='pixel-ratio'){ratioCap=next.to;fit();}else{floorPass?.setResolution(next.to);draw();}
        return frame();
      }});
    const fit=()=>{const r=host.getBoundingClientRect();if(r.width<2||r.height<2)return;
      const dpr=Math.min(devicePixelRatio,config.perf.tiers.find(t=>t.id==='balanced')!.pixelRatioMax,ratioCap);
      ratio=dpr;rate.restart();
      core.size(Math.round(r.width*dpr),Math.round(r.height*dpr),'visitor');
      draw();if(afterDraw){const notify=afterDraw;afterDraw=undefined;notify(step.queue);}const info=core.info();host.dataset.heartReady='true';
      host.dataset.fixture=String(info.fixture.id);host.dataset.frame=String(info.frame);host.dataset.triangles=String(info.fixture.triangles??0);};
    let priorFloorRoute=floorEligible();
    const refreshFloor=()=>{
      const next=floorEligible();
      if(next===priorFloorRoute)return;
      priorFloorRoute=next;
      if(host.dataset.heartReady==='true')draw();
    };
    const beat=()=>{core.setBeat(config.heart.beat.restBpm);host.dataset.renderedState='study';refreshFloor();};
    floorGate.addEventListener('change',refreshFloor);
    cleanup.push(()=>floorGate.removeEventListener('change',refreshFloor));
    host.addEventListener('priorbeat:scene',beat);cleanup.push(()=>host.removeEventListener('priorbeat:scene',beat));beat();
    const ro=new ResizeObserver(fit);cleanup.push(()=>ro.disconnect());ro.observe(host);
    const io=new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;last=0;rate.restart();});cleanup.push(()=>io.disconnect());io.observe(canvas);
    function tick(now:number){
      // Reduced motion does not stop this clock (kit/02-SUBJECT.md, "Reduced motion": "The heart still beats and the wave
      // still runs, because they are the content."). Nothing here travels, flies or turns by itself. Only a fixed study frame holds it still.
      const moving=fixed===null;
      if(onScreen&&!document.hidden&&(moving?now-last>=1000/config.film.fps-1:step.dirty())){
        if(moving&&last)t+=Math.min(.2,(now-last)/1000);
        draw();if(moving)last=now;
      }
      // Measured on every animation callback of an unbroken animated run, drawn or not: the screen's own cadence under this scene's load.
      rate.frame(now,moving&&onScreen&&!document.hidden&&ratio!==null);
      raf=requestAnimationFrame(tick);
    }
    canvas.onpointerdown=e=>{drag=e.clientX;baseAz=core.azimuth;canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';};
    canvas.onpointermove=e=>{if(drag!==null){core.azimuth=baseAz+(e.clientX-drag)*.008;draw();}};
    canvas.onpointercancel=canvas.onpointerup=()=>{drag=null;canvas.style.cursor='grab';};
    canvas.tabIndex=0;
    canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;e.preventDefault();core.azimuth=e.key==='Home'?0:core.azimuth+(e.key==='ArrowRight'?.09:-.09);draw();};
    fit();raf=requestAnimationFrame(tick);cleanup.push(()=>cancelAnimationFrame(raf));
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
    cleanup.push(removePreview);
    // Read-only. Contract version 1 is written out in scene-readout.ts. Nothing in the product calls it.
    const readout=()=>readScene({host,canvas,core,heart:()=>heart,floor:()=>floorPass?.painter,fps:config.film.fps,
      quality:()=>({pixelRatio:ratio,log:rate.log,minFps:rateConfig.minFps,stepBelowFps:stepBelowFps(rateConfig)}),frozen:()=>fixed!==null});
    Object.defineProperty(host,'priorbeatReadout',{value:readout,configurable:true});
    cleanup.push(()=>{Reflect.deleteProperty(host,'priorbeatReadout');});
    return dispose;
  }catch(error){dispose();throw error;}
}
