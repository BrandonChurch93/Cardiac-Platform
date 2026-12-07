import {afterEach,describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,Vector3} from 'three';
import {mountVisitor} from './visitor-runtime';
import {elapse,forget,pump,waiting,waits} from './between-callbacks.double';
import type {DrawnDetail,ReadoutV2} from './scene-readout';

/** How the envelope of a moving page is worked between its animation callbacks (lead, 10:20 PM MT, 4 December 2026), and how a held
 * page's is not. The envelope's worker is replaced by one that only records the time it was given and is done when told; the
 * renderer by a draw that takes a set time on a clock the test owns; the tasks between callbacks by a queue the test runs by hand
 * (between-callbacks.double.ts). `workMs` is what a piece of work takes on that clock; `wholeBudget` makes it take all it was given. */
const BOX={width:800,height:400};
const state=vi.hoisted(()=>({clock:0,drawMs:0,workMs:0,wholeBudget:false,hidden:false,budgets:[] as number[],finishAfter:Infinity,ready:new Set<string>(),order:[] as string[],
  // The host's box in CSS px; every sizing asked of the stand-in SceneCore, as asked; that stand-in's camera; the maker of the cards' picture.
  // The last box the stand-in envelope says the scene held, and every key it was asked for.
  kept:null as null|{minX:number;minY:number;maxX:number;maxY:number},keptAsked:[] as string[],worked:[] as string[],
  box:{width:800,height:400},sizes:[] as [number,number,string|undefined,number|undefined][],camera:null as {aspect:number}|null,preview:null as (()=>Promise<unknown>)|null}));
vi.mock('./SceneCore',async()=>{
  const {PerspectiveCamera}=await import('three');
  return {SceneCore:class{
    camera=new PerspectiveCamera(30,2,10,3000);azimuth=0;lastFrame=Number.NaN;lastWithin=0;scene={};fixture:unknown;
    canvas:{width:number;height:number};coverage=true;
    constructor(canvas:{width:number;height:number},factory:(t:unknown,scene:unknown,cfg:unknown,options:{heavy:boolean})=>unknown){this.canvas=canvas;this.fixture=factory({},{},{},{heavy:false});state.camera=this.camera;}
    setTier(){} setBeat(){} dispose(){}
    setView(){return {center:[0,0,0]};}
    // As SceneCore.size: the picture's px are w by h; the camera's proportion is the one asked, else w over h (scene-proportion.test.ts
    // holds SceneCore itself to that).
    size(w:number,h:number,name?:string,proportion?:number){
      state.sizes.push([w,h,name,proportion]);this.canvas.width=w;this.canvas.height=h;this.camera.aspect=proportion??w/h;this.camera.updateProjectionMatrix();
    }
    info(){return {fixture:{id:'CPU'},frame:this.lastFrame,samples:1,visitorTier:'balanced'};}
    draw(frame:number,within=0){
      this.camera.position.set(400*Math.sin(this.azimuth),0,400*Math.cos(this.azimuth));this.camera.lookAt(0,0,0);this.camera.updateMatrixWorld(true);
      this.lastFrame=frame;this.lastWithin=within;state.clock+=state.drawMs;state.order.push('draw');
    }
  }};
});
vi.mock('./caseAtlasPreview',()=>({installCaseAtlasSource:(source:()=>Promise<unknown>)=>{state.preview=source;return ()=>{};}}));
vi.mock('./between-callbacks',async()=>(await import('./between-callbacks.double')).double);
vi.mock('./heart-envelope',async original=>({...await original<typeof import('./heart-envelope')>(),
  heartEnvelope:()=>({
    work(input:{key:string},budgetMs:number){state.worked.push(input.key);state.budgets.push(budgetMs);state.order.push('work');state.clock+=state.wholeBudget&&Number.isFinite(budgetMs)?budgetMs:state.workMs;if(budgetMs===Infinity||state.budgets.length>=state.finishAfter)state.ready.add(input.key);return state.ready.has(input.key);},
    read:(key:string)=>state.ready.has(key)?{l:-.5,t:.5,r:.5,b:-.5}:null,done:(key:string)=>state.ready.has(key),kept:(key:string)=>{state.keptAsked.push(key);return state.kept;},shaped:()=>false,whole:()=>null,cost:()=>({cells:0,times:0,exact:0}),
  })}));

