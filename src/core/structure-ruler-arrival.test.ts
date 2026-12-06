import {afterEach,expect,it,vi} from 'vitest';
import * as T from 'three';
import {outside} from '../app/sliceMesh';
import {withStructureView} from './structure-view';
import {reading} from './structure-measure';

afterEach(()=>vi.unstubAllGlobals());
function rig(){
  const host=Object.assign(new EventTarget(),{dataset:{}}),organ=new T.Group(),cavities=new T.Group();
  const shell=new T.Mesh(new T.BoxGeometry(50,72,48),new T.MeshPhysicalMaterial());shell.name=outside;organ.add(shell,cavities);
  for(let i=0;i<4;i++){const m=new T.Mesh(new T.BoxGeometry(37-i*5,42-i*6,39-i*4),shell.material);m.name='chamber '+i;cavities.add(m);}
  let measure=false;
  const view=withStructureView(T,host as unknown as HTMLElement,{organ,cavities,pointAtTime:(p,s,o=new T.Vector3())=>o.copy(p).multiplyScalar(1+s/10)},
    {update(_s:number){},beforeSample(_r:T.WebGLRenderer,_c:T.PerspectiveCamera,_f:string){},dispose(){}},
    ()=>({caseId:'c-0417',screen:measure?'FI-10':'FI-9',heartState:measure?'measure':'slice'}));
  const draw=(pictureMs:number,beat=0)=>{view.update(beat);view.beforeSample(null!,null!,'visitor');host.dispatchEvent(new CustomEvent('priorbeat:drawn',{detail:{pictureMs,frame:{timeMs:beat*1000}}}));};
  draw(0);const cut=shell.material,bar=organ.getObjectByName('Atlas caliper')!.children[0] as T.Mesh<T.CylinderGeometry,T.MeshBasicMaterial>;
  return {draw,host,cut,shell,bar,enter:()=>measure=true,leave:()=>measure=false,end:view.dispose};
}
it('reveals only the ruler on successive visitor picture times, never moving either endpoint to imitate an entrance',()=>{
  const r=rig();r.enter();r.draw(40,1);
  expect(r.bar.material.opacity).toBe(0);
  const distance=reading(r.host)!.mm,length=r.bar.scale.y,middle=r.bar.position.clone();
  expect(distance).toBeGreaterThan(0);
  const samples=[];for(const ms of [80,120,160,200,240,280,320]){r.draw(ms,1);samples.push(r.bar.material.opacity);
    expect(r.shell.material).toBe(r.cut);expect(r.bar.position.equals(middle)).toBe(true);expect(r.bar.scale.y).toBe(length);expect(reading(r.host)!.mm).toBe(distance);}
  expect(samples.filter(x=>x>0&&x<1).length).toBeGreaterThanOrEqual(3);
  expect(samples).toEqual([...samples].sort((a,b)=>a-b));expect(samples.at(-1)).toBe(1);
  r.leave();r.draw(360);r.enter();r.draw(400);expect(r.bar.material.opacity).toBe(0);r.end();
});
it.each(['study','paused','reduced'])('draws the complete ruler on the first %s picture',how=>{
  if(how==='study')vi.stubGlobal('location',{search:'?studyFrame=0'});
  if(how==='reduced')vi.stubGlobal('matchMedia',()=>({matches:true}));
  const r=rig();if(how==='paused')r.host.dispatchEvent(new CustomEvent('priorbeat:controls',{detail:{transport:'pause'}}));
  r.enter();r.draw(40);expect(r.bar.material.opacity).toBe(1);expect(r.bar.parent!.visible).toBe(true);expect(reading(r.host)!.mm).toBeGreaterThan(0);r.end();
});
