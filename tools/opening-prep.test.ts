import {afterEach,expect,it,vi} from 'vitest';
import * as T from 'three';
import config from '../config/showcase.json';
import {startLightPrep} from '../src/core/light-prep';
import {prepareFirstHeart} from '../src/core/first-heart';
import {unpackGeometry} from '../src/world/heart/unpack';
import type {mountVisitor} from '../src/core/visitor-runtime';
import * as projection from '../src/world/heart/read-projection';
const state=vi.hoisted(()=>({mount:vi.fn(),draw:null as (()=>void)|null,description:null as unknown}));
vi.mock('../src/core/visitor-runtime',()=>({mountVisitor:(...[,factory,afterDraw]:Parameters<typeof mountVisitor>)=>{
  state.mount();const atlas=factory(T,new T.Scene(),config,{heavy:false});state.description=atlas.describe();
  state.draw=()=>afterDraw!(vi.fn());return ()=>atlas.dispose();
}}));
afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();state.mount.mockClear();state.draw=null;});
class W{
  static node:W;packed?:ArrayBuffer;terminate=vi.fn();onmessage:((evt:{data:unknown})=>void)|null=null;
  onerror:((evt:{preventDefault():void})=>void)|null=null;onmessageerror:(()=>void)|null=null;
  constructor(){W.node=this;}
  postMessage(b:ArrayBuffer,transfer:ArrayBuffer[]){this.packed=structuredClone(b,{transfer});}
}
for(const mode of ['warm','late','error','invalid','invalid-content','blocked','reduce','skipped'])it('same actual staged atlas, no second decode on warm and no wait on cold: '+mode,()=>{
  const ctor=vi.fn(function(){if(mode==='blocked')throw Error('worker refused');return new W();});
  vi.stubGlobal('Worker',ctor);vi.stubGlobal('matchMedia',()=>({matches:mode==='reduce'}));
  vi.stubGlobal('document',{documentElement:{hasAttribute:()=>mode==='skipped'}});
  const cold=vi.spyOn(projection,'readProjection'),stage=prepareFirstHeart(),firstLight=vi.fn();
  expect(cold).not.toHaveBeenCalled();expect(state.mount).not.toHaveBeenCalled();
  expect(ctor).toHaveBeenCalledTimes(['reduce','skipped'].includes(mode)?0:1);
  const w=W.node,late=w?.onmessage;
  if(mode==='warm')w.onmessage!({data:unpackGeometry(new Uint8Array(w.packed!))});
  if(mode==='error')w.onerror!({preventDefault(){}});
  if(mode==='invalid')w.onmessage!({data:new Uint8Array(32)});
  if(mode==='invalid-content'){const data=new Uint8Array(32),v=new DataView(data.buffer);
    v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,data.length,true);w.onmessage!({data});}
  const stop=stage.mountFirstHeart({dataset:{}} as unknown as HTMLElement,firstLight);
  expect(state.mount).toHaveBeenCalledOnce();expect(state.description).toMatchObject({id:'phase-1-atlas-heart',chamberCount:0});
  expect(cold).toHaveBeenCalledTimes(mode==='warm'?0:1);expect(firstLight).not.toHaveBeenCalled();
  if(mode==='late'){late!({data:new Uint8Array(64)});expect(w.terminate).toHaveBeenCalledOnce();}
  stop();stage.dispose();
});
it('does not detach parent light/field bytes, resurrect a departure or accept the result twice',()=>{
  const all=Uint8Array.from([1,2,3,4,5,6]),part=all.subarray(1,4),w=new W();
  const prep=startLightPrep(part,()=>w as unknown as Worker),stale=w.onmessage!;
  expect([...all]).toEqual([1,2,3,4,5,6]);expect([...new Uint8Array(w.packed!)]).toEqual([2,3,4]);
  prep.dispose();stale({data:new Uint8Array(100)});expect(prep.take()).toBeUndefined();expect(w.terminate).toHaveBeenCalledOnce();
});