class El extends EventTarget{
  children:El[]=[];style:Record<string,string>={};dataset:Record<string,string>={screen:'FI-4',section:''};tabIndex=-1;width=1600;height=800;
  onkeydown:((e:{key:string;preventDefault():void})=>void)|null=null;
  onpointerdown:((e:unknown)=>void)|null=null;
  setAttribute(){} prepend(e:El){this.children.unshift(e);} remove(){} setPointerCapture(){}
  toBlob(given:(blob:unknown)=>void){given({});}
  getBoundingClientRect(){return {left:100,top:50,width:state.box.width,height:state.box.height};}
}
function heart(){
  const organ=new Group(),tissue=new Mesh(new BoxGeometry(60,100,40,1,1,1),new MeshBasicMaterial());
  tissue.userData.restSpace='heart-local millimetres';tissue.userData.layer='muscle';organ.add(tissue);organ.updateMatrixWorld(true);
  return {organ,pointAtTime:(p:Vector3,_seconds:number,out:Vector3)=>out.copy(p),describe:()=>({restBpm:72}),dispose(){}};
}
function setup(search=''){
  const raf=new Map<number,FrameRequestCallback>();let seq=0,canvas!:El,now=100000;
  vi.stubGlobal('location',{search});vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('performance',{now:()=>state.clock});
  vi.stubGlobal('document',{get hidden(){return state.hidden;},createElement:()=>canvas=new El()});
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf.set(++seq,f);return seq;});vi.stubGlobal('cancelAnimationFrame',(id:number)=>raf.delete(id));
  let seen:(entries:{isIntersecting:boolean}[])=>void=()=>{};
  let resized:()=>void=()=>{};
  vi.stubGlobal('ResizeObserver',class{constructor(f:()=>void){resized=f;}observe(){}disconnect(){}});
  vi.stubGlobal('IntersectionObserver',class{constructor(f:typeof seen){seen=f;}observe(){}disconnect(){}});
  const host=new El(),events:DrawnDetail[]=[];
  host.addEventListener('priorbeat:drawn',e=>{events.push((e as CustomEvent<DrawnDetail>).detail);state.order.push('event');});
  const dispose=mountVisitor(host as unknown as HTMLElement,heart as never);
  // The sort of the heart's triangles is one task of its own, asked for as the ready mark goes up (tissue-sort-run.test.ts). It is
  // run here, so that every task counted below is the envelope's. No envelope work is among it: `state.budgets` would say so.
  pump(1);
  const read=()=>(host as unknown as {priorbeatReadout():ReadoutV2}).priorbeatReadout();
  /** One animation callback of a 120 Hz screen, or one `ms` after the last, and nothing after it. The scene draws sixty pictures a
   * second, so in every second one of a 120 Hz screen. Returns the envelope budgets given INSIDE the callback. */
  const callback=(ms=1000/120)=>{now+=ms;state.clock=now;const from=state.budgets.length,[id,f]=[...raf][0];raf.delete(id);f(now);return state.budgets.slice(from);};
  /** The tasks between this callback and the next, run until none is asked for. Returns the budgets given in them. */
  const between=(most?:number)=>{const from=state.budgets.length;pump(most);return state.budgets.slice(from);};
  /** A callback and the tasks after it. Returns the budgets given in those tasks. */
  const tick=(ms?:number)=>{callback(ms);return between();};
  const send=(detail:unknown)=>host.dispatchEvent(new CustomEvent('priorbeat:controls',{bubbles:true,detail}));
  /** The wait that stands ends, as it would on a page whose next callback has not come: the clock is moved to its end. */
  const late=()=>{expect(waits()).toHaveLength(1);state.clock+=waits()[0];return elapse();};
  return {host,canvas:()=>canvas,events,read,tick,callback,between,late,dispose,send,screen:(on:boolean)=>seen([{isIntersecting:on}]),resized:()=>resized()};
}
afterEach(()=>{vi.unstubAllGlobals();forget();state.clock=0;state.drawMs=0;state.workMs=0;state.wholeBudget=false;state.hidden=false;state.budgets.length=0;state.finishAfter=Infinity;state.ready.clear();state.order.length=0;
  state.box={...BOX};state.sizes.length=0;state.camera=null;state.preview=null;state.kept=null;state.keptAsked.length=0;state.worked.length=0;});

