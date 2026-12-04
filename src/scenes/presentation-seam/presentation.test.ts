import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import * as T from 'three';
import {readPinnedExterior} from '../../engine/registration/read-atlas.mjs';
import pin from '../../engine/registration/pin.json';
import cfg from '../../../config/showcase.json';
import {SceneCore} from '../../core/SceneCore';
import {currentPresentation,observePresentation,type Presentation} from '../../core/presentation';
import {beatSignals} from '../../world/heart/beat';
import {demo,resolveRoute,screenPath} from '../../app/routes';
import {emptyBook,sessionReducer} from '../../app/caseSession';
import {observeViewport,type ViewportContext} from './viewport';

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
    clippingPlanes=[];private target:T.WebGLRenderTarget|null=null;
    readonly lists=new WeakMap<T.Scene,{opaque:object[];transmissive:object[];transparent:object[]}>();
    renderLists={get:vi.fn((s:T.Scene)=>this.lists.get(s))};
    passes:string[]=[];failFinal=false;skipFinal=false;atWorld:null|((cam:T.PerspectiveCamera)=>void)=null;
    atPresent:null|(()=>void)=null;lastWorld:{projection:number[];view:number[];model:number[]}|null=null;
    constructor(private options:{canvas:HTMLCanvasElement}){}
    xr={isPresenting:false,enabled:false};shadowMap={autoUpdate:true};getClearColor(color:T.Color){return color.set(0);}getClearAlpha(){return 1;}
    getActiveCubeFace(){return 0;}getActiveMipmapLevel(){return 0;}
    setPixelRatio(){} setClearColor(){} clear(){} dispose(){}
    getContext=vi.fn(()=>this.gl);getScissorTest(){return false;}getRenderTarget(){return this.target;}
    setRenderTarget(t:T.WebGLRenderTarget|null){this.target=t;}
    setSize(w:number,h:number){this.options.canvas.width=this.gl.drawingBufferWidth=w;this.options.canvas.height=this.gl.drawingBufferHeight=h;}
    render(s:T.Scene,cam:T.Camera){
      s.updateMatrixWorld(true);cam.updateMatrixWorld(true);
      if(!this.target&&this.skipFinal)return;
      if(cam instanceof lib.PerspectiveCamera)this.atWorld?.(cam);
      const entries:T.Mesh[]=[];s.traverseVisible(o=>{if(o instanceof lib.Mesh)entries.push(o);});
      const opaque=entries.map(object=>({object,material:object.material,geometry:object.geometry,group:null}));
      this.lists.set(s,{opaque:opaque.filter(v=>!(v.material as T.Material).transparent),
        transparent:opaque.filter(v=>(v.material as T.Material).transparent),transmissive:[]});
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
import {mountVisitor} from '../../core/visitor-runtime';
import {placeProductHeart} from '../../core/early-hero';
import {watchCaseAtlas,readCaseAtlas} from '../../core/caseAtlasPreview';
import type {DrawChange} from '../../core/first-detail-step';
import {makeAtlasWith} from '../../world/heart/atlas-scene';
import {readProjection} from '../../world/heart/read-projection';
import {packedSubset} from '../../../tools/first-heart-assets.mjs';
import {readFileSync} from 'node:fs';

// Selected-source assets only. Use its own light/detail subset recipe and
// decoder. For these geometry/beat tests, no texture pixels are necessary.
const bytes=readFileSync(new URL('../../world/heart/geometry.field',import.meta.url));
const light=packedSubset(bytes,true),detail=packedSubset(bytes,false);
const fields=()=>({membrane:new T.DataTexture(),vascular:new T.DataTexture()});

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

function visitorInputs(){
  const gate=Object.assign(new EventTarget(),{matches:false});
  const box=vi.fn(()=>({width:400.25,height:300.75}));
  const doc=Object.assign(new EventTarget(),{hidden:false,createElement:()=>el,
    documentElement:{clientWidth:1000,clientHeight:800},defaultView:{visualViewport:null}});
  const el=Object.assign(new Canvas(),{ownerDocument:doc,isConnected:true,remove(){this.isConnected=false;},
    getBoundingClientRect:()=>({left:10,top:20,...box()}),
    toBlob:vi.fn((cb:(blob:Blob)=>void)=>cb(new Blob()))}); // no image encoding/readback
  const host=Object.assign(new EventTarget(),{parentNode:null as object|null,dataset:{screen:'PL-2',section:''},
    prepend(){},getBoundingClientRect:box});
  let fit!:()=>void,io!:(q:{isIntersecting:boolean}[])=>void,raf!:FrameRequestCallback;
  vi.stubGlobal('document',doc);vi.stubGlobal('location',{search:'?studyFrame=19'});vi.stubGlobal('devicePixelRatio',1);
  vi.stubGlobal('matchMedia',(q:string)=>q.includes('min-width')?gate:{matches:true});
  vi.stubGlobal('ResizeObserver',class{constructor(f:()=>void){fit=f;}observe(){}disconnect(){}});
  vi.stubGlobal('IntersectionObserver',class{constructor(f:typeof io){io=f;}observe(){}disconnect(){}});
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf=f;return 1;});vi.stubGlobal('cancelAnimationFrame',()=>{});
  const canvas=asCanvas(el),events:Presentation[]=[],unwatch=observePresentation(canvas,e=>events.push(e));
  const current=()=>currentPresentation(canvas),key=()=>el.onkeydown!({key:'ArrowRight',preventDefault(){}});
  const slot=()=>({appendChild(){host.parentNode=this;}} as unknown as HTMLElement);
  return {el,canvas,host,doc,gate,events,unwatch,current,key,slot,
    fit:()=>fit(),intersect:(yes:boolean)=>io([{isIntersecting:yes}]),tick:()=>raf(1000)};
}

