import config from '../../config/showcase.json';
import {SceneCore} from './SceneCore';
import type {makeAtlasWith} from '../world/heart/atlas-scene';
import {createHeartFloor} from '../world/room/heart-floor';
import {installCaseAtlasSource} from './caseAtlasPreview';
import {isFloorRoute, visitorFloorPass} from './visitorFloor';
import {visitorDrawStep,type DrawChange} from './first-detail-step';
import {ladderFrom,stepBelowFps,type FallbackStep} from './rate-fallback';
import {fallbackRun} from './fallback-run';
import {drawnDetail,drawnHeartMeshes,readScene,type HeartSource,type ReadoutSources} from './scene-readout';
import {PICTURE_REQUEST,REQUESTED_PICTURE_MS} from './drawn-time';
import {pointerKind,pressReport} from './spot-report';
import {beatTimes,envelopeKey,heartEnvelope,type EnvelopeInput} from './heart-envelope';
import {beatControls} from './beat-controls';
import {BEAT_LENGTH_MS} from './beat-length';
import {SPOT_SELECTOR,spotPress} from './spot-press';
import {TURN,heartTurn} from './heart-turn';
import {reducedMotion} from './reduced-motion';
import {betweenCallbacks} from './between-callbacks';
import {GLASS_ROLES} from './pointer-light';
import {pointerLightRun,settingsFrom,type GlassLight,type LivePanel} from './pointer-light-run';
import {pointerLightScene} from './pointer-light-scene';
import './pointer-light.css';

/** On a moving page the envelope is worked out between animation callbacks, never inside one (lead, 10:20 PM MT, 4 December 2026:
 * "THE ENVELOPE BETWEEN CALLBACKS: YES"). A callback draws its picture and is over; then it asks for the work, which runs in tasks of
 * its own (between-callbacks.ts), one slice a task, the page given its turn between two of them:
 * - a slice is at most ENVELOPE_BETWEEN_MS long;
 * - it is to end ENVELOPE_SPARE_MS before the next callback is due. That is this callback's time plus the interval from the callback
 *   before it (a picture's length, PICTURE_MS, when there is none before);
 * - when less than ENVELOPE_SLICE_MS would be left for it, nothing more is worked until the next callback has asked again;
 * - but the first slice after a callback is never shorter than ENVELOPE_SLICE_MS, however slow the draw, so the envelope always goes
 *   on. Such a forced slice is the only one that can hold a callback back; its time is taken off the interval the frame-rate
 *   fallback measures. A slice that fits takes nothing off: it lengthens no interval.
 * A hidden page works nothing. Once the heart's shape has been worked through (once for a page), a new view is small work, and up to
 * ENVELOPE_VIEW_MS of it is done with the draw itself, so that a turned frame can carry its envelope. Held pages (?studyFrame=N) do the
 * whole of it before their first event, as before; nothing here runs for them. The four numbers are named here and nowhere else. */
const ENVELOPE_SLICE_MS=3,ENVELOPE_BETWEEN_MS=8,ENVELOPE_SPARE_MS=2,ENVELOPE_VIEW_MS=10;
/** A moving page draws a picture at most this often. kit/02-SUBJECT.md line 90: "Quality levels: auto-probe `perf.probeFrames` frames,
 * step down below `perf.minFps`, aim for `perf.targetFps`." (60; lead, 6:42 PM MT, 4 December 2026.) The film's 30 frames a second stay
 * the scene's frame numbers; a picture between two of them is drawn at its own time (`within`), so each of the sixty differs. */
const PICTURE_MS=1000/config.perf.targetFps;
/** A drag turns the heart by this many radians for each CSS px the hand moves sideways. */
export const TURN_RADIANS_PER_PX=.008;