const again=()=>{state.budgets.length=0;state.ready.clear();forget();};
describe('the envelope of a moving page is worked between animation callbacks',()=>{
  it('is not worked before the first event, and never inside an animation callback: each callback only asks for it',()=>{
    const a=setup();
    expect(a.events).toHaveLength(1);expect(a.events[0].envelope).toBeNull();expect(state.budgets).toEqual([]);expect(waiting()).toBe(0);
    for(let i=0;i<6;i++){expect(a.callback(),`callback ${i+1}`).toEqual([]);expect(waiting()).toBe(1);}
    expect(state.order.filter(o=>o==='work')).toEqual([]);
    // From the very first callback on, with no wait: the task after it works.
    expect(a.between(1)).toHaveLength(1);
    a.dispose();
  });
  it('a slice is at most 8 ms, ends 2 ms before the next callback is due, and none is begun for less than 3 ms',()=>{
    state.wholeBudget=true;
    // A 60 Hz screen: the next callback is due 16.67 ms after this one. What the draw leaves is given in slices.
    for(const [drawMs,slices] of [[0,[8,1000/60-8-2]],[2,[8,1000/60-2-8-2]],[5.5,[8]],[8,[1000/60-8-2]],[11,[1000/60-11-2]]] as const){
      state.drawMs=drawMs;const a=setup();
      for(let i=0;i<3;i++){const given=a.tick(1000/60);expect(given,`draw ${drawMs}`).toHaveLength(slices.length);given.forEach((ms,k)=>expect(ms,`draw ${drawMs}`).toBeCloseTo(slices[k],6));}
      a.dispose();again();
    }
  });
  it('however slow the draw, the first slice after a callback is 3 ms, and there is no second',()=>{
    state.wholeBudget=true;
    for(const drawMs of [12,14,16.5,20,150]){
      state.drawMs=drawMs;const a=setup();
      expect(a.tick(1000/60),`draw ${drawMs}`).toEqual([3]);expect(a.tick(1000/60)).toEqual([3]);expect(waiting()).toBe(0);
      a.dispose();again();
    }
  });
  it('the due time is read from the callbacks themselves: slow callbacks leave room for many slices, each a task of its own',()=>{
    state.wholeBudget=true;state.drawMs=20;const a=setup();a.tick(250);
    // 250 ms to the next callback, 20 of them the draw, 2 kept spare: 228 ms, in 28 slices of 8 and one of 4.
    a.callback(250);
    expect(a.between(1)).toEqual([8]);expect(waiting()).toBe(1);expect(a.between(1)).toEqual([8]);expect(waiting()).toBe(1);
    const rest=a.between();
    expect(rest).toHaveLength(27);expect(rest.slice(0,26).every(ms=>ms===8)).toBe(true);expect(rest[26]).toBeCloseTo(4,6);expect(waiting()).toBe(0);
    // On a 120 Hz screen the same rule: 8.33 ms apart, a draw of 1 ms leaves one slice of 5.33.
    again();a.dispose();state.drawMs=1;const b=setup();b.tick();b.tick();
    const given=b.tick();expect(given).toHaveLength(1);expect(given[0]).toBeCloseTo(1000/120-1-2,6);
    b.dispose();
  });
  it('a hidden page works nothing; seen again, the next callback asks and the work goes on',()=>{
    state.wholeBudget=true;const a=setup();a.callback(1000/60);
    state.hidden=true;expect(a.between()).toEqual([]);expect(waiting()).toBe(0);
    state.hidden=false;expect(a.between()).toEqual([]);
    expect(a.tick(1000/60).length).toBeGreaterThan(0);
    a.dispose();
  });
  it('is done once: no more is asked for, the next drawn frame carries the box, and a turn is a new view worked the same way',()=>{
    state.wholeBudget=true;state.drawMs=5.5;state.finishAfter=5;const a=setup();
    const first=[...a.tick(1000/60),...a.tick(1000/60),...a.tick(1000/60),...a.tick(1000/60),...a.tick(1000/60)];
    expect(first).toEqual([8,8,8,8,8]);expect(a.events.at(-1)!.envelope).toBeNull();
    // Done: no more work for this view, and the drawn frames carry the box.
    expect(a.tick(1000/60)).toEqual([]);expect(waiting()).toBe(0);expect(a.tick(1000/60)).toEqual([]);expect(a.events.at(-1)!.envelope).not.toBeNull();
    state.finishAfter=Infinity;a.canvas().onkeydown!({key:'ArrowRight',preventDefault(){}});
    expect(a.events.at(-1)!.envelope).toBeNull();expect(state.budgets).toHaveLength(5);
    expect([a.tick(1000/60),a.tick(1000/60)].flat()).toEqual([8,8]);
    a.dispose();
  });
  it('taken down: what was asked for does not run, and nothing is asked for again',()=>{
    const a=setup();a.callback();expect(waiting()).toBe(1);
    a.dispose();expect(a.between()).toEqual([]);expect(state.budgets).toEqual([]);
  });
  it('counts every animated callback with envelope work before it or still to do, to be left out of any quoted frame rate',()=>{
    state.wholeBudget=true;state.drawMs=5.5;state.finishAfter=7;const a=setup();
    expect(a.read().quality.callbacksLeftOut).toBe(0);
    // One slice after each callback. The seventh finishes it; the eighth callback still has that work in the interval before it.
    for(let i=1;i<=8;i++){a.tick(1000/60);expect(a.read().quality.callbacksLeftOut).toBe(i);}
    for(let i=0;i<40;i++)a.tick(1000/60);
    expect(a.read().quality.callbacksLeftOut).toBe(8);expect(a.read().quality.fallbackStep).toBe(0);
    // A turn works a new view in slices: those callbacks are counted too, and the count only rises.
    state.finishAfter=Infinity;a.canvas().onkeydown!({key:'ArrowRight',preventDefault(){}});
    a.tick(1000/60);a.tick(1000/60);a.tick(1000/60);expect(a.read().quality.callbacksLeftOut).toBe(11);
    a.dispose();
  });
});

describe('the envelope of a held page',()=>{
  it('is still worked whole before the first event under ?studyFrame=N, and no callback works on it or is left out',()=>{
    const a=setup('?studyFrame=7');
    // Order of the first frame: the draw, then the whole envelope (no time limit), then the event that reports the frame.
    expect(state.order).toEqual(['draw','work','event']);expect(state.budgets).toEqual([Infinity]);
    expect(a.events).toHaveLength(1);expect(a.events[0].envelope).not.toBeNull();expect(a.events[0].frame).toEqual({index:7,frozen:true,timeMs:7*1000/30});
    // No callback works on it, and nothing is ever asked for between callbacks.
    for(let i=0;i<60;i++){expect(a.callback()).toEqual([]);expect(waiting()).toBe(0);}
    expect(a.read().quality.callbacksLeftOut).toBe(0);expect(a.events).toHaveLength(1);
    // A turn of a held page: whole again, before that frame's event.
    state.order.length=0;a.canvas().onkeydown!({key:'ArrowRight',preventDefault(){}});
    expect(state.order).toEqual(['draw','work','event']);expect(state.budgets).toEqual([Infinity,Infinity]);expect(a.events[1].envelope).not.toBeNull();
    a.callback();expect(waiting()).toBe(0);
    a.dispose();
  });
  it('a Pause before the envelope exists: when it completes, the held frame is drawn once more, unchanged, and that one event carries it',()=>{
    state.wholeBudget=true;state.drawMs=5.5;state.finishAfter=6;const a=setup();expect(a.tick(1000/60)).toEqual([8]);
    a.send({transport:'pause',positionMs:212,speed:.25});
    const held=a.events.length,picture=(e:DrawnDetail)=>JSON.stringify({frame:e.frame,canvas:e.canvas});
    expect(a.events.at(-1)!.envelope).toBeNull();const before=picture(a.events.at(-1)!);
    // Two callbacks on the held clock, with envelope work after each (two slices, for there is no draw before them): no draw, no event.
    for(let i=0;i<2;i++){const given=a.tick(1000/60);expect(given).toHaveLength(2);expect(given[0]).toBe(8);expect(given[1]).toBeCloseTo(1000/60-8-2,6);}
    expect(a.events).toHaveLength(held);
    // The sixth piece of work finishes it, between two callbacks: still no draw. The callback after it draws the same frame once
    // more, one event, with the envelope.
    const draws=()=>state.order.filter(o=>o==='draw').length,drawn=draws();
    a.callback(1000/60);expect(draws()).toBe(drawn);a.between();expect(draws()).toBe(drawn);expect(a.events).toHaveLength(held);
    a.tick(1000/60);
    expect(draws()).toBe(drawn+1);expect(a.events).toHaveLength(held+1);
    expect(a.events.at(-1)!.envelope).not.toBeNull();expect(picture(a.events.at(-1)!)).toBe(before);
    expect(a.events.at(-1)!.frame.timeMs).toBeCloseTo(212,9);
    // And only one: the held clock then draws nothing more.
    for(let i=0;i<30;i++)a.tick();
    expect(draws()).toBe(drawn+1);expect(a.events).toHaveLength(held+1);
    a.dispose();
  });
  it('that redraw waits while the heart is off screen and comes when it is seen again',()=>{
    state.wholeBudget=true;state.drawMs=5.5;state.finishAfter=3;const a=setup();expect(a.tick(1000/60)).toEqual([8]);
    a.send({transport:'pause',positionMs:212,speed:.25});a.screen(false);
    const held=a.events.length;
    // The work goes on off screen and is finished after the next callback; the picture waits.
    expect(a.tick(1000/60)).toHaveLength(2);expect(a.tick(1000/60)).toEqual([]);
    for(let i=0;i<10;i++)a.tick();
    expect(a.events).toHaveLength(held);
    a.screen(true);a.tick();
    expect(a.events).toHaveLength(held+1);expect(a.events.at(-1)!.envelope).not.toBeNull();
    a.dispose();
  });
  it('a running page gets no extra draw: its next frame carries the envelope',()=>{
    state.wholeBudget=true;state.finishAfter=3;const a=setup();
    for(let i=0;i<8;i++)a.tick();
    // Callbacks 1, 3, 5 and 7 draw, as on any running page, and there is the first event from before them: five in all.
    expect(state.budgets).toHaveLength(3);expect(state.order.filter(o=>o==='draw')).toHaveLength(5);expect(a.events.at(-1)!.envelope).not.toBeNull();
    a.dispose();
  });
});

