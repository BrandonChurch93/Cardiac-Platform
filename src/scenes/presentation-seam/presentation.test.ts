import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import * as T from 'three';
import {readPinnedExterior} from '../../engine/registration/read-atlas.mjs';
import pin from '../../engine/registration/pin.json';
import cfg from '../../../config/showcase.json';
import {SceneCore} from '../../core/SceneCore';
import {currentPresentation,observePresentation,type Presentation} from '../../core/presentation';
import {beatSignals} from '../../world/heart/beat';

// Only the renderer is replaced. No GL, browser, image, texture builder or
// raster. SceneCore.draw, the Three camera/scene graph, its sample loop, final
// quad call and observer are the shipping implementations. The fake records
// submitted items/counters and explicitly updates Three's matrices.
vi.mock('three',async original=>{
  const lib=await original<typeof import('three')>();
  return {...lib,WebGLRenderer:class{
    outputColorSpace='';toneMapping=0;toneMappingExposure=0;autoClear=true;
    info={autoReset:true,memory:{textures:0},render:{calls:0,triangles:0},reset:()=>{this.info.render.calls=0;this.info.render.triangles=0;}};
    gl={drawingBufferWidth:1,drawingBufferHeight:1,isContextLost:()=>false};
    clippingPlanes=[];xr={isPresenting:false};private target:T.WebGLRenderTarget|null=null;
    readonly lists=new WeakMap<T.Scene,{opaque:object[];transmissive:object[];transparent:object[]}>();
    renderLists={get:vi.fn((s:T.Scene)=>this.lists.get(s))};
    passes:string[]=[];failFinal=false;skipFinal=false;atWorld:null|((cam:T.PerspectiveCamera)=>void)=null;
    atPresent:null|(()=>void)=null;lastWorld:{projection:number[];view:number[];model:number[]}|null=null;
    setPixelRatio(){} setClearColor(){} clear(){} dispose(){}
    getContext=vi.fn(()=>this.gl);getScissorTest(){return false;}getRenderTarget(){return this.target;}
    setRenderTarget(t:T.WebGLRenderTarget|null){this.target=t;}
    setSize(w:number,h:number){this.gl.drawingBufferWidth=w;this.gl.drawingBufferHeight=h;}
    render(s:T.Scene,cam:T.Camera){
      s.updateMatrixWorld(true);cam.updateMatrixWorld(true);
      if(!this.target&&this.skipFinal)return;
      if(cam instanceof lib.PerspectiveCamera)this.atWorld?.(cam);
      const entries:T.Mesh[]=[];s.traverseVisible(o=>{if(o instanceof lib.Mesh)entries.push(o);});
      const opaque=entries.map(object=>({object,material:object.material,geometry:object.geometry,group:null}));
      this.lists.set(s,{opaque,transparent:[],transmissive:[]});
      for(const m of entries){this.info.render.calls++;this.info.render.triangles+=(m.geometry.index?.count??0)/3;}
      const isWorld=cam instanceof lib.PerspectiveCamera;
      this.passes.push(isWorld?'world':this.target?'accumulate':'present');
      if(isWorld&&entries.length)this.lastWorld={projection:cam.projectionMatrix.toArray(),
        view:cam.matrixWorldInverse.toArray(),model:entries[0].matrixWorld.toArray()};
      if(!this.target){if(this.failFinal)throw Error('fake presentation failure');this.atPresent?.();}
    }
  }};
});

const meshData=readPinnedExterior(),bc=cfg.heart.beat;
function mockAtlas(t:typeof T,scene:T.Scene){
  const g=new t.BufferGeometry().setAttribute('position',new t.BufferAttribute(meshData.positions.slice(),3))
    .setIndex(new t.BufferAttribute(meshData.indices.slice(),1));
  const shell=new t.Mesh(g,new t.MeshBasicMaterial()),root=new t.Group();shell.name=pin.mesh;
  root.position.set(1.7,-.9,.8);root.rotation.z=.035;root.add(shell);scene.add(root);
  let time=0,bpm=bc.restBpm;
  return {shell,update:(s:number)=>{time=s;},resize:(a:number)=>root.scale.setScalar(Math.min(1,a/.79)),
    dispose:()=>{},describe:()=>({id:'phase-1-atlas-heart',triangles:g.index!.count/3}),
    setBeat:(n:number)=>{bpm=n;},
    presentationBeat:vi.fn((o:T.Object3D)=>o!==shell?null:{time,...beatSignals(time,bc,bpm),bpm,strength:bc.referencePumpingStrength,
      mechanics:[bc.tipTurnDeg*Math.PI/180,bc.baseTurnDeg*Math.PI/180,bc.longAxisShortening,bc.ringToTipMm.septum,bc.ringToTipMm.sideWall]})};
}
vi.mock('../../world/heart',()=>({makeAtlasHeart:(t:typeof T,s:T.Scene)=>mockAtlas(t,s)}));
import {mountLiveHeart} from '../../core/visitor';

