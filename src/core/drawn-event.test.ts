import {afterEach,describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,PerspectiveCamera,Vector3} from 'three';
import {mountVisitor} from './visitor-runtime';
import {forget,pump} from './between-callbacks.double';
import type {DrawnDetail,ReadoutV2} from './scene-readout';

/** The scene's renderer is replaced by a camera that turns and a draw that only remembers its frame: what the
 * event says is then checked against the readout of the same frame, with no GPU. */
const state=vi.hoisted(()=>({draws:[] as number[],made:[] as unknown[][],covered:[] as unknown[],preview:null as null|(()=>Promise<unknown>)}));
vi.mock('./SceneCore',async()=>{
  const {PerspectiveCamera}=await import('three');
  return {SceneCore:class{
    camera=new PerspectiveCamera(30,2,10,3000);azimuth=0;lastFrame=Number.NaN;scene={};fixture:unknown;coverage:unknown;
    constructor(_canvas:unknown,factory:(t:unknown,scene:unknown,cfg:unknown,options:{heavy:boolean})=>unknown,...rest:unknown[]){this.fixture=factory({},{},{},{heavy:false});state.made.push(rest);this.coverage=rest[1];}
    setTier(){} setBeat(){} dispose(){}
    size(w:number,h:number){this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
    info(){return {fixture:{id:'CPU'},frame:this.lastFrame,samples:1,visitorTier:'balanced'};}
    setView(){return {center:[0,0,0]};}
    draw(frame:number){
      this.camera.position.set(400*Math.sin(this.azimuth),0,400*Math.cos(this.azimuth));this.camera.lookAt(0,0,0);this.camera.updateMatrixWorld(true);
      this.lastFrame=frame;state.draws.push(frame);state.covered.push(this.coverage);
    }
  }};
});
vi.mock('./caseAtlasPreview',()=>({installCaseAtlasSource:(source:()=>Promise<unknown>)=>{state.preview=source;return ()=>{};}}));
// The envelope's tasks between animation callbacks are held in a queue and run by hand, after each callback (between-callbacks.double.ts).
vi.mock('./between-callbacks',async()=>(await import('./between-callbacks.double')).double);

class El extends EventTarget{
  children:El[]=[];style:Record<string,string>={};dataset:Record<string,string>={screen:'FI-4',section:''};tabIndex=-1;width=1600;height=800;
  onkeydown:((e:{key:string;preventDefault():void})=>void)|null=null;
  setAttribute(){} prepend(e:El){this.children.unshift(e);} remove(){} setPointerCapture(){} toBlob(done:(blob:unknown)=>void){done({});}
  getBoundingClientRect(){return {left:100,top:50,width:800,height:400};}
}
function heart(){
  const organ=new Group(),tissue=new Mesh(new BoxGeometry(60,100,40,6,6,6),new MeshBasicMaterial());
  tissue.userData.restSpace='heart-local millimetres';tissue.userData.layer='muscle';organ.add(tissue);organ.updateMatrixWorld(true);
  // Wider in the middle of the beat (25 frames at 30 a second), at rest at frame 0.
  const pointAtTime=(p:Vector3,seconds:number,out:Vector3)=>out.set(p.x*(1+.3*Math.sin(Math.PI*(Math.round(seconds*30)%25)/25)),p.y,p.z);
  return {organ,pointAtTime,describe:()=>({restBpm:72}),dispose(){}};
}
function setup(search=''){
  const raf=new Map<number,FrameRequestCallback>(),resize=new Set<()=>void>();let seq=0,canvas!:El;
  vi.stubGlobal('location',{search});vi.stubGlobal('devicePixelRatio',2);
  // The page's clock is held by the test: it reads what the last animation callback was given, and no time passes inside a callback.
  // The envelope's first slice has a budget in milliseconds (visitor-runtime.ts, ENVELOPE_FIRST_CALLBACK_MS); on the machine's own clock
  // a busy machine could spend it before this small heart was done, and the frame after it still said null.
  let clock=0;vi.stubGlobal('performance',{now:()=>clock});
  vi.stubGlobal('document',{hidden:false,createElement:()=>canvas=new El()});
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf.set(++seq,f);return seq;});vi.stubGlobal('cancelAnimationFrame',(id:number)=>raf.delete(id));
  vi.stubGlobal('ResizeObserver',class{constructor(private f:()=>void){}observe(){resize.add(this.f);}disconnect(){resize.delete(this.f);}});
  vi.stubGlobal('IntersectionObserver',class{observe(){}disconnect(){}});
  const host=new El(),events:DrawnDetail[]=[],matches:boolean[]=[];
  const read=()=>(host as unknown as {priorbeatReadout?():ReadoutV2}).priorbeatReadout?.();
  /** What the event must say, taken from the readout of the same frame. */
  const fromReadout=(r:ReadoutV2,pictureMs:number|null):Omit<DrawnDetail,'atHome'>=>({version:1,frame:{index:r.frame.index,frozen:r.frame.frozen,timeMs:r.frame.timeMs},pictureMs,envelope:r.heart.envelope,
    anchors:r.anchors.map(({id,screen,depth,facing,rest,travel,visibleThroughBeat,placesThroughBeat})=>({id,screen,depth,facing,rest,travel,visibleThroughBeat,placesThroughBeat}))});
  let bubbled=0;const ready:(string|undefined)[]=[],homes:unknown[]=[];
  host.addEventListener('priorbeat:drawn',event=>{
    const e=event as CustomEvent<DrawnDetail>;events.push(e.detail);if(e.bubbles&&!e.cancelable)bubbled++;
    ready.push(host.dataset.heartReady);
    // Read inside the listener: the readout of the very frame the event reports.
    // `atHome` is the event's alone: the readout has no such key (the event's version rule, scene-readout.ts).
    const {atHome,...shared}=e.detail;homes.push(atHome);
    const now=read();if(now)matches.push(JSON.stringify(shared)===JSON.stringify(fromReadout(now,e.detail.pictureMs)));
  });
  const dispose=mountVisitor(host as unknown as HTMLElement,heart as never);
  const tick=(now:number)=>{clock=now;const [id,f]=[...raf][0];raf.delete(id);f(now);pump();};
  return {host,canvas:()=>canvas,events,matches,homes,read,fromReadout,tick,resize,dispose,bubbled:()=>bubbled,ready};
}
afterEach(()=>{vi.unstubAllGlobals();forget();state.draws.length=0;state.made.length=0;state.covered.length=0;state.preview=null;});