/** The slow-machine cure (lead, 6:42 PM MT, 4 December 2026) under the envelope between callbacks (lead, 10:20 PM MT). A callback with
 * envelope work before it is still measured by the fallback, so a machine too slow to finish the envelope still gives something up.
 * A slice that fitted before the next callback was due takes nothing off the interval: it held no callback up. Only the slice that
 * is worked although nothing fits, the 3 ms after a slow draw, is taken off the interval it fell in. */
describe('the frame-rate fallback while the envelope is being worked on',()=>{
  const ratio=(a:ReturnType<typeof setup>)=>a.read().quality.log.map(e=>[e.step,e.kind,e.from,e.to]);
  it('a slow machine steps down although envelope work runs after every callback: after two windows in a row, not one',()=>{
    state.workMs=8;const a=setup();
    // Four pictures a second, with slices that fit between them: each interval counts for its whole 250 ms.
    // A window is 3000 ms: the callback that begins it and twelve intervals. The first is whole at the thirteenth callback, the second at the twenty-sixth.
    for(let i=0;i<13;i++)a.tick(250);
    expect(ratio(a)).toEqual([]);expect(a.read().quality.callbacksLeftOut).toBe(13);
    for(let i=0;i<12;i++)a.tick(250);expect(ratio(a)).toEqual([]);
    a.tick(250);
    expect(ratio(a)).toEqual([[1,'pixel-ratio',1,.75]]);expect(a.read().canvas.pixelRatio).toBe(.75);
    // Every one of those callbacks is still counted for the judge: no frame rate may be quoted across them.
    expect(a.read().quality.callbacksLeftOut).toBe(26);
    // It goes on down while it stays slow, two more windows a step.
    for(let i=0;i<25;i++)a.tick(250);expect(ratio(a)).toHaveLength(1);
    a.tick(250);
    expect(ratio(a)).toEqual([[1,'pixel-ratio',1,.75],[2,'pixel-ratio',.75,.5]]);
    a.dispose();
  });
  // Lead, 8:06 AM MT, 5 December 2026: "The word: `tier`, read once where studyFrame is read. It is taken only where its value is
  // the name of the level the page runs"; "on that page the level is the address's, and the fallback takes NO step. … The page
  // moves as ever."; "with the word, the slow callbacks that drive a step today drive none; without it, the step comes as today;
  // with another value, as without." The level's name is read here from the page's own readout, quality.tier.
  it('with the level named in the address (?tier=) the slow callbacks that drive a step drive none, and the page moves as ever; with no word, or another value, the step comes as today',()=>{
    state.workMs=8;const plain=setup(),level=plain.read().quality.tier;plain.dispose();again();
    expect(typeof level).toBe('string');expect(level).not.toBe('');
    // Twenty-six slow callbacks: two windows in a row under the rate, which is a step today.
    const slow=(search:string)=>{state.workMs=8;const a=setup(search);for(let i=0;i<26;i++)a.tick(250);return a;};
    for(const search of ['','?tier=','?tier=another','?tier='+level!.toUpperCase(),'?tier='+level+'x','?level='+level]){
      const a=slow(search);
      expect(ratio(a),search).toEqual([[1,'pixel-ratio',1,.75]]);expect(a.read().canvas.pixelRatio,search).toBe(.75);
      expect(a.read().quality.held,search).toBe(false);expect(a.read().quality.fallbackStep,search).toBe(1);
      a.dispose();again();
    }
    for(const search of ['?tier='+level,'?a=1&tier='+level]){
      const a=slow(search);
      expect(ratio(a),search).toEqual([]);expect(a.read().canvas.pixelRatio,search).toBe(1);
      expect(a.read().quality.held,search).toBe(true);expect(a.read().quality.fallbackStep,search).toBe(0);expect(a.read().quality.tier,search).toBe(level);
      // It never comes, however long the page stays slow; and the page moves as ever: a picture and its event at every callback.
      const before=a.events.length;
      for(let i=0;i<120;i++)a.tick(250);
      expect(ratio(a),search).toEqual([]);expect(a.read().canvas.pixelRatio,search).toBe(1);expect(a.events.length-before,search).toBe(120);
      // The callbacks with envelope work in them are counted for the judge as on any page.
      expect(a.read().quality.callbacksLeftOut,search).toBe(146);
      a.dispose();again();
    }
  });
  it('a page without the word is the page it was: the same pictures at the same callbacks, with the same envelopes, as a page with it until the step',()=>{
    const run=(search:string)=>{state.clock=0;state.order.length=0;state.workMs=8;const a=setup(search);for(let i=0;i<25;i++)a.tick(250);
      const seen=a.events.map(e=>[e.frame,e.envelope===null]),order=[...state.order];a.dispose();again();return {seen,order};};
    const level=(()=>{const a=setup(),name=a.read().quality.tier;a.dispose();again();return name;})();
    expect(run('?tier='+level)).toEqual(run(''));
  });
  it('a slice that fits takes nothing off: a scene at 25 a second steps, however much envelope work fits between its callbacks',()=>{
    state.workMs=8;const a=setup();
    for(let i=0;i<200;i++)expect(a.tick(40).length).toBeGreaterThan(1);
    expect(ratio(a).length).toBeGreaterThan(0);
    a.dispose();
  });
  it('the slice worked although nothing fits is not the scene\'s load: a scene that holds the rate without it gives nothing up',()=>{
    // 36 ms apart is 27.8 a second, under the rate a step is taken at (34.33 ms, 29.1 a second). The draw takes 33.5 of them, so
    // nothing fits and 3 ms are worked all the same: the scene's own share is 33 ms, 30.3 a second.
    state.drawMs=33.5;state.workMs=3;const a=setup();
    for(let i=0;i<600;i++)expect(a.tick(36)).toEqual([3]);
    expect(ratio(a)).toEqual([]);expect(a.read().quality.callbacksLeftOut).toBe(600);
    a.dispose();again();
    // The same 36 ms with envelope work that takes no time: the scene itself is at 27.8 a second, and it steps.
    state.workMs=0;const b=setup();
    for(let i=0;i<200;i++)b.tick(36);
    expect(ratio(b).length).toBeGreaterThan(0);
    b.dispose();
  });
  it('a page with its envelope done is measured as before, and a held page never steps',()=>{
    state.finishAfter=1;const a=setup();
    for(let i=0;i<200;i++)a.tick(40);
    // The callback that asked for it, and the one after the task that finished it.
    expect(a.read().quality.callbacksLeftOut).toBe(2);expect(ratio(a).length).toBeGreaterThan(0);
    a.dispose();again();
    state.finishAfter=Infinity;state.workMs=8;const held=setup();held.tick();held.send({transport:'pause',positionMs:212,speed:1});
    for(let i=0;i<200;i++)held.tick(250);
    expect(ratio(held)).toEqual([]);expect(held.read().quality.callbacksLeftOut).toBe(1);
    held.dispose();
  });
});