describe('selected split visitor, actual atlas scene and input packing; no WebGL device',()=>{
  it('authenticates ordered light/full buffers at draw time; adding only the real hidden detail does not replace the exterior',async()=>{
    const complete=readProjection(T,bytes),outer=readProjection(T,light),hidden=readProjection(T,detail);
    expect([complete.length,outer.length,hidden.length]).toEqual([66,1,65]);
    expect(hidden.some(m=>m.name===pin.mesh)).toBe(false);
    for(const data of [outer,complete]){
      const canvas=asCanvas(new Canvas());let atlas!:ReturnType<typeof makeAtlasWith>;
      const core=new SceneCore(canvas,(t,s,c,o)=>atlas=makeAtlasWith(t,s,c,o,fields(),data));
      core.size(640,360,'visitor');core.setTier('balanced');core.draw(19);const prior=pending.length;
      const seen:Presentation[]=[];const off=observePresentation(canvas,e=>seen.push(e));
      core.draw(19);reason(seen.at(-1)!,'checking-surface');expect(pending).toHaveLength(prior+2);await settle();
      core.draw(19);const a=ready(seen.at(-1)!);expect(a.draw).toMatchObject({mesh:pin.mesh,positionsSha256:pin.positionsSha256,
        indicesSha256:pin.indicesSha256,triangles:149500});expect(a.beat).toMatchObject({time:19/cfg.film.fps,bpm:72});
      if(data===outer){
        atlas.refine(fields(),hidden);core.draw(19);const b=ready(seen.at(-1)!);
        expect(b.draw).toEqual(a.draw);expect(b.serial).toBe(a.serial+1);expect(pending).toHaveLength(prior+2);
      }
      const shell=atlas.organ.getObjectByName(pin.mesh) as T.Mesh;
      expect(atlas.presentationBeat(shell.clone())).toBeNull();
      const pos=shell.geometry.getAttribute('position') as T.BufferAttribute;pos.setX(0,pos.getX(0)+1);pos.needsUpdate=true;
      core.draw(19);reason(seen.at(-1)!,'checking-surface');await settle();
      core.draw(19);reason(seen.at(-1)!,'unverified-surface');off();core.dispose();
    }
  });
  it('retires physical slot moves, route, undersized, nonintersecting and document-hidden stages; real FI-4 floor stays on and refuses',async()=>{
    const v=visitorInputs(),host=v.host as unknown as HTMLElement,original=v.slot();
    const move=(slot:HTMLElement)=>placeProductHeart(slot,host,{},'','');move(original);
    const resolve=(screen:string)=>resolveRoute(screenPath(screen,demo));let route=resolve('PL-2'),epoch=1;
    const view=observeViewport(v.canvas,()=>({route,caseId:demo.slug,layoutEpoch:epoch,clip:{left:0,top:0,width:1000,height:800}}));
    const roi={left:0,top:0,width:20,height:20};
    // Product's real slot handoff and scene-event listener, without pretending
    // this CPU route change executed React navigation or a browser paint.
    const enter=(screen:string)=>{
      route=resolve(screen);epoch++;move(v.slot());v.host.dataset.screen=screen;v.host.dispatchEvent(new Event('priorbeat:scene'));
    };
    let atlas!:ReturnType<typeof makeAtlasWith>;
    const dispose=mountVisitor(host,(t,s,c,o)=>atlas=makeAtlasWith(t,s,c,o,fields(),readProjection(t,light)));
    await settle();v.key();const a=ready(v.current());expect(a.raster).toEqual([400,301]);
    expect(view.toClient(a,roi)).toMatchObject({ok:true,screen:'PL-2',layoutEpoch:1});
    move(original);expect(v.current()).toBe(a);
    move(v.slot());reason(v.current(),'scene-reset');v.key();ready(v.current());
    v.host.dispatchEvent(new Event('priorbeat:scene'));reason(v.current(),'scene-reset');v.key();ready(v.current());
    v.intersect(false);reason(v.current(),'hidden');v.key();reason(v.current(),'hidden');v.intersect(true);
    v.key();const beforeHide=ready(v.current());v.doc.hidden=true;v.doc.dispatchEvent(new Event('visibilitychange'));
    reason(v.current(),'hidden');v.key();reason(v.current(),'hidden');v.doc.hidden=false;
    expect(currentPresentation(v.canvas,beforeHide).kind).toBe('unavailable');v.key();ready(v.current());
    v.host.getBoundingClientRect.mockReturnValue({width:0,height:0});v.fit();reason(v.current(),'hidden');v.key();reason(v.current(),'hidden');
    v.host.getBoundingClientRect.mockReturnValue({width:500,height:300});v.fit();expect(ready(v.current()).raster).toEqual([500,300]);
    enter('FI-4');reason(v.current(),'scene-reset');v.key();const fi=ready(v.current());
    expect(fi.serial).toBeGreaterThan(a.serial);expect(view.toClient(a,roi).ok).toBe(false);
    expect(view.toClient(fi,roi)).toMatchObject({ok:true,screen:'FI-4',layoutEpoch:2,serial:fi.serial});
    v.gate.matches=true;v.gate.dispatchEvent(new Event('change'));
    reason(v.current(),'unsupported-draw-set');
    expect(atlas.root.parent!.getObjectByName('FI-4 rough floor · heart only')!.visible).toBe(true);
    enter('PL-2');const pl=ready(v.current());expect(view.toClient(pl,roi)).toMatchObject({ok:true,screen:'PL-2',layoutEpoch:3});
    dispose();reason(v.current(),'disposed');view.dispose();v.unwatch();
  });
  it('never promotes a 192-square Cases draw nor the restored stage while detail is waiting or has failed',async()=>{
    const v=visitorInputs();let queue!:(c:DrawChange)=>void;
    const dispose=mountVisitor(v.host as unknown as HTMLElement,(t,s,c,o)=>makeAtlasWith(t,s,c,o,fields(),readProjection(t,light)),q=>{queue=q;});
    await settle();v.key();const a=ready(v.current());
    const applied=vi.fn(),presented=vi.fn();queue({apply:applied,presented,failed:()=>{throw Error('unexpected');}});
    reason(v.current(),'detail-pending');const before=v.events.length;
    const stopRail=watchCaseAtlas(()=>{});await vi.waitFor(()=>expect(readCaseAtlas().state).toBe('ready'));
    expect(v.el.toBlob).toHaveBeenCalledOnce();expect(applied).not.toHaveBeenCalled();
    expect(v.events.slice(before).map(e=>e.kind==='unavailable'?e.reason:e.kind)).toEqual(['resize','case-preview','resize','detail-pending']);
    expect([v.el.width,v.el.height]).toEqual([400,301]);v.tick();const b=ready(v.current());
    expect(b.serial).toBe(a.serial+3);expect(b.frame).toBe(19);expect(applied).toHaveBeenCalledOnce();expect(presented).toHaveBeenCalledOnce();
    queue({apply:()=>{throw Error('incomplete detail');},presented:()=>{throw Error('must not mark full');},failed(){}});
    v.tick();reason(v.current(),'detail-unconfirmed');v.key();reason(v.current(),'detail-unconfirmed');
    stopRail();dispose();v.unwatch();
  });
});

