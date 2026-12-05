import {afterEach,describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,Vector3} from 'three';
import {mountVisitor} from './visitor-runtime';
import {forget,pump} from './between-callbacks.double';
import type {DrawnDetail,ReadoutV1} from './scene-readout';
import {followDrawn} from './drawn-time';

/** A move of the scrubber while the wave plays stops it AT THE PLACE PRESSED (lead, 9:19 PM MT, 4 December 2026).
 * The visitor's runtime with a renderer that only remembers what it was asked to draw (whole frame, and the part of a frame past it), and
 * a heart whose width follows continuous time. What is "drawn" is then read from the readout of that frame: its time and its outline. */
const state=vi.hoisted(()=>({draws:[] as [number,number][]}));
vi.mock('./SceneCore',async()=>{
  const {PerspectiveCamera}=await import('three');
  return {SceneCore:class{
    camera=new PerspectiveCamera(30,2,10,3000);azimuth=0;lastFrame=Number.NaN;lastWithin=0;scene={};fixture:unknown;coverage:unknown;
    constructor(_canvas:unknown,factory:(t:unknown,scene:unknown,cfg:unknown,options:{heavy:boolean})=>unknown){this.fixture=factory({},{},{},{heavy:false});}
    setTier(){} setBeat(){} dispose(){}
    size(w:number,h:number){this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
    info(){return {fixture:{id:'CPU'},frame:this.lastFrame,samples:1,visitorTier:'balanced'};}
    draw(frame:number,within=0){
      if(!Number.isInteger(frame))throw RangeError('whole frames only');
      this.camera.position.set(400*Math.sin(this.azimuth),0,400*Math.cos(this.azimuth));this.camera.lookAt(0,0,0);this.camera.updateMatrixWorld(true);
      this.lastFrame=frame;this.lastWithin=within;state.draws.push([frame,within]);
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
function heart(){
  const organ=new Group(),tissue=new Mesh(new BoxGeometry(60,100,40,2,2,2),new MeshBasicMaterial());
  tissue.userData.restSpace='heart-local millimetres';tissue.userData.layer='muscle';organ.add(tissue);organ.updateMatrixWorld(true);
  // One beat is 25 frames at 30 a second. The width follows time itself, not the whole frame.
  const pointAtTime=(p:Vector3,seconds:number,out:Vector3)=>out.set(p.x*(1+.3*Math.sin(Math.PI*((seconds*30)%25)/25)),p.y,p.z);
  return {organ,pointAtTime,describe:()=>({restBpm:72}),dispose(){}};
}
function setup(search='',reduced=false){
  const raf=new Map<number,FrameRequestCallback>();let seq=0,canvas!:El,now=100000;
  vi.stubGlobal('location',{search});vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('matchMedia',()=>({matches:reduced}));
  vi.stubGlobal('document',{hidden:false,createElement:()=>canvas=new El(),documentElement:{hasAttribute:()=>false}});
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf.set(++seq,f);return seq;});vi.stubGlobal('cancelAnimationFrame',(id:number)=>raf.delete(id));
  let seen:(entries:{isIntersecting:boolean}[])=>void=()=>{};
  vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});
  vi.stubGlobal('IntersectionObserver',class{constructor(f:typeof seen){seen=f;}observe(){}disconnect(){}});
  const host=new El(),events:DrawnDetail[]=[];
  host.addEventListener('priorbeat:drawn',e=>events.push((e as CustomEvent<DrawnDetail>).detail));
  const dispose=mountVisitor(host as unknown as HTMLElement,heart as never);
  const read=()=>(host as unknown as {priorbeatReadout():ReadoutV1}).priorbeatReadout();
  /** One animation callback: a sixtieth of a second later, as on a 60 Hz screen, unless another wait is given in ms. */
  const tick=(after=1000/60)=>{now+=after;const [id,f]=[...raf][0];raf.delete(id);f(now);pump();};
  const send=(detail:unknown)=>host.dispatchEvent(new CustomEvent('priorbeat:controls',{bubbles:true,detail}));
  /** The scene time of the frame drawn last, in ms. */
  const timeMs=()=>events.at(-1)!.frame.timeMs!;
  return {host,canvas:()=>canvas,events,read,tick,ticks:(n:number)=>{for(let i=0;i<n;i++)tick();},send,timeMs,dispose,draws:()=>state.draws.length,
    /** The heart comes on to or goes off the screen. */
    screen:(on:boolean)=>seen([{isIntersecting:on}])};
}
afterEach(()=>{vi.unstubAllGlobals();forget();state.draws.length=0;});

/** A stand-in for the wave strip: a scrubber whose value the page writes from the heart's drawn time, inside the drawn event, as
 * src/app/Wave.tsx does (the read is the real one, drawn-time.ts); and its change handler written two ways. */
function strip(a:ReturnType<typeof setup>){
  const scrubber={value:0},sent:unknown[]=[];let speed=.25;
  const stop=followDrawn(a.host,ms=>{scrubber.value=Math.round(ms);});
  const control=(detail:unknown)=>{sent.push(detail);a.send(detail);};
  return {scrubber,sent,stop,
    /** The hand moves the scrubber: the browser has already written the new value when the handler runs. */
    move(to:number,handler:()=>void){scrubber.value=to;sent.length=0;handler();},
    /** The place is taken from the control before anything is sent, and one message carries the stop and the place. */
    readFirst(){const value=scrubber.value;control({transport:'pause',positionMs:value,speed});},
    /** The fault of 78d4054: the stop is sent with the old time, and the control is read after it. */
    sendFirst(old:number){control({transport:'pause',positionMs:old,speed});const value=scrubber.value;control({positionMs:value});}};
}

describe('a move of the scrubber while the wave plays',()=>{
  it('stops the wave at the place pressed: one message, one picture, and it is still there a second and a half later',()=>{
    for(const to of [833,0,7,258]){
      const a=setup(),s=strip(a);a.send({transport:'play',positionMs:212,speed:.25});a.ticks(40);
      expect(a.read().frame.frozen).toBe(false);const before=a.draws(),was=s.scrubber.value;expect(was).not.toBe(to);
      s.move(to,s.readFirst);
      expect(s.sent).toEqual([{transport:'pause',positionMs:to,speed:.25}]);
      expect(a.draws()).toBe(before+1);expect(a.timeMs()).toBeCloseTo(to,9);expect(s.scrubber.value).toBe(to);
      a.ticks(90);expect(a.draws()).toBe(before+1);expect(a.timeMs()).toBeCloseTo(to,9);expect(s.scrubber.value).toBe(to);
      // Play goes on from the place pressed.
      a.send({transport:'play',positionMs:to,speed:.25});a.ticks(13);expect(a.timeMs()).toBeCloseTo(to+12*(1000/60)*.25,6);
      s.stop();a.dispose();
    }
  });
  it('the scene answers a message that carries a place with a picture inside the message: a control read after sending has lost the hand\'s value',()=>{
    // Why the order matters. The page writes the drawn time to its scrubber inside the drawn event, and the stop sent first carries
    // the old time: so the scrubber is back at the old place before it is read, and the second message carries the old place.
    const a=setup(),s=strip(a);a.send({transport:'play',positionMs:212,speed:.25});a.ticks(40);
    const was=s.scrubber.value;s.move(833,()=>s.sendFirst(was));
    expect(s.sent).toEqual([{transport:'pause',positionMs:was,speed:.25},{positionMs:was}]);expect(a.timeMs()).toBeCloseTo(was,9);
    s.stop();a.dispose();
  });
  it('the two messages in either order end at the place the last one names, stopped',()=>{
    const a=setup();a.send({transport:'play',positionMs:212,speed:.25});a.ticks(40);
    a.send({transport:'pause',positionMs:329,speed:.25});a.send({positionMs:7});
    expect(a.timeMs()).toBeCloseTo(7,9);a.ticks(90);expect(a.timeMs()).toBeCloseTo(7,9);
    const b=setup();b.send({transport:'play',positionMs:212,speed:.25});b.ticks(40);
    b.send({positionMs:7});b.send({transport:'pause',positionMs:329,speed:.25});
    expect(b.timeMs()).toBeCloseTo(329,9);b.ticks(90);expect(b.timeMs()).toBeCloseTo(329,9);
    // A stop that names no place holds the time the clock had reached, not a place sent before it.
    const c=setup();c.send({transport:'play',positionMs:212,speed:1});c.ticks(31);const reached=c.timeMs();
    c.send({transport:'pause'});c.ticks(90);expect(c.timeMs()).toBeCloseTo(reached,6);
    a.dispose();b.dispose();c.dispose();
  });
});
