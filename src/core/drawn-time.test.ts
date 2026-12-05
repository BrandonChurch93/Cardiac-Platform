import {afterEach,describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,Vector3} from 'three';
import config from '../../config/showcase.json';
import {mountVisitor,pictureTime} from './visitor-runtime';
import {forget,pump} from './between-callbacks.double';
import {BEAT_LENGTH_MS} from './beat-length';
import {PICTURE_REQUEST,REQUESTED_PICTURES_PER_SECOND,REQUESTED_PICTURE_MS,askForPicture,drawnBeatMs,drawnPictureMs,followDrawn} from './drawn-time';

/** One time per drawn event (lead, 8:05 PM MT, 4 December 2026): the time the scene publishes in `priorbeat:drawn` is the time the
 * heart was drawn with in that same event. The renderer here only remembers the frame and the part of a frame it was asked to draw. */
const state=vi.hoisted(()=>({draws:[] as {frame:number;within:number}[]}));
vi.mock('./SceneCore',async()=>{
  const {PerspectiveCamera,Scene}=await import('three');
  return {SceneCore:class{
    camera=new PerspectiveCamera(30,2,10,3000);azimuth=0;lastFrame=Number.NaN;lastWithin=0;scene=new Scene();fixture:unknown;coverage:unknown;
    constructor(_canvas:unknown,factory:(t:unknown,scene:unknown,cfg:unknown,options:{heavy:boolean})=>unknown){this.fixture=factory({},{},{},{heavy:false});}
    setTier(){} setBeat(){} dispose(){}
    setView(){return {center:[0,0,0]};}
    size(w:number,h:number){this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
    info(){return {fixture:{id:'CPU'},frame:this.lastFrame,samples:1,visitorTier:'balanced'};}
    draw(frame:number,within=0){
      this.camera.position.set(400*Math.sin(this.azimuth),0,400*Math.cos(this.azimuth));this.camera.lookAt(0,0,0);this.camera.updateMatrixWorld(true);
      this.lastFrame=frame;this.lastWithin=within;state.draws.push({frame,within});
    }
  }};
});
vi.mock('./caseAtlasPreview',()=>({installCaseAtlasSource:()=>()=>{}}));
// The envelope's tasks between animation callbacks are held in a queue and run by hand, after each callback (between-callbacks.double.ts).
vi.mock('./between-callbacks',async()=>(await import('./between-callbacks.double')).double);

class El extends EventTarget{
  children:El[]=[];style:Record<string,string>={};dataset:Record<string,string>={screen:'FI-4',section:''};tabIndex=-1;width=1600;height=800;
  setAttribute(){} prepend(e:El){this.children.unshift(e);} remove(){} setPointerCapture(){}
  getBoundingClientRect(){return {left:100,top:50,width:800,height:400};}
}
class Doc extends EventTarget{
  hidden=false;documentElement={hasAttribute:()=>false};canvas!:El;
  createElement(){return this.canvas=new El();}
  closest(){return null;}
}
function heart(){
  const organ=new Group(),tissue=new Mesh(new BoxGeometry(60,100,40,2,2,2),new MeshBasicMaterial());
  tissue.userData.restSpace='heart-local millimetres';tissue.userData.layer='muscle';organ.add(tissue);organ.updateMatrixWorld(true);
  return {organ,pointAtTime:(p:Vector3,_seconds:number,out:Vector3)=>out.copy(p),describe:()=>({restBpm:72}),dispose(){}};
}
const fps=config.film.fps;
function setup(search=''){
  const raf=new Map<number,FrameRequestCallback>();let seq=0,now=100000;const doc=new Doc();
  // The page's clock: performance.now() and the time given to animation callbacks are one clock, as in a browser.
  // Inside a callback the clock has already moved on past the time the callback was given (`lag`).
  let lag=0;vi.stubGlobal('performance',{now:()=>now+lag});
  vi.stubGlobal('location',{search});vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('matchMedia',()=>({matches:false}));vi.stubGlobal('document',doc);
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf.set(++seq,f);return seq;});vi.stubGlobal('cancelAnimationFrame',(id:number)=>raf.delete(id));
  vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});vi.stubGlobal('IntersectionObserver',class{observe(){}disconnect(){}});
  const host=new El();
  // Every drawn event, with what the renderer had been asked to draw when the event was heard.
  const heard:{published:number|null;frozen:boolean;drawnWith:number;draws:number;pictureMs:number|null;now:number}[]=[];
  host.addEventListener('priorbeat:drawn',e=>{
    const {frame,pictureMs}=(e as CustomEvent<{frame:{timeMs:number|null;frozen:boolean};pictureMs:number|null}>).detail,last=state.draws.at(-1)!;
    heard.push({published:frame.timeMs,frozen:frame.frozen,drawnWith:(last.frame+last.within)*1000/fps,draws:state.draws.length,pictureMs,now});
  });
  mountVisitor(host as unknown as HTMLElement,heart as never);host.dataset.heartReady='true';
  /** One animation callback, `ms` after the one before (a sixtieth of a second unless said). */
  const tick=(ms=1000/60)=>{now+=ms;const [id,f]=[...raf][0];raf.delete(id);lag=2.5;try{f(now);}finally{lag=0;}pump();};
  /** One animation callback whose frame began `began` ms ago: the time it is given is that much behind the clock. */
  const lateTick=(began:number)=>{const [id,f]=[...raf][0];raf.delete(id);lag=2.5;try{f(now-began);}finally{lag=0;}pump();};
  const control=(detail:Record<string,unknown>)=>host.dispatchEvent(new CustomEvent('priorbeat:controls',{bubbles:true,detail}));
  const pointer=(type:string,clientX:number)=>doc.canvas[('on'+type) as 'onpointerdown']?.({type,pointerId:1,clientX,clientY:300,timeStamp:now} as never);
  /** Time passes on the page's clock with no animation callback. */
  const pass=(ms:number)=>{now+=ms;};
  return {doc,host,tick,lateTick,control,pointer,heard,pass,now:()=>now,ask:()=>askForPicture(host)};
}
afterEach(()=>{vi.unstubAllGlobals();forget();state.draws.length=0;});

