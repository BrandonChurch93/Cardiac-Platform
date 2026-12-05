import {afterEach,describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,Vector3} from 'three';
import {mountVisitor} from './visitor-runtime';
import type {DrawnDetail,ReadoutV1} from './scene-readout';

/** How the first envelope of a page is hurried. The envelope's worker is replaced by one that only records the time it was given and is
 * done when told; the renderer by a draw that takes a set time on a clock the test owns. */
const state=vi.hoisted(()=>({clock:0,drawMs:0,workMs:0,budgets:[] as number[],finishAfter:Infinity,ready:new Set<string>(),order:[] as string[]}));
vi.mock('./SceneCore',async()=>{
  const {PerspectiveCamera}=await import('three');
  return {SceneCore:class{
    camera=new PerspectiveCamera(30,2,10,3000);azimuth=0;lastFrame=Number.NaN;lastWithin=0;scene={};fixture:unknown;
    constructor(_canvas:unknown,factory:(t:unknown,scene:unknown,cfg:unknown,options:{heavy:boolean})=>unknown){this.fixture=factory({},{},{},{heavy:false});}
    setTier(){} setBeat(){} dispose(){}
    size(w:number,h:number){this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
    info(){return {fixture:{id:'CPU'},frame:this.lastFrame,samples:1,visitorTier:'balanced'};}
    draw(frame:number,within=0){
      this.camera.position.set(400*Math.sin(this.azimuth),0,400*Math.cos(this.azimuth));this.camera.lookAt(0,0,0);this.camera.updateMatrixWorld(true);
      this.lastFrame=frame;this.lastWithin=within;state.clock+=state.drawMs;state.order.push('draw');
    }
  }};
});
vi.mock('./caseAtlasPreview',()=>({installCaseAtlasSource:()=>()=>{}}));
vi.mock('./heart-envelope',async original=>({...await original<typeof import('./heart-envelope')>(),
  heartEnvelope:()=>({
    work(input:{key:string},budgetMs:number){state.budgets.push(budgetMs);state.order.push('work');state.clock+=state.workMs;if(budgetMs===Infinity||state.budgets.length>=state.finishAfter)state.ready.add(input.key);return state.ready.has(input.key);},
    read:(key:string)=>state.ready.has(key)?{l:-.5,t:.5,r:.5,b:-.5}:null,done:(key:string)=>state.ready.has(key),shaped:()=>false,cost:()=>({cells:0,times:0,exact:0}),
  })}));

class El extends EventTarget{
  children:El[]=[];style:Record<string,string>={};dataset:Record<string,string>={screen:'FI-4',section:''};tabIndex=-1;width=1600;height=800;
  onkeydown:((e:{key:string;preventDefault():void})=>void)|null=null;
  setAttribute(){} prepend(e:El){this.children.unshift(e);} remove(){} setPointerCapture(){}
  getBoundingClientRect(){return {left:100,top:50,width:800,height:400};}
}
function heart(){
  const organ=new Group(),tissue=new Mesh(new BoxGeometry(60,100,40,1,1,1),new MeshBasicMaterial());
  tissue.userData.restSpace='heart-local millimetres';tissue.userData.layer='muscle';organ.add(tissue);organ.updateMatrixWorld(true);
  return {organ,pointAtTime:(p:Vector3,_seconds:number,out:Vector3)=>out.copy(p),describe:()=>({restBpm:72}),dispose(){}};
}
function setup(search=''){
  const raf=new Map<number,FrameRequestCallback>();let seq=0,canvas!:El,now=100000;
  vi.stubGlobal('location',{search});vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('performance',{now:()=>state.clock});
  vi.stubGlobal('document',{hidden:false,createElement:()=>canvas=new El()});
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf.set(++seq,f);return seq;});vi.stubGlobal('cancelAnimationFrame',(id:number)=>raf.delete(id));
  let seen:(entries:{isIntersecting:boolean}[])=>void=()=>{};
  vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});
  vi.stubGlobal('IntersectionObserver',class{constructor(f:typeof seen){seen=f;}observe(){}disconnect(){}});
  const host=new El(),events:DrawnDetail[]=[];
  host.addEventListener('priorbeat:drawn',e=>{events.push((e as CustomEvent<DrawnDetail>).detail);state.order.push('event');});
  const dispose=mountVisitor(host as unknown as HTMLElement,heart as never);
  const read=()=>(host as unknown as {priorbeatReadout():ReadoutV1}).priorbeatReadout();
  /** One animation callback of a 120 Hz screen, or one `ms` after the last. The scene draws sixty pictures a second, so in every
   * second one of a 120 Hz screen. Returns the envelope budgets given in it. */
  const tick=(ms=1000/120)=>{now+=ms;state.clock=now;const from=state.budgets.length,[id,f]=[...raf][0];raf.delete(id);f(now);return state.budgets.slice(from);};
  const send=(detail:unknown)=>host.dispatchEvent(new CustomEvent('priorbeat:controls',{bubbles:true,detail}));
  return {host,canvas:()=>canvas,events,read,tick,dispose,send,screen:(on:boolean)=>seen([{isIntersecting:on}])};
}
afterEach(()=>{vi.unstubAllGlobals();state.clock=0;state.drawMs=0;state.workMs=0;state.budgets.length=0;state.finishAfter=Infinity;state.ready.clear();state.order.length=0;});