/** The camera's proportion is the box's, whatever the picture's px (lead, 8:36 AM MT, 5 December 2026: "THE CAMERA'S PROPORTION:
 * YES, as priced, in SceneCore.size with the optional argument"). The picture's px are whole numbers, so at a step of the fallback
 * their proportion is not the box's unless the box divides evenly; a camera that took the px' proportion was a new view at every
 * step, and a new view owes a new envelope: frame.settled dropped and the next events carried none. The envelope's key is the real
 * one here (the camera's two matrices are in it); only its worker is the stand-in above. */
describe('the camera\'s proportion across a step of the fallback',()=>{
  const ODD={width:801,height:401},SLOW_MS=40,MOST=400;
  const ratio=(a:ReturnType<typeof setup>)=>a.read().quality.log.filter(e=>e.kind==='pixel-ratio').length;
  /** A page whose envelope is done at once, run until it says it is settled. */
  const settledPage=(box:{width:number;height:number})=>{
    state.box={...box};state.finishAfter=1;const a=setup();
    for(let i=0;i<MOST&&!a.read().frame.settled;i++)a.tick();
    expect(a.read().frame.settled).toBe(true);return a;
  };
  /** Slow callbacks until the fallback has taken `steps` steps of the picture's px; frame.settled is read after every one. */
  const stepDown=(a:ReturnType<typeof setup>,steps:number)=>{
    const settled:boolean[]=[];
    for(let i=0;i<MOST&&ratio(a)<steps;i++){a.tick(SLOW_MS);settled.push(a.read().frame.settled);}
    expect(ratio(a)).toBe(steps);return settled;
  };
  it('a box whose px do not divide evenly: the step changes the picture\'s px and not the camera\'s proportion, asks no envelope work, and frame.settled never drops',()=>{
    const a=settledPage(ODD),box=ODD.width/ODD.height;
    expect(state.camera!.aspect).toBe(box);
    const worked=state.budgets.length,events=a.events.length;
    for(const steps of [1,2]){
      const settled=stepDown(a,steps),to=a.read().canvas.pixelRatio!;
      expect(to).toBeLessThan(1);
      // The picture's px did change, and are not in the box's proportion.
      const [w,h,name]=state.sizes.at(-1)!;
      expect([w,h,name]).toEqual([Math.round(ODD.width*to),Math.round(ODD.height*to),'visitor']);expect(w/h).not.toBe(box);
      expect(settled.every(Boolean),`step ${steps}`).toBe(true);
      expect(state.budgets.length,`step ${steps}`).toBe(worked);
      expect(state.camera!.aspect,`step ${steps}`).toBe(box);
    }
    for(let i=0;i<10;i++)a.tick(SLOW_MS);
    expect(state.budgets.length).toBe(worked);expect(a.read().frame.settled).toBe(true);
    const since=a.events.slice(events);expect(since.length).toBeGreaterThan(0);expect(since.every(e=>e.envelope!==null)).toBe(true);
    a.dispose();
  });
  it('a box of whole px at device ratio 1 gives the scene the proportion it gave before, to the bit; and after a step it is still that one',()=>{
    for(const box of [BOX,{width:940,height:1058},{width:448,height:448},{width:834,height:730},{width:390,height:455}]){
      const a=settledPage(box),whole=Math.round(box.width)/Math.round(box.height);
      expect(a.read().canvas.pixelRatio).toBe(1);
      expect(state.sizes.at(-1)!.slice(0,3)).toEqual([box.width,box.height,'visitor']);expect(state.camera!.aspect,`${box.width} by ${box.height}`).toBe(whole);
      stepDown(a,1);expect(state.camera!.aspect).toBe(whole);
      a.dispose();again();state.sizes.length=0;
    }
  });
  it('a box that changes is a new proportion: the camera takes the new box\'s, at the stepped px too',()=>{
    const a=settledPage(ODD);stepDown(a,1);
    const next={width:600.5,height:301.25};state.box=next;a.resized();
    expect(state.camera!.aspect).toBe(next.width/next.height);
    a.dispose();
  });
  it('the cards\' picture is drawn at its own proportion and the stage is put back with the box\'s, not with the px\'',async()=>{
    const a=settledPage(ODD),box=ODD.width/ODD.height;stepDown(a,1);
    const px=state.sizes.at(-1)!.slice(0,2),worked=state.budgets.length,from=state.sizes.length;
    expect(state.preview).not.toBeNull();await state.preview!();
    const during=state.sizes.slice(from);
    expect(during.map(s=>s[2])).toEqual(['case-preview','visitor']);
    // The small picture: square, and its camera with it (no proportion is given for it).
    expect(during[0][0]).toBe(during[0][1]);expect(during[0][3]).toBeUndefined();
    expect(during[1].slice(0,2)).toEqual(px);expect(state.camera!.aspect).toBe(box);
    for(let i=0;i<10;i++)a.tick();
    expect(state.budgets.length).toBe(worked);expect(a.read().frame.settled).toBe(true);
    a.dispose();
  });
});