/** Every event carries the time of the draw made just before it, and there is one event for each draw. */
function oneTime(heard:ReturnType<typeof setup>['heard']){
  expect(heard.length).toBeGreaterThan(0);
  heard.forEach((h,i)=>{expect(h.published,`event ${i}`).toBe(h.drawnWith);expect(h.draws,`event ${i}`).toBe(i+1);});
}

describe('the time the scene publishes in priorbeat:drawn',()=>{
  it('is the time the heart was drawn with in the same event, on the heart\'s own clock',()=>{
    const s=setup();for(let i=0;i<40;i++)s.tick();
    oneTime(s.heard);expect(s.heard.length).toBeGreaterThan(30);
    // The clock runs: no picture is earlier than the one before, and 40 callbacks on it is more than half a second in.
    for(let i=1;i<s.heard.length;i++)expect(s.heard[i].published!).toBeGreaterThanOrEqual(s.heard[i-1].published!);
    expect(s.heard.at(-1)!.published!-s.heard[0].published!).toBeGreaterThan(500);
  });
  it('is that time through Play, Pause, a scrub, a change of speed, a slow frame and a turn by hand on a held page',()=>{
    const s=setup();for(let i=0;i<5;i++)s.tick();
    s.control({transport:'play',positionMs:212,speed:.25});for(let i=0;i<20;i++)s.tick();
    s.control({speed:1});for(let i=0;i<20;i++)s.tick();
    // A slow frame, then ordinary ones.
    s.tick(587);for(let i=0;i<5;i++)s.tick();
    s.control({transport:'pause',positionMs:300,speed:1});s.tick();s.tick();
    const held=s.heard.length;expect(s.heard.at(-1)!.published).toBeCloseTo(300,9);
    // A scrub on the held page is drawn in the event, at the scrubbed time.
    s.control({positionMs:103});
    expect(s.heard.length).toBe(held+1);expect(s.heard.at(-1)!.published).toBeCloseTo(103,9);
    // A turn by hand on the held page: new pictures, the same time.
    s.pointer('pointerdown',400);s.pointer('pointermove',460);s.pointer('pointermove',520);
    expect(s.heard.length).toBe(held+3);expect(s.heard.at(-1)!.published).toBeCloseTo(103,9);
    s.control({transport:'play',positionMs:103,speed:.5});for(let i=0;i<30;i++)s.tick();
    oneTime(s.heard);
  });
  it('follows the control: after Play at 212 ms at a quarter speed, 400 ms of callbacks later it is 100 ms further on',()=>{
    const s=setup();s.tick();s.tick();
    s.control({transport:'play',positionMs:212,speed:.25});
    // The followed clock starts at the first callback after the event.
    s.tick();const from=s.heard.at(-1)!.published!;expect(from).toBeCloseTo(212,9);
    for(let i=0;i<24;i++)s.tick();
    expect(s.heard.at(-1)!.published).toBeCloseTo(212+24*(1000/60)*.25,6);oneTime(s.heard);
  });
  it('is not wrapped at the beat\'s end: whatever shows it as a place in the beat wraps it on the beat\'s own length',()=>{
    const s=setup();s.tick();s.tick();
    s.control({transport:'play',positionMs:800,speed:1});s.tick();for(let i=0;i<6;i++)s.tick();
    const last=s.heard.at(-1)!.published!;expect(last).toBeGreaterThan(BEAT_LENGTH_MS);expect(last%BEAT_LENGTH_MS).toBeCloseTo(800+100-BEAT_LENGTH_MS,6);
    oneTime(s.heard);
  });
  it('on a held study frame is that frame\'s time, and says the frame is held',()=>{
    const s=setup('?studyFrame=7');s.tick();s.tick();
    oneTime(s.heard);expect(s.heard.every(h=>h.frozen&&h.published===7*1000/fps)).toBe(true);
  });
});

