import config from '../../config/showcase.json';
import {bandQueries} from '../app/panelLayout';
import {SceneCore} from './SceneCore';
import type {makeAtlasWith} from '../world/heart/atlas-scene';
import {createHeartFloor} from '../world/room/heart-floor';
import {bindEntranceSlots} from '../world/room/study-entrances';
import {blackGlassScreen} from '../world/room/black-glass';
import {directoryReflectionEnd,paintedRing,type RingFootprint} from '../world/room/black-glass-fit';
import {installCaseAtlasSource} from './caseAtlasPreview';
import {cardsFailed,cardsOwed as cardsAreOwed,whenCardClaims} from './case-atlas-words';
import {isChapterFloorRoute,isFloorRoute, visitorFloorPass} from './visitorFloor';
import {createChapterFloor} from '../world/room/chapter-floor';
import {SURFACE_DETAIL, saySurfaceDetail, unsaySurfaceDetail} from './surface-detail';
import {visitorDrawStep,type DrawChange} from './first-detail-step';
import {openingPicture,withChapterPainters} from '../site/chapter-painters/host';
import {withFlowView} from './flow-view';
import {withStructureView} from './structure-view';
import {caseSurface,surfacePair} from './case-surface';
import {ladderFrom,stepBelowFps,type FallbackStep} from './rate-fallback';
import {fallbackRun} from './fallback-run';
import {drawnDetail,drawnHeartMeshes,measureHeart,readScene,readoutOptions,type Asked,type HeartSource,type ReadoutRing,type ReadoutSources} from './scene-readout';
import {sitesForFigureRoute} from './s7-figure-sites';
import {PICTURE_REQUEST,REQUESTED_PICTURE_MS} from './drawn-time';
import {pointerKind,pressReport} from './spot-report';
import {beatTimes,envelopeKey,heartEnvelope,type EnvelopeInput} from './heart-envelope';
import {beatControls} from './beat-controls';
import {BEAT_LENGTH_MS} from './beat-length';
import {SPOT_SELECTOR,spotPress} from './spot-press';
import {TURN,atFront,heartTurn} from './heart-turn';
import {eyeTurnPerPx,grabRadius,inScene,type GrabRadius} from './heart-drag';
import {TOUCH_ACTION,ballsAbout,fieldWidthMm,fingersHoldHeart,fingersOnHeart,heartPlace,heartZoom,nearestWhole,turnReach,wheelZoomsHeart,type TurnReach} from './heart-zoom';
import {reducedMotion} from './reduced-motion';
import {betweenCallbacks,waitThen} from './between-callbacks';
import {GLASS_ROLES} from './pointer-light';
import {pointerLightRun,settingsFrom,type GlassLight,type LivePanel} from './pointer-light-run';
import {POINTER_RING_MARK} from './pointer-image';
import {RING_RATE,noRingRate,pointerRingRun,ringRate,type RingShown} from './pointer-ring';
import {pointerRingScene} from './pointer-ring-scene';
import {pointerLightScene} from './pointer-light-scene';
import './pointer-light.css';
import {tissueLayers} from './tissue-layers';
import {layerReceipt} from './layer-receipt';
import {REASON_CLASS,type LayerReason} from './tissue-reasons';
import {CARDS_FAULT_IMAGE,WAITS_CARDS,WAITS_PICTURE,waitsFor} from './ready-waits';
import {makeLevels,shownNames,wanted as layersWanted,type How} from './tissue-levels';

/** On a moving page the envelope is worked out between animation callbacks, never inside one (lead, 10:20 PM MT, 4 December 2026:
 * "THE ENVELOPE BETWEEN CALLBACKS: YES"). A callback draws its picture and is over; then it asks for the work, which runs in tasks of
 * its own (between-callbacks.ts), one slice a task, the page given its turn between two of them:
 * - a slice is at most ENVELOPE_BETWEEN_MS long;
 * - it is to end ENVELOPE_SPARE_MS before the next callback is due. That is this callback's time plus the interval from the callback
 *   before it (a picture's length, PICTURE_MS, when there is none before);
 * - when less than ENVELOPE_SLICE_MS would be left for it, nothing more is worked until the next callback has asked again;
 * - but the first slice after a callback is never shorter than ENVELOPE_SLICE_MS, however slow the draw, so the envelope always goes
 *   on. Such a forced slice can hold a callback back; its time is taken off the interval the frame-rate fallback measures. A slice
 *   that fits takes nothing off: it lengthens no interval;
 * - WHEN NO CALLBACK COMES (lead, 10:30 AM MT, 5 December 2026: "The envelope works on in tasks when no callback comes ... Only
 *   while the page is visible; each task short enough that a press is not kept waiting (name the bound)."): the next callback is
 *   waited for, from when it was due or from the end of this callback's own work if that is later, for as long again as it was
 *   expected in. If none has come by then the work goes on, one task after another, each at most ENVELOPE_BETWEEN_MS (the bound a
 *   press can be kept waiting by: one task), until the envelope is done or a callback comes and takes the work back. Those tasks
 *   did not make the callback late. Only the last of them can have held it back: its time, and no more, is taken off the interval.
 * - WHERE CALLBACKS ARE RARE (lead, 9:14 PM and 9:52 PM MT, 6 December 2026, the outline ruling, A: "the mend is judged by outcome";
 *   "With callbacks at 60 a second, the forced work after any one callback stays at 3 ms or under, as today"; "No single task of
 *   forced work is longer than 8 ms"): when the last two intervals between callbacks were both longer than ENVELOPE_RARE_MS, the
 *   callback asks for ENVELOPE_QUEUED tasks together. Each of them works a slice that fits if one fits, and ENVELOPE_BETWEEN_MS
 *   although nothing fits if none does; that forced time is taken off the interval, as the forced slice's is. After them the work
 *   waits as above. Measured in the built page (night 23, 2cfc8ed5, software drawing without the compositor's own): each callback
 *   opened a long task of the browser's, 0.9 to 1.6 s; at its end the next callback was due, one task was worked, and the one it
 *   asked for came after the next long task: 11 tasks in 20 s for an envelope of 740 ms, and no label stood. A probe that queued
 *   20 tasks of 8 ms together at each callback had 13 of them run before the next callback, about 100 ms, in most intervals:
 *   ENVELOPE_QUEUED is that 13. Measured with this rule itself in the built page (3f75d6ae, the same drawing, callbacks about 0.4,
 *   0.9 and 1.6 s apart): the thirteen did NOT all run before the next callback. They ran 12 then 1, 9 then 4, 10 then 3, in
 *   alternate intervals: thirteen per two callbacks. Cause unknown. The labels then stood 17 to 18 callbacks after their layer
 *   started; before, not in 20 s. ENVELOPE_RARE_MS is 250, four callbacks a second, a figure
 *   chosen and not derived: the rare pages measured were 900 to 1,600 ms apart and a page that moves is 17 to 33; at four a second
 *   and faster (the slow page the fallback's tests are written at) a callback is held back by the one slice and no more. Twice
 *   running, so that one long interval while a page loads does not put 100 ms of work before the next picture of a heart that beats.
 * A hidden page works nothing. Once the heart's shape has been worked through (once for a page), a new view is small work, and up to
 * ENVELOPE_VIEW_MS of it is done with the draw itself, so that a turned frame can carry its envelope. Held pages (?studyFrame=N) do the
 * whole of it before their first event, as before; nothing here runs for them. The six numbers are named here and nowhere else. */
const ENVELOPE_SLICE_MS=3,ENVELOPE_BETWEEN_MS=8,ENVELOPE_SPARE_MS=2,ENVELOPE_VIEW_MS=10,ENVELOPE_RARE_MS=250,ENVELOPE_QUEUED=13;
/** THE LEVEL, AND THE LEVEL BY ADDRESS (lead, 8:06 AM MT, 5 December 2026). `LEVEL` is the level a visitor's page runs: its name in
 * `perf.tiers`, written here once. kit/05-ARCHITECTURE.md line 85 lists "the level" in what the screen is a function of and says
 * "State enters by address". The address's word for it is `tier` (`LEVEL_WORD`; the capture page's word, src/main.ts), read once,
 * where the study frame is read. "It is taken only where its value is the name of the level the page runs"; "Any other value is
 * no word: the page behaves as with none." Where it is taken "the level is the address's, and the fallback takes NO step. … The
 * page moves as ever": the frame-rate fallback is told at every callback that the run is not one it measures, so it gathers no
 * window, decides nothing and logs nothing. The readout says so (quality.held). A page without the word is as it was.
 * NAMED LIMIT: a visitor's page runs one level; the other names in `perf.tiers` are not yet taken by address here. */
const LEVEL='balanced',LEVEL_WORD='tier';
/** A moving page draws a picture at most this often. kit/02-SUBJECT.md line 90: "Quality levels: auto-probe `perf.probeFrames` frames,
 * step down below `perf.minFps`, aim for `perf.targetFps`." (60; lead, 6:42 PM MT, 4 December 2026.) The film's 30 frames a second stay
 * the scene's frame numbers; a picture between two of them is drawn at its own time (`within`), so each of the sixty differs. */
const PICTURE_MS=1000/config.perf.targetFps;
/** The time a picture says it was drawn at, on the page's clock: the time in hand (its animation callback's, or the clock outside
 * one); but when that is not later than the picture before, the clock read now, and never earlier than the picture before. */
