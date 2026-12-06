import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {expect,it,vi} from 'vitest';
import * as T from 'three';
import {createPlates} from './opening-plates';
import {createArtery} from './opening-artery';
import {openingPicture,withChapterPainters} from './host';

const cast=()=>Uint8Array.from(gunzipSync(readFileSync(new URL('../opening-artery.bin',import.meta.url)))).buffer;
it.each(['plates','tree'])('%s asks once for a host picture when its data is installed, not at every sample',async(asset)=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),ready=vi.fn();
  const object=asset==='tree'?createArtery(T,scene,async()=>cast(),ready)
    :createPlates(T,scene,async()=>({} as HTMLImageElement),ready);
  expect(ready).not.toHaveBeenCalled();await Promise.resolve();await Promise.resolve();
  expect(ready).toHaveBeenCalledTimes(1);object.sample(1,camera);object.sample(1,camera);
  expect(scene.children[0].visible).toBe(true);expect(ready).toHaveBeenCalledTimes(1);object.dispose();
});
it.each(['plates','tree'])('%s does not wake a disposed opening',async(asset)=>{
  const scene=new T.Scene(),ready=vi.fn();
  const object=asset==='tree'?createArtery(T,scene,async()=>cast(),ready)
    :createPlates(T,scene,async()=>({} as HTMLImageElement),ready);
  object.dispose();await Promise.resolve();await Promise.resolve();expect(ready).not.toHaveBeenCalled();
});
it('reports a plate read failure but never wakes a bare plate',async()=>{
  const scene=new T.Scene(),ready=vi.fn(),bad=new Error('bad image'),log=vi.spyOn(console,'error').mockImplementation(()=>{});
  try{
    const p=createPlates(T,scene,async()=>{throw bad;},ready);await Promise.resolve();p.sample(1,new T.PerspectiveCamera());
    expect(log).toHaveBeenCalledExactlyOnceWith('S-1 opening plates unavailable:',bad);expect(ready).not.toHaveBeenCalled();expect(p.visible).toBe(false);p.dispose();
  }finally{log.mockRestore();}
});
it('the real host consumes a pending arrival on the next visitor sample, ignores non-visitor reads and forgets a released S-1',async()=>{
  const host=Object.assign(new EventTarget(),{dataset:{section:'S-1'},closest:()=>({hasAttribute:()=>true}),getAttribute:()=>null,setAttribute:vi.fn(),removeAttribute:vi.fn()}) as unknown as HTMLElement;
  const organ=new T.Group(),cavities=new T.Group(),vessels=new T.Group();let ready!:()=>void,ok=false;
  const load=async()=>({create:(_t:typeof T,_o:T.Group,wake:()=>void)=>{ready=wake;return {sample:()=>ok,hide(){},dispose(){}};}});
  const fixture=withChapterPainters(T,host,{organ,cavities,vessels},{update(){},beforeSample(){},dispose(){}},72,()=>true,{},load);
  const sample=(f:string)=>fixture.beforeSample(null!,null!,f);
  expect(openingPicture(host)).toEqual({owed:false,settled:false});sample('visitor');await Promise.resolve();
  expect(openingPicture(host)?.owed).toBe(true);sample('case-preview');expect(openingPicture(host)?.owed).toBe(true);
  sample('visitor');expect(openingPicture(host)).toEqual({owed:false,settled:false});ok=true;ready();sample('visitor');
  expect(openingPicture(host)).toEqual({owed:false,settled:true});host.dispatchEvent(new CustomEvent('priorbeat:scene',{detail:{section:''}}));
  ready();expect(openingPicture(host)).toBeUndefined();fixture.dispose();
});