/** The lead's addition of 8:28 PM MT, 4 December 2026: every picture carries two times, the wave's and its own on the page's clock;
 * any layer can ask for one more picture; what records the page decides its pictures. */
describe('the picture\'s own time, and one more picture on request',()=>{
  /** A page the visitor has paused at 300 ms, settled: nothing more is drawn by itself. */
  const paused=(search='')=>{
    const s=setup(search);for(let i=0;i<5;i++)s.tick();
    s.control({transport:'pause',positionMs:300,speed:1});for(let i=0;i<10;i++)s.tick();
    return s;
  };
  it('with the wave paused nothing asking draws nothing, and one request gives exactly one picture',()=>{
    const s=paused(),held=s.heard.length;
    for(let i=0;i<60;i++)s.tick();expect(s.heard.length).toBe(held);
    s.ask();
    // Not in the request itself: at the next animation callback.
    expect(s.heard.length).toBe(held);
    s.tick();expect(s.heard.length).toBe(held+1);
    for(let i=0;i<60;i++)s.tick();expect(s.heard.length).toBe(held+1);
    // The picture is the held one: the same wave time, drawn once.
    expect(s.heard.at(-1)!.published).toBeCloseTo(300,9);oneTime(s.heard);
  });
  it('gives one picture for many requests made before it, and the event is the one drawn-time.ts names',()=>{
    const s=paused(),held=s.heard.length;
    s.ask();s.ask();s.host.dispatchEvent(new CustomEvent(PICTURE_REQUEST));expect(PICTURE_REQUEST).toBe('priorbeat:picture');
    s.tick();s.tick();s.tick();expect(s.heard.length).toBe(held+1);
  });
  it('a layer whose motion is running asks again from each drawn event and gets a picture each callback until it stops asking',()=>{
    const s=paused(),held=s.heard.length;let left=12;
    s.host.addEventListener('priorbeat:drawn',()=>{if(left>0){left--;s.ask();}});
    s.ask();for(let i=0;i<40;i++)s.tick();
    // The first request's picture, then one for each of the twelve asked from inside a drawn event; then nothing.
    expect(s.heard.length).toBe(held+13);oneTime(s.heard);
    const own=s.heard.slice(held).map(h=>h.pictureMs!);
    for(let i=1;i<own.length;i++)expect(own[i]-own[i-1]).toBeCloseTo(1000/60,9);
  });
  it('asks no faster than the pictures of a moving page: on a screen of 120 callbacks a second, sixty pictures a second',()=>{
    const s=paused(),held=s.heard.length;
    s.host.addEventListener('priorbeat:drawn',()=>s.ask());
    s.ask();for(let i=0;i<120;i++)s.tick(1000/120);
    expect(s.heard.length-held).toBe(60);
    // The rate has one name and one place (provisional): sixty a second, the rate of a moving page.
    expect(REQUESTED_PICTURES_PER_SECOND).toBe(60);expect(REQUESTED_PICTURES_PER_SECOND).toBe(config.perf.targetFps);
    expect(REQUESTED_PICTURE_MS).toBeCloseTo(1000/60,12);
  });
  it('on a page that is drawing anyway a request adds no picture and moves none: the wave running, then the heart coasting',()=>{
    // 120 callbacks a second, so that a callback at which no picture is due comes between every two pictures.
    const run=(asking:boolean)=>{
      state.draws.length=0;const s=setup(),step=1000/120;
      // A layer that never stops: it asks from every drawn event, and again before every callback, where no picture is due.
      const each=()=>{if(asking)s.ask();s.tick(step);};
      if(asking)s.host.addEventListener('priorbeat:drawn',()=>s.ask());
      for(let i=0;i<10;i++)each();
      const started=s.heard.length;for(let i=0;i<120;i++)each();const running=s.heard.length-started;
      const whileRunning=JSON.stringify({draws:state.draws.slice(),heard:s.heard.slice()});
      // The wave held: here the page draws nothing by itself, so the layer's requests are answered, sixty a second.
      s.control({transport:'pause',positionMs:300,speed:1});const paused=s.heard.length;for(let i=0;i<4;i++)each();const held=s.heard.length-paused;
      // The heart turned by hand, thrown, and coasting: the page draws by itself again.
      const grabbed=s.heard.length;
      s.pointer('pointerdown',400);s.pass(8);s.pointer('pointermove',460);s.pass(8);s.pointer('pointermove',520);s.pointer('pointerup',520);
      const thrown=s.heard.length;for(let i=0;i<24;i++)each();const coasting=s.heard.length-thrown;
      // From the grab on, each picture without its count: the held page's pictures before it are counted in `held`.
      const byHand=JSON.stringify({draws:state.draws.slice(grabbed),heard:s.heard.slice(grabbed).map(({draws:_count,...rest})=>rest)});
      vi.unstubAllGlobals();return {running,held,coasting,whileRunning,byHand};
    };
    const without=run(false),withAsking=run(true);
    expect(without.running).toBe(60);expect(withAsking.running).toBe(60);expect(withAsking.whileRunning).toBe(without.whileRunning);
    expect(without.coasting).toBe(12);expect(withAsking.coasting).toBe(12);expect(withAsking.byHand).toBe(without.byHand);
    // Between the two, on the held page, the requests are what draws: four callbacks at 120 a second, two pictures; none without.
    expect(without.held).toBe(0);expect(withAsking.held).toBe(2);
  });
  it('a picture drawn in an event after the frame began: the callback\'s picture takes the clock at its drawing, not the same time again',()=>{
    // Lead, 1:22 AM MT, 5 December 2026. The frame begins; 16.9 ms after the callback before, a scrub is drawn in its own event;
    // then the frame's callback runs, given the time the frame began, which is earlier than the scrub's picture.
    const s=setup();s.control({transport:'play',positionMs:0,speed:1});for(let i=0;i<10;i++)s.tick();
    s.pass(16.9);s.control({positionMs:400});
    const scrub=s.heard.at(-1)!;expect(scrub.pictureMs).toBe(s.now());
    s.lateTick(.3);
    const after=s.heard.at(-1)!;expect(s.heard.at(-2)).toBe(scrub);
    // 2.5 ms: the clock inside the callback (`lag` in setup).
    expect(after.pictureMs).toBe(s.now()+2.5);expect(after.pictureMs!).toBeGreaterThan(scrub.pictureMs!);
    // From there on the callbacks' own times again, each later than the last.
    for(let i=0;i<5;i++)s.tick();
    const times=s.heard.slice(s.heard.indexOf(scrub)).map(h=>h.pictureMs!);
    for(let i=1;i<times.length;i++)expect(times[i],`picture ${i} after the scrub`).toBeGreaterThan(times[i-1]);
    expect(s.heard.at(-1)!.pictureMs).toBe(s.now());oneTime(s.heard);
  });
  it('the picture\'s time is the time in hand when that is later than the picture before; else the clock, never earlier than before',()=>{
    expect(pictureTime(null,50,()=>99)).toBe(50);expect(pictureTime(40,50,()=>99)).toBe(50);
    expect(pictureTime(50,50,()=>52)).toBe(52);expect(pictureTime(50,49.7,()=>52)).toBe(52);
    // A clock that has not moved on: the same time, never an earlier one.
    expect(pictureTime(50,49.7,()=>49.9)).toBe(50);
  });
  it('gives every reader of one picture the same two times, whenever in the event it reads them',()=>{
    const s=setup(),seen:{event:number;frame:number|null;picture:number|null}[][]=[];let event=-1;
    const reader=(late:boolean)=>(e:Event)=>{
      const detail=(e as CustomEvent<{frame:{timeMs:number|null};pictureMs:number|null}>).detail;
      // A slow reader: time passes on the page's clock inside the event before it reads.
      if(late)s.pass(7);
      (seen[event]??=[]).push({event,frame:detail.frame.timeMs,picture:detail.pictureMs});
    };
    s.host.addEventListener('priorbeat:drawn',()=>{event++;});
    s.host.addEventListener('priorbeat:drawn',reader(false));s.host.addEventListener('priorbeat:drawn',reader(true));s.host.addEventListener('priorbeat:drawn',reader(false));
    const shown:[number,number|null][]=[];followDrawn(s.host,(beat,picture)=>shown.push([beat,picture]));
    for(let i=0;i<20;i++)s.tick();
    s.control({transport:'pause',positionMs:300,speed:1});s.tick();s.control({positionMs:103});s.ask();s.tick();s.tick();
    expect(seen.length).toBeGreaterThan(20);
    seen.forEach((readers,i)=>{
      expect(readers).toHaveLength(3);
      for(const r of readers){expect(r.frame,`event ${i}`).toBe(readers[0].frame);expect(r.picture,`event ${i}`).toBe(readers[0].picture);expect(typeof r.picture).toBe('number');}
    });
    // The helper any part of the page reads with hands over the same two.
    expect(shown).toHaveLength(seen.length);
    shown.forEach(([beat,picture],i)=>{expect(beat).toBeCloseTo(drawnBeatMs({frame:{timeMs:seen[i][0].frame}})!,9);expect(picture).toBe(seen[i][0].picture);});
  });
  it('with the wave paused the picture\'s own time still advances between two pictures, and the wave\'s time does not',()=>{
    const s=paused(),held=s.heard.length;
    s.ask();s.tick();s.tick();s.tick();s.ask();s.tick();
    expect(s.heard.length).toBe(held+2);const [a,b]=s.heard.slice(held);
    expect(b.pictureMs!-a.pictureMs!).toBeCloseTo(3*1000/60,9);expect(b.published).toBe(a.published);expect(a.published).toBeCloseTo(300,9);
  });
  it('is the time of the animation callback the picture was drawn in; outside one, the page\'s clock then; never earlier than the picture before',()=>{
    const s=setup();for(let i=0;i<10;i++)s.tick();
    // Drawn in callbacks: the callback's own time, whatever the page's clock has moved on to inside it.
    for(const h of s.heard.slice(1))expect(h.pictureMs).toBe(h.now);
    s.control({transport:'pause',positionMs:300,speed:1});s.tick();
    // A scrub and a turn by hand are drawn in their own events, between callbacks.
    s.pass(4);s.control({positionMs:103});expect(s.heard.at(-1)!.pictureMs).toBe(s.now());
    s.pass(3);s.pointer('pointerdown',400);s.pointer('pointermove',460);expect(s.heard.at(-1)!.pictureMs).toBe(s.now());
    s.control({transport:'play',positionMs:103,speed:1});for(let i=0;i<10;i++)s.tick();
    const own=s.heard.map(h=>h.pictureMs!);
    for(let i=1;i<own.length;i++)expect(own[i],`picture ${i}`).toBeGreaterThanOrEqual(own[i-1]);
  });
  it('waits while the page is hidden: the picture asked for is drawn when the page is seen again',()=>{
    const s=paused(),held=s.heard.length;
    s.doc.hidden=true;s.ask();for(let i=0;i<10;i++)s.tick();expect(s.heard.length).toBe(held);
    s.doc.hidden=false;s.tick();expect(s.heard.length).toBe(held+1);
  });
  it('a recorded run gives the same pictures with and without a layer asking',()=>{
    // What records the page steps its clock; the wave runs. Three step lengths: 30, 60 and 120 callbacks a second.
    for(const step of [1000/30,1000/60,1000/120]){
      const run=(asking:boolean)=>{
        state.draws.length=0;const s=setup();
        if(asking){s.host.addEventListener('priorbeat:drawn',()=>s.ask());s.ask();}
        for(let i=0;i<5;i++)s.tick(step);
        s.control({transport:'play',positionMs:212,speed:.25});for(let i=0;i<90;i++){if(asking&&i%7===0)s.ask();s.tick(step);}
        // A turn thrown by hand coasts through the run.
        s.pointer('pointerdown',400);s.pass(8);s.pointer('pointermove',460);s.pass(8);s.pointer('pointermove',520);s.pointer('pointerup',520);
        for(let i=0;i<60;i++)s.tick(step);
        const pictures=JSON.stringify({draws:state.draws,heard:s.heard});vi.unstubAllGlobals();return pictures;
      };
      const without=run(false),withAsking=run(true);
      expect(JSON.parse(without).heard.length,String(step)).toBeGreaterThan(40);expect(withAsking,String(step)).toBe(without);
    }
  });
  it('under a study frame a request changes nothing: no picture, the same payload',()=>{
    const s=setup('?studyFrame=7');for(let i=0;i<5;i++)s.tick();
    const held=s.heard.length,draws=state.draws.length;
    s.host.addEventListener('priorbeat:drawn',()=>s.ask());
    for(let i=0;i<20;i++){s.ask();s.tick();}
    expect(s.heard.length).toBe(held);expect(state.draws.length).toBe(draws);
    // And the page's clock is not read there: a study frame turned by hand, later, says the held frame's time as its own.
    s.pass(5000);s.pointer('pointerdown',400);s.pointer('pointermove',460);
    expect(s.heard.length).toBe(held+1);expect(s.heard.every(h=>h.pictureMs===7*1000/fps&&h.published===7*1000/fps)).toBe(true);
  });
  it('the readers: a picture\'s own time is a finite number or nothing, and a request needs an event target only',()=>{
    expect(drawnPictureMs({pictureMs:1234.5})).toBe(1234.5);expect(drawnPictureMs({pictureMs:0})).toBe(0);
    for(const detail of [null,undefined,{},{pictureMs:null},{pictureMs:Number.NaN},{pictureMs:'5'},7])expect(drawnPictureMs(detail)).toBeNull();
    const host=new EventTarget();let asked=0;host.addEventListener('priorbeat:picture',()=>asked++);askForPicture(host);expect(asked).toBe(1);
  });
});