export function pictureTime(before:number|null,inHand:number,clock:()=>number):number{
  return before===null||inHand>before?inHand:Math.max(before,clock());
}
/** The ask that shows no layer: no state, no switch, no channel. */
const NO_LAYERS={state:'',off:[],channel:''} as const;

/** What the scene draws, in its own word: `data-rendered-state` and the readout's route.renderedState (lead, 12:58 AM MT, 5 December
 * 2026: it stays as it is; what the tissue shows is said by `data-tissue-layers`). */
const RENDERED_STATE='study';
/** WHAT THE SCENE WAS ASKED (lead, 3:37 AM MT, 5 December 2026: "from the scene's own record of what it was asked (what it took at
 * its start, and each event since), never read from the element at the time of the readout"). Taken once when the scene starts
 * and once at each scene event: each of the four from the event's detail when it carries it as a string (`state`, `case`,
 * `screen`, `section`), else from the element's own mark at that moment. Between events the element is not read for them: a mark
 * written with no event changes nothing the scene does or says. */
const askedOf=(host:HTMLElement,detail:unknown):Asked=>{
  const told=(detail!==null&&typeof detail==='object'?detail:{}) as Record<string,unknown>,marked=host.dataset;
  const one=(said:unknown,mark:string|undefined)=>typeof said==='string'?said:mark;
  return {screen:one(told.screen,marked.screen),section:one(told.section,marked.section),heartState:one(told.state,marked.heartState),caseId:one(told.case,marked.case)};
};

