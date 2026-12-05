import {afterEach,describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,Vector3} from 'three';
import config from '../../config/showcase.json';
import {mountVisitor} from './visitor-runtime';
import {forget,pump} from './between-callbacks.double';
import {LAYER_MOTION,type Levels} from './tissue-levels';
import {LAYER_REASONS,REASON_CLASS} from './tissue-reasons';
import type {ReadoutV2} from './scene-readout';

/** The visitor's runtime with a renderer that only counts its pictures, and the layers' glue replaced by one that remembers
 * what each picture was told to show (tissue-layers.ts has its own test). What is read here is the wiring: what is asked of
 * the layers, when, how they get there picture by picture, what a held page draws for them, and the mark on the element. */
const state=vi.hoisted(()=>({draws:0,shown:[] as {levels:{scar:number;channels:number[]};screen:string|undefined;at:number}[],
  bare:false,ready:false,cannot:null as string|null,prepared:[] as string[],arrived:(()=>{}) as ()=>void,never:(()=>{}) as (code:string)=>void,disposed:0,marks:[] as (string|undefined)[],host:null as null|{dataset:Record<string,string>}}));
vi.mock('./SceneCore',async()=>{
  const {PerspectiveCamera}=await import('three');
  return {SceneCore:class{
    camera=new PerspectiveCamera(30,2,10,3000);azimuth=0;lastFrame=Number.NaN;lastWithin=0;scene={};fixture:unknown;coverage:unknown;
    // `state.bare`: a scene in which no heart was ever made.
    constructor(_canvas:unknown,factory:(t:unknown,scene:unknown,cfg:unknown,options:{heavy:boolean})=>unknown){this.fixture=state.bare?null:factory({},{},{},{heavy:false});}
    setTier(){} setBeat(){} dispose(){(this.fixture as {dispose():void}|null)?.dispose();}
    size(w:number,h:number){this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
    info(){return {fixture:{id:'CPU'},frame:this.lastFrame,samples:1,visitorTier:'balanced'};}
    draw(frame:number,within=0){
      this.camera.position.set(0,0,400);this.camera.lookAt(0,0,0);this.camera.updateMatrixWorld(true);
      // The mark as it stood while the picture was being drawn: the picture before's.
      this.lastFrame=frame;this.lastWithin=within;state.draws++;state.marks.push(state.host?.dataset.tissueLayers);
    }
  }};
});
vi.mock('./tissue-layers',async()=>{
  const {shownNames}=await import('./tissue-levels');
  return {tissueLayers:()=>({
    ready:()=>state.ready,cannot:()=>state.cannot??(state.ready?null:'loading'),
    prepare(name:string,arrived:()=>void,never?:()=>void){if(state.prepared.at(-1)===name)return;state.prepared.push(name);
      state.arrived=()=>{state.ready=true;arrived();};state.never=code=>{state.cannot=code;never?.();};},
    show(levels:Levels,screen:string|undefined){state.shown.push({levels:{scar:levels.scar,channels:[...levels.channels]},screen,at:state.draws});return state.ready?shownNames(levels):'';},
    dispose(){state.disposed++;},
  })};
});
vi.mock('./caseAtlasPreview',()=>({installCaseAtlasSource:()=>()=>{}}));
vi.mock('./between-callbacks',async()=>(await import('./between-callbacks.double')).double);

class El extends EventTarget{
  children:El[]=[];style:Record<string,string>={};dataset:Record<string,string>={screen:'FI-4',section:''};tabIndex=-1;width=1600;height=800;
  setAttribute(){} prepend(e:El){this.children.unshift(e);} remove(){} setPointerCapture(){}
  getBoundingClientRect(){return {left:100,top:50,width:800,height:400};}
}
function heart(){
  const organ=new Group(),tissue=new Mesh(new BoxGeometry(60,100,40,2,2,2),new MeshBasicMaterial());
  tissue.userData.restSpace='heart-local millimetres';tissue.userData.layer='muscle';organ.add(tissue);organ.updateMatrixWorld(true);
  return {organ,pointAtTime:(p:Vector3,_s:number,out:Vector3)=>out.copy(p),describe:()=>({restBpm:72}),dispose(){}};
}
/** The page as it is when a screen has named its case and state before the heart is mounted. */
function setup({search='',reduced=false,data={} as Record<string,string>}={}){
  const raf=new Map<number,FrameRequestCallback>();let seq=0,canvas!:El,now=100000;
  vi.stubGlobal('location',{search});vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('matchMedia',()=>({matches:reduced}));
  vi.stubGlobal('document',{hidden:false,createElement:()=>canvas=new El(),documentElement:{hasAttribute:()=>false}});
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf.set(++seq,f);return seq;});vi.stubGlobal('cancelAnimationFrame',(id:number)=>raf.delete(id));
  vi.stubGlobal('performance',{now:()=>now});
  vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});vi.stubGlobal('IntersectionObserver',class{observe(){}disconnect(){}});
  const host=new El();Object.assign(host.dataset,data);state.host=host;
  const dispose=mountVisitor(host as unknown as HTMLElement,heart as never);
  const tick=(after=1000/60)=>{now+=after;const [id,f]=[...raf][0];raf.delete(id);f(now);pump();};
  return {host,tick,ticks:(n:number)=>{for(let i=0;i<n;i++)tick();},dispose,
    control:(detail:unknown)=>host.dispatchEvent(new CustomEvent('priorbeat:controls',{bubbles:true,detail})),
    /** The app's side: the screen's state on the element, then the scene event, with the channel picked in the list if any. */
    scene:(heartState:string,channel?:string)=>{host.dataset.heartState=heartState;
      host.dispatchEvent(new CustomEvent('priorbeat:scene',{bubbles:true,detail:channel===undefined?undefined:{channel}}));},
    last:()=>state.shown.at(-1)!.levels,mark:()=>host.dataset.tissueLayers};
}
afterEach(()=>{vi.unstubAllGlobals();forget();Object.assign(state,{draws:0,bare:false,ready:false,cannot:null,arrived:()=>{},never:()=>{},disposed:0,host:null});state.shown.length=0;state.prepared.length=0;state.marks.length=0;});

