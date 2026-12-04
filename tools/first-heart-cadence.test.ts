import {afterEach,expect,it,vi} from 'vitest';
import {mountVisitor} from '../src/core/visitor-runtime';
import type {DrawChange} from '../src/core/first-detail-step';
// Clock/DOM stand-ins only: exercise the real visitor scheduler WITHOUT
// instantiating WebGL. This does not claim any compositor or pixel evidence.
const calls=vi.hoisted(()=>[] as string[]);
vi.mock('../src/core/SceneCore',()=>({SceneCore:class{
  azimuth=0;setTier(){} size(){} setBeat(){} dispose(){}
  draw(f:number){calls.push('draw:'+f)} info(){return {fixture:{id:'cpu'},frame:0};}
}}));
vi.mock('../src/core/caseAtlasPreview',()=>({installCaseAtlasSource:()=>()=>{}}));
afterEach(()=>{vi.unstubAllGlobals();calls.length=0;});
for(const mode of ['moving','reduced','fixed'])it('applies real new detail only on existing visitor cadence: '+mode,()=>{
  class Observer{observe(){} disconnect(){}}
  const frames:FrameRequestCallback[]=[];
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{frames.push(f);return 1});
  vi.stubGlobal('cancelAnimationFrame',()=>{});vi.stubGlobal('location',{search:mode==='fixed'?'?studyFrame=37':''});
  vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('ResizeObserver',Observer);vi.stubGlobal('IntersectionObserver',Observer);
  vi.stubGlobal('matchMedia',(q:string)=>Object.assign(new EventTarget(),{matches:mode==='reduced'&&q.includes('reduced-motion')}));
  vi.stubGlobal('document',{hidden:false,createElement:()=>({setAttribute(){},style:{},remove(){}})});
  const host=Object.assign(new EventTarget(),{dataset:{},prepend(){},getBoundingClientRect:()=>({width:540,height:420})});
  let queue!:(change:DrawChange)=>void;
  const dispose=mountVisitor(host as unknown as HTMLElement,()=>{throw Error('CPU clock double cannot instantiate renderer')},q=>{queue=q;calls.push('first-sized')});
  const initial='draw:'+(mode==='fixed'?37:0);
  expect(calls).toEqual([initial,'first-sized']);expect(frames).toHaveLength(1);
  frames.shift()!(1000);
  if(mode==='moving')expect(calls).toEqual([initial,'first-sized',initial]);else expect(calls).toEqual([initial,'first-sized']);
  calls.length=0;
  queue({apply:()=>calls.push('swap'),presented:()=>calls.push('full'),failed:()=>calls.push('fail')});
  expect(calls).toEqual([]);expect(frames).toHaveLength(1);
  frames.shift()!(1001);
  if(mode==='moving'){
    expect(calls).toEqual([]);frames.shift()!(1100);
    expect(calls[0]).toBe('swap');expect(calls[1]).toMatch(/^draw:[1-9]/);expect(calls[2]).toBe('full');
  }else expect(calls).toEqual(['swap',initial,'full']);
  calls.length=0;frames.shift()!(1101);expect(calls).toEqual([]);dispose();
});
