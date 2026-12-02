import type {BufferAttribute,BufferGeometry,Object3D,PerspectiveCamera,Scene,WebGLRenderer} from 'three';
import pin from '../engine/registration/pin.json';

type Reason='not-mounted'|'awaiting-draw'|'stale'|'resize'|'scene-reset'|'context-lost'|'context-restored'|
  'disposed'|'draw-failed'|'multi-sample'|'unsupported-fixture'|'unsupported-draw-set'|'unverified-surface'|
  'checking-surface'|'buffer-mismatch'|'snapshot-failed'|'unconfirmed-composition';
type Beat=Readonly<{time:number;vent:number;atrial:number;bpm:number;strength:number;mechanics:readonly number[]}>;
export type PresentedFixture={presentationBeat?:(object:Object3D)=>Beat|null};
const freeze=Object.freeze;
const unavailable=(reason:Reason)=>freeze({kind:'unavailable' as const,reason});
type Sample=ReturnType<typeof readWorldSample>;
type Stamp=Readonly<{canvasId:number;generation:number;serial:number;frame:number|null}>;
export type Presentation=Readonly<Stamp&Sample&{layout:'unavailable'}>;
type Listener=(e:Presentation)=>void;
type Slot={id:number;generation:number;serial:number;ticket:number;owner:symbol|null;listeners:Set<Listener>;
  latest:Presentation|null;reason:Reason};
let nextCanvas=0;
const slots=new WeakMap<HTMLCanvasElement,Slot>();
function slot(canvas:HTMLCanvasElement){
  let s=slots.get(canvas);if(!s){s={id:++nextCanvas,generation:0,serial:0,ticket:0,owner:null,
    listeners:new Set(),latest:null,reason:'not-mounted'};slots.set(canvas,s);}return s;
}
const packet=(s:Slot,frame:number|null,value:Sample):Presentation=>freeze({
  canvasId:s.id,generation:s.generation,serial:s.serial,frame,layout:'unavailable' as const,...value});
const call=(fn:Listener,e:Presentation)=>{try{fn(e);}catch(error){globalThis.reportError?.(error);}};
function send(s:Slot,frame:number|null,value:Sample){
  const e=s.latest=packet(s,frame,value);
  for(const fn of [...s.listeners]){
    if(s.latest!==e)break; // reentrant dispose/reset/newer draw: never deliver out of order
    if(s.listeners.has(fn))call(fn,e);
  }
}
function invalidate(s:Slot,reason:Reason){
  s.ticket++;s.reason=reason;s.latest=null;if(s.listeners.size)send(s,null,unavailable(reason));
}
/** Subscription is the opt-in; no query forces a draw. Watch the actual
 * canvas (not the label panel or renderer DOM's last resize). */
export function observePresentation(canvas:HTMLCanvasElement,listener:Listener){
  const s=slot(canvas),wrapped:Listener=e=>listener(e);s.listeners.add(wrapped);
  const e=s.latest??(s.latest=packet(s,null,unavailable(s.reason)));call(wrapped,e);
  return ()=>{s.listeners.delete(wrapped);if(!s.listeners.size){
    if(s.owner)s.reason=s.latest?.kind==='unavailable'?s.latest.reason:'awaiting-draw';s.latest=null;
  }};
}
/** A retained snapshot is not a cache of the current view. Pass the object
 * received by the subscriber; a newer draw/reset/remount makes it stale. */
export function currentPresentation(canvas:HTMLCanvasElement,expected?:Presentation):Presentation{
  const s=slot(canvas);if(expected&&expected!==s.latest)return packet(s,null,unavailable('stale'));
  return s.latest??packet(s,null,unavailable(s.reason));
}
/** Small per-core owner. The uninterested path updates only integer counters. */
export class PresentationSource{
  private readonly s:Slot;private readonly token=Symbol();private suspended=false;
  private lost=()=>{this.suspended=true;this.reset('context-lost');};
  private restored=()=>{if(this.active){this.suspended=false;this.s.generation++;this.reset('context-restored');}};
  constructor(private canvas:HTMLCanvasElement){
    const s=this.s=slot(canvas);s.owner=this.token;s.generation++;invalidate(s,'awaiting-draw');
    canvas.addEventListener('webglcontextlost',this.lost);canvas.addEventListener('webglcontextrestored',this.restored);
  }
  private get active(){return this.s.owner===this.token;}
  get ownsCanvas(){return this.active;}
  get interested(){return this.active&&!this.suspended&&this.s.listeners.size>0;}
  begin(){return this.active?++this.s.ticket:-1;}
  reset(reason:Reason){if(this.active){if(reason==='context-lost')this.suspended=true;invalidate(this.s,this.suspended?'context-lost':reason);}}
  finish(ticket:number,frame:number,result:Sample|undefined){
    const s=this.s;if(!this.active||this.suspended)return;s.serial++;
    if(s.listeners.size)send(s,frame,ticket!==s.ticket?unavailable('stale'):result??unavailable('awaiting-draw'));
    else s.reason='awaiting-draw';
  }
  dispose(){
    this.canvas.removeEventListener('webglcontextlost',this.lost);this.canvas.removeEventListener('webglcontextrestored',this.restored);
    if(this.active){this.s.owner=null;invalidate(this.s,'disposed');}
  }
}

