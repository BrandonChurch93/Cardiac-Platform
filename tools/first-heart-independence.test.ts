import {afterEach,expect,it,vi} from 'vitest';
import * as T from 'three';
import config from '../config/showcase.json';
import type {mountVisitor} from '../src/core/visitor-runtime';
import type {DrawChange} from '../src/core/first-detail-step';
import {mountFirstHeart} from '../src/core/first-heart';
const control=vi.hoisted(()=>({lightDraw:null as (()=>void)|null,queue:null as ((c:DrawChange)=>void)|null}));
vi.mock('../src/core/visitor-runtime',()=>({mountVisitor:(...[,factory,afterDraw]:Parameters<typeof mountVisitor>)=>{
  const atlas=factory(T,new T.Scene(),config,{heavy:false});
  control.lightDraw=()=>afterDraw!(c=>control.queue!(c));
  return ()=>atlas.dispose();
}}));
afterEach(()=>{vi.unstubAllGlobals();control.lightDraw=null;control.queue=null;});
for(const reduced of [false,true])for(const linked of [false,true])it('the actual staged opening notifies only at a sized light draw; full refinement never polls or repaints the SVG; reduced='+reduced+' linked='+linked,async()=>{
  const events:string[]=[],host={dataset:{} as Record<string,string>};
  vi.stubGlobal('matchMedia',()=>({matches:reduced}));
  vi.stubGlobal('document',{getElementById:()=>{throw Error('Decoration must not own the tissue pipeline')},
    dispatchEvent:(e:Event)=>{events.push(e.type);return true;}});
  vi.stubGlobal('requestAnimationFrame',()=>{throw Error('Frame requested solely by decoration/refinement')});
  const change=new Promise<DrawChange>(r=>{control.queue=r;});
  const firstLight=vi.fn(()=>{expect(host.dataset.surfaceDetail).toBe('light');events.push('actual-light');});
  const dispose=mountFirstHeart(host as unknown as HTMLElement,linked?firstLight:undefined);
  expect(host.dataset.surfaceDetail).toBeUndefined();expect(firstLight).not.toHaveBeenCalled();control.lightDraw!();
  expect(host.dataset.surfaceDetail).toBe('light');expect(events).toEqual(linked?['actual-light']:reduced?['pb:first-resolved']:[]);
  const job=await change;expect(host.dataset.surfaceDetail).toBe('light');job.apply();
  expect(host.dataset.surfaceDetail).toBe('light');job.presented();expect(host.dataset.surfaceDetail).toBe('full');dispose();
});