type Atlas=(t:Parameters<typeof makeAtlasWith>[0],scene:Parameters<typeof makeAtlasWith>[1],cfg:typeof config,options:{heavy:boolean})=>ReturnType<typeof makeAtlasWith>;
/** The element is physically reparented by the UI. Do not mount a scene per route. */
export function mountVisitor(host:HTMLElement,makeAtlasHeart:Atlas,afterDraw?:(queue:(change:DrawChange)=>void)=>void) {
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-label','Atlas-derived beating heart. Drag to turn the study.');
  canvas.style.cssText='display:block;width:100%;height:100%;min-height:0;touch-action:pan-y;cursor:grab';
  const floorEligible=()=>isFloorRoute(host.dataset.screen,host.dataset.section);
  // Kept only so the read-only readout and the frame-rate fallback can reach the objects that draw.
  let heart:HeartSource|undefined,floorPass:ReturnType<typeof visitorFloorPass<ReturnType<typeof createHeartFloor>>>|undefined;
  const core=new SceneCore(canvas,(t,scene,cfg,options)=>{
    const atlas=makeAtlasHeart(t,scene,cfg,options);
    const floor=visitorFloorPass(()=>createHeartFloor(scene,atlas.organ),floorEligible);
    heart=atlas;floorPass=floor;
    return {...atlas,beforeSample:floor.beforeSample,dispose:()=>{floor.dispose();atlas.dispose();}};
  },false,true);
  const cleanup:(()=>void)[]=[()=>core.dispose()];
  const dispose=()=>{for(const release of cleanup.splice(0).reverse())release();};
  try{
    host.prepend(canvas);cleanup.push(()=>canvas.remove());
    core.setTier('balanced');
    const freeze=new URLSearchParams(location.search).get('studyFrame');
    const fixed=freeze!==null&&Number.isFinite(Number(freeze))?Number(freeze):null;
    let t=0,last=0,lastTurn=0,raf=0,onScreen=true,drag:number|null=null,baseAz=0;
    // Throw, coast and settle, and the way back to the front view (src/core/heart-turn.ts).
    const turn=heartTurn();
    // The frame-rate fallback. `ratioCap` only ever falls; `ratio` is what the last sizing applied.
    let ratioCap=Infinity,ratio:number|null=null;
    const frame=()=>fixed??Math.floor(t*config.film.fps);
    // The time controls (play and pause, scrub, speed). kit/02-SUBJECT.md line 49: "The heart never disappears, never jumps in size and
    // never stops beating, with three exceptions: it starts beating only when whole on the build screen, the time scrubber can hold it
    // still, and reduced motion slows nothing but removes travel." So the heart beats at its own rate from load, and from the visitor's
    // first transport, scrub or speed event (`followed`) it follows the control, under reduced motion too. The scene's time is
    // continuous: `within` is the part of a frame past the whole frame, so that every picture of the sixty a second, and of a slowed
    // beat, has its own shape. From the first control event on it is worked from real time since the last control event, not from a sum of per-frame steps and with no limit
    // on one step (lead, 6:07 PM MT, 4 December 2026): after time off screen, a hidden tab or a long frame the next picture is where
    // the beat has got to, in step with the page's own beat line, with no new event. Nothing is drawn while off screen, as before.
    const controls=beatControls(BEAT_LENGTH_MS);let followed=false;
    const within=()=>{if(fixed!==null)return 0;const f=t*config.film.fps;return f-Math.floor(f);};
    // The envelope of the heart for the present view; null from `input` while there is no heart or no camera to read.
    const envelope=heartEnvelope();
    const envelopeInput=():EnvelopeInput|null=>{
      const camera=(core as {camera?:SceneCore['camera']}).camera;
      if(!heart||!camera)return null;
      const meshes=drawnHeartMeshes(heart.organ),{times}=beatTimes(config.film.fps,heart.describe().restBpm??config.heart.beat.restBpm);
      return {key:envelopeKey(meshes,camera,heart.pointAtTime,times),meshes,deform:heart.pointAtTime,times,camera};
    };
    // `shown` is the view of the frame drawn last; `unfinished` is that view while its envelope is still being worked out.
    let shown:EnvelopeInput|null=null,unfinished:EnvelopeInput|null=null,worked=false;
    // `leftOut`: animated callbacks with envelope work in the interval before them, or still to do at them (the readout's
    // quality.callbacksLeftOut). `envelopeMs`: the time of the envelope work that could hold a callback back (with the draw itself, or
    // in a forced slice) since the animation callback before last began; the fallback takes it off the interval it fell in.
    // `owed`: an envelope was finished on a held clock, where nothing more is drawn by itself, so no event has carried it yet.
    // `due`: when the next animation callback is expected. `sliced`: a slice has been worked since the last callback.
    // `workedBetween`: envelope work has run between callbacks since the last one.
    let leftOut=0,owed=false,envelopeMs=0,due=0,sliced=false,workedBetween=false,callbackBefore=0;
    const clock=()=>performance.now();
    const envelopeWork=(input:EnvelopeInput,budgetMs:number)=>{const from=clock(),done=envelope.work(input,budgetMs);envelopeMs+=clock()-from;return done;};
    // One slice of the envelope, in a task between two animation callbacks. It asks for the next one itself while one fits.
    const between=betweenCallbacks(()=>{
      if(!unfinished||fixed!==null||document.hidden)return;
      const fits=Math.min(ENVELOPE_BETWEEN_MS,due-clock()-ENVELOPE_SPARE_MS),forced=!sliced&&fits<ENVELOPE_SLICE_MS;
      if(fits<ENVELOPE_SLICE_MS&&!forced)return;
      sliced=workedBetween=true;
      if(forced?envelopeWork(unfinished,ENVELOPE_SLICE_MS):envelope.work(unfinished,fits)){unfinished=null;owed=!controls.playing();}
      else between.ask();
    });
    cleanup.push(()=>between.close());
    const sources:ReadoutSources={host,canvas,core,heart:()=>heart,floor:()=>floorPass?.painter,fps:config.film.fps,
      quality:()=>({pixelRatio:ratio,log:rate.log,minFps:rateConfig.minFps,stepBelowFps:stepBelowFps(rateConfig),callbacksLeftOut:leftOut}),frozen:()=>fixed!==null,
      envelope:()=>shown?envelope.read(shown.key):null};
    // The picture's own time on the page's clock (lead, 8:28 PM MT, 4 December 2026), read once for each picture and sent with it:
    // the time of the animation callback the picture is drawn in (`callback`), or performance.now() outside one, never earlier than
    // the picture before. Under a study frame (?studyFrame=N) the page's clock is not read: the picture's own time is the held
    // frame's time, so the same frame drawn again says the same, whenever it is drawn.
    // `wanted`: a layer has asked for one more picture (the event in drawn-time.ts) since the last one began.
    let pictureMs:number|null=null,callback:number|null=null,wanted=false;
    /** After every drawn frame: one event on the heart's element for the label layer. The product reads the event, never the readout. */
    const drawn=()=>{
      shown=envelopeInput();
      // A held study frame is whole at once: its envelope is worked out before the frame is reported. A moving page does it in slices
      // between its animation callbacks; only a new view of a shape already worked through is tried here, briefly.
      if(shown&&fixed!==null)envelope.work(shown,Infinity);
      else if(shown&&!envelope.done(shown.key)&&envelope.shaped(shown.key)){envelopeWork(shown,ENVELOPE_VIEW_MS);worked=true;}
      unfinished=shown&&!envelope.done(shown.key)?shown:null;
      if(shown&&!unfinished)owed=false;
      if(typeof CustomEvent==='function'&&typeof host.dispatchEvent==='function')
        host.dispatchEvent(new CustomEvent('priorbeat:drawn',{bubbles:true,detail:drawnDetail(sources,pictureMs)}));
    };
    // The pointer's light (kit/04-LOOK.md line 44: "The pointer carries a small light that touches tissue and the nearest glass edge.";
    // config limit `light`: "Panels dim when another has the pointer."). A mouse and a pen carry it, a finger does not. Its decisions are
    // in pointer-light.ts and pointer-light-run.ts, its lamp in pointer-light-scene.ts, its drawing on the page in pointer-light.css.
    // The lamp is this runtime's own object in the scene; SceneCore knows nothing of it and the film never has one. A held study frame
    // (?studyFrame=N) is never lit: its picture stays the same whatever the pointer does. On the page it states `data-pointer-lit` (on
    // the heart's element: "tissue"; on a panel: the lit edge's name) and `data-pointer-dim` (on each dimmed panel).
    const lamp=pointerLightScene(core.scene);cleanup.push(()=>lamp.dispose());
    let lampLevel=0,lampPoint:readonly [number,number,number]|null=null,lampDirty=false,lampDrawn=0,lampAzimuth=core.azimuth;
    const page=typeof document.querySelectorAll==='function'&&!!document.body;
    const light=page?pointerLightRun<HTMLElement>(settingsFrom(config.motion,0),(()=>{
      const glow=document.createElement('div');glow.setAttribute('data-pointer-glow','');glow.setAttribute('aria-hidden','true');
      document.body.append(glow);cleanup.push(()=>glow.remove());
      let litPanel:HTMLElement|null=null;
      cleanup.push(()=>{litPanel?.removeAttribute('data-pointer-lit');if(host.dataset.pointerLit!==undefined)delete host.dataset.pointerLit;});
      return {
        panels():LivePanel<HTMLElement>[]{
          const found:LivePanel<HTMLElement>[]=[];
          for(const element of document.querySelectorAll<HTMLElement>('[data-layout-role]')){
            const role=element.dataset.layoutRole??'';
            // Glass panels only: the top line, the bottom line, chips, cards and notices are never lit and never dimmed.
            if(!GLASS_ROLES.includes(role))continue;
            // The mark may sit on a panel's content, inside the element that draws its glass. Where the page names that element
            // (`data-pointer-glass`, on the panel or around it), its box is the glass; otherwise the marked element's own box is.
            const r=(element.closest<HTMLElement>('[data-pointer-glass]')??element).getBoundingClientRect();
            found.push({element,id:element.id||null,role,opened:Number(element.dataset.layoutOpened)||0,box:[r.left,r.top,r.right,r.bottom]});
          }
          return found;
        },
        tissue(x:number,y:number){
          if(fixed!==null||!heart||host.dataset.heartReady!=='true')return null;
          const r=canvas.getBoundingClientRect();
          if(!(r.width>0&&r.height>0))return null;
          return lamp.hit(heart.organ,drawnHeartMeshes(heart.organ),core.camera,(x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);
        },
        lightTissue(level:number,point:readonly [number,number,number]|null){
          lampLevel=level;lampPoint=point;
          if(level>0){if(host.dataset.pointerLit!=='tissue')host.dataset.pointerLit='tissue';}
          else if(host.dataset.pointerLit!==undefined)delete host.dataset.pointerLit;
        },
        lightGlass(lit:GlassLight<HTMLElement>|null){
          if(litPanel&&litPanel!==lit?.element)litPanel.removeAttribute('data-pointer-lit');
          litPanel=lit?.element??null;
          if(!lit){glow.removeAttribute('data-edge');glow.style.setProperty('--pointer-glow-level','0');return;}
          if(lit.element.getAttribute('data-pointer-lit')!==lit.edge)lit.element.setAttribute('data-pointer-lit',lit.edge);
          const [l,t,r,b]=lit.box,px=(n:number)=>n.toFixed(2)+'px';
          glow.setAttribute('data-edge',lit.edge);
          for(const [name,value] of [['left',px(l)],['top',px(t)],['w',px(r-l)],['h',px(b-t)],['x',px(lit.x*(r-l))],['y',px(lit.y*(b-t))],['level',lit.strength.toFixed(3)]] as const)
            glow.style.setProperty('--pointer-glow-'+name,value);
        },
        dimPanel(element:HTMLElement,amount:number){
          if(!(amount>0)){element.removeAttribute('data-pointer-dim');element.style.removeProperty('--pointer-dim');return;}
          if(!element.hasAttribute('data-pointer-dim'))element.setAttribute('data-pointer-dim','');
          element.style.setProperty('--pointer-dim',amount.toFixed(3));
        }
      };
    })()):null;
    if(light)cleanup.push(()=>light.dispose());
    const step=visitorDrawStep(),draw=()=>step.draw(()=>{
      // This picture answers every request made before it; one made while it is reported is for the next.
      wanted=false;pictureMs=fixed!==null?fixed*1000/config.film.fps:Math.max(pictureMs??-Infinity,callback??clock());
      if(light&&heart)lamp.show(lampLevel,lampPoint,heart.organ,heart.pointAtTime,(frame()+within())/config.film.fps,core.camera);
      core.draw(frame(),within());lampDirty=false;lampDrawn=clock();
      // The heart turned under a pointer that stood still: the point under it is looked for again at the next callback.
      if(light&&core.azimuth!==lampAzimuth){lampAzimuth=core.azimuth;light.sceneMoved();}
      drawn();
    });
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
      ratio=dpr;rate.restart();light?.stale();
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
    host.addEventListener('priorbeat:scene',beat);cleanup.push(()=>host.removeEventListener('priorbeat:scene',beat));beat();
    const ro=new ResizeObserver(fit);cleanup.push(()=>ro.disconnect());ro.observe(host);
    const io=new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;last=0;rate.restart();});cleanup.push(()=>io.disconnect());io.observe(canvas);
    function tick(now:number){
      // The envelope's work since the callback before this one began: it fell in the interval that ends at this callback.
      const envelopeBefore=envelopeMs;envelopeMs=0;callback=now;controls.frame(now);
      // Reduced motion does not stop this clock (kit/02-SUBJECT.md, "Reduced motion": "The heart still beats and the wave
      // still runs, because they are the content."). Nothing here travels, flies or turns by itself. Only a fixed study frame, or the visitor's own Pause or scrub, holds it still.
      // `moving` is a clock that advances: not a fixed study frame, and not held by the visitor's Pause or scrub.
      const moving=fixed===null&&controls.playing();
      // A thrown heart coasting, or on its way back to the front: a picture each time one is due, on a held page too (`lastTurn`).
      const turning=turn.moving();
      // The pointer's light is worked out here, once a callback. On a held page a change in it is drawn as it comes, a picture each time one is due.
      if(light?.frame(now))lampDirty=true;
      // One more picture a layer asked for is drawn here, on a held page too, when one is due after the picture before. A page that
      // is drawing anyway (the wave running, the heart coasting) draws no more for it: the request is answered by the next picture.
      const asked=wanted&&now-(pictureMs??-Infinity)>=REQUESTED_PICTURE_MS-1;
      const drawing=onScreen&&!document.hidden&&(moving?now-last>=PICTURE_MS-1:turning?now-lastTurn>=PICTURE_MS-1:step.dirty()||asked||(lampDirty&&clock()-lampDrawn>=PICTURE_MS-1));
      if(drawing){
        if(turning){core.azimuth=turn.at(now)??core.azimuth;lastTurn=now;}
        // The heart's own clock, before any control: a sum of steps, none longer than a fifth of a second. A followed clock: real time.
        if(followed)t=controls.seconds(now);else if(moving&&last)t+=Math.min(.2,(now-last)/1000);
        draw();if(moving)last=now;
      }
      // The envelope is not worked here. While one is unfinished this callback asks for it, to be worked in tasks of its own before the
      // next callback is due. A callback with envelope work before it, or still to do, is counted for the readout.
      const slicing=unfinished!==null||workedBetween;workedBetween=false;
      if(unfinished){due=now+(callbackBefore?now-callbackBefore:PICTURE_MS);sliced=false;between.ask();}
      callbackBefore=now;
      // A visitor's Pause before the envelope existed: the held frame is drawn once more, the same picture, so that one event carries
      // the envelope (lead, 6:14 PM MT, 4 December 2026). Not while off screen or hidden: then when the heart is next seen.
      if(owed&&onScreen&&!document.hidden){owed=false;draw();}
      // Measured on every animation callback of an unbroken animated run, drawn or not: the screen's own cadence under this scene's load.
      const animating=moving&&onScreen&&!document.hidden&&ratio!==null,enveloping=slicing||worked;
      if(animating&&enveloping)leftOut++;
      rate.frame(now,animating,envelopeBefore);worked=false;callback=null;
      raf=requestAnimationFrame(tick);
    }
    // Back to the front view. By the key, and under reduced motion, at once; by the page's reset control in TURN.resetMs.
    const reset=(atOnce:boolean,timeMs:number)=>{
      const from=core.azimuth,next=turn.reset(from,timeMs,atOnce||reducedMotion());
      core.azimuth=next;lastTurn=0;
      // At once: one picture now. Otherwise the next animation callbacks draw the way back; nothing is drawn for a heart already there.
      if(!turn.moving()&&next!==from&&host.dataset.heartReady==='true')draw();
    };
    const control=(event:Event)=>{
      // The reset control's payload, {view:'reset'}: the same as a turn by hand, it works on a held study frame too.
      if(((event as CustomEvent<unknown>).detail as {view?:unknown}|null)?.view==='reset'){reset(false,event.timeStamp);return;}
      // Under ?studyFrame=N the held frame wins: the controls change nothing, not the clock, not the element, not a pixel.
      if(fixed!==null)return;
      const change=controls.apply((event as CustomEvent<unknown>).detail,t);
      // Layer switches are stated on the element and change no drawing: the scene has no wave, scar or channel, and no switch for fat or
      // vessels. `data-layers-off` lists the layers asked off, in the kit's order, separated by spaces; empty when all are on.
      if(change.layers)host.dataset.layersOff=controls.state().layersOff.join(' ');
      if(!change.time)return;
      followed=true;t=controls.seconds();
      // A held clock is not a frame rate: the window starts again, and the next running callback only sets the clock's mark.
      if(change.transport){last=0;rate.restart();}
      if(change.seekSeconds!==undefined&&host.dataset.heartReady==='true')draw();
    };
    host.addEventListener('priorbeat:controls',control);cleanup.push(()=>host.removeEventListener('priorbeat:controls',control));
    // Any layer on the page can ask for one more picture (drawn-time.ts): a held page then draws the picture it holds once more, at
    // the next animation callback at which one is due, so that the layer hears a drawn event with a new time of its own. Nothing is
    // drawn while nothing asks. Under a study frame (?studyFrame=N) a request changes nothing: what records the page decides its pictures.
    const want=()=>{if(fixed===null)wanted=true;};
    host.addEventListener(PICTURE_REQUEST,want);cleanup.push(()=>host.removeEventListener(PICTURE_REQUEST,want));
    canvas.onpointerdown=e=>{turn.grab();drag=e.clientX;baseAz=core.azimuth;turn.track(baseAz,e.timeStamp);canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';};
    canvas.onpointermove=e=>{if(drag!==null){core.azimuth=baseAz+(e.clientX-drag)*TURN_RADIANS_PER_PX;turn.track(core.azimuth,e.timeStamp);draw();}};
    // Let go: the heart keeps the hand's speed and coasts. A gesture the browser took away throws nothing.
    canvas.onpointercancel=canvas.onpointerup=e=>{
      if(drag!==null){if(e.type==='pointerup'){turn.release(core.azimuth,e.timeStamp,reducedMotion());lastTurn=0;}else turn.grab();}
      drag=null;canvas.style.cursor='grab';
    };
    // A press that starts on a dwell spot (a button of the label layer, over the canvas) and moves turns the heart; one that does not
    // move is the spot's own click (src/core/spot-press.ts). The spots are not inside the heart's element or its figure, so the
    // presses are heard on the document. The click that follows a turn is cancelled before the page hears it; a new press anywhere
    // ends that wait, so the next tap on another control is heard.
    if(typeof document.addEventListener==='function'){
      let spotTime=0;
      // The press is reported on the heart's element as it begins and as it is let go (spot-report.ts; the names are in
      // drawn-time.ts). The end is sent before what follows from it: here, before the first picture of the turn.
      const report=pressReport((name,detail)=>{if(typeof CustomEvent==='function'&&typeof host.dispatchEvent==='function')host.dispatchEvent(new CustomEvent(name,{bubbles:true,detail}));});
      let pressed:{contains?(other:unknown):boolean}|null=null;
      const spots=spotPress({azimuth:()=>core.azimuth,begin:since=>{const id=report.open();if(id!==null)report.end(id,'turned',spotTime);turn.grab();turn.track(core.azimuth,since);},turnTo:a=>{core.azimuth=a;turn.track(a,spotTime);draw();}},TURN_RADIANS_PER_PX);
      type Spot={getAttribute?(name:string):string|null;contains?(other:unknown):boolean};
      const spotOf=(e:Event):Spot|null=>{const target=e.target as {closest?(selector:string):unknown}|null;return typeof target?.closest==='function'?(target.closest(SPOT_SELECTOR) as Spot|null)??null:null;};
      const onSpot=(e:Event)=>spotOf(e)!==null;
      // Whether the pointer was let go over the spot it pressed, worked out from the point: a finger's lift is sent to the element it
      // came down on wherever it has got to. Where the page cannot be asked what lies at a point, the lift is taken as on the spot.
      const liftedOn=(e:PointerEvent)=>{
        if(typeof document.elementFromPoint!=='function'||!pressed)return true;
        const under=document.elementFromPoint(e.clientX,e.clientY);
        return under!==null&&(under===pressed||pressed.contains?.(under)===true);
      };
      // Any pointer coming down while a press is open ends that press as cancelled, and the scene gives it up: it turns nothing.
      const giveUp=(pageMs:number)=>{if(report.cancel(pageMs)){spots.drop();pressed=null;}};
      const down=(e:PointerEvent)=>{
        spots.pressed();giveUp(e.timeStamp);
        if(e.isPrimary===false||(e.pointerType==='mouse'&&e.button!==0)||host.dataset.heartReady!=='true')return;
        const spot=spotOf(e);if(!spot)return;
        spots.down(e);pressed=spot;
        report.begin({pointerId:e.pointerId,spot:(typeof spot.getAttribute==='function'?spot.getAttribute('data-hairline-spot'):null)??'',pointer:pointerKind(e.pointerType),pageMs:e.timeStamp});
      };
      const move=(e:PointerEvent)=>{
        light?.move(e.clientX,e.clientY,e.pointerType,e.target===canvas||onSpot(e));
        spotTime=e.timeStamp;
        if(spots.move(e)!=='began')return;
        // From here the hand has the heart: moves and the release come to the canvas wherever the pointer goes.
        canvas.style.cursor='grabbing';try{canvas.setPointerCapture(e.pointerId);}catch{/* the pointer is already gone */}
      };
      const up=(e:PointerEvent)=>{
        // Let go without a turn: the end is sent here, inside the lift, before the browser's click.
        if(report.open()===e.pointerId){report.end(e.pointerId,e.type==='pointercancel'?'cancelled':liftedOn(e)?'lifted':'left',e.timeStamp);pressed=null;}
        if(!spots.up(e,e.type==='pointercancel'))return;
        canvas.style.cursor='grab';
        if(e.type==='pointerup'){turn.release(core.azimuth,e.timeStamp,reducedMotion());lastTurn=0;}else turn.grab();
      };
      const click=(e:MouseEvent)=>{if(spots.swallows(e)){e.preventDefault();e.stopPropagation();}};
      // The key in TURN.resetKey (R) brings the heart back at once, from anywhere on the page except while the visitor is typing or
      // holds a modifier (those are the browser's or another control's keys).
      const key=(e:KeyboardEvent)=>{
        if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||typeof e.key!=='string'||e.key.toLowerCase()!==TURN.resetKey.toLowerCase())return;
        const target=e.target as {closest?(selector:string):unknown;isContentEditable?:boolean}|null;
        if(target?.isContentEditable||(typeof target?.closest==='function'&&target.closest('input,textarea,select,[contenteditable]')))return;
        reset(true,e.timeStamp);
      };
      // The pointer is lost (its capture went while the press was open) or the page is hidden: the press ends as cancelled.
      const lost=(e:PointerEvent)=>{if(report.open()===e.pointerId)giveUp(e.timeStamp);};
      const hidden=(e:Event)=>{if(document.hidden)giveUp(e.timeStamp);};
      cleanup.push(()=>giveUp(clock()));
      const heard:[string,EventListener,boolean][]=[['keydown',key as EventListener,false],['pointerdown',down as EventListener,true],['pointermove',move as EventListener,false],['pointerup',up as EventListener,false],
        ['pointercancel',up as EventListener,false],['click',click as EventListener,true],['lostpointercapture',lost as EventListener,true],['visibilitychange',hidden,false]];
      // The pointer's light goes out when the pointer leaves the window, and is looked for again when the page scrolls under it.
      if(light)heard.push(['pointerout',(e=>{if(!(e as PointerEvent).relatedTarget)light.leave();}) as EventListener,false],['scroll',(()=>light.stale()) as EventListener,true]);
      // The capture is written as an option on both sides: a browser reads `true` and `{capture:true}` alike; the CPU tests' event
      // target (Node 20) takes a listener off only when it is written this way.
      for(const [type,listener,capture] of heard)document.addEventListener(type,listener,{capture});
      cleanup.push(()=>{for(const [type,listener,capture] of heard)document.removeEventListener(type,listener,{capture});});
    }
    canvas.tabIndex=0;
    canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;e.preventDefault();turn.grab();core.azimuth=e.key==='Home'?0:core.azimuth+(e.key==='ArrowRight'?.09:-.09);draw();};
    fit();raf=requestAnimationFrame(tick);cleanup.push(()=>cancelAnimationFrame(raf));
    const removePreview=installCaseAtlasSource(()=>new Promise<Blob>((resolve,reject)=>{
      // Same renderer, atlas fixture, camera and material pipeline. Draw a
      // straight-on frame-zero study once, never from tick. Restore the stage
      // before the browser paints; toBlob snapshots at invocation.
      const w=canvas.width,h=canvas.height,az=core.azimuth,f=core.lastFrame,part=core.lastWithin;
      try{
        // The preview keeps its own opaque backdrop: coverage is off for this one draw.
        core.coverage=false;core.azimuth=0;core.size(192,192,'case-preview');core.draw(0);
        canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Gallery preview unavailable')),'image/png');
      }finally{core.coverage=true;core.azimuth=az;core.size(w,h,'visitor');core.draw(f,part)}
    }));
    cleanup.push(removePreview);
    // Read-only. Contract version 1 is written out in scene-readout.ts. Nothing in the product calls it.
    const readout=()=>readScene(sources);
    Object.defineProperty(host,'priorbeatReadout',{value:readout,configurable:true});
    cleanup.push(()=>{Reflect.deleteProperty(host,'priorbeatReadout');});
    return dispose;
  }catch(error){dispose();throw error;}
}
