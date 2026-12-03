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
for(const reduced of [false,true])it('the actual staged opening refines without consulting, waiting for or repainting the SVG; reduced='+reduced,async()=>{
  const events:string[]=[],host={dataset:{} as Record<string,string>};
  vi.stubGlobal('matchMedia',()=>({matches:reduced}));
  vi.stubGlobal('document',{getElementById:()=>{throw Error('Decoration must not own the tissue pipeline')},
    dispatchEvent:(e:Event)=>{events.push(e.type);return true;}});
  vi.stubGlobal('requestAnimationFrame',()=>{throw Error('Frame requested solely by decoration/refinement')});
  const change=new Promise<DrawChange>(r=>{control.queue=r;});
  const dispose=mountFirstHeart(host as unknown as HTMLElement);
  expect(host.dataset.surfaceDetail).toBeUndefined();control.lightDraw!();
  expect(host.dataset.surfaceDetail).toBe('light');expect(events).toEqual(reduced?['pb:first-resolved']:[]);
  const job=await change;expect(host.dataset.surfaceDetail).toBe('light');job.apply();
  expect(host.dataset.surfaceDetail).toBe('light');job.presented();expect(host.dataset.surfaceDetail).toBe('full');dispose();
});