describe('the first envelope of a moving page',()=>{
  it('is not worked before the first event, and is worked from the very first animation callback, with no wait',()=>{
    const a=setup();
    expect(a.events).toHaveLength(1);expect(a.events[0].envelope).toBeNull();expect(state.budgets).toEqual([]);
    expect(a.tick()).toHaveLength(1);expect(a.tick()).toHaveLength(1);expect(a.tick()).toHaveLength(1);
    a.dispose();
  });
  it('gets what is left of 12 ms after the callback\'s own draw: a slow draw gets less envelope work, not a longer frame',()=>{
    for(const [drawMs,left] of [[0,12],[2,10],[5.5,6.5],[8,4]] as const){
      state.drawMs=drawMs;const a=setup();
      // First callback draws (the clock's mark), second does not, third draws.
      expect(a.tick(),`draw ${drawMs}`).toEqual([left]);expect(a.tick()).toEqual([12]);expect(a.tick()).toEqual([left]);
      a.dispose();state.budgets.length=0;state.ready.clear();
    }
  });
  it('never gets less than the 3 ms of an ordinary slice, however slow the draw',()=>{
    for(const drawMs of [9,9.5,12,20,150]){
      state.drawMs=drawMs;const a=setup();
      expect(a.tick(),`draw ${drawMs}`).toEqual([3]);expect(a.tick()).toEqual([12]);
      a.dispose();state.budgets.length=0;state.ready.clear();
    }
  });
  it('goes back to the ordinary slices once the page has had its first envelope: 3 ms with a draw, 8 ms without',()=>{
    state.drawMs=2;state.finishAfter=5;const a=setup();
    const first=[...a.tick(),...a.tick(),...a.tick(),...a.tick(),...a.tick()];
    expect(first).toEqual([10,12,10,12,10]);
    // Done: no more work for this view, and the drawn frames carry the box.
    expect(a.tick()).toEqual([]);expect(a.tick()).toEqual([]);expect(a.events.at(-1)!.envelope).not.toBeNull();
    // A turn is a new view. Its envelope is worked in the ordinary slices.
    state.finishAfter=Infinity;a.canvas().onkeydown!({key:'ArrowRight',preventDefault(){}});
    expect(a.events.at(-1)!.envelope).toBeNull();
    const later=[a.tick(),a.tick(),a.tick(),a.tick()].flat();
    expect(later.sort()).toEqual([3,3,8,8]);
    a.dispose();
  });
  it('counts every animated callback it worked in, to be left out of any quoted frame rate, and says so in the readout',()=>{
    state.finishAfter=7;const a=setup();
    expect(a.read().quality.callbacksLeftOut).toBe(0);
    for(let i=1;i<=7;i++){a.tick();expect(a.read().quality.callbacksLeftOut).toBe(i);}
    // The envelope exists: no more work, and the count stands still.
    for(let i=0;i<40;i++)a.tick();
    expect(a.read().quality.callbacksLeftOut).toBe(7);expect(a.read().quality.fallbackStep).toBe(0);
    // A turn works a new view in slices: those callbacks are counted too, and the count only rises.
    state.finishAfter=Infinity;a.canvas().onkeydown!({key:'ArrowRight',preventDefault(){}});
    a.tick();a.tick();a.tick();expect(a.read().quality.callbacksLeftOut).toBe(10);
    a.dispose();
  });
});