describe('the drawn-frame event',()=>{
  it('fires once on the heart\'s element after each drawn frame, bubbling and not cancelable',()=>{
    const a=setup('?studyFrame=19');
    expect(state.draws).toEqual([19]);expect(a.events).toHaveLength(1);expect(a.bubbled()).toBe(1);
    // The listener had the first frame's payload before the scene marked itself ready.
    expect(a.ready).toEqual([undefined]);expect(a.host.dataset.heartReady).toBe('true');
    a.resize.forEach(f=>f());expect(state.draws).toEqual([19,19]);expect(a.events).toHaveLength(2);
    a.dispose();
  });
  it('carries the envelope with the first frame of a held study frame, and the scene\'s own time',()=>{
    const a=setup('?studyFrame=19'),[first]=a.events;
    expect(first.version).toBe(1);expect(first.frame).toEqual({index:19,frozen:true,timeMs:19*1000/30});expect(first.anchors).toEqual([]);
    expect(first.envelope).not.toBeNull();
    // The envelope holds the outline of the drawn frame and is wider than it: frame 19 is not the widest of the beat.
    const r=a.read()!,[l,t,right,b]=first.envelope!,o=r.heart.outline!;
    expect(l).toBeLessThan(o[0]);expect(right).toBeGreaterThan(o[2]);expect(t).toBeLessThanOrEqual(o[1]);expect(b).toBeGreaterThanOrEqual(o[3]);
    expect(Object.keys(first)).toEqual(['version','frame','pictureMs','envelope','anchors','atHome']);
    a.dispose();
  });
  it('has a payload equal to the readout for the same frame',()=>{
    const a=setup('?studyFrame=19');
    // The first frame is drawn before the readout is installed; nothing is drawn between it and this read.
    // The picture's own time is the event's alone: it is not in the readout. On a study frame it is the held frame's time.
    expect(a.events[0]).toEqual({...a.fromReadout(a.read()!,a.events[0].pictureMs),atHome:true});expect(a.events[0].pictureMs).toBe(a.events[0].frame.timeMs);
    a.resize.forEach(f=>f());a.canvas().onkeydown!({key:'ArrowRight',preventDefault(){}});a.resize.forEach(f=>f());
    expect(a.matches).toEqual([true,true,true]);
    // The arrow key turned the heart: the picture it drew, and the one after, are not home.
    expect(a.homes).toEqual([true,true,false,false]);
    const moving=setup();for(let i=1;i<=80;i++)moving.tick(i*40);
    expect(moving.matches.length).toBeGreaterThan(60);expect(moving.matches.every(Boolean)).toBe(true);
    a.dispose();moving.dispose();
  });
  it('says the same, byte for byte, when the same held frame is drawn again',()=>{
    const a=setup('?studyFrame=7');
    for(let i=0;i<5;i++)a.resize.forEach(f=>f());
    expect(a.events).toHaveLength(6);
    for(const event of a.events)expect(JSON.stringify(event)).toBe(JSON.stringify(a.events[0]));
    expect(a.events[0].envelope).not.toBeNull();
    a.dispose();
  });
  it('has the new view\'s envelope at once when a held frame is turned',()=>{
    const a=setup('?studyFrame=7');
    a.canvas().onkeydown!({key:'ArrowRight',preventDefault(){}});a.canvas().onkeydown!({key:'ArrowRight',preventDefault(){}});
    const [before,,after]=a.events;
    expect(after.envelope).not.toBeNull();expect(after.envelope).not.toEqual(before.envelope);
    a.canvas().onkeydown!({key:'Home',preventDefault(){}});
    expect(a.events[3].envelope).toEqual(before.envelope);
    a.dispose();
  });
  it('still fires while the envelope is not ready on a moving page, with the envelope null, and has it within the first callbacks',()=>{
    const a=setup();
    // Nothing is worked before a moving page's first event: it says so with null.
    expect(a.events).toHaveLength(1);expect(a.events[0]).toEqual({version:1,frame:{index:0,frozen:false,timeMs:0},pictureMs:expect.any(Number),envelope:null,anchors:[],atHome:true});
    // The work starts in the first animation callback, after that callback's draw; this small heart is done in one. The frame drawn in
    // that callback was reported before the work, so it still says null; the next drawn frame carries the box.
    a.tick(40);expect(a.events).toHaveLength(2);expect(a.events[1].envelope).toBeNull();
    a.tick(80);expect(a.events).toHaveLength(3);expect(a.events[2].envelope).not.toBeNull();
    for(let i=3;i<=40;i++)a.tick(i*40);
    const last=a.events.at(-1)!;
    expect(last.envelope).not.toBeNull();expect(last.frame.frozen).toBe(false);expect(last.frame.timeMs).toBe(last.frame.index!*1000/30);
    // It does not move with the beat: every later frame of this view carries the same box.
    const ready=a.events.filter(e=>e.envelope!==null);
    expect(ready.length).toBeGreaterThan(3);for(const e of ready)expect(e.envelope).toEqual(ready[0].envelope);
    // A turn, once the heart's shape has been worked through: the turned frame carries its own view's box at once.
    a.canvas().onkeydown!({key:'ArrowRight',preventDefault(){}});
    const turned=a.events.at(-1)!.envelope;expect(turned).not.toBeNull();expect(turned).not.toEqual(ready[0].envelope);
    for(let i=41;i<=50;i++)a.tick(i*40);
    expect(a.events.at(-1)!.envelope).toEqual(turned);
    a.canvas().onkeydown!({key:'Home',preventDefault(){}});expect(a.events.at(-1)!.envelope).toEqual(ready[0].envelope);
    a.dispose();
  });
  it('is left out, and the scene still mounts and draws, where there is no event to make',()=>{
    vi.stubGlobal('CustomEvent',undefined);
    const a=setup('?studyFrame=3');
    expect(state.draws).toEqual([3]);expect(a.events).toEqual([]);expect(a.read()!.heart.envelope).not.toBeNull();
    a.dispose();
  });
});

describe('the heart over the page',()=>{
  it('is mounted with coverage alpha and no blend mode on its canvas',()=>{
    const a=setup('?studyFrame=3');
    // The scene's third argument is still "not heavy"; the fourth switches coverage on for the product's heart only.
    expect(state.made).toEqual([[false,true]]);expect(state.covered).toEqual([true]);
    expect(a.canvas().style.cssText).not.toMatch(/blend/);
    a.dispose();
  });
  it('gives the gallery its opaque picture: coverage is off for that one draw, and on again for the frame put back',async()=>{
    const a=setup('?studyFrame=3');state.draws.length=0;state.covered.length=0;
    await state.preview!();
    expect(state.draws).toEqual([0,3]);expect(state.covered).toEqual([false,true]);
    a.dispose();
  });
});
