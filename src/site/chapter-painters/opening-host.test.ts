import {afterEach,expect,it,vi} from 'vitest';
import * as T from 'three';
import {withChapterPainters} from './host';
afterEach(()=>vi.unstubAllGlobals());
function rig(native?:{lit:boolean}){
  vi.stubGlobal('innerHeight',900);
  const section={querySelector:()=>null,getBoundingClientRect:()=>({top:0,height:900})};
  const main={hasAttribute:(s:string)=>s==='data-opening-set',querySelector:()=>section};
  const h=Object.assign(new EventTarget(),{dataset:{},closest:()=>main,getAttribute:()=>null,setAttribute:vi.fn(),removeAttribute:vi.fn(),
    ownerDocument:{getElementById:(id:string)=>native&&id==='pb-first-line'?{}:null,documentElement:{hasAttribute:(a:string)=>a==='data-opening-light'&&!!native?.lit}}});
  const scene=new T.Scene(),organ=new T.Group(),cavities=new T.Group(),vessels=new T.Group();scene.add(organ);organ.add(cavities,vessels);
  const shape=[...organ.children],update=vi.fn(),beforeSample=vi.fn(),base={update,beforeSample,dispose:vi.fn()};
  const sample=vi.fn(),hide=vi.fn(),dispose=vi.fn(),create=vi.fn(()=>({sample,hide,dispose})),load=vi.fn(async()=>({create}));
  const cut=vi.fn(async()=>({default:{description:'cut',poster:0,fullDetail:false,enter:()=>({update:vi.fn()})}}));
  const f=withChapterPainters(T,h as unknown as HTMLElement,{organ,vessels,cavities},{...base},72,()=>false,{'./S-3.painter.ts':cut},load);
  const route=(section:string)=>h.dispatchEvent(Object.assign(new Event('priorbeat:scene'),{detail:{section}}));
  const r={} as T.WebGLRenderer,c=new T.PerspectiveCamera(),draw=(format:string)=>f.beforeSample(r,c,format);
  return {f,route,load,cut,sample,hide,dispose,create,update,beforeSample,draw,shape,organ,r,c};
}
it('wraps only the registered visitor opening sample, loads on first visitor sample, restores original identity and native children on exit',async()=>{
  const a=rig();a.route('S-1');expect(a.f.beforeSample).not.toBe(a.beforeSample);expect(a.f.update).toBe(a.update);
  expect(a.load).not.toHaveBeenCalled();a.draw('visitor');expect(a.load).toHaveBeenCalledOnce();
  await Promise.resolve();a.draw('visitor');expect(a.sample).toHaveBeenCalledExactlyOnceWith(a.r,a.c);expect(a.beforeSample).toHaveBeenCalledTimes(2);
  a.route('');expect(a.f.beforeSample).toBe(a.beforeSample);expect(a.f.update).toBe(a.update);expect(a.hide).toHaveBeenCalled();
  expect(a.organ.children).toEqual(a.shape);a.f.dispose();expect(a.dispose).toHaveBeenCalledOnce();
});
it.each(['final','review','preview','case-preview'])('forwards %s unchanged once without fetching, sampling or showing the set',async format=>{
  const a=rig();a.route('S-1');a.draw(format);expect(a.load).not.toHaveBeenCalled();expect(a.create).not.toHaveBeenCalled();
  expect(a.beforeSample).toHaveBeenCalledExactlyOnceWith(a.r,a.c,format);expect(a.f.update).toBe(a.update);
  a.draw('visitor');await Promise.resolve();a.draw('visitor');a.beforeSample.mockClear();a.sample.mockClear();a.draw(format);
  expect(a.beforeSample).toHaveBeenCalledExactlyOnceWith(a.r,a.c,format);expect(a.sample).not.toHaveBeenCalled();expect(a.hide).toHaveBeenCalled();
});
it('does no set work before the native opening actually lights, then requests only on the next visitor sample',()=>{
  const native={lit:false},a=rig(native);a.route('S-1');a.draw('visitor');expect(a.beforeSample).toHaveBeenCalledOnce();expect(a.load).not.toHaveBeenCalled();
  native.lit=true;a.draw('final');expect(a.load).not.toHaveBeenCalled();a.draw('visitor');expect(a.load).toHaveBeenCalledOnce();
});
it('never loads the opening set off S-1; S-3 still loads its own cutaway once; empty, S-7, S-8, unknown and app routes load neither',()=>{
  const a=rig();for(const section of ['','S-7','S-8','S-999','IN-2','FI-4','HO-2','']){a.route(section);a.draw('visitor');}
  expect(a.cut).not.toHaveBeenCalled();a.route('S-3');a.draw('visitor');expect(a.cut).toHaveBeenCalledOnce();
  expect(a.load).not.toHaveBeenCalled();expect(a.sample).not.toHaveBeenCalled();a.f.dispose();
});
