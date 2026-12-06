import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {expect,it,vi} from 'vitest';
import {createArtery} from './opening-artery';

const bytes=()=>Uint8Array.from(gunzipSync(readFileSync(new URL('../opening-artery.bin',import.meta.url)))).buffer;
it('draws one stationary, depth-tested branching cast with borrowed scene illumination only',async()=>{
  const scene=new T.Scene(),c=new T.PerspectiveCamera(),load=vi.fn(async()=>bytes()),a=createArtery(T,scene,load);
  const tree=scene.getObjectByName('S-1 branching cast')!;
  expect(tree.visible).toBe(false);await load.mock.results[0].value;
  expect(tree.visible).toBe(false);a.sample(1,c);expect(tree.visible).toBe(true);
  const mesh=tree.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
  expect(tree.children).toEqual([mesh]);expect(mesh.isMesh).toBe(true);
  expect(mesh.material.isMeshStandardMaterial).toBe(true);expect(mesh.material.depthTest&&mesh.material.depthWrite).toBe(true);
  expect(mesh.material.emissive.getHex()).toBe(0);
  const lights:T.Object3D[]=[];tree.traverse(o=>{if((o as T.Light).isLight)lights.push(o);});expect(lights).toEqual([]);
  tree.updateMatrix();const pose=tree.matrix.clone();c.rotateY(.38);a.sample(1,c);tree.updateMatrix();expect(tree.matrix.equals(pose)).toBe(true);
  const drop=vi.spyOn(mesh.geometry,'dispose');a.hide();expect(tree.visible).toBe(false);a.dispose();expect(drop).toHaveBeenCalledOnce();expect(scene.children).toEqual([]);
});
it('never joins a late or incomplete decoded mesh after disposal or failure',async()=>{
  const c=new T.PerspectiveCamera(),scene=new T.Scene();let finish!:(b:ArrayBuffer)=>void;
  const promise=new Promise<ArrayBuffer>(r=>finish=r),a=createArtery(T,scene,()=>promise);
  a.dispose();finish(bytes());await promise;expect(scene.children).toHaveLength(0);
  const b=createArtery(T,scene,async()=>new ArrayBuffer(16));await Promise.resolve();b.sample(1,c);
  expect(scene.children[0].visible).toBe(false);expect(scene.children[0].children).toHaveLength(0);b.dispose();
});
it('marks a live failed read and reports it once without adding a mesh or a fallback',async()=>{
  const error=new Error('unreadable body'),log=vi.spyOn(console,'error').mockImplementation(()=>{});
  try{
    const scene=new T.Scene(),read=vi.fn(async()=>{throw error;}),a=createArtery(T,scene,read);
    const stand=scene.children[0];expect(stand.userData.loadState).toBe('loading');
    await vi.waitFor(()=>expect(stand.userData.loadState).toBe('error'));
    for(let i=0;i<5;i++)a.sample(1,new T.PerspectiveCamera());
    expect(stand.visible).toBe(false);expect(stand.children).toHaveLength(0);expect(read).toHaveBeenCalledOnce();
    expect(log).toHaveBeenCalledExactlyOnceWith('S-1 branching cast unavailable:',error);a.dispose();
  }finally{log.mockRestore();}
});