const [SCAR]=config.heart.layers.scar.states,BOTH=config.heart.layers.channels.states[0],LEVEL=config.look.layers.channels.level;
const NONE={scar:0,channels:[0,0,0]},CASE={case:'c-0417'};
const PICTURE_MS=1000/60,pictures=(ms:number)=>Math.ceil(ms/PICTURE_MS);

describe('the layers in the tissue, wired to the visitor\'s heart',()=>{
  it('a heart that carries no case prepares nothing and shows no layer',()=>{
    const a=setup();a.ticks(10);a.scene(SCAR);a.ticks(40);
    expect(state.prepared).toEqual([]);expect(state.shown.every(s=>JSON.stringify(s.levels)===JSON.stringify(NONE))).toBe(true);
    expect(a.mark()).toBe('');a.dispose();
  });
  it('prepares after the first picture, never before it, once the heart carries a case',()=>{
    const a=setup({data:{...CASE,heartState:SCAR}});
    // Mounted: the first picture is drawn at the first fit. What the layers read is asked for only after it.
    expect(state.draws).toBeGreaterThan(0);expect(state.prepared).toEqual(['c-0417']);
    expect(state.shown[0].at).toBe(0);
    // A case that comes with a later screen is prepared at that screen.
    const b=setup();b.ticks(5);expect(state.prepared).toEqual(['c-0417']);
    b.host.dataset.case='c-0417';state.prepared.length=0;b.scene(SCAR);expect(state.prepared).toEqual(['c-0417']);
    a.dispose();b.dispose();
  });
  it('a layer comes in from nothing when the map and the places arrive, over row 23\'s time, and never in one picture',()=>{
    const a=setup({data:{...CASE,heartState:SCAR}});a.ticks(30);
    expect(a.last()).toEqual(NONE);expect(a.mark()).toBe('');
    state.arrived();const from=state.shown.length;a.ticks(pictures(LAYER_MOTION.comeMs)+2);
    const scar=state.shown.slice(from).map(s=>s.levels.scar);
    expect(scar[0]).toBeLessThan(.2);expect(scar.at(-1)).toBe(1);
    for(let i=1;i<scar.length;i++)expect(scar[i]).toBeGreaterThanOrEqual(scar[i-1]);
    // It takes the row's time: not whole before it, whole after it.
    expect(scar[pictures(LAYER_MOTION.comeMs)-3]).toBeLessThan(1);
    expect(state.shown.slice(from).every(s=>s.levels.channels.every(c=>c===0))).toBe(true);
    expect(a.mark()).toBe('scar');a.dispose();
  });
  it('writes data-tissue-layers when the picture that carries the layers is drawn, not when they are asked',()=>{
    const a=setup({data:{...CASE,heartState:SCAR}});a.ticks(5);state.arrived();
    expect(a.mark()).toBe('');
    a.ticks(3);expect(a.mark()).toBe('scar');
    // While a picture is drawn the mark is still the picture before's.
    const first=state.marks.findIndex((_,i)=>state.shown[i]?.levels.scar>0);
    expect(state.marks[first]).toBe('');expect(state.marks[first+1]).toBe('scar');
    a.scene(BOTH);expect(a.mark()).toBe('scar');a.ticks(3);expect(a.mark()).toBe('scar channels');
    // Going: the mark keeps the layer until a picture is drawn without it.
    a.control({layer:'Scar',enabled:false});expect(a.mark()).toBe('scar channels');
    a.ticks(pictures(LAYER_MOTION.comeMs)+2);expect(a.mark()).toBe('channels');
    a.scene('');a.ticks(pictures(LAYER_MOTION.comeMs)+2);expect(a.mark()).toBe('');
    a.dispose();
  });
  it('takes the state from the lists in config, the switches from the controls, and the channel from the event or the element',()=>{
    const a=setup({data:{...CASE,heartState:BOTH}});a.ticks(2);state.arrived();a.ticks(pictures(LAYER_MOTION.comeMs)+2);
    expect(a.last()).toEqual({scar:1,channels:[LEVEL.unpicked,LEVEL.unpicked,LEVEL.unpicked]});
    a.scene(BOTH,'2');a.ticks(pictures(LAYER_MOTION.chooseMs)+2);
    expect(a.last()).toEqual({scar:1,channels:[LEVEL.others,LEVEL.chosen,LEVEL.others]});
    // No channel in the event: the element's own mark is read.
    a.host.dataset.channel='3';a.scene(BOTH);a.ticks(pictures(LAYER_MOTION.chooseMs)+2);
    expect(a.last()).toEqual({scar:1,channels:[LEVEL.others,LEVEL.others,LEVEL.chosen]});
    a.scene(BOTH,'');a.ticks(pictures(LAYER_MOTION.chooseMs)+2);
    expect(a.last().channels).toEqual([LEVEL.unpicked,LEVEL.unpicked,LEVEL.unpicked]);
    a.control({layer:'Channels',enabled:false});a.ticks(pictures(LAYER_MOTION.comeMs)+2);
    expect(a.last()).toEqual({scar:1,channels:[0,0,0]});
    a.control({layer:'Channels',enabled:true});a.control({layer:'Scar',enabled:false});a.ticks(pictures(LAYER_MOTION.comeMs)+2);
    expect(a.last()).toEqual({scar:0,channels:[LEVEL.unpicked,LEVEL.unpicked,LEVEL.unpicked]});
    // A state the lists do not name shows no layer.
    a.control({layer:'Scar',enabled:true});a.scene('a state no list names');a.ticks(pictures(LAYER_MOTION.comeMs)+2);
    expect(a.last()).toEqual(NONE);
    // The screen is passed on for the accent of its view.
    expect(state.shown.at(-1)!.screen).toBe('FI-4');
    a.dispose();
  });
  it('the chosen channel brightens and the others dim over the choosing time, each step small: nothing blinks',()=>{
    const a=setup({data:{...CASE,heartState:BOTH}});a.ticks(2);state.arrived();a.ticks(pictures(LAYER_MOTION.comeMs)+2);
    const from=state.shown.length;a.scene(BOTH,'1');a.ticks(pictures(LAYER_MOTION.chooseMs)+2);
    const seen=state.shown.slice(from).map(s=>s.levels.channels),wrong:string[]=[];
    for(let i=1;i<seen.length;i++){
      if(seen[i][0]<seen[i-1][0])wrong.push('chosen dims at '+i);
      if(seen[i][1]>seen[i-1][1]||seen[i][2]>seen[i-1][2])wrong.push('another brightens at '+i);
    }
    expect(wrong).toEqual([]);expect(seen[1][0]).toBeLessThan(LEVEL.chosen);expect(seen.at(-1)).toEqual([LEVEL.chosen,LEVEL.others,LEVEL.others]);
    expect(state.shown.slice(from).every(s=>s.levels.scar===1)).toBe(true);
    a.dispose();
  });
  it('on a paused page a layer coming, going or being chosen is drawn for its own time, then nothing more',()=>{
    const a=setup({data:{...CASE,heartState:''}});a.ticks(5);state.arrived();
    a.control({transport:'pause',positionMs:212,speed:1});a.ticks(60);
    const still=state.draws;a.ticks(60);expect(state.draws).toBe(still);
    for(const [act,ms,end] of [
      [()=>a.scene(BOTH),LAYER_MOTION.comeMs,{scar:1,channels:[LEVEL.unpicked,LEVEL.unpicked,LEVEL.unpicked]}],
      [()=>a.scene(BOTH,'2'),LAYER_MOTION.chooseMs,{scar:1,channels:[LEVEL.others,LEVEL.chosen,LEVEL.others]}],
      [()=>a.control({layer:'Scar',enabled:false}),LAYER_MOTION.comeMs,{scar:0,channels:[LEVEL.others,LEVEL.chosen,LEVEL.others]}],
    ] as const){
      const before=state.draws;act();a.ticks(pictures(ms)+4);
      const drawn=state.draws-before;
      expect(drawn).toBeGreaterThanOrEqual(pictures(ms)-1);expect(drawn).toBeLessThanOrEqual(pictures(ms)+2);
      expect(a.last()).toEqual(end);
      const held=state.draws;a.ticks(60);expect(state.draws).toBe(held);
    }
    a.dispose();
  });
  it('on a paused page the map\'s arrival draws the layer in, and an ask that changes nothing draws nothing',()=>{
    const a=setup({data:{...CASE,heartState:SCAR}});a.ticks(5);a.control({transport:'pause',positionMs:212,speed:1});a.ticks(60);
    const still=state.draws;state.arrived();a.ticks(pictures(LAYER_MOTION.comeMs)+4);
    expect(state.draws).toBeGreaterThan(still);expect(a.last().scar).toBe(1);expect(a.mark()).toBe('scar');
    const held=state.draws;a.scene(SCAR);a.control({layer:'Channels',enabled:false});a.ticks(60);
    expect(state.draws).toBe(held);
    a.dispose();
  });
  it('with reduced motion every move is one short fade',()=>{
    const a=setup({reduced:true,data:{...CASE,heartState:''}});a.ticks(5);state.arrived();
    const from=state.shown.length;a.scene(SCAR);a.ticks(pictures(LAYER_MOTION.comeMs));
    const scar=state.shown.slice(from).map(s=>s.levels.scar),whole=scar.findIndex(v=>v===1);
    expect(whole).toBeGreaterThanOrEqual(pictures(LAYER_MOTION.reducedMs)-1);expect(whole).toBeLessThanOrEqual(pictures(LAYER_MOTION.reducedMs)+1);
    a.dispose();
  });
  it('under ?studyFrame=N the layers are taken at once: one picture for the state, one for a switch, one when the map arrives',()=>{
    const a=setup({search:'?studyFrame=19',data:{...CASE,heartState:BOTH,channel:'2'}});a.ticks(30);
    const still=state.draws;expect(a.last()).toEqual(NONE);
    state.arrived();a.ticks(30);
    expect(state.draws).toBe(still+1);expect(a.last()).toEqual({scar:1,channels:[LEVEL.others,LEVEL.chosen,LEVEL.others]});expect(a.mark()).toBe('scar channels');
    a.control({layer:'Scar',enabled:false});a.ticks(30);
    expect(state.draws).toBe(still+2);expect(a.last().scar).toBe(0);expect(a.mark()).toBe('channels');
    a.scene(SCAR);a.ticks(30);
    expect(state.draws).toBe(still+3);expect(a.last()).toEqual(NONE);expect(a.mark()).toBe('');
    // Asked again as it stands: nothing is drawn.
    a.scene(SCAR);a.control({layer:'Scar',enabled:false});a.ticks(30);expect(state.draws).toBe(still+3);
    a.dispose();
  });
  describe('the ready mark on a held page (?studyFrame=N): only when every layer the state asks for is drawn',()=>{
    const HELD='?studyFrame=19',ready=(a:{host:{dataset:Record<string,string>}})=>a.host.dataset.heartReady,waits=(a:{host:{dataset:Record<string,string>}})=>a.host.dataset.heartWaits;
    it('with a worker that answers late, the page is not ready at its first picture, nor when the answer comes, but when the picture that carries the layers is drawn',()=>{
      const a=setup({search:HELD,data:{...CASE,heartState:BOTH}});
      expect(state.draws).toBe(1);expect(ready(a)).toBeUndefined();
      a.ticks(120);expect(state.draws).toBe(1);expect(ready(a)).toBeUndefined();
      // The answer: the layers can be drawn now, and are asked. No picture carries them yet.
      state.arrived();expect(ready(a)).toBeUndefined();expect(a.mark()).toBe('');
      a.tick();expect(state.draws).toBe(2);expect(a.mark()).toBe('scar channels');expect(ready(a)).toBe('true');
      a.ticks(30);expect(state.draws).toBe(2);expect(ready(a)).toBe('true');a.dispose();
    });
    it('a state that asks no layer, and a switch that asks them all off, are ready at the first picture: nothing is owed',()=>{
      const none=setup({search:HELD,data:{...CASE,heartState:'a state no list names'}});expect(ready(none)).toBe('true');expect(waits(none)).toBeUndefined();none.dispose();
      const off=setup({search:HELD,data:{...CASE,heartState:SCAR}});expect(ready(off)).toBeUndefined();expect(waits(off)).toBe('loading');
      off.control({layer:'Scar',enabled:false});expect(ready(off)).toBe('true');expect(waits(off)).toBeUndefined();off.dispose();
    });
    it('a case the engine holds no wall for is ready as it stands: there is no scar of that case to draw',()=>{
      const a=setup({search:HELD,data:{...CASE,heartState:SCAR}});a.ticks(10);expect(ready(a)).toBeUndefined();expect(waits(a)).toBe('loading');
      state.never('no-wall');expect(ready(a)).toBe('true');expect(waits(a)).toBeUndefined();expect(a.mark()).toBe('');a.dispose();
    });
    it('while it waits the element says for what: the map and the places, then the picture that carries the layers',()=>{
      const a=setup({search:HELD,data:{...CASE,heartState:BOTH}});expect(waits(a)).toBe('loading');
      state.arrived();expect(waits(a)).toBe('not-drawn-yet');expect(ready(a)).toBeUndefined();
      a.tick();expect(waits(a)).toBeUndefined();expect(ready(a)).toBe('true');a.dispose();
    });
    for(const fault of LAYER_REASONS.filter(code=>REASON_CLASS[code]==='fault'&&code!=='no-heart'&&code!=='no-case'))
      it('a fault never says ready, and the element carries its code: '+fault,()=>{
        const a=setup({search:HELD,data:{...CASE,heartState:SCAR}});a.ticks(10);expect(ready(a)).toBeUndefined();
        state.never(fault);expect(ready(a)).toBeUndefined();expect(waits(a)).toBe(fault);
        a.ticks(600);expect(ready(a)).toBeUndefined();expect(waits(a)).toBe(fault);expect(a.mark()).toBe('');
        // A state that asks no layer owes nothing: the fault is not this picture's.
        a.scene('a state no list names');expect(ready(a)).toBe('true');expect(waits(a)).toBeUndefined();
        a.scene(SCAR);expect(ready(a)).toBeUndefined();expect(waits(a)).toBe(fault);a.dispose();
      });
    it('a state that asks a layer of a heart with no case is a fault: never ready, and the element says no-case',()=>{
      const bare=setup({search:HELD,data:{heartState:BOTH}});expect(ready(bare)).toBeUndefined();expect(waits(bare)).toBe('no-case');
      bare.ticks(600);expect(ready(bare)).toBeUndefined();expect(waits(bare)).toBe('no-case');bare.dispose();
      // Ended with the heart: the element does not go on saying what a scene that is gone waited for.
      expect(waits(bare)).toBeUndefined();
    });
    it('the mark goes off in the same call in which the scene receives the ask: no task, callback or picture between',()=>{
      const a=setup({search:HELD,data:{...CASE,heartState:SCAR}});state.arrived();a.tick();expect(ready(a)).toBe('true');
      const seen:(string|undefined)[]=[];
      // A listener after the scene's own, on the same event: it runs inside the same dispatch.
      a.host.addEventListener('priorbeat:scene',()=>seen.push(ready(a)));a.host.addEventListener('priorbeat:controls',()=>seen.push(ready(a)));
      a.scene(BOTH);expect(seen).toEqual([undefined]);expect(ready(a)).toBeUndefined();expect(waits(a)).toBe('not-drawn-yet');
      a.tick();expect(ready(a)).toBe('true');
      a.control({layer:'Channels',enabled:false});expect(seen).toEqual([undefined,undefined]);expect(waits(a)).toBe('not-drawn-yet');a.dispose();
    });
    it('a later screen or switch that changes the picture takes the mark off until that picture is drawn',()=>{
      const a=setup({search:HELD,data:{...CASE,heartState:SCAR}});state.arrived();a.tick();expect(ready(a)).toBe('true');
      a.scene(BOTH);expect(ready(a)).toBeUndefined();a.tick();expect(ready(a)).toBe('true');expect(a.mark()).toBe('scar channels');
      a.control({layer:'Channels',enabled:false});expect(ready(a)).toBeUndefined();a.tick();expect(ready(a)).toBe('true');expect(a.mark()).toBe('scar');
      // Asked again as it stands: the mark stays.
      a.scene(BOTH);expect(ready(a)).toBe('true');a.dispose();
    });
    it('a moving page is ready at its first picture, before the layers, and stays so',()=>{
      const a=setup({data:{...CASE,heartState:BOTH}});expect(state.draws).toBe(1);expect(ready(a)).toBe('true');
      a.ticks(20);state.arrived();expect(ready(a)).toBe('true');a.ticks(5);a.scene(SCAR);expect(ready(a)).toBe('true');
      a.control({transport:'pause',positionMs:212,speed:1});a.scene(BOTH);expect(ready(a)).toBe('true');
      // Nor does a fault hold a moving page's mark: the readout says the reason there.
      state.never('worker-failed');a.ticks(5);expect(ready(a)).toBe('true');expect(waits(a)).toBeUndefined();a.dispose();
    });
  });
  // Lead, 3:37 AM MT, 5 December 2026: "a worker failing on a moving page: the scene publishes the fault's code there too, on the
  // element as data-tissue-fault (on a held page as well; data-heart-waits stays as it is) ... The mark stays \"true\": the heart is drawn."
  describe('a fault\'s code on the element, data-tissue-fault: on a moving page and on a held one',()=>{
    type Page={host:{dataset:Record<string,string>}};
    const said=(a:Page)=>a.host.dataset.tissueFault,ready=(a:Page)=>a.host.dataset.heartReady,waits=(a:Page)=>a.host.dataset.heartWaits;
    for(const search of ['','?studyFrame=19'])for(const fault of LAYER_REASONS.filter(code=>REASON_CLASS[code]==='fault'&&code!=='no-heart'&&code!=='no-case'))
      it((search?'held':'moving')+': '+fault,()=>{
        const a=setup({search,data:{...CASE,heartState:SCAR}});a.ticks(10);expect(said(a)).toBeUndefined();
        state.never(fault);expect(said(a)).toBe(fault);a.ticks(60);expect(said(a)).toBe(fault);
        // The moving page's mark stays, and it waits for nothing; the held page's words are as they were.
        if(search){expect(ready(a)).toBeUndefined();expect(waits(a)).toBe(fault);}
        else{expect(ready(a)).toBe('true');expect(waits(a)).toBeUndefined();}
        // A state that asks no layer: the fault is not this picture's, and the element stops saying it.
        a.scene('a state no list names');expect(said(a)).toBeUndefined();
        a.scene(SCAR);expect(said(a)).toBe(fault);
        // Ended with the heart.
        a.dispose();expect(said(a)).toBeUndefined();
      });
    for(const search of ['','?studyFrame=19'])
      it((search?'held':'moving')+': a state that asks a layer of a heart with no case says no-case; one that waits, or owes nothing, says nothing',()=>{
        const bare=setup({search,data:{heartState:BOTH}});expect(said(bare)).toBe('no-case');bare.dispose();expect(said(bare)).toBeUndefined();
        const a=setup({search,data:{...CASE,heartState:SCAR}});a.ticks(5);expect(said(a)).toBeUndefined();
        state.never('no-wall');a.ticks(5);expect(said(a)).toBeUndefined();a.dispose();
      });
  });
  // The readout, version 2 (lead, 3:37 AM MT, 5 December 2026): tissue.layers and tissue.reason, from the scene's own variables.
  describe('the readout\'s tissue: the layers the last picture carried, and why none is drawn',()=>{
    const read=(a:{host:unknown})=>(a.host as {priorbeatReadout():ReadoutV2}).priorbeatReadout();
    const said=new Set<string>();
    for(const search of ['','?studyFrame=19']){
      const where=search?'held':'moving',asking=()=>setup({search,data:{...CASE,heartState:SCAR}});
      const says=(code:string,a:ReturnType<typeof setup>)=>{said.add(code);expect(read(a).tissue).toEqual({layers:[],reason:code});a.ticks(5);expect(read(a).tissue.reason).toBe(code);a.dispose();};
      it(where+': loading',()=>{const a=asking();a.ticks(3);says('loading',a);});
      for(const code of ['no-wall','map-failed','no-mesh','no-registration','worker-failed','no-term'])
        it(where+': '+code,()=>{const a=asking();a.ticks(3);state.never(code);says(code,a);});
      it(where+': no-heart',()=>{state.bare=true;says('no-heart',asking());});
      it(where+': no-case',()=>{says('no-case',setup({search,data:{heartState:SCAR}}));});
      it(where+': not-asked, by a state that asks no layer and by a switch that asks it off',()=>{
        const a=asking();a.control({layer:'Scar',enabled:false});expect(read(a).tissue.reason).toBe('not-asked');a.dispose();
        says('not-asked',setup({search,data:{...CASE,heartState:'a state no list names'}}));
      });
      it(where+': not-drawn-yet, then null with the names of the layers in the kit\'s order once a picture carries them',()=>{
        const a=setup({search,data:{...CASE,heartState:BOTH}});a.ticks(3);state.arrived();
        said.add('not-drawn-yet');expect(read(a).tissue).toEqual({layers:[],reason:'not-drawn-yet'});
        a.tick();expect(read(a).tissue).toEqual({layers:['scar','channels'],reason:null});
        a.control({layer:'Channels',enabled:false});a.ticks(2*pictures(LAYER_MOTION.comeMs)+2);expect(read(a).tissue).toEqual({layers:['scar'],reason:null});
        a.dispose();
      });
    }
    it('every code of the closed list has been said by a test above',()=>{expect([...said].sort()).toEqual([...LAYER_REASONS].sort());});
    it('a mark written on the element with no scene event changes nothing the readout says; the event does',()=>{
      const a=setup({data:{...CASE,heartState:SCAR}});a.ticks(3);
      const before=read(a);expect(before.route).toEqual({screen:'FI-4',section:'',heartState:SCAR,renderedState:'study'});expect(before.tissue.reason).toBe('loading');
      Object.assign(a.host.dataset,{screen:'another screen',section:'another section',heartState:'a state no list names',renderedState:'another word',tissueLayers:'scar',tissueFault:'no-term'});
      delete a.host.dataset.case;a.ticks(3);
      const after=read(a);expect(after.route).toEqual(before.route);expect(after.tissue).toEqual(before.tissue);
      // The same marks with the event: the scene takes them, and says so. Its own word for what it draws is its own.
      a.host.dispatchEvent(new CustomEvent('priorbeat:scene',{bubbles:true}));
      expect(read(a).route).toEqual({screen:'another screen',section:'another section',heartState:'a state no list names',renderedState:'study'});
      expect(read(a).tissue.reason).toBe('not-asked');
      // What the event itself carries is taken before the element's marks.
      a.host.dispatchEvent(new CustomEvent('priorbeat:scene',{bubbles:true,detail:{state:SCAR,case:'c-0417',screen:'FI-4',section:''}}));
      expect(read(a).route).toEqual(before.route);expect(read(a).tissue.reason).toBe('loading');a.dispose();
    });
    it('the readout is gone with the scene, and its argument\'s keys are a closed list',()=>{
      const a=setup({data:CASE}),host=a.host as unknown as {priorbeatReadout?(argument?:unknown):ReadoutV2};
      expect(host.priorbeatReadout!().version).toBe(2);expect(host.priorbeatReadout!({visible:true}).anchors.every(site=>site.visible!==undefined)).toBe(true);
      expect(()=>host.priorbeatReadout!({layers:true})).toThrow(TypeError);
      a.dispose();expect(host.priorbeatReadout).toBeUndefined();
    });
  });
  describe('the readout\'s frame.settled and the layers',()=>{
    const read=(a:{host:unknown})=>(a.host as {priorbeatReadout():ReadoutV2}).priorbeatReadout().frame.settled;
    const HELD='?studyFrame=19',ENVELOPE=120;
    it('held: false while a layer is waited for, true when the picture that carries it is drawn, false again when another is asked',()=>{
      const a=setup({search:HELD,data:{...CASE,heartState:SCAR}});expect(read(a)).toBe(false);a.ticks(10);expect(read(a)).toBe(false);
      state.arrived();expect(read(a)).toBe(false);a.tick();expect(read(a)).toBe(true);
      a.scene(BOTH);expect(read(a)).toBe(false);a.tick();expect(read(a)).toBe(true);a.dispose();
    });
    it('moving: false until the envelope of the view is worked out; false while a layer comes in; true when it is at its level',()=>{
      const a=setup({data:{...CASE,heartState:'a state no list names'}});expect(read(a)).toBe(false);a.ticks(ENVELOPE);expect(read(a)).toBe(true);
      a.scene(SCAR);expect(read(a)).toBe(false);a.ticks(10);expect(read(a)).toBe(false);
      state.arrived();a.ticks(3);expect(a.mark()).toBe('scar');expect(read(a)).toBe(false);
      a.ticks(pictures(LAYER_MOTION.comeMs)+2);expect(read(a)).toBe(true);a.dispose();
    });
    for(const search of ['',HELD])
      it((search?'held':'moving')+': a fault leaves it false for as long as the layer is asked; a case with no wall, and a state that asks no layer, owe nothing',()=>{
        const a=setup({search,data:{...CASE,heartState:SCAR}});a.ticks(ENVELOPE);expect(read(a)).toBe(false);
        state.never('worker-failed');a.ticks(600);expect(read(a)).toBe(false);
        a.scene('a state no list names');expect(read(a)).toBe(true);a.scene(SCAR);expect(read(a)).toBe(false);a.dispose();
        const none=setup({search,data:{...CASE,heartState:SCAR}});none.ticks(ENVELOPE);state.never('no-wall');expect(read(none)).toBe(true);none.dispose();
      });
  });
  it('ends the layers with the heart',()=>{
    const a=setup({data:CASE});a.ticks(3);a.dispose();expect(state.disposed).toBe(1);
  });
});