/** Lead, 8:54 AM MT, 5 December 2026: "What serves at the press: the present view's box; else the last box the scene held, if the
 * layers are the same; else one measure, as today."; "`envelope-kept` where the last held one did". Which box is the last one held, and
 * for which layers, is the envelope's own (heart-envelope.test.ts, with the envelope itself); here the scene asks it and uses it. */
describe('the hand\'s grab while the present view has no box',()=>{
  /** A hand that comes down at the canvas's upper edge, above the heart: no tissue is met, so the stand-in is the answer. */
  const press=(a:ReturnType<typeof setup>)=>a.canvas().onpointerdown!({type:'pointerdown',pointerId:1,clientX:300,clientY:55,timeStamp:state.clock});
  it('takes the last box the scene held, asked of the envelope for the present view, and says envelope-kept',()=>{
    const a=setup();a.tick();expect(a.read().heart.envelope).toBeNull();expect(state.worked.length).toBeGreaterThan(0);
    state.kept={minX:-.4,minY:-.5,maxX:.3,maxY:.5};press(a);
    expect(a.read().grab).toEqual({radiusPx:(.3+.4)/2*state.box.width/2,by:'envelope-kept',count:1});
    // Asked once, with the key of the view on the page: the one the envelope is being worked for.
    expect(state.keptAsked).toEqual([state.worked[state.worked.length-1]]);
    a.dispose();
  });
  it('with no box held for these layers the press makes the one measure, and says outline',()=>{
    const a=setup();a.tick();press(a);
    expect(a.read().grab!.by).toBe('outline');expect(state.keptAsked).toHaveLength(1);
    a.dispose();
  });
});

/** THE ENVELOPE WHEN NO CALLBACK COMES (lead, 10:30 AM MT, 5 December 2026): "The envelope works on in tasks when no callback comes:
 * build it. Only while the page is visible; each task short enough that a press is not kept waiting (name the bound)."
 * Measured in the built page (12cf548, software GPU): for 2.1 to 3.1 s after the ready mark the browser sent no animation callback,
 * and the envelope, asked for at each callback, stood still with them. */