class Canvas extends EventTarget{
  style={cssText:'',cursor:''};width=1;height=1;tabIndex=0;
  onkeydown:((e:{key:string;preventDefault:()=>void})=>void)|null=null;
  setAttribute(){}setPointerCapture(){}
}
const asCanvas=(c:Canvas)=>c as unknown as HTMLCanvasElement;
type Fake={renderLists:{get:ReturnType<typeof vi.fn>};getContext:ReturnType<typeof vi.fn>;passes:string[];failFinal:boolean;skipFinal:boolean;
  atWorld:null|((c:T.PerspectiveCamera)=>void);atPresent:null|(()=>void);
  lastWorld:{projection:number[];view:number[];model:number[]}};
function setup(canvas=asCanvas(new Canvas())){
  let heart!:ReturnType<typeof mockAtlas>;
  const core=new SceneCore(canvas,(t,s)=>heart=mockAtlas(t,s));
  core.size(640,360);core.setTier('balanced');
  return {core,canvas,heart,r:core.renderer as unknown as Fake};
}
let pending:Promise<ArrayBuffer>[]=[];
beforeEach(()=>{
  pending=[];const actual=crypto.subtle.digest.bind(crypto.subtle);
  vi.spyOn(crypto.subtle,'digest').mockImplementation((alg,buf)=>{const job=actual(alg,buf);pending.push(job);return job;});
});
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
const settle=async()=>{await Promise.all(pending);await Promise.resolve();await Promise.resolve();};
const ready=(e:Presentation)=>{if(e.kind!=='world-sample')throw Error('Not ready: '+e.reason);return e;};
const reason=(e:Presentation,why:string)=>{expect(e).toMatchObject({kind:'unavailable',reason:why});expect(e).not.toHaveProperty('model');};

