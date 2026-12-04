// Always-loaded ownership/ordering only. The optional module injects the
// verifier on subscription; no registration pin, atlas or crypto import here.
import type {readWorldSample} from './presentation';
export type Reason='not-mounted'|'awaiting-draw'|'stale'|'resize'|'scene-reset'|'context-lost'|'context-restored'|
  'disposed'|'draw-failed'|'multi-sample'|'unsupported-fixture'|'unsupported-draw-set'|'unverified-surface'|
  'checking-surface'|'buffer-mismatch'|'snapshot-failed'|'unconfirmed-composition'|'hidden'|'detail-pending'|'detail-unconfirmed'|'case-preview';
const freeze=Object.freeze;
export const noSample=(reason:Reason)=>freeze({kind:'unavailable' as const,reason});
type Sample=ReturnType<typeof readWorldSample>;
type Stamp=Readonly<{canvasId:number;generation:number;serial:number;frame:number|null}>;
export type Presentation=Readonly<Stamp&Sample&{layout:'unavailable'}>;
export type Listener=(e:Presentation)=>void;
type Slot={id:number;generation:number;serial:number;ticket:number;owner:symbol|null;listeners:Set<Listener>;
  reader:typeof readWorldSample|null;latest:Presentation|null;reason:Reason};
let nextCanvas=0;
const slots=new WeakMap<HTMLCanvasElement,Slot>();
function slot(canvas:HTMLCanvasElement){
  let s=slots.get(canvas);if(!s){s={id:++nextCanvas,generation:0,serial:0,ticket:0,owner:null,
    listeners:new Set(),reader:null,latest:null,reason:'not-mounted'};slots.set(canvas,s);}return s;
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
  s.ticket++;s.reason=reason;s.latest=null;if(s.listeners.size)send(s,null,noSample(reason));
}
/** Subscription is the opt-in; no query forces a draw. Watch the actual
 * canvas (not the label panel or renderer DOM's last resize). */
export function subscribe(canvas:HTMLCanvasElement,listener:Listener,reader:typeof readWorldSample){
  const s=slot(canvas),wrapped:Listener=e=>listener(e);
  if(s.latest?.kind==='world-sample'&&(canvas.isConnected===false||canvas.ownerDocument?.hidden))invalidate(s,'hidden');
  s.listeners.add(wrapped);s.reader=reader;
  const e=s.latest??(s.latest=packet(s,null,noSample(s.reason)));call(wrapped,e);
  return ()=>{s.listeners.delete(wrapped);if(!s.listeners.size){
    s.ticket++;s.reader=null;if(s.owner)s.reason=s.latest?.kind==='unavailable'?s.latest.reason:'awaiting-draw';s.latest=null;
  }};
}
/** A retained snapshot is not a cache of the current view. Pass the object
 * received by the subscriber; a newer draw/reset/remount makes it stale. */
export function currentPresentation(canvas:HTMLCanvasElement,expected?:Presentation):Presentation{
  const s=slot(canvas);
  if(s.latest?.kind==='world-sample' && (canvas.isConnected===false || canvas.ownerDocument?.hidden))invalidate(s,'hidden');
  if(expected&&expected!==s.latest)return packet(s,null,noSample('stale'));
  return s.latest??packet(s,null,noSample(s.reason));
}
// Bind physical host changes to the owner that mounted it, never a successor.
export function bindHostReset(canvas:HTMLCanvasElement){
  const s=slots.get(canvas),owner=s?.owner;
  return (reason:Reason)=>{if(s && owner && s.owner===owner)invalidate(s,reason);};
}
/** Small per-core owner. The uninterested path updates only integer counters. */
export class PresentationSource{
  private readonly s:Slot;private readonly token=Symbol();private suspended=false;
  private lost=()=>{this.suspended=true;this.reset('context-lost');};
  private restored=()=>{if(this.active){this.suspended=false;this.s.generation++;this.reset('context-restored');}};
  constructor(private canvas:HTMLCanvasElement){
    const s=this.s=slot(canvas);s.owner=this.token;s.generation++;invalidate(s,'awaiting-draw');
    canvas.ownerDocument?.addEventListener?.('visibilitychange',this.hidden);
    canvas.addEventListener('webglcontextlost',this.lost);canvas.addEventListener('webglcontextrestored',this.restored);
  }
  private get active(){return this.s.owner===this.token;}
  get reader(){return this.active&&!this.suspended?this.s.reader:null;}
  private hidden=()=>{if(this.canvas.ownerDocument?.hidden)this.reset('hidden');};
  get hiddenOrDetached(){return this.canvas.isConnected===false || this.canvas.ownerDocument?.hidden;}
  begin(){
    if(!this.active)return -1;
    if(this.s.latest?.kind==='world-sample'){this.s.latest=null;this.s.reason='awaiting-draw';}
    return ++this.s.ticket;
  }
  reset(reason:Reason){if(this.active){if(reason==='context-lost')this.suspended=true;invalidate(this.s,this.suspended?'context-lost':reason);}}
  finish(ticket:number,frame:number,result:Sample|undefined){
    const s=this.s;if(!this.active||this.suspended)return;s.serial++;
    if(s.listeners.size)send(s,frame,ticket!==s.ticket?noSample('stale'):result??noSample('awaiting-draw'));
    else s.reason='awaiting-draw';
  }
  dispose(){
    this.canvas.ownerDocument?.removeEventListener?.('visibilitychange',this.hidden);
    this.canvas.removeEventListener('webglcontextlost',this.lost);this.canvas.removeEventListener('webglcontextrestored',this.restored);
    if(this.active){this.s.owner=null;invalidate(this.s,'disposed');}
  }
}