// Verify the actual indexed POSITION at most once per attribute/version.
// Web Crypto copies the digested bytes on that first check, never per draw.
// Async completion updates only its own entry; it cannot publish or revive a packet.
type PinCheck={pos:BufferAttribute;idx:BufferAttribute;pa:BufferAttribute['array'];ia:BufferAttribute['array'];
  pv:number;iv:number;state:'checking-surface'|'unverified-surface'|'verified'};
const authenticated=new WeakMap<BufferGeometry,PinCheck>();
function identity(g:BufferGeometry){
  const pos=g.attributes.position,idx=g.index;
  if(!pos||!('isBufferAttribute' in pos)||!idx||!(pos.array instanceof Float32Array)||!(idx.array instanceof Uint32Array)||
    pos.itemSize!==3||idx.itemSize!==1||pos.normalized||idx.normalized||pos.count!==74734||idx.count!==149500*3)
    return 'unverified-surface' as const;
  const prev=authenticated.get(g);
  if(prev&&prev.pos===pos&&prev.idx===idx&&prev.pa===pos.array&&prev.ia===idx.array&&prev.pv===pos.version&&prev.iv===idx.version)return prev.state;
  const check:PinCheck={pos,idx,pa:pos.array,ia:idx.array,pv:pos.version,iv:idx.version,state:'checking-surface'};
  authenticated.set(g,check);
  const digest=async(a:Float32Array|Uint32Array)=>{
    if(!(a.buffer instanceof ArrayBuffer))throw Error('Unsupported shared attribute');
    const bytes=await crypto.subtle.digest('SHA-256',new Uint8Array(a.buffer,a.byteOffset,a.byteLength));
    return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
  };
  void Promise.all([digest(pos.array),digest(idx.array)]).then(([p,i])=>{
    check.state=p===pin.positionsSha256&&i===pin.indicesSha256?'verified':'unverified-surface';
  },()=>{check.state='unverified-surface';});
  return check.state;
}
const matrix=(elements:readonly number[])=>freeze(Array.from(elements));
/** Read immediately AFTER the world pass returned, BEFORE the sum/present
 * camera is used. renderLists is Three r187's actual culled, sorted CPU list;
 * the counter delta checks renderer-accounted submissions, not GPU pixels. */
export function readWorldSample(r:WebGLRenderer,scene:Scene,camera:PerspectiveCamera,fixture:PresentedFixture,
  t:number,width:number,height:number,callsBefore:number,trianglesBefore:number){
  if(!fixture.presentationBeat)return unavailable('unsupported-fixture');
  const gl=r.getContext();
  if(gl.isContextLost())return unavailable('context-lost');
  if(gl.drawingBufferWidth!==width||gl.drawingBufferHeight!==height)return unavailable('buffer-mismatch');
  const rt=r.getRenderTarget(),vp=rt?.viewport;
  if(!rt||!vp||rt.width!==width||rt.height!==height||vp.x||vp.y||vp.z!==width||vp.w!==height||rt.scissorTest)
    return unavailable('buffer-mismatch');
  const list=r.renderLists.get(scene,0),item=list.opaque[0];
  if(list.opaque.length!==1||list.transmissive.length||list.transparent.length||!item?.geometry||
    item.group||item.object.name!==pin.mesh||scene.overrideMaterial||r.xr.isPresenting||r.getScissorTest()||
    r.clippingPlanes.length||camera.reversedDepth)return unavailable('unsupported-draw-set');
  const g=item.geometry,m=item.material,index=g.index;
  if(!index||g.drawRange.start!==0||g.drawRange.count<index.count||m.side!==0||m.transparent||
    m.opacity!==1||!m.depthWrite||!m.depthTest||!m.colorWrite||m.alphaTest||m.clippingPlanes?.length||
    r.info.render.calls-callsBefore!==1||r.info.render.triangles-trianglesBefore!==index.count/3)
    return unavailable('unsupported-draw-set');
  const beat=fixture.presentationBeat(item.object);
  if(!beat||beat.time!==t||beat.mechanics.length!==5)return unavailable('unsupported-fixture');
  const id=identity(g);if(id!=='verified')return unavailable(id);
  const object=item.object;
  if(object.matrixWorld.determinant()<=0)return unavailable('unsupported-draw-set');
  const projection=matrix(camera.projectionMatrix.elements),view=matrix(camera.matrixWorldInverse.elements),model=matrix(object.matrixWorld.elements);
  if(![...projection,...view,...model,t,beat.vent,beat.atrial,beat.bpm,beat.strength,...beat.mechanics].every(Number.isFinite))
    return unavailable('snapshot-failed');
  return freeze({kind:'world-sample' as const,boundary:'after-render-return' as const,samples:1 as const,index:0 as const,projection,view,model,
    raster:freeze([width,height]),beat:freeze({...beat,mechanics:freeze([...beat.mechanics])}),
    draw:freeze({mesh:object.name,objectId:object.uuid,geometryId:g.uuid,materialId:m.uuid,
      referenceGlbSha256:pin.glbSha256,positionsSha256:pin.positionsSha256,indicesSha256:pin.indicesSha256,triangles:index.count/3,draws:1})});
}
export type WorldSample=Sample;
export const noSample=unavailable;