describe('real SceneCore.draw with no graphics device',()=>{
  it('does zero snapshot list reads/hash/beat accesses without subscribers; commits immutable world matrices only AFTER final pass',async()=>{
    const {core,canvas,heart,r}=setup();core.draw(6);expect(r.renderLists.get).not.toHaveBeenCalled();
    expect(r.getContext).not.toHaveBeenCalled();
    expect(heart.presentationBeat).not.toHaveBeenCalled();expect(pending).toHaveLength(0);
    const events:Presentation[]=[],passes:string[]=[];
    const stop=observePresentation(canvas,e=>{events.push(e);passes.push(r.passes.at(-1)??'none');});
    reason(events.at(-1)!,'awaiting-draw');core.draw(6);reason(events.at(-1)!,'checking-surface');
    expect(pending).toHaveLength(2);const count=events.length;await settle();expect(events).toHaveLength(count);
    // Distinguish the sampled projection from the later clearViewOffset projection.
    r.atWorld=cam=>cam.setViewOffset(640,360,.25,-.375,640,360);
    core.draw(6);const early=ready(events.at(-1)!);
    expect(early.serial).toBe(3);expect(early.frame).toBe(6);expect(early.layout).toBe('unavailable');
    expect(r.passes.slice(-3)).toEqual(['world','accumulate','present']);expect(passes.at(-1)).toBe('present');
    expect(early.projection).toEqual(r.lastWorld.projection);expect(early.projection).not.toEqual(core.camera.projectionMatrix.elements);
    expect(early.model).toEqual(r.lastWorld.model);expect(early.view).toEqual(r.lastWorld.view);
    expect(early.beat).toMatchObject({time:6/cfg.film.fps,...beatSignals(6/cfg.film.fps,bc)});
    expect(early.draw).toMatchObject({draws:1,triangles:149500,positionsSha256:pin.positionsSha256,indicesSha256:pin.indicesSha256});
    for(const obj of [early,early.projection,early.view,early.model,early.beat,early.beat.mechanics,early.draw,early.raster])
      expect(Object.isFrozen(obj)).toBe(true);
    core.azimuth=.41;core.setBeat(98);core.draw(6);const late=ready(events.at(-1)!);
    expect(late.serial).toBe(early.serial+1);expect(late.frame).toBe(early.frame);
    expect(late.view).not.toEqual(early.view);expect(late.beat.bpm).toBe(98);expect(early.beat.bpm).toBe(72);
    expect(pending).toHaveLength(2);reason(currentPresentation(canvas,early),'stale');
    core.size(260,630);reason(events.at(-1)!,'resize');reason(currentPresentation(canvas,late),'stale');
    r.atWorld=null;core.draw(6);const narrow=ready(events.at(-1)!);
    expect(narrow.raster).toEqual([260,630]);expect(narrow.model).not.toEqual(late.model);
    expect(narrow.canvasId).toBe(early.canvasId);expect(narrow.generation).toBe(early.generation);
    stop();const reads=r.renderLists.get.mock.calls.length;core.draw(6);expect(r.renderLists.get.mock.calls.length).toBe(reads);
    reason(currentPresentation(canvas,narrow),'stale');core.dispose();
  });
  it('refuses unsupported draws and malformed or mutated indexed surfaces, without sending asynchronously resolved stale evidence',async()=>{
    const {core,canvas,heart}=setup(),events:Presentation[]=[];observePresentation(canvas,e=>events.push(e));
    core.draw(3);reason(events.at(-1)!,'checking-surface');
    const p=heart.shell.geometry.getAttribute('position') as T.BufferAttribute;
    p.setX(0,p.getX(0)+1);p.needsUpdate=true;
    core.draw(3);reason(events.at(-1)!,'checking-surface');expect(pending).toHaveLength(4);
    await settle();expect(events.filter(e=>e.kind==='world-sample')).toHaveLength(0);
    core.draw(3);reason(events.at(-1)!,'unverified-surface');
    const other=heart.shell.clone();other.name='unregistered vessel';core.scene.add(other);
    core.draw(3);reason(events.at(-1)!,'unsupported-draw-set');other.visible=false;
    core.setTier('ultra');const n=heart.presentationBeat.mock.calls.length;core.draw(3);
    reason(events.at(-1)!,'multi-sample');expect(heart.presentationBeat.mock.calls.length).toBe(n);
    core.dispose();reason(events.at(-1)!,'disposed');
    const timing=new SceneCore(canvas,()=>({update(){},resize(){},describe:()=>({}),dispose(){}}));
    timing.setTier('balanced');timing.draw(3);reason(events.at(-1)!,'unsupported-fixture');timing.dispose();
  });
  it('keeps failed presentations and out-of-order/disposed owners from reporting a successful old pose',async()=>{
    const {core,canvas,r}=setup(),a:Presentation[]=[],b:Presentation[]=[];
    observePresentation(canvas,e=>{a.push(e);if(e.kind==='world-sample'&&e.frame===3)core.resetPresentation();});
    observePresentation(canvas,e=>b.push(e));core.draw(2);await settle();core.draw(2);
    const first=ready(a.at(-1)!);r.failFinal=true;expect(()=>core.draw(3)).toThrow('fake presentation failure');
    reason(a.at(-1)!,'draw-failed');expect(a.at(-1)!.serial).toBe(first.serial);
    reason(currentPresentation(canvas,first),'stale');r.failFinal=false;r.skipFinal=true;core.draw(3);
    reason(a.at(-1)!,'unconfirmed-composition');expect(a.at(-1)!.serial).toBe(first.serial);
    r.skipFinal=false;core.draw(3);
    reason(a.at(-1)!,'scene-reset');reason(b.at(-1)!,'scene-reset');
    expect(b.some(e=>e.kind==='world-sample'&&e.frame===3)).toBe(false);
    r.atPresent=()=>{r.atPresent=null;core.resetPresentation();};core.draw(4);reason(b.at(-1)!,'stale');
    canvas.dispatchEvent(new Event('webglcontextlost'));reason(b.at(-1)!,'context-lost');
    const lost=b.at(-1)!;core.draw(3);expect(currentPresentation(canvas)).toBe(lost);
    canvas.dispatchEvent(new Event('webglcontextrestored'));reason(b.at(-1)!,'context-restored');
    core.draw(4);const after=ready(b.at(-1)!);expect(after.generation).toBeGreaterThan(first.generation);
    const next=setup(canvas);expect(b.at(-1)!.generation).toBeGreaterThan(after.generation);
    const seen=b.length,draws=r.passes.length;core.draw(99);core.size(1,1);core.dispose();
    expect(r.passes).toHaveLength(draws);expect(b).toHaveLength(seen);
    next.core.draw(5);await settle();next.core.draw(5);expect(ready(b.at(-1)!).serial).toBeGreaterThan(after.serial);
    next.core.dispose();reason(b.at(-1)!,'disposed');reason(currentPresentation(canvas,after),'stale');
  });
  it('replays a compact numerical event receipt; reentrant newer draw cannot be overtaken by an older callback',async()=>{
    const {core,canvas,heart,r}=setup(),log:Presentation[]=[],second:Presentation[]=[];
    core.draw(6);let reenter=false;
    observePresentation(canvas,e=>{log.push(e);if(reenter&&e.kind==='world-sample'){reenter=false;core.azimuth=.3;core.draw(6);}});
    observePresentation(canvas,e=>second.push(e));core.draw(6);await settle();reenter=true;core.draw(6);
    const readyEvents=second.filter(e=>e.kind==='world-sample');
    expect(readyEvents.map(e=>e.serial)).toEqual([4]);
    core.size(280,490);core.draw(6);core.scene.add(heart.shell.clone());core.draw(6);r.skipFinal=true;core.draw(6);core.dispose();
    const stable=log.map(e=>e.kind==='unavailable'?{serial:e.serial,frame:e.frame,status:e.reason}:{
      serial:e.serial,frame:e.frame,status:e.kind,layout:e.layout,raster:e.raster,vent:e.beat.vent,atrial:e.beat.atrial,
      projection:e.projection,view:e.view,model:e.model,mesh:e.draw.mesh,triangles:e.draw.triangles});
    const receipt={scope:'CPU only: shipping draw/visitor seam, fake renderer and adapter; no pixels or DOM paint',base:'5ff8df071cfbf51526401d64d855c905eba6d568',
      defaultConsumer:false,actualGpuResult:null,actualLayoutEpoch:null,events:stable};
    await expect(JSON.stringify(receipt,(_k,v)=>typeof v==='number'?Math.round(v*1e8)/1e8:v,2)+'\n').toMatchFileSnapshot('./measured.json');
  });
});

