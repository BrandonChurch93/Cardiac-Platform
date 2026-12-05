import {afterEach,describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,Vector3} from 'three';
import config from '../../config/showcase.json';
import {mountVisitor} from './visitor-runtime';
import {BEAT_LENGTH_MS} from './beat-length';

/** One time per drawn event (lead, 8:05 PM MT, 4 December 2026): the time the scene publishes in `priorbeat:drawn` is the time the
 * heart was drawn with in that same event. The renderer here only remembers the frame and the part of a frame it was asked to draw. */
const state=vi.hoisted(()=>({draws:[] as {frame:number;within:number}[]}));
vi.mock('./SceneCore',async()=>{
  const {PerspectiveCamera,Scene}=await import('three');
  return {SceneCore:class{
    camera=new PerspectiveCamera(30,2,10,3000);azimuth=0;lastFrame=Number.NaN;lastWithin=0;scene=new Scene();fixture:unknown;coverage:unknown;
    constructor(_canvas:unknown,factory:(t:unknown,scene:unknown,cfg:unknown,options:{heavy:boolean})=>unknown){this.fixture=factory({},{},{},{heavy:false});}
    setTier(){} setBeat(){} dispose(){}
    size(w:number,h:number){this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
    info(){return {fixture:{id:'CPU'},frame:this.lastFrame,samples:1,visitorTier:'balanced'};}
    draw(frame:number,within=0){
      this.camera.position.set(400*Math.sin(this.azimuth),0,400*Math.cos(this.azimuth));this.camera.lookAt(0,0,0);this.camera.updateMatrixWorld(true);
      this.lastFrame=frame;this.lastWithin=within;state.draws.push({frame,within});
    }
  }};
});
vi.mock('./caseAtlasPreview',()=>({installCaseAtlasSource:()=>()=>{}}));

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
  vi.stubGlobal('location',{search});vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('matchMedia',()=>({matches:false}));vi.stubGlobal('document',doc);
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf.set(++seq,f);return seq;});vi.stubGlobal('cancelAnimationFrame',(id:number)=>raf.delete(id));
  vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});vi.stubGlobal('IntersectionObserver',class{observe(){}disconnect(){}});
  const host=new El();
  // Every drawn event, with what the renderer had been asked to draw when the event was heard.
  const heard:{published:number|null;frozen:boolean;drawnWith:number;draws:number}[]=[];
  host.addEventListener('priorbeat:drawn',e=>{
    const {frame}=(e as CustomEvent<{frame:{timeMs:number|null;frozen:boolean}}>).detail,last=state.draws.at(-1)!;
    heard.push({published:frame.timeMs,frozen:frame.frozen,drawnWith:(last.frame+last.within)*1000/fps,draws:state.draws.length});
  });
  mountVisitor(host as unknown as HTMLElement,heart as never);host.dataset.heartReady='true';
  /** One animation callback, `ms` after the one before (a sixtieth of a second unless said). */
  const tick=(ms=1000/60)=>{now+=ms;const [id,f]=[...raf][0];raf.delete(id);f(now);};
  const control=(detail:Record<string,unknown>)=>host.dispatchEvent(new CustomEvent('priorbeat:controls',{bubbles:true,detail}));
  const pointer=(type:string,clientX:number)=>doc.canvas[('on'+type) as 'onpointerdown']?.({type,pointerId:1,clientX,clientY:300,timeStamp:now} as never);
  return {doc,host,tick,control,pointer,heard};
}
afterEach(()=>{vi.unstubAllGlobals();state.draws.length=0;});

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