type Atlas=(t:Parameters<typeof makeAtlasWith>[0],scene:Parameters<typeof makeAtlasWith>[1],cfg:typeof config,options:{heavy:boolean})=>ReturnType<typeof makeAtlasWith>;
/** The element is physically reparented by the UI. Do not mount a scene per route. */
export function mountVisitor(host:HTMLElement,makeAtlasHeart:Atlas,afterDraw?:(queue:(change:DrawChange)=>void)=>void) {
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-label','Atlas-derived beating heart. Drag to turn the study.');
  canvas.style.cssText='display:block;width:100%;height:100%;min-height:0;cursor:grab';
  let asked=askedOf(host,undefined);
  const plane=caseSurface();plane.route({},asked,undefined,true);
  let planeClock=()=>0,handOnPlane=()=>false;
  const floorEligible=()=>isFloorRoute(asked.screen,asked.section);
  const entrance=bindEntranceSlots(host);
  let ringDue=true,ringFit:RingFootprint|null=null,reflectionEnd=2;
  const currentRing=()=>{if(ringDue){ringFit=paintedRing(host);reflectionEnd=directoryReflectionEnd(host);ringDue=false;}return ringFit;};
  // Where the heart is now: the application, the live section of the site, or the rest of the site (src/core/heart-zoom.ts). It
  // decides what a finger and the wheel do, and what the browser may do with a finger on the canvas (`touch-action`).
  const place=()=>heartPlace(asked.screen,asked.section);
  const placed=()=>{const action=TOUCH_ACTION[place()];if(canvas.style.touchAction!==action)canvas.style.touchAction=action;};
  placed();
  // Kept only so the read-only readout and the frame-rate fallback can reach the objects that draw.
  let heart:HeartSource|undefined,floorPass:ReturnType<typeof visitorFloorPass<ReturnType<typeof createHeartFloor>>>|undefined;
  let chapterMirrorLimit:((px:number)=>void)|undefined;
  // The layers in the tissue (src/core/tissue-layers.ts): their term is put in the muscle's program here, at the heart's making and
  // before its first picture. Nothing of theirs is loaded until the heart carries a case and has been drawn once.
  let tissue:ReturnType<typeof tissueLayers>|undefined;
  let chapterHeld=()=>false;
  const core=new SceneCore(canvas,(t,scene,cfg,options)=>{
    const atlas=makeAtlasHeart(t,scene,cfg,options);
    const floor=visitorFloorPass(()=>createHeartFloor(scene,atlas.organ,()=>blackGlassScreen(asked.screen,asked.section),currentRing,()=>reflectionEnd,()=>plane.moving()?plane.wholeFraction():null,()=>asked.screen==='FI-1'?entrance.read():null),floorEligible);
    heart=atlas;floorPass=floor;const layers=tissue=tissueLayers(t,atlas.organ);
    const chapter=visitorFloorPass(()=>createChapterFloor(scene,atlas.organ,host,()=>asked.section??''),()=>isChapterFloorRoute(asked.section,innerWidth>=1024));
    chapterMirrorLimit=chapter.setResolution;
    const visitor=withFlowView(atlas.organ,{...atlas,beforeSample:(r,c,f)=>{floor.beforeSample(r,c,f);chapter.beforeSample(r,c,f);},dispose:()=>{layers.dispose();chapter.dispose();floor.dispose();atlas.dispose();}},()=>asked,()=>chapterHeld());
    return withChapterPainters(t,host,atlas,withStructureView(t,host,atlas,visitor,()=>asked,{plane,ms:()=>planeClock(),hand:()=>handOnPlane()}),config.heart.beat.restBpm,()=>chapterHeld());
  },false,true);
  const cleanup:(()=>void)[]=[()=>core.dispose()];
  const dispose=()=>{for(const release of cleanup.splice(0).reverse())release();};
  try{
    host.prepend(canvas);cleanup.push(()=>canvas.remove());
    core.setTier(LEVEL);
    const address=new URLSearchParams(location.search),freeze=address.get('studyFrame');
    // The level is the address's where the address names the level this page runs: the fallback then takes no step (`LEVEL`, above).
    const levelHeld=address.get(LEVEL_WORD)===LEVEL;
    const fixed=freeze!==null&&Number.isFinite(Number(freeze))?Number(freeze):null;
    let t=0,last=0,lastTurn=0,raf=0,onScreen=true,drag:number|null=null,dragId:number|null=null,baseAz=0;
    // Throw, coast and settle, and the way back to the front view (src/core/heart-turn.ts).
    const turn=heartTurn();
    // Two fingers and the wheel zoom the heart about its centre (src/core/heart-zoom.ts). The zoom is how many times larger than the
    // approved view the heart is drawn. The lens is not changed: the eye comes nearer, by the view width SceneCore's `setView` takes.
    // `restMm` is the eye's distance from the heart's centre in the approved view, read from the camera the first time a zoom is to
    // be shown (every picture before that was the approved view); `widthAsked` is the width last asked of SceneCore, null for the
    // approved view, which is SceneCore's own and is asked for by asking for nothing.
    const zoom=heartZoom(),fingers=fingersOnHeart();
    let restMm:number|null=null,widthAsked:number|null=null;
    const askWidth=(width:number|null)=>{if(width!==widthAsked){widthAsked=width;core.setView({fieldWidthMm:width});}};
    const rest=()=>{
      if(restMm===null&&widthAsked===null){
        const camera=core.camera,[x,y,z]=core.setView().center,mm=Math.hypot(camera.position.x-x,camera.position.y-y,camera.position.z-z);
        if(mm>0)restMm=mm;
      }
      return restMm;
    };
    const applyZoom=()=>{
      const camera=core.camera;
      if(zoom.value()!==zoom.farthest)rest();
      askWidth(restMm===null?null:fieldWidthMm(zoom.value(),camera.aspect,2*Math.tan(camera.fov*Math.PI/360)*restMm));
    };
    // The frame-rate fallback. `ratioCap` only ever falls; `ratio` is what the last sizing applied.
    let ratioCap=Infinity,ratio:number|null=null;
    // The proportion of the host's box at the last sizing (width over height, CSS px): what the camera is given, and given again
    // when the stage is put back after the cards' picture. Undefined until the first sizing: SceneCore then takes the px' own.
    let boxProportion:number|undefined;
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
    chapterHeld=()=>fixed!==null||!controls.playing();
    // THE LAYERS IN THE TISSUE (kit/02-SUBJECT.md lines 32 and 33; lead, 12:58 AM and 1:22 AM MT, 5 December 2026). What is asked is
    // read from three places: the state the screen asks (`data-heart-state`), the switches that are off (`controls`), and the
    // channel picked in the list (`channel` in the scene event's detail, or `data-channel`). How strongly each layer shows at a
    // time is src/core/tissue-levels.ts. A layer comes, goes and is chosen over its own time; under reduced motion as one short
    // fade; on a held study frame at once. Until the map and the places are in (`tissue.ready()`), nothing is asked: a layer then
    // comes in from nothing, and never appears whole in one picture on a moving page.
    // `layersSettled`: the last picture drawn carried the layers where they are going. While it is false a picture is owed, on a
    // held page too (the seventh case of the list in `tick`).
    // `data-tissue-layers` on the heart's element: the layers whose strength is above 0 in the last picture drawn, lower case, in
    // the kit's order, one space between, empty when none. It is written when that picture is drawn, not when it is asked.
    const levels=makeLevels();let layersSettled=true,channel='',layersDrawn='';
    const receipt=layerReceipt(host.dataset);cleanup.push(receipt.clear);
    // `pictured`: the heart's first picture has been drawn. On a moving page that is when the element says `data-heart-ready`.
    let pictured=false;
    // THE SWITCHES COUNT ON THE SCREENS THAT HAVE THEM (lead, 11:29 PM MT, 6 December 2026: "On every other screen the scene draws
    // that screen's own layers whatever was switched, and data-layers-off is written empty at the change of screen"; "The visitor's
    // switches are kept and stand again on return to a screen that has them"). The Layers panel is mounted in three places: the key
    // screen, FI-4 (src/app/Workspace.tsx), the phone room, which is that screen below the medium breakpoint (src/app/PhoneRoom.tsx),
    // and chapter 6 of the site, S-6 (src/site/PlanExhibit.tsx). Measured in the built page by the label holder: Scar off on the key
    // screen, then the Scar screen: the scar was not drawn, with no switch there to bring it back. `layersOffHere`: the layers the
    // visitor has switched off, where the screen asked has the switches; none elsewhere. `controls` keeps the list either way.
    // A HELD FRAME IS NOT A VISIT: under ?studyFrame=N what reads the frame asks a layer off on every screen, as before (lead,
    // 12:48 AM MT, 5 December 2026; ruling (b), about 11:39 PM MT, 6 December 2026: "A reader of a held frame keeps the old
    // behaviour on every screen").
    const layersOffHere=()=>fixed!==null||asked.screen==='FI-4'||asked.section==='S-6'?controls.state().layersOff:[];
    // `data-layers-off` as it should read on the screen asked. Not written where it already says so: an element that was sent no
    // switch carries none, on every screen.
    const sayLayersOff=()=>{const off=layersOffHere().join(' ');if((host.dataset.layersOff??'')!==off)host.dataset.layersOff=off;};
    const wantsWave=()=>(asked.screen==='FI-4'||asked.section==='S-4')&&asked.heartState==='wave'&&!layersOffHere().includes('Wave');
    // WHY NO LAYER IS DRAWN, as one code of the closed list in tissue-layers.ts; null when the last picture carried one. Read from
    // what is asked, what the glue can do and what the last picture was given: never from a mark on the page.
    const layerReason=():LayerReason|null=>{
      if(!tissue)return 'no-heart';
      if(!wantsWave()&&!shownNames(layersWanted({state:asked.heartState??'',off:layersOffHere(),channel})))return 'not-asked';
      if(!asked.caseId)return 'no-case';
      return tissue.cannot()??(wantsWave()?tissue.waveReason?.():null)??(layersDrawn?null:'not-drawn-yet');
    };
    // THE READY MARK ON A HELD PAGE (lead, 2:29 AM MT, 5 December 2026: "data-heart-ready is set only when every layer the state
    // asks for is drawn. Moving pages unchanged."). The term is carried from the making, so the first picture goes before the
    // layers; a held page (?studyFrame=N) that said it was ready then would be captured bare. So there the mark is written when
    // the first picture is done AND the picture last drawn carries the layers as they are asked. What holds it is the reason's
    // class (tissue-reasons.ts; lead, 3:06 AM MT): a WAITING reason holds it until it passes; an ABSENT one owes nothing and the
    // mark comes; a FAULT holds it for good ("On a held page a fault never says ready, and the host carries the code. A capture
    // stops on a fault; it does not take a bare heart."). When a later screen or a switch asks for a picture not yet drawn, the
    // mark is taken off in the same call that receives the ask, until that picture is drawn.
    // Lead, 6 December 2026, 4:41 PM MT: on the site's first screen under a study frame the mark also waits, under the word picture, until a picture has carried the opening assets; an asset that failed holds it for good and the console names it; a moving page is unchanged.
    // KNOWN LIMIT (lead, 3:06 AM MT): on a moving page the mark does not wait for the layers; an instrument that waits for the
    // mark on a moving page reads a heart whose layers may not be drawn yet (measured on software GL: 2.6 to 3.9 s after the mark).
    // THE READY MARK AND THE CARDS (lead, 2:57 AM MT, 5 December 2026: "On a screen that shows the case cards, the page does not
    // call itself ready before the cards' picture is published (\"ready\" or \"unavailable\")."; and 4:32 AM MT: "on a first
    // load the mark goes up once. It may not stand while the page owes a thing it can know it will owe ... And the mark waits for
    // the imgs' load, not only for their being put in." "The mark speaks for what is asked. It comes down only when what is asked
    // changes (the screen, the state, a switch, the case), by whoever's hand ... While what is asked stands, it goes up once.").
    // What the cards are owed is kept in case-atlas-words.ts: the picture, while a card watches and it is not published; and the
    // word of every img that a card has put in, loaded or failed. The scene asks that file, never the page; no screen is named.
    // `cardsOwed` is the scene's own note that the cards are owed something. It is made
    // - at the first picture, before the mark could be written: a card that stood on the page before the heart is owed from then;
    // - in the call that hears a new ask (`priorbeat:scene`): the page builds a screen's cards before it says the screen;
    // - when the store asks this scene for the picture (the maker below);
    // - in the call of a card's img's claim that is owed its word (`whenCardClaims`; lead, 5:53 AM MT, 5 December 2026: "the mark
    //   then comes down with no press and goes up when the imgs are complete: ruled so, that is the truth of the mark."): a card
    //   that comes with no new ask, the picture already made (the Upcoming button; a window drawn across the phone's width).
    // It is dropped at the first animation callback at which nothing is owed any more, never in the call that brings the last
    // word. The gap between the store's handing out the picture and the imgs' claims is the words' own to know (`toCome` there):
    // the scene does not lean on the page having built its imgs by the callback.
    // AN IMG THAT FAILS is its card's word, and the mark goes up. The scene says it on the element as `data-cards-fault`
    // (ready-waits.ts) at the next animation callback, while a card whose img failed stands on the page. No words on the screen.
    // KNOWN LIMIT (lead, 4:32 AM MT: "a card that begins to watch after the mark with nothing asked anew, is named ... as a
    // limit"): a card that comes after the mark with no new ask, the picture not made yet. The store's call to the maker takes
    // the mark off, with no act of the visitor's, some milliseconds after the card came (README).
    // WHAT THE PAGE WAITS FOR (lead, 3:06 AM MT: "while the mark is off the host says what it waits for ... so that a reader
    // that times out prints the cause"): `data-heart-waits`, the words of ready-waits.ts; there only while the mark is off.
    // Written from this scene's own state. The scene never reads it, or its own mark, back.
    // A FAULT'S CODE ON THE ELEMENT (lead, 3:37 AM MT, 5 December 2026: "a worker failing on a moving page: the scene publishes
    // the fault's code there too, on the element as data-tissue-fault (on a held page as well; data-heart-waits stays as it is) and
    // in the readout's tissue.reason ... The mark stays \"true\": the heart is drawn. The name is provisional."): `data-tissue-fault`
    // is the reason's code while the reason is of the FAULT class, on a moving page and a held one alike, and is not there
    // otherwise. Written with the ready mark, from the same reason; the scene never reads it back.
    // KNOWN LIMIT: on a moving page a fault changes nothing the visitor sees or is told: the heart is drawn plain and the mark
    // stays. The words on the screen are the interface's and are not built.
    let cardsOwed=false,said:string|undefined,saidFault:LayerReason|undefined,saidCardsFault=false;
    const sayCardsFault=()=>{
      const fault=cardsFailed()>0;if(fault===saidCardsFault)return;
      saidCardsFault=fault;if(fault)host.dataset.cardsFault=CARDS_FAULT_IMAGE;else delete host.dataset.cardsFault;
    };
    // `marked`: the ready mark stands. `sortIfDue`: set below, where the pointer's lamp is made (THE SORT OFF THE PRESS).
    let marked=false,sortIfDue:(meshes?:EnvelopeInput['meshes'])=>void=()=>{};
    const sayReady=()=>{
      const reason=layerReason(),kind=reason===null?null:REASON_CLASS[reason],fault=kind==='fault'&&reason!==null?reason:undefined;
      receipt.reason(reason);
      if(fault!==saidFault){saidFault=fault;if(fault)host.dataset.tissueFault=fault;else delete host.dataset.tissueFault;}
      let layer:LayerReason|null=null;
      if(fixed!==null)layer=kind==='waiting'||kind==='fault'?reason:layersSettled?null:'not-drawn-yet';
      const openingPending=fixed!==null&&openingPicture(host)?.settled===false;
      const waits=waitsFor(pictured&&!openingPending?null:WAITS_PICTURE,cardsOwed?WAITS_CARDS:null,layer);
      if(waits===said)return;said=waits;
      if(waits){marked=false;delete host.dataset.heartReady;host.dataset.heartWaits=waits;}
      else{marked=true;delete host.dataset.heartWaits;host.dataset.heartReady='true';sortIfDue();}
    };
    cleanup.push(whenCardClaims(()=>{cardsOwed=true;sayReady();}));
    cleanup.push(()=>{delete host.dataset.heartWaits;delete host.dataset.tissueFault;delete host.dataset.cardsFault;});
    // `data-surface-detail` (surface-detail.ts). A heart that is made whole, with no caller to come after its first picture with
    // more, carries its full surface in that picture, and the scene says so then; it takes the word off when it ends. Where a
    // caller does come after (the site's opening, first-heart.ts), the word is the caller's and the scene writes nothing.
    const madeWhole=!afterDraw;
    if(madeWhole)cleanup.push(()=>unsaySurfaceDetail(host));
    // `wholeSurface`: a picture drawn by this scene carries the surface's full detail. The scene's own knowledge, for the readout's
    // frame.settled: a heart made whole from its first picture; a heart made light once the caller's change has been put on and
    // drawn by the scene's own step (`presented`, first-detail-step.ts). A change that fails, or a caller whose detail never
    // comes, leaves it false for good.
    // `picturesDrawn`: the pictures this scene's step has drawn since it began (the readout's scene.drawn). Never set back. The
    // cards' picture and the draw that puts the stage back after it are not the page's pictures and are not counted.
    let wholeSurface=false,picturesDrawn=0;
    const askLayers=(direct=false)=>{
      // A move starts at this moment on the pictures' own clock: never before the picture last drawn (`draw`).
      const now=Math.max(pictureMs??-Infinity,callback??clock());
      // Nothing can be drawn yet, or the heart carries another case: no layer is asked, so the next one comes in from nothing.
      if(!tissue?.ready()){if(levels.ask(NO_LAYERS,now,'at once'))layersSettled=false;sayReady();return;}
      const how:How=direct||fixed!==null?'at once':reducedMotion()?'reduced':'moving';
      if(levels.ask({state:asked.heartState??'',screen:asked.screen,section:asked.section,off:layersOffHere(),channel},now,how))layersSettled=false;
      sayReady();
    };
    // The engine's wall, the map and the worker that asks the registration: loaded when the heart carries a case and its first
    // picture is done (lead, 1:22 AM MT, 5 December 2026), by a download of their own. The first picture's draw pays nothing for
    // them. The first screen then asks for the map and the worker, on every page that carries a known case, the site's first
    // screen included (lead, 4:32 AM MT, 5 December 2026: "The worker starts after the first picture on every page that carries a
    // known case, the site's first screen included.").
    const prepareLayers=()=>{if(pictured&&asked.caseId)tissue?.prepare(asked.caseId,askLayers,sayReady);};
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
    // `leftOut`: animated callbacks with envelope work in the interval before them, or still to do at them, or with the sort of the
    // heart's triangles in that interval (the readout's quality.callbacksLeftOut). `envelopeMs`: the time of the work that could hold
    // a callback back and that no lower level would spare (envelope work with the draw itself or in a forced slice; the sort's task)
    // since the animation callback before last began; the fallback takes it off the interval it fell in (lead, 10:30 AM MT,
    // 5 December 2026: "The rule: the fallback counts only time a lower level would spare."). `sortedBetween`: the sort was made
    // since the last callback.
    // `owed`: an envelope was finished on a held clock, where nothing more is drawn by itself, so no event has carried it yet.
    // `due`: when the next animation callback is expected. `sliced`: a slice has been worked since the last callback.
    // `workedBetween`: envelope work has run between callbacks since the last one.
    let leftOut=0,owed=false,envelopeMs=0,due=0,sliced=false,workedBetween=false,sortedBetween=false,callbackBefore=0;
    const clock=()=>performance.now();
    const envelopeWork=(input:EnvelopeInput,budgetMs:number)=>{const from=clock(),done=envelope.work(input,budgetMs);envelopeMs+=clock()-from;return done;};
    // One slice of the envelope, in a task between two animation callbacks. It asks for the next one itself while one fits. When
    // none fits any more it waits (`late`) until the next callback is given up (`givenUpAt`); from then each task works and asks
    // for the next, until a callback comes. `expected`: the time the next callback was expected in, from the last one.
    // `lateMs`: the time of the last task worked after the callback was given up.
    // `intervalBefore`: the interval between the last two callbacks before this one's. `queued`: the tasks this callback asked for
    // together, on a page whose callbacks are rare, that have not come yet.
    let expected=PICTURE_MS,givenUpAt:number|null=null,lateMs=0,intervalBefore=0,queued=0;
    const between=betweenCallbacks(()=>{
      const queuedTask=queued>0;if(queuedTask)queued--;
      if(!unfinished||fixed!==null||document.hidden)return;
      // The first task after a callback: the page is free again. Never at once, so the first slice is the forced one or one that fits.
      if(givenUpAt===null)givenUpAt=Math.max(due,clock())+expected;
      // Forced: worked although nothing fits. The first slice after a callback, and every task the callback queued together.
      const fits=Math.min(ENVELOPE_BETWEEN_MS,due-clock()-ENVELOPE_SPARE_MS),forced=(queuedTask||!sliced)&&fits<ENVELOPE_SLICE_MS,givenUp=clock()>=givenUpAt;
      if(fits<ENVELOPE_SLICE_MS&&!forced&&!givenUp){late.wait(givenUpAt-clock());return;}
      sliced=workedBetween=true;
      let done:boolean;
      if(givenUp){const from=clock();done=envelope.work(unfinished,ENVELOPE_BETWEEN_MS);lateMs=clock()-from;}
      else done=forced?envelopeWork(unfinished,queuedTask?ENVELOPE_BETWEEN_MS:ENVELOPE_SLICE_MS):envelope.work(unfinished,fits);
      if(done){unfinished=null;owed=!controls.playing();}
      else between.ask();
    });
    const late=waitThen(()=>between.ask());
    cleanup.push(()=>{between.close();late.close();});
    // THE READOUT'S frame.settled (lead, 3:37 AM MT, 5 December 2026): true only while the page owes its picture nothing more, on a
    // moving page and a held one alike: the first picture is drawn; the cards' picture is not owed; the surface carries its full
    // detail (`wholeSurface`); the layers are where they are going and no layer is waited for or at fault (a state that asks none,
    // or a case with no wall, owes nothing); and the envelope of the present view is worked out and an event has carried it. It
    // does not wait on the visitor's hand: that is frame.atRest, false while a throw coasts, while the heart travels back to the
    // front, or while a zoom eases. Both are read from this scene's variables, never from a mark on the element.
    const settled=()=>{
      if(!pictured||cardsOwed||!wholeSurface||!layersSettled||plane.moving()||owed)return false;
      const reason=layerReason();
      if(reason!==null&&REASON_CLASS[reason]!=='absent')return false;
      return shown!==null&&envelope.read(shown.key)!==null;
    };
    // The last taking of hold: the pair heart-drag.ts `grabRadius` gave for it, and which grab of this page it was, counted from 1
    // (the readout's `grab`; lead, 8:36 AM MT, 5 December 2026). Written where the radius is found (`turnPerPx`), and nowhere else.
    let lastGrab:(GrabRadius&{count:number})|null=null;
    // The scene's ring as the last picture carried it (the readout's `light.ring`); set where the ring is made, below.
    let ringNow:()=>ReadoutRing|null=()=>null;
    const sources:ReadoutSources={canvas,core,heart:()=>heart,floor:()=>floorPass?.painter,fps:config.film.fps,
      quality:()=>({pixelRatio:ratio,log:rate.log,minFps:rateConfig.minFps,stepBelowFps:stepBelowFps(rateConfig),callbacksLeftOut:leftOut,held:levelHeld}),frozen:()=>fixed!==null,
      envelope:()=>shown?envelope.read(shown.key):null,
      asked:()=>asked,sites:()=>sitesForFigureRoute(asked,config.cases),renderedState:RENDERED_STATE,settled,atRest:()=>!turn.moving()&&!zoom.moving(),drawn:()=>picturesDrawn,
      // The drawn event's `atHome` (scene-readout.ts, `DrawnDetail`): the visitor's turn and size are the resting view's. Not in the readout.
      atHome:()=>atFront(core.azimuth)&&zoom.value()===zoom.farthest,
      tissue:()=>({layers:layersDrawn,reason:layerReason()}),light:()=>light?{...light.read(),ring:ringNow()}:null,grab:()=>lastGrab};
    // The nearest the heart may come here and stay whole inside the canvas, at any turn and through the whole beat (lead, 12:02 AM
    // MT, 5 December 2026: "no hard cut edge may ever be shown"; the rule is `turnReach` and `nearestWhole` in heart-zoom.ts). The
    // heart's reach is taken from the envelope's own balls, so it exists once the envelope's shape has been worked out; until then,
    // and before the first picture, the bound is the approved view and nothing zooms. The reach is worked again when the shape or
    // where it stands changes, the bound when the picture's shape or size does. `bound` holds the zoom to it and returns the zoom.
    let reach:TurnReach|null=null,reachBalls:Float32Array|null|undefined=null,reachStands='',nearestFor='',nearestHere=zoom.farthest,boxW=0,boxH=0;
    const bound=()=>{
      const input=shown,whole=input&&pictured?envelope.whole(input.key):null,mm=whole?rest():null;
      if(!input||!whole||mm===null)return zoom.hold(zoom.farthest);
      const view=core.setView(),camera=core.camera,stands=view.center.join(',')+input.meshes.map(mesh=>'|'+mesh.matrixWorld.elements.join(',')).join('');
      if(reach===null||whole[0]!==reachBalls||stands!==reachStands){
        reach=turnReach(ballsAbout(whole,input.meshes.map(mesh=>mesh.matrixWorld.elements),view.center));reachBalls=whole[0];reachStands=stands;nearestFor='';
      }
      const now=[camera.aspect,camera.fov,view.elevation,mm,boxW,boxH].join(',');
      if(now!==nearestFor){
        nearestFor=now;
        nearestHere=nearestWhole(reach,{aspect:camera.aspect,halfTan:Math.tan(camera.fov*Math.PI/360),elevation:view.elevation,restMm:mm,widthPx:boxW,heightPx:boxH});
      }
      return zoom.hold(nearestHere);
    };
    // The picture's own time on the page's clock (lead, 8:28 PM MT, 4 December 2026), read once for each picture and sent with it:
    // the time of the animation callback the picture is drawn in (`callback`), or performance.now() outside one, never earlier than
    // the picture before. Under a study frame (?studyFrame=N) the page's clock is not read: the picture's own time is the held
    // frame's time, so the same frame drawn again says the same, whenever it is drawn.
    // A callback is given the time its frame began. A picture drawn in an event after that, before the callback runs, carries a
    // later time than the callback's own; the callback's picture would then say the very time of the picture before it. So when
    // the time in hand is not later than the picture before, the picture takes the clock as it is drawn (`pictureTime`; lead,
    // 1:22 AM MT, 5 December 2026): two pictures drawn one after the other on a moving page never say one time.
    // `wanted`: a layer has asked for one more picture (the event in drawn-time.ts) since the last one began.
    let pictureMs:number|null=null,callback:number|null=null,wanted=false;
    planeClock=()=>pictureMs??0;
    let spotTurning=()=>false;
    handOnPlane=()=>drag!==null||fingers.count()>0||spotTurning();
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
    // THE SORT OFF THE PRESS (lead, 8:54 AM MT, 5 December 2026: "THE SORT off the press: YES ... once between callbacks after the
    // ready mark and after each change of the drawn meshes."). The heart's drawn triangles are sorted for the rays that meet the
    // tissue (tissue-hit.ts), in one task between two animation callbacks (between-callbacks.ts). It is asked for when the mark
    // goes up and after any picture drawn while the mark stands whose meshes are not the ones sorted; never before the mark. A
    // ray that comes before the task has run sorts for itself, as every first ray did before (`lamp.hit`). The task's time is not
    // the scene's load: it is taken off the interval the fallback measures, and the callback after it is counted as left out.
    const sorting=betweenCallbacks(()=>{
      if(!heart)return;
      const from=clock();
      if(lamp.sort(heart.organ,drawnHeartMeshes(heart.organ))){envelopeMs+=clock()-from;sortedBetween=true;}
    });cleanup.push(()=>sorting.close());
    sortIfDue=meshes=>{if(marked&&heart&&!lamp.sorted(meshes??drawnHeartMeshes(heart.organ)))sorting.ask();};
    let lampLevel=0,lampPoint:readonly [number,number,number]|null=null,lampDirty=false,lampDrawn=0,lampAzimuth=core.azimuth,lampWidth:number|null=null;
    const page=typeof document.querySelectorAll==='function'&&!!document.body;
    const light=page?pointerLightRun<HTMLElement>(settingsFrom(config.motion,0),(()=>{
      const glow=document.createElement('div');glow.setAttribute('data-pointer-glow','');glow.setAttribute('aria-hidden','true');
      document.body.append(glow);cleanup.push(()=>glow.remove());
      let litPanel:HTMLElement|null=null;
      // CaseHome.module.css paints the story, not the two layout wings, at
      // this size only. The existing room-glass mark names the painted child.
      const wideHome=typeof matchMedia==='function'?matchMedia(bandQueries(config.layout.breakpoints).wide):null;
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
            let owner=element;
            if(wideHome?.matches&&(element.id==='panel-views'||element.id==='panel-record')&&element.closest('main[data-room] > [data-case-home]')){
              if(element.id==='panel-record')continue; // free-standing type, not glass
              const story=element.querySelector<HTMLElement>('[data-room-glass="left"]');
              if(!story)continue;
              owner=story;
            }
            const r=(owner===element?element.closest<HTMLElement>('[data-pointer-glass]')??element:owner).getBoundingClientRect();
            found.push({element:owner,id:element.id||null,role,opened:Number(element.dataset.layoutOpened)||0,box:[r.left,r.top,r.right,r.bottom]});
          }
          return found;
        },
        tissue(x:number,y:number){
          if(fixed!==null||!heart||!pictured)return null;
          const r=canvas.getBoundingClientRect();
          if(!(r.width>0&&r.height>0))return null;
          const met=lamp.hit(heart.organ,drawnHeartMeshes(heart.organ),core.camera,(x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);
          // The surface's smoothed normal there, for the ring: taken with the point, before any other ray is sent.
          ringSurface=met?lamp.normal():null;
          return met;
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
    // THE RING (kit/02-SUBJECT.md line 41, "The pointer": "Over tissue the ring lies on the surface and lights it softly."; lead,
    // 8:54, 10:32 and 10:56 AM MT, 5 December 2026: "THE RING IS THE SCENE'S, over the canvas, at each picture"). Its decisions are
    // in pointer-ring.ts, its object in pointer-ring-scene.ts; the dot is the page's own pointer image (pointer-image.ts) and
    // nothing of it is here. This runtime's own object in the scene, as the lamp is; the film never has one.
    //   - A mouse or a pen on the canvas itself, with no element of the page over it and no glass about it. A finger: none.
    //   - THE MARK: `data-pointer-ring` on the heart's element while the last picture carries the ring; the page's image is then
    //     the dot alone (pointer-light.css). Off, and the image carries its own ring, whenever the scene draws none.
    //   - THE RATE: the gaps between this scene's pictures against 1000/perf.minFps (`ringRate`). On a page stopped by the time
    //     controls the gap is taken from the pointer's move to the end of the picture drawn for it, whatever that picture is for; so
    //     a stopped page measured under the rate is measured again by the pictures it draws anyway. Under the rate, and until
    //     RING_RATE.pictures gaps have been taken: mark off, no ring from the scene, the tissue's light as built.
    //   - NEVER: on a held study frame (?studyFrame=N), under forced colours, on a hidden page, off the screen, with the context
    //     lost. The measure starts again after each of the last three.
    //   - `light.ring` in the readout: null when the last picture carried none, else where its middle is on the page and what it lies on.
    const ringScene=pointerRingScene(core.scene);cleanup.push(()=>ringScene.dispose());
    const ringRun=pointerRingRun(settingsFrom(config.motion,0)),RING_LIMIT_MS=1000/config.perf.minFps;
    const forcedColours=typeof matchMedia==='function'?matchMedia('(forced-colors: active)'):null;
    let ringShown:RingShown={level:0,turn:0},ringMeasure=noRingRate(),ringKey='',ringSurface:readonly [number,number,number]|null=null;
    // Where the pointer was last looked at, the canvas's box read then, and the pointer in the view (x and y from -1 to 1, y up).
    let ringAt:readonly [number,number]|null=null,ringBox:[number,number,number,number]|null=null,ringView:[number,number]|null=null;
    let ringHit:readonly [number,number,number]|null=null,ringRead:{at:[number,number];on:'tissue'|'canvas'}|null=null;
    // The time the next gap is counted from; `run`: the page is drawing picture after picture, so the gap is between two pictures.
    let ringSince:{at:number;run:boolean}|null=null,ringPictureAt=0,ringMovedAt=0,ringMoveSeen=0,ringRunning=false,contextLost=false;
    ringNow=()=>ringRead;
    if(typeof canvas.addEventListener==='function'){
      const lost=()=>{contextLost=true;},restored=()=>{contextLost=false;};
      canvas.addEventListener('webglcontextlost',lost);canvas.addEventListener('webglcontextrestored',restored);
      cleanup.push(()=>{canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restored);});
    }
    // The mark's name as the element's own dataset spells it.
    const RING_MARK=POINTER_RING_MARK.replace(/^data-/,'').replace(/-(.)/g,(_dash,letter:string)=>letter.toUpperCase());
    const unmark=()=>{ringRead=null;if(host.dataset[RING_MARK]!==undefined)delete host.dataset[RING_MARK];};
    cleanup.push(unmark);
    /** The ring for the next picture, worked out once a callback after the light. True when a picture is owed to it. */
    const ringFrame=(now:number,running:boolean):boolean=>{
      if(!light)return false;
      const where=light.where(),moved=where.at!==ringAt;
      if(moved){
        ringAt=where.at;ringBox=null;ringView=null;
        if(where.at){const r=canvas.getBoundingClientRect();
          if(r.width>0&&r.height>0){ringBox=[r.left,r.top,r.width,r.height];ringView=[(where.at[0]-r.left)/r.width*2-1,1-(where.at[1]-r.top)/r.height*2];}}
      }
      ringHit=where.hit;ringRunning=running;
      const may=fixed===null&&heart!==null&&pictured&&!forcedColours?.matches&&!document.hidden&&onScreen&&!contextLost;
      // A STOPPED PAGE IS MEASURED FROM THE PICTURES IT DRAWS ANYWAY (lead, 12:20 PM MT, 5 December 2026: "a stopped page is measured
      // again from the pictures it draws anyway. No picture is drawn for the measure's sake."). A gap counted from a picture is for
      // the picture after it: once the page no longer draws by itself there is none. There a gap is taken for a picture drawn at the
      // callback that sees the pointer's move, whatever the picture is for (the ring, the tissue's light, a turn under the hand):
      // from the move, or from the end of the picture before if that is later. A picture long after the pointer last moved gives none.
      const stirred=ringMovedAt!==ringMoveSeen;ringMoveSeen=ringMovedAt;
      if(!running)ringSince=stirred?{at:Math.max(ringMovedAt,ringPictureAt),run:false}:null;
      if(!may){ringMeasure=noRingRate();ringSince=null;}
      const allowed=may&&ringMeasure.on;
      // A hand that holds the heart has the canvas wherever it goes: the ring is drawn only inside the picture.
      const over=where.bare&&ringView!==null&&Math.abs(ringView[0])<=1&&Math.abs(ringView[1])<=1;
      if(!allowed)ringRun.drop();
      ringShown=ringRun.frame({now,allowed,overCanvas:over,onTissue:over&&where.hit!==null,reduced:(over||ringShown.level>0)&&reducedMotion()});
      // No ring for the next picture: the mark goes now, not at that picture (a hidden page draws none).
      if(!(ringShown.level>0))unmark();
      const key=ringShown.level>0?ringShown.level+' '+ringShown.turn+' '+(over?ringView!.join(' '):'')+' '+(where.hit?where.hit.join(' '):''):'';
      let owed=key!==ringKey;ringKey=key;
      // A stopped page that has not yet taken its gaps draws a picture as the pointer moves over the canvas, to take them.
      if(may&&!running&&moved&&over&&ringMeasure.gaps.length<RING_RATE.pictures)owed=true;
      return owed;
    };
    const step=visitorDrawStep(),draw=()=>step.draw(()=>{
      // This picture answers every request made before it; one made while it is reported is for the next.
      wanted=false;pictureMs=fixed!==null?fixed*1000/config.film.fps:pictureTime(pictureMs,callback??clock(),clock);
      if(light&&heart)lamp.show(lampLevel,lampPoint,heart.organ,heart.pointAtTime,(frame()+within())/config.film.fps,core.camera);
      if(light&&heart)ringScene.show(ringShown,{view:ringView,rest:ringHit,normal:ringHit?ringSurface:null},heart.organ,heart.pointAtTime,(frame()+within())/config.film.fps,core.camera,ringBox?ringBox[3]:0);
      // The layers as they stand at this picture's own time. The mark is written after the picture that carries them.
      // The exact simulation time used by the following draw, not the presentation/RAF clock.
      const beatMs=config.cases.wren.patient.beatLength.value;
      const wave=wantsWave()?{ms:(frame()+within())*1000/config.film.fps%beatMs,changed:()=>{layersSettled=false;sayReady();}}:undefined;
      const layersShown=tissue?.show(levels.at(pictureMs),asked.screen,wave,asked.section)??'';layersSettled=!levels.moving(pictureMs);
      core.draw(frame(),within());picturesDrawn++;lampDirty=false;lampDrawn=clock();
      // The ring as this picture carries it: the mark and the readout say it; the gap to this picture's end is taken.
      const laid=light?ringScene.drawn(core.camera):null;
      if(laid&&ringBox){
        ringRead={at:[ringBox[0]+(laid.view[0]+1)/2*ringBox[2],ringBox[1]+(1-laid.view[1])/2*ringBox[3]],on:laid.on};
        if(host.dataset[RING_MARK]===undefined)host.dataset[RING_MARK]='';
      }else if(light)unmark();
      if(light&&fixed===null){
        // A stopped page's gap is for a picture of the callback that saw the move: a picture drawn outside a callback takes none.
        if(ringSince&&(ringSince.run||callback!==null))ringMeasure=ringRate(ringMeasure,lampDrawn-ringSince.at,RING_LIMIT_MS);
        ringPictureAt=lampDrawn;ringSince=ringRunning?{at:lampDrawn,run:true}:null;
      }
      layersDrawn=layersShown;if(host.dataset.tissueLayers!==layersShown)host.dataset.tissueLayers=layersShown;
      receipt.picture(layersShown);
      // The heart turned or was zoomed under a pointer that stood still: the point under it is looked for again at the next callback.
      if(light&&(core.azimuth!==lampAzimuth||widthAsked!==lampWidth)){lampAzimuth=core.azimuth;lampWidth=widthAsked;light.sceneMoved();}
      drawn();sayReady();sortIfDue(shown?.meshes);
    });
    const reflection=()=>{const painter=floorPass?.painter;return painter?.enabled?painter.resolution:null;};
    const rateConfig={minFps:config.perf.minFps,probeFrames:config.perf.probeFrames,ladder:ladderFrom(config.perf)};
    const rate=fallbackRun(rateConfig,{
      level:()=>({pixelRatio:ratio??1,reflectionPx:reflection()}),
      apply(next:FallbackStep){
        if(next.kind==='pixel-ratio'){ratioCap=next.to;fit();}else{floorPass?.setResolution(next.to);chapterMirrorLimit?.(next.to);draw();}
        return frame();
      }});
    const fit=()=>{const r=host.getBoundingClientRect();if(r.width<2||r.height<2)return;ringDue=true;entrance.invalidate();
      const dpr=Math.min(devicePixelRatio,config.perf.tiers.find(t=>t.id===LEVEL)!.pixelRatioMax,ratioCap);
      ratio=dpr;rate.restart();light?.stale();
      // The camera's proportion is the box's, not the px': the px are whole numbers, and at a step of the fallback theirs is not
      // the box's unless the box divides evenly. A camera that took the px' was a new view at every step, with a new envelope owed
      // (lead, 8:36 AM MT, 5 December 2026). A box of whole px at ratio 1 gives the same proportion either way, to the bit.
      boxProportion=r.width/r.height;
      core.size(Math.round(r.width*dpr),Math.round(r.height*dpr),'visitor',boxProportion);boxW=r.width;boxH=r.height;
      // The heart stays as many times larger as it was, where it is still whole in the picture's new shape: the width that shows it
      // so depends on that shape.
      bound();applyZoom();
      // The caller's change goes to the step as it gave it; the scene only notes, after the caller, that its step has drawn it.
      draw();if(afterDraw){const notify=afterDraw;afterDraw=undefined;
        notify(change=>step.queue({apply:()=>change.apply(),presented:()=>{change.presented();wholeSurface=true;},failed:()=>change.failed()}));}
      else if(madeWhole&&!pictured){saySurfaceDetail(host,SURFACE_DETAIL.full);wholeSurface=true;}
      const info=core.info();if(!pictured&&cardsAreOwed())cardsOwed=true;pictured=true;sayReady();
      host.dataset.fixture=String(info.fixture.id);host.dataset.frame=String(info.frame);host.dataset.triangles=String(info.fixture.triangles??0);prepareLayers();};
    let priorFloorRoute=floorEligible();
    const refreshFloor=()=>{
      const next=floorEligible();
      if(next===priorFloorRoute)return;
      priorFloorRoute=next;
      if(pictured)draw();
    };
    // `data-rendered-state` stays "study" (lead, 12:58 AM MT, 5 December 2026): what the tissue shows is said by `data-tissue-layers`.
    const beat=(event?:Event)=>{
      const previous=asked;asked=askedOf(host,(event as CustomEvent<unknown>|undefined)?.detail);ringDue=true;
      const cause=(event as CustomEvent<{navigationCause?:unknown}>|undefined)?.detail?.navigationCause;
      const direct=cause!=='pointer'||fixed!==null||!pictured||reducedMotion();
      plane.route(previous,asked,cause,direct);
      if(previous.screen!==asked.screen||previous.caseId!==asked.caseId||previous.section!==asked.section)
        light?.screenChanged(element=>element.isConnected);
      receipt.begin(asked.caseId,asked.screen,asked.heartState);
      core.setBeat(config.heart.beat.restBpm);host.dataset.renderedState=RENDERED_STATE;placed();refreshFloor();
      // The channel picked in the list: "1", "2", "3", or "" for none; from the event's detail, or the element's own mark.
      const picked=((event as CustomEvent<unknown>|undefined)?.detail as {channel?:unknown}|null|undefined)?.channel;
      channel=typeof picked==='string'?picked:host.dataset.channel??'';
      if(cardsAreOwed())cardsOwed=true;
      // The change of screen: the element names the layers off on this screen, before the layers are asked.
      sayLayersOff();
      prepareLayers();askLayers(direct&&surfacePair(previous,asked));
      if(surfacePair(previous,asked))wanted=true;
    };
    host.addEventListener('priorbeat:scene',beat);cleanup.push(()=>host.removeEventListener('priorbeat:scene',beat));beat();
    const ro=new ResizeObserver(fit);cleanup.push(()=>ro.disconnect());ro.observe(host);
    cleanup.push(entrance.listen(()=>{wanted=true;}));
    // On a width-only drag the medium canvas can keep its pixel size while
    // the slot changes. If the canvas itself resized, its observer owns the
    // fit and draw; otherwise ask for one fresh draw on this key screen.
    const refitRing=()=>{if(!blackGlassScreen(asked.screen,asked.section))return;
      ringDue=true;const r=host.getBoundingClientRect();if(pictured&&r.width===boxW&&r.height===boxH)wanted=true;};
    const stageWindow=host.ownerDocument?.defaultView;
    stageWindow?.addEventListener('resize',refitRing);cleanup.push(()=>stageWindow?.removeEventListener('resize',refitRing));
    const io=new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;last=0;rate.restart();});cleanup.push(()=>io.disconnect());io.observe(canvas);
    function tick(now:number){
      // The envelope's work since the callback before this one began: it fell in the interval that ends at this callback.
      const envelopeBefore=envelopeMs+lateMs;envelopeMs=lateMs=0;callback=now;controls.frame(now);late.cancel();
      // Nothing is owed to the cards any more: the picture is published, or given up, and every img put in has loaded or failed.
      if(cardsOwed&&!cardsAreOwed()){cardsOwed=false;sayReady();}
      sayCardsFault();
      // Reduced motion does not stop this clock (kit/02-SUBJECT.md, "Reduced motion": "The heart still beats and the wave
      // still runs, because they are the content."). Nothing here travels, flies or turns by itself. Only a fixed study frame, or the visitor's own Pause or scrub, holds it still.
      // `moving` is a clock that advances: not a fixed study frame, and not held by the visitor's Pause or scrub.
      const moving=fixed===null&&controls.playing();
      // WHAT A HELD PAGE MAY DRAW UNASKED (lead, 11:19 PM MT, 4 December 2026). A page whose clock is held (the visitor's Pause or
      // scrub) draws by itself in exactly six cases, and in no other:
      //   1. a resize (`fit`, not here);
      //   2. a turn coasting or on its way back, and the zoom on its way back with it (`turning`, `zooming`);
      //   3. the pointer's light changing (`lampDirty`);
      //   4. a priorbeat:picture request from a layer (`asked`);
      //   5. the envelope's one picture: the envelope was finished after the picture it belongs to, so that picture is drawn once
      //      more for one event to carry it (`owed`, below);
      //   6. the detail's one picture: the surface's full detail arrived after the first picture, once for each new page
      //      (`step.dirty()`, src/core/first-detail-step.ts);
      //      Lead, 6 December 2026, 4:35 PM MT: an opening asset of the site's first screen (the plates, the tree) that arrives after the picture last drawn owes one picture, once for each arrival, on a held study frame too; the held time is not changed and no general request is honoured there.
      //   7. a layer in the tissue coming, going or being chosen: a picture each time one is due until the layers are where they are
      //      going, and one when the map and the places first arrive (`layering`; lead, 1:22 AM MT, 5 December 2026). Under a study
      //      frame the layers are taken at once: one picture.
      // A held page is SETTLED when the heart element's `data-surface-detail` reads "full" and a drawn event has carried an
      // envelope for the present view. From then it draws nothing until one of the first four comes, or the visitor's own hand
      // (a turn, a zoom, a key, a control).
      // A thrown heart coasting, or on its way back to the front: a picture each time one is due, on a held page too (`lastTurn`).
      // The zoom on its way back to the approved view is drawn the same way, with the turn.
      // A layer on its way is drawn the same way, a picture each time one is due (`lastTurn` is the time of the last such picture).
      const turning=turn.moving(),zooming=zoom.moving(),layering=!layersSettled,travelling=turning||zooming||layering||(plane.moving()&&!handOnPlane());
      // The pointer's light is worked out here, once a callback. On a held page a change in it is drawn as it comes, a picture each time one is due.
      if(light?.frame(now))lampDirty=true;
      // The ring after the light, from what the light found. A picture is owed to it as one is to the lamp.
      if(ringFrame(now,moving||travelling))lampDirty=true;
      // One more picture a layer asked for is drawn here, on a held page too, when one is due after the picture before. A page that
      // is drawing anyway (the wave running, the heart coasting) draws no more for it: the request is answered by the next picture.
      const asked=wanted&&now-(pictureMs??-Infinity)>=REQUESTED_PICTURE_MS-1;
      const drawing=onScreen&&!document.hidden&&(moving?now-last>=PICTURE_MS-1:travelling?now-lastTurn>=PICTURE_MS-1:step.dirty()||openingPicture(host)?.owed||asked||(lampDirty&&clock()-lampDrawn>=PICTURE_MS-1));
      if(drawing){
        if(turning)core.azimuth=turn.at(now)??core.azimuth;
        if(zooming){zoom.at(now);applyZoom();}
        if(travelling)lastTurn=now;
        // The heart's own clock, before any control: a sum of steps, none longer than a fifth of a second. A followed clock: real time.
        if(followed)t=controls.seconds(now);else if(moving&&last)t+=Math.min(.2,(now-last)/1000);
        draw();if(moving)last=now;
      }
      // The envelope is not worked here. While one is unfinished this callback asks for it, to be worked in tasks of its own before the
      // next callback is due. A callback with envelope work before it, or still to do, is counted for the readout.
      const slicing=unfinished!==null||workedBetween;workedBetween=false;
      // Rare callbacks: this interval and the one before it both longer than ENVELOPE_RARE_MS. Then the tasks are asked for together.
      const interval=callbackBefore?now-callbackBefore:PICTURE_MS,rare=interval>ENVELOPE_RARE_MS&&intervalBefore>ENVELOPE_RARE_MS;
      intervalBefore=interval;queued=0;
      if(unfinished){expected=interval;due=now+expected;givenUpAt=null;sliced=false;if(rare){queued=ENVELOPE_QUEUED;between.ask(ENVELOPE_QUEUED);}else between.ask();}
      callbackBefore=now;
      // A visitor's Pause before the envelope existed: the held frame is drawn once more, the same picture, so that one event carries
      // the envelope (lead, 6:14 PM MT, 4 December 2026). Not while off screen or hidden: then when the heart is next seen.
      if(owed&&onScreen&&!document.hidden){owed=false;draw();}
      // Measured on every animation callback of an unbroken animated run, drawn or not: the screen's own cadence under this scene's load.
      const animating=moving&&onScreen&&!document.hidden&&ratio!==null,enveloping=slicing||worked,sorted=sortedBetween;sortedBetween=false;
      if(animating&&(enveloping||sorted))leftOut++;
      // Where the address named the level, no callback is one the fallback measures: no window, no decision, no step, no log.
      rate.frame(now,animating&&!levelHeld,envelopeBefore);worked=false;callback=null;
      raf=requestAnimationFrame(tick);
    }
    // Back to the front view and the approved size, together. By the key, and under reduced motion, at once; by the page's reset
    // control in TURN.resetMs (config: motion.interactions, n 11, ms.reset; config has no time of the zoom's own), or at once when
    // its message says so (`atOnce:true`, below).
    const reset=(atOnce:boolean,timeMs:number)=>{
      const now=atOnce||reducedMotion(),from=core.azimuth,next=turn.reset(from,timeMs,now),size=zoom.value(),sized=zoom.reset(timeMs,now);
      core.azimuth=next;lastTurn=0;applyZoom();
      // At once: one picture now. Otherwise the next animation callbacks draw the way back; nothing is drawn for a heart already there.
      if(((!turn.moving()&&next!==from)||(!zoom.moving()&&sized!==size))&&pictured)draw();
    };
    const control=(event:Event)=>{
      // The reset control's payload, {view:'reset'}: the same as a turn by hand, it works on a held study frame too. With
      // `atOnce:true` (a press made by a key) it is at once, as the R key is; a word that is not exactly true counts as absent, and
      // the way back keeps the row's time (lead, 6:20 AM MT, 5 December 2026; kit/02B-SITE-AND-MOTION.md line 84).
      const detail=(event as CustomEvent<unknown>).detail as {view?:unknown;atOnce?:unknown}|null;
      if(detail?.view==='reset'){reset(detail.atOnce===true,event.timeStamp);return;}
      // Layer switches are stated on the element: `data-layers-off` lists the layers asked off, in the kit's order, separated by
      // spaces; empty when all are on. A wave switch owes a picture even when the clock is paused.
      const layersOff=()=>{
        if(asked.screen==='FI-4'&&asked.heartState==='wave'&&(event as CustomEvent).detail?.layer==='Wave')layersSettled=false;
        host.dataset.layersOff=layersOffHere().join(' ');askLayers();
      };
      // Under ?studyFrame=N the held frame wins: the controls change nothing, not the clock, not a pixel. One thing is taken of an event
      // there, its layer switch ({layer,enabled}) and nothing else of it (lead, 12:48 AM MT, 5 December 2026: what reads a held frame
      // must be able to ask a layer off). A held frame that is sent no switch is as it was: the element carries no data-layers-off.
      if(fixed!==null){if(controls.layer((event as CustomEvent<unknown>).detail))layersOff();return;}
      const change=controls.apply((event as CustomEvent<unknown>).detail,t);
      if(change.layers)layersOff();
      if(!change.time)return;
      followed=true;t=controls.seconds();
      // A held clock is not a frame rate: the window starts again, and the next running callback only sets the clock's mark.
      if(change.transport){last=0;rate.restart();}
      if(change.seekSeconds!==undefined&&pictured)draw();
    };
    host.addEventListener('priorbeat:controls',control);cleanup.push(()=>host.removeEventListener('priorbeat:controls',control));
    // Any layer on the page can ask for one more picture (drawn-time.ts): a held page then draws the picture it holds once more, at
    // the next animation callback at which one is due, so that the layer hears a drawn event with a new time of its own. Nothing is
    // drawn while nothing asks. Under a study frame (?studyFrame=N) a request changes nothing: what records the page decides its pictures.
    const want=()=>{if(fixed===null)wanted=true;};
    host.addEventListener(PICTURE_REQUEST,want);cleanup.push(()=>host.removeEventListener(PICTURE_REQUEST,want));
    // kit/02-SUBJECT.md line 62: "On the site a finger on the page scrolls the page and never grabs the heart, except in the section
    // that holds the live application. In the application one finger turns the heart, two fingers zoom, and a sheet is dragged by
    // its handle." A mouse or a pen drags the heart everywhere, as before. A finger is the heart's only where `place` says so; there
    // the first turns it, and a second stops the turn where it is, with no throw, and the two zoom (`fingersOnHeart`).
    const isFinger=(e:{pointerType?:string})=>e.pointerType==='touch';
    // kit/02-SUBJECT.md line 50: "A dragged heart follows the hand one to one and keeps its speed when let go, then coasts and settles."
    // The eye's turn for one px of hand, for a hand that takes hold at the height `clientY` of the page (heart-drag.ts; lead, 6:20 AM MT,
    // 5 December 2026: "turn = hand px over the radius found at the grab, the face going WITH the hand"). Found once as the hand takes
    // hold and kept for that drag. The tissue is met by the ray that crosses the turn's upright line at the hand's height: the middle
    // of the view across, since the eye looks at the point it turns about.
    const turnPerPx=(clientY:number)=>{
      const r=canvas.getBoundingClientRect(),camera=core.camera,meshes=heart?drawnHeartMeshes(heart.organ):[],seconds=(frame()+within())/config.film.fps;
      const beating=heart,met=beating&&r.width>0&&r.height>0?inScene(lamp.hit(beating.organ,meshes,camera,0,1-(clientY-r.top)/r.height*2),beating,seconds):null;
      // The stand-in's box (lead, 8:54 AM MT, 5 December 2026: "What serves at the press: the present view's box; else the last box
      // the scene held, if the layers are the same; else one measure, as today."). The view is read as it stands at the press, so
      // a box is the present one only if nothing has changed since it was worked.
      const view=envelopeInput();
      const found=grabRadius({camera,center:core.setView().center,met,canvas:r,envelope:()=>view?envelope.read(view.key):null,kept:()=>view?envelope.kept(view.key):null,
        outline:()=>beating?measureHeart(meshes,beating.pointAtTime,seconds,camera).ndc:null});
      lastGrab={...found,count:(lastGrab?.count??0)+1};
      return eyeTurnPerPx(found.px);
    };
    let dragPerPx=0;
    const grabTurn=(e:PointerEvent)=>{turn.grab();drag=e.clientX;dragId=e.pointerId;baseAz=core.azimuth;dragPerPx=turnPerPx(e.clientY);turn.track(baseAz,e.timeStamp);canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';};
    // `stopSpotTurn` ends a press that began on a label spot (below), when there is one.
    let stopSpotTurn=()=>{};
    /** A first finger has come down on the page: no other finger is down, so any the heart still knows of lifted unheard. */
    const firstFinger=(e:PointerEvent)=>{if(e.isPrimary===true&&fingers.count()>0&&fingers.none())zoom.end();};
    /** A finger came down on the heart: on its canvas, or on a label spot drawn over it. */
    const fingerDown=(e:PointerEvent,onCanvas:boolean)=>{
      firstFinger(e);
      const did=fingers.down(e);
      if(did.does==='turn'){if(onCanvas)grabTurn(e);return;}
      if(did.does!=='pinch')return;
      turn.grab();drag=dragId=null;stopSpotTurn();canvas.style.cursor='grab';zoom.begin(did.apartPx);
      if(onCanvas)try{canvas.setPointerCapture(e.pointerId);}catch{/* the pointer is already gone */}
    };
    /** A finger moved. One of the two that zoom draws the heart at its new size, a picture for each move that changes it. */
    const fingerMoved=(e:PointerEvent)=>{
      const apart=fingers.move(e);if(apart===null)return;
      const size=zoom.value();bound();
      if(zoom.move(apart)!==size){applyZoom();draw();}
    };
    /** A finger lifted, or the browser took it away. The zoom stays where it is; nothing is thrown. */
    const fingerLifted=(e:PointerEvent)=>{if(fingers.up(e))zoom.end();};
    canvas.onpointerdown=e=>{
      if(!isFinger(e)){grabTurn(e);return;}
      if(fingersHoldHeart(place()))fingerDown(e,true);
    };
    canvas.onpointermove=e=>{
      if(isFinger(e))fingerMoved(e);
      if(drag!==null&&e.pointerId===dragId){core.azimuth=baseAz+(e.clientX-drag)*dragPerPx;turn.track(core.azimuth,e.timeStamp);draw();}
    };
    // Let go: the heart keeps the hand's speed and coasts. A gesture the browser took away throws nothing.
    canvas.onpointercancel=canvas.onpointerup=e=>{
      if(isFinger(e))fingerLifted(e);
      if(drag===null||e.pointerId!==dragId)return;
      if(e.type==='pointerup'){turn.release(core.azimuth,e.timeStamp,reducedMotion());lastTurn=0;}else turn.grab();
      drag=dragId=null;canvas.style.cursor='grab';
    };
    // kit/02-SUBJECT.md line 73: "Zoom with the wheel or two fingers." The wheel over the heart's canvas zooms it where `place` says so
    // (heart-zoom.ts): in the application always; in the live section of the site only with Ctrl or Command held, which is also how
    // a trackpad's pinch arrives, and then the page is kept from scaling. Everywhere else the wheel is not touched: the page scrolls.
    // The listener is on the canvas alone, so no wheel anywhere else on the page waits for it.
    if(typeof canvas.addEventListener==='function'){
      const wheel=(e:WheelEvent)=>{
        if(!wheelZoomsHeart(place(),e)||!pictured)return;
        e.preventDefault();
        const size=zoom.value();bound();
        if(zoom.wheel(e)!==size){applyZoom();draw();}
      };
      canvas.addEventListener('wheel',wheel,{passive:false});cleanup.push(()=>canvas.removeEventListener('wheel',wheel));
    }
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
      const spots=spotPress({azimuth:()=>core.azimuth,begin:since=>{const id=report.open();if(id!==null)report.end(id,'turned',spotTime);turn.grab();turn.track(core.azimuth,since);},turnTo:a=>{core.azimuth=a;turn.track(a,spotTime);draw();}},press=>turnPerPx(press.clientY));
      spotTurning=spots.turning;
      type Spot={getAttribute?(name:string):string|null;contains?(other:unknown):boolean};
      const spotOf=(e:Event):Spot|null=>{const target=e.target as {closest?(selector:string):unknown}|null;return typeof target?.closest==='function'?(target.closest(SPOT_SELECTOR) as Spot|null)??null:null;};
      const onSpot=(e:Event)=>spotOf(e)!==null;
      stopSpotTurn=()=>spots.stop();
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
        // A finger on a spot is on the heart too, where fingers have the heart: with one already there, the two zoom. On the rest of
        // the site a finger on a spot is still a press, but it never becomes a turn (line 62).
        const held=!isFinger(e)||fingersHoldHeart(place());
        if(isFinger(e))firstFinger(e);
        if(isFinger(e)&&held&&pictured&&onSpot(e))fingerDown(e,false);
        if(e.isPrimary===false||(e.pointerType==='mouse'&&e.button!==0)||!pictured)return;
        const spot=spotOf(e);if(!spot)return;
        if(held&&!fingers.pinching())spots.down(e);
        pressed=spot;
        report.begin({pointerId:e.pointerId,spot:(typeof spot.getAttribute==='function'?spot.getAttribute('data-hairline-spot'):null)??'',pointer:pointerKind(e.pointerType),pageMs:e.timeStamp});
      };
      const move=(e:PointerEvent)=>{
        light?.move(e.clientX,e.clientY,e.pointerType,e.target===canvas||onSpot(e),e.target===canvas);ringMovedAt=e.timeStamp;
        spotTime=e.timeStamp;
        if(isFinger(e))fingerMoved(e);
        if(spots.move(e)!=='began')return;
        // From here the hand has the heart: moves and the release come to the canvas wherever the pointer goes.
        canvas.style.cursor='grabbing';try{canvas.setPointerCapture(e.pointerId);}catch{/* the pointer is already gone */}
      };
      const up=(e:PointerEvent)=>{
        // Let go without a turn: the end is sent here, inside the lift, before the browser's click.
        if(report.open()===e.pointerId){report.end(e.pointerId,e.type==='pointercancel'?'cancelled':liftedOn(e)?'lifted':'left',e.timeStamp);pressed=null;}
        if(isFinger(e))fingerLifted(e);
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
    // The maker of the cards' picture. The picture itself is drawn after the first picture, in a microtask, as it was.
    const removePreview=installCaseAtlasSource(()=>{
      cardsOwed=true;sayReady();
      const made=new Promise<Blob>((resolve,reject)=>{
      // Same renderer, atlas fixture, camera and material pipeline. Draw a
      // straight-on frame-zero study once, never from tick. Restore the stage
      // before the browser paints; toBlob snapshots at invocation.
      const w=canvas.width,h=canvas.height,az=core.azimuth,f=core.lastFrame,part=core.lastWithin;
      try{
        // The preview keeps its own opaque backdrop: coverage is off for this one draw. It is the approved view, whatever the
        // visitor's zoom; the zoom is put back with the stage.
        core.coverage=false;core.azimuth=0;askWidth(null);core.size(192,192,'case-preview');core.draw(0);
        canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Gallery preview unavailable')),'image/png');
      }finally{core.coverage=true;core.azimuth=az;core.size(w,h,'visitor',boxProportion);applyZoom();core.draw(f,part)}
      });
      return made;
    });
    cleanup.push(removePreview);
    fit();raf=requestAnimationFrame(tick);cleanup.push(()=>cancelAnimationFrame(raf));
    // Read-only. Contract version 2 is written out in scene-readout.ts. Nothing in the product calls it. Its one argument is an
    // object whose keys are a closed list (`READOUT_ARGUMENT_KEYS`); a key that is not on it throws.
    const readout=(argument?:unknown)=>readScene(sources,readoutOptions(argument));
    Object.defineProperty(host,'priorbeatReadout',{value:readout,configurable:true});
    cleanup.push(()=>{Reflect.deleteProperty(host,'priorbeatReadout');});
    return dispose;
  }catch(error){dispose();throw error;}
}