// Only DOM layout is stubbed here, not route resolution or presentation
// identity. Fractional canvas/viewport from the published FI-4 wide DOM
// record at 4fc37ae; the outer figure was taller because of its caption.
const canvasBox={left:451.578125,top:154,width:928.40625,height:716.953125};
const pageBox={left:0,top:0,width:1920,height:1080};
const region={left:232,top:179.25,width:464,height:358.5};
function viewportFixture(){
  const domRect=vi.fn(()=>({...canvasBox}));
  const doc={documentElement:{clientWidth:1920,clientHeight:1080},
    defaultView:{visualViewport:{offsetLeft:0,offsetTop:0,width:1920,height:1080}}};
  const el=Object.assign(new Canvas(),{getBoundingClientRect:domRect,isConnected:true,ownerDocument:doc});
  const {core,canvas,r}=setup(asCanvas(el));
  core.size(928,717);
  const route=(code:string)=>resolveRoute(screenPath(code,demo));
  const session=sessionReducer(emptyBook(),{type:'enter',code:'FI-4'}).current!;
  const c={route:route('FI-4'),caseId:session.caseId,layoutEpoch:7,clip:{...pageBox}} satisfies ViewportContext;
  const context=vi.fn<()=>ViewportContext|null>(()=>c);
  const view=observeViewport(canvas,context);
  const now=()=>currentPresentation(canvas);
  const draw=()=>{core.draw(19);return ready(now());};
  const start=async()=>{core.draw(19);await settle();return draw();};
  return {el,canvas,core,r,domRect,doc,c,view,route,context,now,draw,start};
}

