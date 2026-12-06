import {expect,it,vi} from 'vitest';
import * as T from 'three';
import {outside} from '../app/sliceMesh';
import {initial,reading,STRUCTURE_SET} from './structure-measure';
import {structureMode,withStructureView} from './structure-view';
const route=(screen='FI-9',heartState='slice',caseId='c-0417')=>({screen,heartState,caseId,section:''});
it('gates both Structure modes by case, requested state and app route, without a chapter painter',()=>{
  expect(structureMode(route())).toBe('slice');expect(structureMode(route('FI-10','measure'))).toBe('measure');
  for(const a of [route('FI-9','measure'),route('FI-7','flow'),route('FI-9','slice','c-0419'),{...route(),section:'S-3'}])expect(structureMode(a)).toBeNull();
});
function rig(){
  const host=Object.assign(new EventTarget(),{dataset:{} as Record<string,string>});
  const organ=new T.Group(),cavities=new T.Group();organ.add(cavities);cavities.visible=false;
  const material=new T.MeshPhysicalMaterial(),g=new T.BoxGeometry(50,72,48);
  const shell=new T.Mesh(g,material);shell.name=outside;organ.add(shell);
  const refine=()=>{for(let i=0;i<4;i++){const m=new T.Mesh(new T.BoxGeometry(37-i*5,42-i*6,39-i*4),material);m.name='chamber '+i;cavities.add(m);}};
  const pointAtTime=vi.fn((p:T.Vector3,t:number,out=new T.Vector3())=>out.copy(p).multiplyScalar(1+t/10));
  let a=route();const original={beforeSample:vi.fn((_r:unknown,_c:unknown,_f:string)=>{}),dispose:vi.fn(),update:vi.fn((_s:number)=>{})};
  const v=withStructureView(T,host as unknown as HTMLElement,{organ,cavities,pointAtTime},original,()=>a);
  const sample=(format='visitor',seconds=0)=>{v.update(seconds);v.beforeSample(null!,null!,format);};
  const change=(key:string,value:number,screen=a.screen)=>host.dispatchEvent(new CustomEvent(STRUCTURE_SET,{detail:{key,value,caseId:a.caseId,screen}}));
  return {host,organ,material,g,shell,refine,pointAtTime,original,sample,change,mode:(s:string,m:string)=>a=route(s,m),end:v.dispose};
}
it('waits for all four cavities and prepares no slice from a partial fixture',()=>{
  const r=rig();r.sample();expect(r.host.dataset.structure).toBe('preparing');expect(r.shell.material).toBe(r.material);
  expect(r.organ.getObjectByName('Structure / atlas section')).toBeUndefined();
  r.refine();r.sample();expect(r.host.dataset.structure).toBe('slice');expect(r.shell.geometry).toBe(r.g);
  expect(r.shell.visible).toBe(true);expect(r.shell.material).not.toBe(r.material);expect(reading(r.host)).toMatchObject({ready:true,mm:null});
  r.end();
});
it('withdraws from card and film formats, restores before another scene reads, and never disposes borrowed data',()=>{
  const r=rig();r.refine();const originalMaterial=vi.spyOn(r.material,'dispose'),originalGeometry=vi.spyOn(r.g,'dispose');
  r.sample();const clone=r.shell.material,retired=vi.spyOn(clone,'dispose'),surface=r.organ.getObjectByName('Structure / atlas section')!;
  for(const f of ['case-preview','preview','film']){r.sample(f);expect(surface.visible).toBe(false);expect(r.shell.material).toBe(r.material);}
  r.sample();expect(r.shell.material).toBe(clone);r.host.dispatchEvent(new Event('priorbeat:scene'));expect(r.shell.material).toBe(r.material);
  r.mode('FI-4','wave');r.sample();expect(r.organ.children).not.toContain(surface);expect(reading(r.host)).toBeUndefined();
  expect(retired).toHaveBeenCalledOnce();expect(r.host.dataset.structure).toBeUndefined();r.end();
  expect(originalMaterial).not.toHaveBeenCalled();expect(originalGeometry).not.toHaveBeenCalled();expect(r.original.dispose).toHaveBeenCalledOnce();
});
it('measures exact posed anchors using the caller’s sample, with a stale control ignored',()=>{
  const r=rig();r.refine();r.mode('FI-10','measure');r.sample('visitor',0);const atRest=reading(r.host)!.mm!;
  expect(atRest).toBeGreaterThan(0);r.sample('visitor',1);expect(r.pointAtTime.mock.calls.slice(-3).map(c=>c[1])).toEqual([1,1,1]);
  expect(Math.abs(reading(r.host)!.mm!-1.1*atRest)).toBeLessThan(.11);
  r.change('a',100);r.sample();expect(reading(r.host)?.a).toBe(100);expect(reading(r.host)?.mm).not.toBe(atRest);
  r.change('depth',0,'FI-9');r.sample();expect(reading(r.host)?.depth).toBe(initial.depth);
  r.mode('FI-7','flow');r.sample();r.mode('FI-10','measure');r.sample();expect(reading(r.host)?.a).toBe(initial.a);r.end();
});
