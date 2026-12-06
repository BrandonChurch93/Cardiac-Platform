import {afterEach,expect,it,vi} from 'vitest';
import * as T from 'three';
import type {Painter,Studio} from './contract';
import {withChapterPainters} from './host';
import {assemblyOrder} from './S-2.painter';
import {outside} from '../../app/sliceMesh';

afterEach(()=>vi.unstubAllGlobals());
function rig(loader:()=>Promise<{default:Painter}>){
  vi.stubGlobal('innerHeight',1000);
  let top=0;
  const host=Object.assign(new EventTarget(),{dataset:{} as Record<string,string>,getAttribute:()=>null,
    setAttribute:vi.fn(),removeAttribute:vi.fn(),closest:()=>({querySelector:()=>({getBoundingClientRect:()=>({top,height:1000})})})});
  const organ=new T.Group(),vessels=new T.Group(),cavities=new T.Group();organ.add(cavities,vessels);cavities.visible=vessels.visible=false;
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));geometry.setIndex([0,1,2]);
  const material=new T.MeshBasicMaterial(),shell=new T.Mesh(geometry,material);shell.name=outside;
  shell.userData={restSpace:'heart-local millimetres',layer:'exterior'};organ.add(shell);
  const artery=shell.clone(),vein=shell.clone();artery.name='artery A';vein.name='vein B';vessels.add(artery,vein);
  const base={update:vi.fn((_s:number)=>{}),beforeSample:vi.fn((_r:T.WebGLRenderer,_c:T.PerspectiveCamera,_f:string)=>{}),dispose:vi.fn()};
  const fixture=withChapterPainters(T,host as unknown as HTMLElement,{organ,vessels,cavities},{...base},72,()=>true,{'./S-2.painter.ts':loader});
  const route=(section:string,caseId='demo')=>host.dispatchEvent(Object.assign(new Event('priorbeat:scene'),{detail:{section,case:caseId}}));
  const draw=(s=1,format='visitor')=>{fixture.update(s);fixture.beforeSample({} as T.WebGLRenderer,{} as T.PerspectiveCamera,format)};
  return {host,organ,cavities,vessels,shell,artery,vein,material,base,geometry,fixture,route,draw,scroll:(y:number)=>{top=y}};
}
function definition(enter:Painter['enter'],fullDetail=false):Painter{return {description:'A registered section',poster:.4,fullDetail,enter}}
it('without a registered opening set, keeps the original sample functions and imports nothing for S1, unknown chapters and every application route',()=>{
  const load=vi.fn(),r=rig(load);
  for(const chapter of ['S-1','','S-3','S-7','S-8','../../file']){
    r.route(chapter);expect(r.fixture.update).toBe(r.base.update);expect(r.fixture.beforeSample).toBe(r.base.beforeSample);
    r.draw();expect(r.organ.children).toHaveLength(3);
  }
  expect(load).not.toHaveBeenCalled();r.fixture.dispose();expect(r.base.dispose).toHaveBeenCalledOnce();
});
it('does not draw after a route event or import (held-page contract); installs on the next authorized sample only',async()=>{
  const update=vi.fn(),enter=vi.fn(()=>({update})),r=rig(async()=>({default:definition(enter,true)}));
  r.route('S-2');await Promise.resolve();expect(r.base.beforeSample).not.toHaveBeenCalled();expect(enter).not.toHaveBeenCalled();
  r.draw();expect(enter).not.toHaveBeenCalled();r.cavities.add(new T.Group());r.draw(1);
  expect(enter).toHaveBeenCalledOnce();expect(update).toHaveBeenCalledWith({seconds:1,delta:0,beatPhase:expect.closeTo(.2),progress:.48,reduced:false,held:true,fullDetail:true});
  r.scroll(-900);r.draw(1.1);expect(update.mock.lastCall![0].progress).toBe(1);
  r.scroll(1000);r.draw(1.2);expect(update.mock.lastCall![0].progress).toBe(0);
  vi.stubGlobal('matchMedia',()=>({matches:true}));r.draw(2);r.scroll(-900);r.draw(8);
  expect(update.mock.calls.at(-2)).toEqual(update.mock.lastCall);expect(update.mock.lastCall![0]).toEqual({seconds:0,delta:0,beatPhase:0,progress:.4,reduced:true,held:true,fullDetail:true});
  r.fixture.dispose();
});
it('suspends the whole story treatment for thumbnails and restores leased native state and owned resources on exit',async()=>{
  let studio:Studio;const dispose=vi.fn(),leave=vi.fn(),r=rig(async()=>({default:definition(s=>{
    studio=s;s.own({dispose});const prefix=s.skin(outside,new Uint32Array([0,1,2]));
    return {update(){s.visible(outside,false);s.visible('artery A',true);prefix(1)},leave};
  })}));
  r.route('S-2');await Promise.resolve();r.draw();expect(r.shell.visible).toBe(false);expect(r.vessels.visible).toBe(true);expect(r.vein.visible).toBe(false);
  const shadow=studio!.group.children[0] as T.Mesh;expect(shadow.geometry.getAttribute('position')).toBe(r.geometry.getAttribute('position'));
  const snapshot=studio!.parts[0].snapshot();snapshot.xyz[0]=99;snapshot.index[0]=2;
  expect(r.geometry.getAttribute('position').getX(0)).toBe(0);expect(r.geometry.index!.getX(0)).toBe(0);
  expect(shadow.material).toBe(r.material);expect(shadow.geometry.index).not.toBe(r.geometry.index);
  r.draw(0,'case-preview');expect(studio!.group.visible).toBe(false);expect(r.shell.visible).toBe(true);expect(r.vessels.visible).toBe(false);
  r.draw();expect(r.shell.visible).toBe(false);r.route('');expect(r.organ.children).toHaveLength(3);expect(r.shell.visible).toBe(true);
  expect(r.vessels.visible).toBe(false);expect(r.vein.visible).toBe(true);expect(studio!.signal.aborted).toBe(true);
  expect(r.fixture.beforeSample).toBe(r.base.beforeSample);expect(r.geometry.getAttribute('position').count).toBe(3);
  expect(leave).toHaveBeenCalledOnce();expect(dispose).toHaveBeenCalledOnce();r.fixture.dispose();expect(dispose).toHaveBeenCalledOnce();
});
it('ignores a late import after exit, and a painter fault cannot replace the native heart',async()=>{
  let loaded!:(m:{default:Painter})=>void;const enter=vi.fn(),r=rig(()=>new Promise(done=>{loaded=done}));
  r.route('S-2');r.route('S-3');loaded({default:definition(enter)});await Promise.resolve();r.draw();expect(enter).not.toHaveBeenCalled();
  r.route('S-2');loaded({default:definition(s=>{s.visible(outside,false);throw Error('bad section')})});await Promise.resolve();r.draw();
  expect(r.shell.visible).toBe(true);expect(r.organ.children).toHaveLength(3);expect(r.fixture.update).toBe(r.base.update);
  r.fixture.dispose();r.route('S-2');expect(r.fixture.update).toBe(r.base.update);
});
it('assembles complete source triangles in height order without changing winding or original indices',()=>{
  const index=new Uint16Array([3,4,5,0,1,2]),xyz=new Float32Array([0,0,0,1,0,0,0,.1,0,0,.6,0,1,.6,0,0,.9,0]);
  const a=assemblyOrder({index,xyz},0,1);
  expect([...a.ordered]).toEqual([0,1,2,3,4,5]);expect([...index]).toEqual([3,4,5,0,1,2]);
  expect([a.count(0),a.count(.5),a.count(1)]).toEqual([0,1,2]);
});
