import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import * as T from 'three';
import {PLACEMENT_DEADLINE_MS as LIMIT,tissueLayers} from './tissue-layers';
import {PLACE_ATTRIBUTE} from './tissue-term';
import type {PlaceAnswer} from './tissue-place.worker';

class SilentWorker extends EventTarget{
  onmessage:((e:{data:PlaceAnswer})=>void)|null=null;
  onerror:((e:{preventDefault():void})=>void)|null=null;
  // A real EventTarget, without an onmessageerror property (as on Chromium 156).
  unreadable:EventListener|null=null;
  override addEventListener(type:string,fn:EventListener){super.addEventListener(type,fn);if(type==='messageerror')this.unreadable=fn;}
  override removeEventListener(type:string,fn:EventListener){super.removeEventListener(type,fn);if(type==='messageerror'&&this.unreadable===fn)this.unreadable=null;}
  postMessage=vi.fn();terminate=vi.fn();
  get detached(){return this.onmessage===null&&this.onerror===null&&this.unreadable===null;}
}
const result={data:{inside:new Float32Array([0,2,6])}};
function setup(throwOnPost=false){
  const organ=new T.Group(),geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));
  geo.setIndex(new T.BufferAttribute(new Uint32Array([0,1,2]),1));
  const muscle=new T.Mesh(geo,new T.MeshBasicMaterial());muscle.userData.layer='muscle';organ.add(muscle);
  const workers:SilentWorker[]=[];
  const layers=tissueLayers(T,organ,{
    map:async id=>id==='missing'?null:{data:new Uint8Array(4),width:1,height:1,depthMm:()=>0,member:()=>false},
    worker:()=>{const w=new SilentWorker();if(throwOnPost)w.postMessage.mockImplementation(()=>{throw Error('post');});
      workers.push(w);return w as unknown as Worker;},
  });
  const prepare=async(id='a')=>{const arrived=vi.fn(),never=vi.fn();layers.prepare(id,arrived,never);await Promise.resolve();return {arrived,never};};
  return {layers,workers,geo,prepare};
}
describe('one owner deadline per placement (not map loading, wave, or picture)',()=>{
  beforeEach(()=>vi.useFakeTimers());
  afterEach(()=>{vi.clearAllTimers();vi.useRealTimers();});
  it('silence remains loading until the last millisecond, then terminates once and publishes the existing fault without retrying',async()=>{
    const s=setup(),cb=await s.prepare(),w=s.workers[0],late=w.onmessage!;
    expect(LIMIT).toBe(300_000);expect(vi.getTimerCount()).toBe(1);
    vi.advanceTimersByTime(LIMIT-1);expect(s.layers.cannot()).toBe('loading');expect(w.terminate).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);expect(s.layers.cannot()).toBe('worker-failed');expect(s.layers.why()).toContain('300000 ms');
    expect(w.detached).toBe(true);expect(w.terminate).toHaveBeenCalledTimes(1);expect(cb.never).toHaveBeenCalledTimes(1);
    late(result);await s.prepare();vi.advanceTimersByTime(LIMIT);expect(s.workers).toHaveLength(1);
    expect(s.layers.ready()).toBe(false);expect(cb.arrived).not.toHaveBeenCalled();expect(s.geo.hasAttribute(PLACE_ATTRIBUTE)).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });
  it('accepts a slow success just before expiry; messages and timer cannot undo it',async()=>{
    const s=setup(),cb=await s.prepare(),w=s.workers[0],lateBad=w.unreadable!;
    vi.advanceTimersByTime(LIMIT-1);w.onmessage!(result);expect(w.detached).toBe(true);expect(vi.getTimerCount()).toBe(0);
    lateBad(new Event('messageerror'));vi.advanceTimersByTime(2*LIMIT);expect(s.layers.ready()).toBe(true);expect(s.layers.cannot()).toBeNull();
    expect(cb.arrived).toHaveBeenCalledTimes(1);expect(cb.never).not.toHaveBeenCalled();expect(w.terminate).toHaveBeenCalledTimes(1);
  });
  it.each(['messageerror','error','post-throw','registration-refusal','length-mismatch'] as const)('clears the deadline on %s and keeps the reason specific',async mode=>{
    const s=setup(mode==='post-throw'),cb=await s.prepare(),w=s.workers[0];
    if(mode==='messageerror')w.dispatchEvent(new Event('messageerror'));
    if(mode==='error')w.onerror!({preventDefault(){}});
    if(mode==='registration-refusal')w.onmessage!({data:{failed:'wrong mesh'}});
    if(mode==='length-mismatch')w.onmessage!({data:{inside:new Float32Array(1)}});
    expect(s.layers.cannot()).toBe(mode==='registration-refusal'||mode==='length-mismatch'?'no-registration':'worker-failed');
    expect(w.detached).toBe(true);expect(vi.getTimerCount()).toBe(0);vi.advanceTimersByTime(LIMIT);
    expect(w.terminate).toHaveBeenCalledTimes(1);expect(cb.never).toHaveBeenCalledTimes(1);expect(cb.arrived).not.toHaveBeenCalled();
  });
  it('disposal clears the deadline and even a previously queued reply or messageerror does nothing',async()=>{
    const s=setup(),cb=await s.prepare(),w=s.workers[0],reply=w.onmessage!,bad=w.unreadable!;
    s.layers.dispose();reply(result);bad(new Event('messageerror'));vi.advanceTimersByTime(LIMIT);expect(w.detached).toBe(true);
    expect(w.terminate).toHaveBeenCalledTimes(1);expect(vi.getTimerCount()).toBe(0);
    expect(cb.never).not.toHaveBeenCalled();expect(cb.arrived).not.toHaveBeenCalled();expect(s.layers.ready()).toBe(false);
  });
  it.each(['success','timeout'] as const)('a reused worker keeps its original deadline and reports %s to the current mapped case',async mode=>{
    const s=setup(),a=await s.prepare(),w=s.workers[0];
    vi.advanceTimersByTime(LIMIT-20);const b=await s.prepare('b');expect(s.workers).toHaveLength(1);expect(vi.getTimerCount()).toBe(1);
    if(mode==='success')w.onmessage!(result);else vi.advanceTimersByTime(20);
    expect(mode==='success'?b.arrived:b.never).toHaveBeenCalledTimes(1);expect(a.never).not.toHaveBeenCalled();expect(a.arrived).not.toHaveBeenCalled();
    expect(s.layers.cannot()).toBe(mode==='success'?null:'worker-failed');expect(vi.getTimerCount()).toBe(0);
  });
  it('the prior worker cannot overwrite no-wall, or change a subsequent worker or its timer',async()=>{
    const s=setup();await s.prepare();const prev=s.workers[0],late=prev.onmessage!,lateBad=prev.unreadable!;
    const missing=await s.prepare('missing');vi.advanceTimersByTime(LIMIT);
    expect(s.layers.cannot()).toBe('no-wall');expect(missing.never).toHaveBeenCalledTimes(1);
    const b=await s.prepare('b'),next=s.workers[1];late(result);lateBad(new Event('messageerror'));
    expect(next.terminate).not.toHaveBeenCalled();expect(vi.getTimerCount()).toBe(1);expect(s.layers.ready()).toBe(false);
    next.onmessage!(result);expect(b.arrived).toHaveBeenCalledTimes(1);expect(vi.getTimerCount()).toBe(0);
  });
});