it('uses actual visitor mount, route reset, key-orbit and resize paths without a DOM layout guess or forced render',async()=>{
  const c=new Canvas(),canvas=asCanvas(c);let fit!:()=>void;
  const host=Object.assign(new EventTarget(),{prepend:vi.fn(),dataset:{} as Record<string,string>,getBoundingClientRect:vi.fn(()=>({width:400.25,height:300.75}))});
  vi.stubGlobal('document',{createElement:()=>canvas,hidden:false});vi.stubGlobal('location',{search:'?studyFrame=19'});
  vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('matchMedia',()=>({matches:true}));
  vi.stubGlobal('ResizeObserver',class {constructor(fn:()=>void){fit=fn;}observe(){}disconnect(){}});
  vi.stubGlobal('IntersectionObserver',class {observe(){}disconnect(){}});
  vi.stubGlobal('requestAnimationFrame',()=>1);vi.stubGlobal('cancelAnimationFrame',()=>{});
  const events:Presentation[]=[];observePresentation(canvas,e=>events.push(e));reason(events.at(-1)!,'not-mounted');
  const dispose=mountLiveHeart(host as unknown as HTMLElement);
  reason(events.at(-1)!,'checking-surface');await settle();
  c.onkeydown!({key:'ArrowRight',preventDefault(){}});const a=ready(events.at(-1)!);expect(a.frame).toBe(19);
  expect(host.getBoundingClientRect).toHaveBeenCalledTimes(1);expect(a.layout).toBe('unavailable');
  host.dispatchEvent(new Event('priorbeat:scene'));reason(events.at(-1)!,'scene-reset');
  c.onkeydown!({key:'Home',preventDefault(){}});const home=ready(events.at(-1)!);expect(home.view).not.toEqual(a.view);
  host.getBoundingClientRect.mockReturnValue({width:281.5,height:439.25});fit();
  const small=ready(events.at(-1)!);expect(small.raster).toEqual([282,439]);expect(small.serial).toBeGreaterThan(home.serial);
  expect(small.frame).toBe(home.frame);expect(small).not.toHaveProperty('rect');expect(small.layout).toBe('unavailable');
  dispose();reason(events.at(-1)!,'disposed');
});
