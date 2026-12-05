import {afterEach,describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,Vector3} from 'three';
import {mountVisitor} from './visitor-runtime';
import {forget,pump} from './between-callbacks.double';
import type {DrawnDetail,ReadoutV2} from './scene-readout';
import {BEAT_LENGTH_MS} from './beat-length';

/** The visitor's runtime with a renderer that only remembers what it was asked to draw (whole frame, and the part of a frame past it), and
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
  const read=()=>(host as unknown as {priorbeatReadout():ReadoutV2}).priorbeatReadout();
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

describe('the time controls on the visitor\'s heart',()=>{
  it('leaves the heart beating at its own rate from load, sixty pictures a second and each at its own time, until the visitor first touches a time control',()=>{
    // kit/02-SUBJECT.md line 90: "aim for `perf.targetFps`" (60). On a 60 Hz screen every animation callback draws a picture.
    const a=setup(),atMount=state.draws.length;a.ticks(60);
    expect(state.draws.length-atMount).toBe(60);
    expect(state.draws.every(([frame,within])=>Number.isInteger(frame)&&within>=0&&within<1)).toBe(true);
    // A sixtieth of a second is half a film frame: every second picture stands between two whole frames, at its own time.
    const times=a.events.slice(-59).map(e=>e.frame.timeMs!);
    for(let i=1;i<times.length;i++)expect(times[i]-times[i-1]).toBeCloseTo(1000/60,6);
    expect(state.draws.slice(-59).filter(([,within])=>Math.abs(within-.5)<1e-6).length).toBeGreaterThanOrEqual(29);
    expect(new Set(a.events.slice(-59).map(e=>e.frame.index)).size).toBe(30);
    // About a second of scene time in a second of real time: full speed. (The first callback only sets the clock's mark.)
    expect(state.draws.at(-1)![0]).toBeGreaterThanOrEqual(27);expect(state.draws.at(-1)![0]).toBeLessThanOrEqual(30);
    expect(a.read().frame.frozen).toBe(false);
    a.dispose();
  });
  it('never draws more than sixty pictures a second: every second callback of a 120 Hz screen, every callback of a 30 Hz one',()=>{
    const a=setup();a.ticks(2);let draws=a.draws();
    for(let i=0;i<120;i++)a.tick(1000/120);
    expect(a.draws()-draws).toBe(60);draws=a.draws();
    const at=a.timeMs();for(let i=0;i<30;i++)a.tick(1000/30);
    expect(a.draws()-draws).toBe(30);expect(a.timeMs()-at).toBeCloseTo(1000,6);
    a.dispose();
  });
  it('pause holds the heart still at the control\'s time, and play runs it again from there',()=>{
    const a=setup();a.ticks(20);
    a.send({transport:'pause',positionMs:212,speed:1});
    expect(a.timeMs()).toBeCloseTo(212,9);const held=a.draws(),outline=a.read().heart.outline;
    a.ticks(120);
    expect(a.draws()).toBe(held);expect(a.timeMs()).toBeCloseTo(212,9);expect(a.read().heart.outline).toEqual(outline);
    a.send({transport:'play',positionMs:212,speed:1});a.ticks(31);
    // 31 callbacks: the first sets the clock's mark, the next 30 are half a second at full speed.
    expect(a.draws()).toBeGreaterThan(held+10);expect(a.timeMs()).toBeCloseTo(212+500,6);
    a.dispose();
  });
  it('a scrub draws the heart at that time in the beat, at once, and holds it there while paused',()=>{
    const a=setup();a.send({transport:'pause',positionMs:0,speed:.25});
    const seen:number[][]=[];
    for(const positionMs of [0,100,400,404,833]){
      const before=a.draws();a.send({positionMs});
      expect(a.draws()).toBe(before+1);expect(a.timeMs()).toBeCloseTo(positionMs,9);
      const r=a.read();expect(r.frame.timeMs).toBeCloseTo(positionMs,9);expect(r.frame.index).toBe(Math.floor(positionMs*30/1000));
      seen.push(r.heart.outline!);
    }
    // Different times in the beat are different shapes, 4 ms apart too (400 and 404 are inside one film frame).
    expect(new Set(seen.map(o=>JSON.stringify(o))).size).toBe(5);expect(seen[3]).not.toEqual(seen[2]);
    a.ticks(60);expect(a.timeMs()).toBeCloseTo(833,9);
    // Past the ends is the ends.
    a.send({positionMs:-40});expect(a.timeMs()).toBe(0);a.send({positionMs:9000});expect(a.timeMs()).toBeCloseTo(BEAT_LENGTH_MS,9);
    a.dispose();
  });
  it('speed slows the beat: a quarter and a half of real time',()=>{
    for(const speed of [.25,.5,1]){
      const a=setup();a.send({transport:'pause',positionMs:0,speed});a.send({transport:'play',positionMs:0,speed});
      a.ticks(61);expect(a.timeMs(),String(speed)).toBeCloseTo(1000*speed,6);
      a.dispose();state.draws.length=0;
    }
    const a=setup();a.send({positionMs:0});a.send({speed:.5});a.ticks(31);const half=a.timeMs();a.send({speed:.25});a.ticks(31);
    // A new speed counts from the last callback before it, as the page's beat line applies it: 31 callbacks at a quarter speed.
    expect(half).toBeCloseTo(250,6);expect(a.timeMs()-half).toBeCloseTo(31*1000/60*.25,6);
    a.dispose();
  });
  it('after three seconds off screen the next picture is where the beat has got to: 212 ms at a quarter speed is 129 ms of the next beat',()=>{
    const a=setup();a.send({transport:'play',positionMs:212,speed:.25});a.tick();
    expect(a.timeMs()).toBeCloseTo(212,9);
    a.screen(false);const draws=a.draws();a.ticks(179);
    // Nothing is drawn while the heart is off screen.
    expect(a.draws()).toBe(draws);
    a.screen(true);a.tick();
    // Three seconds after the clock started: 212 + 750 = 962 ms, which is 128.67 ms into the next beat, 129 in whole ms.
    expect(a.draws()).toBe(draws+1);expect(a.timeMs()).toBeCloseTo(962,6);
    expect(a.timeMs()%BEAT_LENGTH_MS).toBeCloseTo(962-BEAT_LENGTH_MS,6);expect(Math.round(a.timeMs()%BEAT_LENGTH_MS)).toBe(129);
    a.dispose();
  });
  it('one callback three seconds late (a hidden tab, a long frame) lands in the same place: no step is cut short',()=>{
    const a=setup();a.send({transport:'play',positionMs:212,speed:.25});a.tick();
    a.tick(3000);
    expect(a.timeMs()).toBeCloseTo(962,6);
    // And at full speed, where the old limit of a fifth of a second a step would have lost 2.8 of the 3 seconds.
    const b=setup();b.send({transport:'play',positionMs:0,speed:1});b.tick();b.tick(3000);
    expect(b.timeMs()).toBeCloseTo(3000,6);
    a.dispose();b.dispose();
  });
  it('before any control the heart\'s own clock is unchanged: a step of three seconds still counts as a fifth of one',()=>{
    const a=setup();a.ticks(3);const before=state.draws.at(-1)![0];a.tick(3000);
    expect(state.draws.at(-1)![0]-before).toBe(6);
    a.dispose();
  });
  it('at a quarter speed the shape changes on every drawn frame, not in 25 steps a beat',()=>{
    const a=setup();a.send({transport:'play',positionMs:0,speed:.25});a.ticks(1);
    const times:number[]=[],outlines:string[]=[],wholeFrames:number[]=[];let draws=a.draws();
    for(let i=0;i<120;i++){a.tick();if(a.draws()>draws){draws=a.draws();const r=a.read();times.push(r.frame.timeMs!);outlines.push(JSON.stringify(r.heart.outline));wholeFrames.push(r.frame.index!);}}
    // The scene draws at most 60 pictures a second (every callback of a 60 Hz screen), so drawn frames are a sixtieth apart:
    // 4.17 ms of the beat at a quarter speed, an eighth of a film frame.
    expect(times.length).toBe(120);
    for(let i=1;i<times.length;i++){expect(times[i]-times[i-1]).toBeCloseTo(1000/60*.25,6);expect(outlines[i]).not.toBe(outlines[i-1]);}
    // On whole frames these 120 pictures (half a second of the beat) would have been 15 or 16 shapes; they are 120.
    expect(new Set(wholeFrames).size).toBeLessThanOrEqual(16);expect(new Set(outlines).size).toBe(120);
    a.dispose();
  });
  it('two draws one sixtieth of a second apart at a quarter speed differ',()=>{
    // A sixtieth of a second at a quarter speed is 4.17 ms of the beat. The two draws here are made by two scrubs that far apart; a
    // scrub draws at once and uses the same continuous time as the scene's own cadence in the test above.
    const a=setup();a.send({transport:'pause',positionMs:300,speed:.25});
    const first=a.read();
    a.send({positionMs:300+1000/60*.25});
    const second=a.read();
    expect(second.frame.timeMs!-first.frame.timeMs!).toBeCloseTo(1000/60*.25,9);
    expect(second.frame.index).toBe(first.frame.index);
    expect(second.heart.outline).not.toEqual(first.heart.outline);expect(second.frame.beatPhase).not.toBe(first.frame.beatPhase);
    a.dispose();
  });
  it('under ?studyFrame=N the held frame wins: with no layer switch sent, the controls change nothing',()=>{
    const a=setup('?studyFrame=19');
    const before=JSON.stringify(a.read()),draws=a.draws(),data=JSON.stringify(a.host.dataset);
    // The last three are not layer switches: a layer the kit does not name, a switch with no on or off, and one already as asked.
    for(const detail of [{transport:'pause',positionMs:212,speed:.25},{positionMs:400},{speed:.5},{transport:'play',positionMs:0,speed:1},
      {layer:'muscle',enabled:false},{layer:'Scar'},{layer:'Scar',enabled:true},null,'Scar'])a.send(detail);
    expect(a.draws()).toBe(draws);expect(JSON.stringify(a.read())).toBe(before);expect(JSON.stringify(a.host.dataset)).toBe(data);
    a.ticks(90);
    expect(a.draws()).toBe(draws);expect(state.draws.every(([frame,within])=>frame===19&&within===0)).toBe(true);
    expect(a.read().frame).toMatchObject({index:19,frozen:true,timeMs:19*1000/30});expect(a.host.dataset.layersOff).toBeUndefined();
    a.dispose();
  });
  it('under ?studyFrame=N a layer switch is taken, and nothing else of the event that carries it',()=>{
    // The lead's ruling of 12:48 AM MT, 5 December 2026. The clock, the frame and the picture stay the held frame's.
    const a=setup('?studyFrame=19'),before=JSON.stringify(a.read()),draws=a.draws(),data={...a.host.dataset};
    a.send({layer:'Scar',enabled:false});
    expect(a.host.dataset).toEqual({...data,layersOff:'Scar'});
    // A switch that comes with a transport, a position and a speed: the switch is taken, the rest is dropped.
    a.send({layer:'Channels',enabled:false,transport:'pause',positionMs:212,speed:.25});
    expect(a.host.dataset).toEqual({...data,layersOff:'Scar Channels'});
    a.send({positionMs:400});a.send({speed:.5});a.send({transport:'play',positionMs:0,speed:1});
    a.ticks(90);
    expect(state.draws.every(([frame,within])=>frame===19&&within===0)).toBe(true);
    expect(a.read().frame).toMatchObject({index:19,frozen:true,timeMs:19*1000/30});expect(JSON.stringify(a.read())).toBe(before);
    // Nothing is drawn for a switch today: no layer changes the drawing yet.
    expect(a.draws()).toBe(draws);
    a.send({layer:'Scar',enabled:true});expect(a.host.dataset.layersOff).toBe('Channels');
    a.send({layer:'Channels',enabled:true});expect(a.host.dataset).toEqual({...data,layersOff:''});
    a.dispose();
  });
  it('still pauses, scrubs and slows under reduced motion: they are the visitor\'s own hand',()=>{
    const a=setup('',true);a.ticks(10);
    a.send({transport:'pause',positionMs:500,speed:.5});const held=a.draws();a.ticks(60);
    expect(a.draws()).toBe(held);expect(a.timeMs()).toBeCloseTo(500,9);
    a.send({positionMs:120});expect(a.timeMs()).toBeCloseTo(120,9);
    a.send({transport:'play',positionMs:120,speed:.5});a.ticks(61);expect(a.timeMs()).toBeCloseTo(120+500,6);
    a.dispose();
  });
  it('a layer switch is written on the heart\'s element and changes nothing that is drawn',()=>{
    // Plain words: the heart in this build has no wave, scar or channel to draw and no switch for its fat or vessels. Switching a layer
    // off is recorded on the element as data-layers-off and no picture changes. That is a known fault, stated here, not a pass.
    const a=setup();a.send({transport:'pause',positionMs:300,speed:1});
    const draws=a.draws(),picture=JSON.stringify(a.read());
    a.send({layer:'Fat',enabled:false});a.send({layer:'Wave',enabled:false});
    expect(a.host.dataset.layersOff).toBe('Wave Fat');
    expect(a.draws()).toBe(draws);expect(JSON.stringify(a.read())).toBe(picture);
    a.send({layer:'Fat',enabled:true});a.send({layer:'Wave',enabled:true});expect(a.host.dataset.layersOff).toBe('');
    a.send({layer:'muscle',enabled:false});expect(a.host.dataset.layersOff).toBe('');
    // A layer switch alone does not make the heart follow the time controls: it goes on beating on its own clock, where a step of
    // three seconds counts as a fifth of one (a followed clock would move the whole three seconds).
    const b=setup();b.send({layer:'Vessels',enabled:false});b.ticks(30);
    expect(b.host.dataset.layersOff).toBe('Vessels');const at=b.timeMs();b.tick(3000);expect(b.timeMs()-at).toBeCloseTo(200,6);
    a.dispose();b.dispose();
  });
  it('stops listening when the scene is taken down',()=>{
    const a=setup();a.dispose();const draws=a.draws();
    a.send({positionMs:400});a.send({layer:'Fat',enabled:false});
    expect(a.draws()).toBe(draws);expect(a.host.dataset.layersOff).toBeUndefined();
  });
});