describe('the envelope of a held page',()=>{
  it('is still worked whole before the first event under ?studyFrame=N, and no callback works on it or is left out',()=>{
    const a=setup('?studyFrame=7');
    // Order of the first frame: the draw, then the whole envelope (no time limit), then the event that reports the frame.
    expect(state.order).toEqual(['draw','work','event']);expect(state.budgets).toEqual([Infinity]);
    expect(a.events).toHaveLength(1);expect(a.events[0].envelope).not.toBeNull();expect(a.events[0].frame).toEqual({index:7,frozen:true,timeMs:7*1000/30});
    for(let i=0;i<60;i++)expect(a.tick()).toEqual([]);
    expect(a.read().quality.callbacksLeftOut).toBe(0);expect(a.events).toHaveLength(1);
    // A turn of a held page: whole again, before that frame's event.
    state.order.length=0;a.canvas().onkeydown!({key:'ArrowRight',preventDefault(){}});
    expect(state.order).toEqual(['draw','work','event']);expect(state.budgets).toEqual([Infinity,Infinity]);expect(a.events[1].envelope).not.toBeNull();
    a.dispose();
  });
  it('a Pause before the envelope exists: when it completes, the held frame is drawn once more, unchanged, and that one event carries it',()=>{
    state.finishAfter=4;const a=setup();a.tick();
    a.send({transport:'pause',positionMs:212,speed:.25});
    const held=a.events.length,picture=(e:DrawnDetail)=>JSON.stringify({frame:e.frame,canvas:e.canvas});
    expect(a.events.at(-1)!.envelope).toBeNull();const before=picture(a.events.at(-1)!);
    // Two callbacks of envelope work on the held clock: no draw, no event.
    a.tick();a.tick();expect(a.events).toHaveLength(held);
    // The fourth piece of work finishes it: one more draw of the same frame, one event, with the envelope.
    const draws=()=>state.order.filter(o=>o==='draw').length,drawn=draws();
    a.tick();
    expect(draws()).toBe(drawn+1);expect(a.events).toHaveLength(held+1);
    expect(a.events.at(-1)!.envelope).not.toBeNull();expect(picture(a.events.at(-1)!)).toBe(before);
    expect(a.events.at(-1)!.frame.timeMs).toBeCloseTo(212,9);
    // And only one: the held clock then draws nothing more.
    for(let i=0;i<30;i++)a.tick();
    expect(draws()).toBe(drawn+1);expect(a.events).toHaveLength(held+1);
    a.dispose();
  });
  it('that redraw waits while the heart is off screen and comes when it is seen again',()=>{
    state.finishAfter=3;const a=setup();a.tick();
    a.send({transport:'pause',positionMs:212,speed:.25});a.screen(false);
    const held=a.events.length;
    for(let i=0;i<10;i++)a.tick();
    expect(a.events).toHaveLength(held);
    a.screen(true);a.tick();
    expect(a.events).toHaveLength(held+1);expect(a.events.at(-1)!.envelope).not.toBeNull();
    a.dispose();
  });
  it('a running page gets no extra draw: its next frame carries the envelope',()=>{
    state.finishAfter=3;const a=setup();
    for(let i=0;i<8;i++)a.tick();
    // Callbacks 1, 3, 5 and 7 draw, as on any running page, and there is the first event from before them: five in all.
    expect(state.order.filter(o=>o==='draw')).toHaveLength(5);expect(a.events.at(-1)!.envelope).not.toBeNull();
    a.dispose();
  });
});