describe('same-presentation raster extent to viewport CSS',()=>{
  it('uses the emitting canvas rectangle and successful serial, not figure height, viewport, DPR or frame alone',async()=>{
    const {core,canvas,view,now,draw,start,context}=viewportFixture();
    expect(view.toClient(null,region)).toEqual({ok:false,reason:'no-frame'});
    expect(view.toClient(now(),region)).toEqual({ok:false,reason:'no-frame'});
    expect(context).not.toHaveBeenCalled();
    const a=await start();
    expect(view.toClient(a,region)).toEqual({ok:true,canvasId:a.canvasId,generation:a.generation,serial:a.serial,
      frame:19,caseId:demo.slug,screen:'FI-4',layoutEpoch:7,
      box:{left:683.6796875,top:333.23828125,width:464.203125,height:358.4765625}});
    const late=observeViewport(canvas,context); // its immediate replay has no same-draw DOM evidence
    expect(late.toClient(a,region).ok).toBe(false);
    expect(view.toClient({...a},region).ok).toBe(false); // matching scalar serial is insufficient
    const b=draw();expect(b.serial).toBe(a.serial+1);expect(b.frame).toBe(a.frame);
    expect(late.toClient(b,region).ok).toBe(true);
    expect(view.toClient(a,region).ok).toBe(false);
    const count=context.mock.calls.length;late.dispose();view.dispose();core.draw(19);
    expect(context).toHaveBeenCalledTimes(count);expect(view.toClient(b,region).ok).toBe(false);core.dispose();
  });
  it('rejects invalid/off-raster and partially clipped extents without clamping; checks layout and visual viewport',async()=>{
    const {view,start,draw,c,doc,core}=viewportFixture();let a=await start();
    for(const bad of [null,{...region,left:-.01},{...region,top:717},{...region,width:0},{...region,height:Infinity}])
      expect(view.toClient(a,bad)).toEqual({ok:false,reason:'outside-raster'});
    // Both endpoints of the full continuous raster may meet edges exactly.
    expect(view.toClient(a,{left:0,top:0,width:928,height:717})).toMatchObject({ok:true,box:canvasBox});
    c.clip.width=1000;a=draw();expect(view.toClient(a,region)).toEqual({ok:false,reason:'clipped'});
    expect(view.toClient(a,{...region,width:1}).ok).toBe(true);
    c.clip.width=1920;doc.documentElement.clientHeight=500;a=draw();
    expect(view.toClient(a,region)).toEqual({ok:false,reason:'clipped'});
    doc.documentElement.clientHeight=1080;doc.defaultView.visualViewport.offsetLeft=700;a=draw();
    expect(view.toClient(a,region)).toEqual({ok:false,reason:'clipped'});
    view.dispose();core.dispose();
  });
  it('retires observed stale case, route, epoch and moved DOM geometry even if values later return',async()=>{
    const {view,start,draw,c,route,domRect,el,context,core}=viewportFixture();let a=await start();
    c.route=route('PL-2');expect(view.toClient(a,region).ok).toBe(false);
    c.route=route('FI-4');expect(view.toClient(a,region).ok).toBe(false);
    c.route=route('PL-2');a=draw();expect(view.toClient(a,region)).toMatchObject({ok:true,screen:'PL-2'});
    c.caseId='other';expect(view.toClient(a,region).ok).toBe(false);
    a=draw();expect(view.toClient(a,region).ok).toBe(false);
    c.caseId=demo.slug;a=draw();c.layoutEpoch++;expect(view.toClient(a,region).ok).toBe(false);
    a=draw();domRect.mockImplementation(()=>({...canvasBox,top:canvasBox.top-1}));
    expect(view.toClient(a,region).ok).toBe(false);
    a=draw();el.width--;expect(view.toClient(a,region).ok).toBe(false);
    el.width++;a=draw();el.isConnected=false;expect(view.toClient(a,region).ok).toBe(false);
    el.isConnected=true;a=draw();context.mockImplementation(()=>{throw Error('owner removed');});
    expect(view.toClient(a,region).ok).toBe(false);
    view.dispose();core.dispose();
  });
  it('does not rebind after unavailable draws/reset; refuses missing aperture, foreign canvas, or unsupported route',async()=>{
    const {view,start,draw,c,context,core,canvas,r}=viewportFixture();const a=await start();
    core.resetPresentation();expect(view.toClient(a,region).ok).toBe(false);
    r.skipFinal=true;core.draw(19);expect(view.toClient(currentPresentation(canvas),region).ok).toBe(false);
    r.skipFinal=false;context.mockReturnValueOnce({...c,clip:null});const b=draw();
    expect(view.toClient(b,region).ok).toBe(false);
    c.route=resolveRoute('/unknown/');expect(view.toClient(draw(),region).ok).toBe(false);
    c.route=resolveRoute(screenPath('FI-4',demo));expect(view.toClient(draw(),region).ok).toBe(true);
    const foreign=viewportFixture();expect(view.toClient(await foreign.start(),region).ok).toBe(false);
    foreign.view.dispose();foreign.core.dispose();core.dispose();expect(view.toClient(a,region).ok).toBe(false);
    view.dispose();
  });
  it('does not return an old extent if acquiring current layout publishes a newer pose',async()=>{
    const {view,start,draw,c,context,core,now}=viewportFixture(),a=await start();
    context.mockImplementationOnce(()=>{draw();return c;});
    expect(view.toClient(a,region)).toEqual({ok:false,reason:'stale-layout'});
    const b=ready(now());expect(b.serial).toBe(a.serial+1);
    expect(view.toClient(b,region)).toMatchObject({ok:true,serial:b.serial});
    view.dispose();core.dispose();
  });
});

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
});