describe('the envelope works on when the callback that was due does not come',()=>{
  const SCREEN_MS=1000/60;
  it('a wait is kept for as long again as the callback was expected in; when it ends with no callback, the work goes on in tasks of 8 ms, each a task of its own, until it is done',()=>{
    state.wholeBudget=true;state.drawMs=5.5;const a=setup();
    a.tick(SCREEN_MS);expect(a.tick(SCREEN_MS)).toEqual([8]);
    // The callback was at the clock's 0 of this interval; the draw took 5.5 and the slice 8. The next was due at 16.67; it is not
    // coming once 33.33 has passed: 19.83 from here.
    expect(waiting()).toBe(0);expect(waits()).toHaveLength(1);expect(waits()[0]).toBeCloseTo(2*SCREEN_MS-5.5-8,6);
    expect(a.late()).toBe(1);expect(waiting()).toBe(1);
    expect(a.between(1)).toEqual([8]);expect(waiting()).toBe(1);expect(a.between(1)).toEqual([8]);expect(waiting()).toBe(1);
    const before=a.read().quality.callbacksLeftOut,pictures=a.events.length;
    state.finishAfter=state.budgets.length+3;
    expect(a.between()).toEqual([8,8,8]);expect(waiting()).toBe(0);expect(waits()).toEqual([]);
    // No picture was drawn for it: the next callback's picture carries it, and that callback is counted as one with envelope work before it.
    expect(a.events.length).toBe(pictures);
    expect(a.callback(400)).toEqual([]);expect(a.events.at(-1)!.envelope).not.toBeNull();expect(a.read().quality.callbacksLeftOut).toBe(before+1);
    expect(a.tick(SCREEN_MS)).toEqual([]);expect(waits()).toEqual([]);
    a.dispose();
  });
  it('a callback that does come takes the work back: from there the slices are fitted before the next one, as on any page',()=>{
    state.wholeBudget=true;state.drawMs=5.5;const a=setup();
    a.tick(SCREEN_MS);a.tick(SCREEN_MS);a.late();expect(a.between(4)).toEqual([8,8,8,8]);expect(waiting()).toBe(1);
    // It comes after all, 70 ms after the one before. The task that was asked for is the first slice after it; 70 less the draw and
    // the 2 kept spare is room for 62.5: seven slices of 8 and one of 6.5. Then a wait again, to 140 ms after this callback.
    a.callback(70);
    const given=a.between();
    expect(given.slice(0,7)).toEqual([8,8,8,8,8,8,8]);expect(given).toHaveLength(8);expect(given[7]).toBeCloseTo(70-5.5-56-2,6);
    expect(waiting()).toBe(0);expect(waits()).toHaveLength(1);expect(waits()[0]).toBeCloseTo(140-5.5-62.5,6);
    a.dispose();
  });
  it('a slow draw is not a missing callback: the wait is counted from the end of the draw, and one forced slice is all that is worked',()=>{
    state.wholeBudget=true;
    for(const drawMs of [20,150]){
      state.drawMs=drawMs;const a=setup();
      expect(a.tick(SCREEN_MS),`draw ${drawMs}`).toEqual([3]);
      expect(waits(),`draw ${drawMs}`).toHaveLength(1);expect(waits()[0],`draw ${drawMs}`).toBeCloseTo(SCREEN_MS-3,6);
      a.dispose();again();
    }
  });
  it('a hidden page works nothing when the wait ends; seen again, the next callback asks and the work goes on',()=>{
    state.wholeBudget=true;state.drawMs=5.5;const a=setup();a.tick(SCREEN_MS);a.tick(SCREEN_MS);
    state.hidden=true;expect(a.late()).toBe(1);expect(a.between()).toEqual([]);expect(waiting()).toBe(0);expect(waits()).toEqual([]);
    state.hidden=false;expect(a.between()).toEqual([]);expect(waits()).toEqual([]);
    expect(a.tick(60).length).toBeGreaterThan(0);
    a.dispose();
  });
  it('no wait stands where there is nothing to wait for: a held page, an envelope that is done, a scene taken down',()=>{
    const held=setup('?studyFrame=19');expect(waits()).toEqual([]);held.callback();held.between();expect(waits()).toEqual([]);held.dispose();again();
    state.wholeBudget=true;state.drawMs=5.5;state.finishAfter=1;const done=setup();done.tick(SCREEN_MS);done.tick(SCREEN_MS);expect(waits()).toEqual([]);done.dispose();again();
    state.finishAfter=Infinity;const a=setup();a.tick(SCREEN_MS);expect(waits()).toHaveLength(1);
    a.dispose();expect(waits()).toEqual([]);expect(elapse()).toBe(0);expect(a.between()).toEqual([]);
  });
  const steps=(a:ReturnType<typeof setup>)=>a.read().quality.log.length;
  /** A page whose callbacks come 10 ms and then `longMs` apart, turn about. After each short one a slice of 8 ms fits; the next
   * callback is given up 20 ms after the short one, and `tasks` tasks are worked before it comes. */
  const unevenly=(longMs:number,tasks:number,times:number)=>{
    const a=setup();a.callback(longMs);
    for(let i=0;i<times;i++){a.callback(10);a.between();a.late();a.between(tasks);a.callback(longMs);}
    return a;
  };
  it('the tasks worked meanwhile are not what made the callback late: a slow scene still steps, however many were worked',()=>{
    // 10 and 200 ms apart is 9.5 pictures a second. Twenty tasks of 8 ms are worked in each long wait: taken off whole they would
    // leave 10 and 40, 40 a second, and nothing would ever be given up.
    state.workMs=8;const a=unevenly(200,20,60);
    expect(steps(a)).toBeGreaterThan(0);
    a.dispose();
  });
  it('but the last of them may have held the callback back: its time, and no more, is taken off the interval it fell in',()=>{
    // 10 and 59.5 ms apart is 28.8 a second, under the rate a step is taken at (29.1). With the last task's 8 ms off it is 32.5.
    state.workMs=8;const a=unevenly(59.5,4,400);
    expect(steps(a)).toBe(0);
    a.dispose();again();
    // The same callbacks with no task worked in the long wait: the scene itself is at 28.8 a second, and it steps.
    state.workMs=8;const b=unevenly(59.5,0,400);
    expect(steps(b)).toBeGreaterThan(0);
    b.dispose();
  });
});

/** THE ENVELOPE ON A PAGE WHOSE CALLBACKS ARE RARE (lead, 9:14 PM and 9:52 PM MT, 6 December 2026: "the mend is judged by outcome";
 * "on a page that gets about one callback a second, every key-screen label stands within about ten callbacks of the layer
 * starting"; "With callbacks at 60 a second, the forced work after any one callback stays at 3 ms or under, as today"; "No single
 * task of forced work is longer than 8 ms").
 * Measured in the built page (night 23, 2cfc8ed5, software drawing without the compositor's own): each callback opens a long task of
 * the browser's, 0.9 to 1.6 s; when it ends the next callback is already due, the page was given one task, and the next asked for
 * from inside it came after the next callback's long task: one slice of 3 to 8 ms a callback, 11 tasks in 20 s, for an envelope of
 * 740 ms. Thirteen tasks of 8 ms queued together at the callback did run before the browser took the thread back.
 * Here the browser's long task is the clock moved on, after the callback, to 2 ms before the next one is due. */