/** The slow-machine cure (lead, 6:42 PM MT, 4 December 2026). Before it, a callback envelope work ran in was kept out of the fallback's
 * window and started the window again. On a machine slow enough that the envelope is never finished, every callback is one, so the
 * window was never whole and the scene never gave anything up. */
describe('the frame-rate fallback while the envelope is being worked on',()=>{
  const ratio=(a:ReturnType<typeof setup>)=>a.read().quality.log.map(e=>[e.step,e.kind,e.from,e.to]);
  it('a slow machine steps down although envelope work runs in every callback: after two windows in a row, not one',()=>{
    state.workMs=8;const a=setup();
    // Four pictures a second. Each interval counts for 250 ms less the 8 ms of envelope work in the callback before it.
    // A window is 3000 ms: the callback that begins it and thirteen intervals. The first is whole at the fourteenth callback.
    for(let i=0;i<14;i++)a.tick(250);
    expect(ratio(a)).toEqual([]);expect(a.read().quality.callbacksLeftOut).toBe(14);
    for(let i=0;i<13;i++)a.tick(250);expect(ratio(a)).toEqual([]);
    a.tick(250);
    expect(ratio(a)).toEqual([[1,'pixel-ratio',1,.75]]);expect(a.read().canvas.pixelRatio).toBe(.75);
    // Every one of those callbacks is still counted for the judge: no frame rate may be quoted across them.
    expect(a.read().quality.callbacksLeftOut).toBe(28);
    // It goes on down while it stays slow, two more windows a step.
    for(let i=0;i<27;i++)a.tick(250);expect(ratio(a)).toHaveLength(1);
    a.tick(250);
    expect(ratio(a)).toEqual([[1,'pixel-ratio',1,.75],[2,'pixel-ratio',.75,.5]]);
    a.dispose();
  });
  it('the envelope\'s own time is not the scene\'s load: a scene that holds the rate without it gives nothing up',()=>{
    // 40 ms apart is 25 a second. With 10 ms of envelope work in every callback the scene's own share is 30 ms, 33 a second.
    state.workMs=10;const a=setup();
    for(let i=0;i<600;i++)a.tick(40);
    expect(ratio(a)).toEqual([]);expect(a.read().quality.callbacksLeftOut).toBe(600);
    a.dispose();state.budgets.length=0;state.ready.clear();
    // The same 40 ms with envelope work that takes no time: the scene itself is at 25 a second, and it steps.
    state.workMs=0;const b=setup();
    for(let i=0;i<200;i++)b.tick(40);
    expect(ratio(b).length).toBeGreaterThan(0);
    b.dispose();
  });
  it('a page with its envelope done is measured as before, and a held page never steps',()=>{
    state.finishAfter=1;const a=setup();
    for(let i=0;i<200;i++)a.tick(40);
    expect(a.read().quality.callbacksLeftOut).toBe(1);expect(ratio(a).length).toBeGreaterThan(0);
    a.dispose();state.budgets.length=0;state.ready.clear();
    state.finishAfter=Infinity;state.workMs=8;const held=setup();held.tick();held.send({transport:'pause',positionMs:212,speed:1});
    for(let i=0;i<200;i++)held.tick(250);
    expect(ratio(held)).toEqual([]);expect(held.read().quality.callbacksLeftOut).toBe(1);
    held.dispose();
  });
});