describe('the envelope on a page whose callbacks are rare',()=>{
  const SCREEN_MS=1000/60,QUEUED=13;
  /** One callback `ms` after the last, the thread held by the browser until 2 ms before the next is due, then the tasks. */
  const rare=(a:ReturnType<typeof setup>,ms:number,most?:number)=>{a.callback(ms);state.clock+=ms-state.drawMs-2;return a.between(most);};
  it('slower than four a second twice running: the callback queues thirteen tasks together, each works 8 ms though nothing fits, and then the work waits as on any page',()=>{
    state.wholeBudget=true;state.drawMs=5;const a=setup();
    // The first interval is not known and the second has only one slow interval behind it: one forced slice of 3 ms each, as ever.
    expect(rare(a,1000)).toEqual([3]);expect(rare(a,1000)).toEqual([3]);
    for(let i=0;i<3;i++){
      a.callback(1000);expect(waiting(),`callback ${i+3}`).toBe(QUEUED);state.clock+=1000-5-2;
      expect(a.between(),`callback ${i+3}`).toEqual(Array(QUEUED).fill(8));
      // Nothing more is asked for; the wait stands for a callback that does not come, as on any page.
      expect(waiting()).toBe(0);expect(waits()).toHaveLength(1);
    }
    a.dispose();
  });
  it('an envelope of 740 ms is whole within eight such callbacks, and no task of it was given more than 8 ms',()=>{
    state.wholeBudget=true;state.drawMs=5;const a=setup();rare(a,1000);rare(a,1000);
    const from=state.budgets.length;
    for(let i=0;i<8;i++)rare(a,1000);
    const given=state.budgets.slice(from);
    expect(given.reduce((sum,ms)=>sum+ms,0)).toBeGreaterThanOrEqual(740);expect(Math.max(...given)).toBeLessThanOrEqual(8);
    a.dispose();
  });
  it('at sixty a second, and at any rate down to four a second, the forced work after a callback is one slice of 3 ms, as it was',()=>{
    state.wholeBudget=true;
    for(const [ms,drawMs] of [[SCREEN_MS,16.5],[SCREEN_MS,150],[1000/30,33],[100,99],[250,5]] as const){
      state.drawMs=drawMs;const a=setup();
      for(let i=0;i<6;i++){
        a.callback(ms);expect(waiting(),`${ms} ms apart`).toBe(1);state.clock+=Math.max(0,ms-drawMs-2);
        expect(a.between(),`${ms} ms apart`).toEqual([3]);expect(waiting()).toBe(0);
      }
      a.dispose();again();
    }
  });
  it('one long interval is not a rare page: after a single gap among quick callbacks the forced work stays one slice of 3 ms',()=>{
    state.wholeBudget=true;state.drawMs=16.5;const a=setup();
    for(let i=0;i<4;i++)expect(a.tick(SCREEN_MS)).toEqual([3]);
    expect(rare(a,1000)).toEqual([3]);
    for(let i=0;i<4;i++)expect(a.tick(SCREEN_MS)).toEqual([3]);
    a.dispose();
  });
  it('tasks still queued when the next callback comes are counted in its thirteen, not added to them',()=>{
    state.wholeBudget=true;state.drawMs=5;const a=setup();rare(a,1000);rare(a,1000);
    expect(rare(a,1000,5)).toEqual([8,8,8,8,8]);expect(waiting()).toBe(QUEUED-5);
    a.callback(1000);expect(waiting()).toBe(QUEUED);
    a.dispose();
  });
  it('where slices fit, they are fitted as on any page: the queue changes nothing on a page whose thread is free',()=>{
    state.wholeBudget=true;state.drawMs=20;const a=setup();a.tick(300);a.tick(300);
    // 300 ms to the next callback, 20 of them the draw, 2 kept spare: 278 ms, in 34 slices of 8 and one of 6.
    const given=a.tick(300);
    expect(given).toHaveLength(35);expect(given.slice(0,34).every(ms=>ms===8)).toBe(true);expect(given[34]).toBeCloseTo(6,6);expect(waiting()).toBe(0);
    a.dispose();
  });
  it('a hidden page works none of the queued tasks, and an envelope that is done leaves the rest of them nothing to do',()=>{
    state.wholeBudget=true;state.drawMs=5;const a=setup();rare(a,1000);rare(a,1000);
    a.callback(1000);state.hidden=true;expect(a.between()).toEqual([]);expect(waiting()).toBe(0);
    state.hidden=false;a.callback(1000);state.clock+=1000-5-2;state.finishAfter=state.budgets.length+4;
    expect(a.between()).toEqual([8,8,8,8]);expect(waiting()).toBe(0);expect(waits()).toEqual([]);
    a.dispose();
  });
  it('the queued tasks worked although nothing fits are not the scene\'s load: their time is taken off the interval they fell in',()=>{
    // A second apart, the browser's own long task between: the scene itself would step. The read here is only that the readout
    // counts every such callback as one with envelope work before it, to be left out of any quoted frame rate.
    state.wholeBudget=true;state.drawMs=5;const a=setup();rare(a,1000);rare(a,1000);
    const before=a.read().quality.callbacksLeftOut;
    for(let i=0;i<4;i++)rare(a,1000);
    expect(a.read().quality.callbacksLeftOut).toBe(before+4);
    a.dispose();
  });
});
