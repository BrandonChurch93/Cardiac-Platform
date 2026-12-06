import {expect,it,vi} from 'vitest';
import * as T from 'three';
import {createPlates} from './opening-plates';
it('shows six spaced physical panes only on a sample after decode; no lights, native objects or extra draw loops',async()=>{
  let resolve!:(img:HTMLImageElement)=>void;const decoded=new Promise<HTMLImageElement>(r=>resolve=r),scene=new T.Scene(),camera=new T.PerspectiveCamera();
  const load=vi.fn(()=>decoded),p=createPlates(T,scene,load),g=scene.getObjectByName('S-1 six coronal glass plates') as T.Group;
  expect(load).toHaveBeenCalledOnce();expect(g.visible).toBe(false);p.sample(1,camera);expect(g.visible).toBe(false);
  resolve({} as HTMLImageElement);await decoded;expect(g.visible).toBe(false);p.sample(1,camera);expect(g.visible).toBe(true);
  const batch=g.children[0] as T.Mesh;expect(g.children).toHaveLength(1);const geom=batch.geometry;expect([...new Set(geom.getAttribute('pane').array)]).toEqual([0,1,2,3,4,5]);
  expect(batch.material).toHaveProperty('depthTest',true);expect(batch.material).toHaveProperty('depthWrite',false);
  const drop=vi.spyOn(geom,'dispose');p.hide();expect(g.visible).toBe(false);p.dispose();expect(drop).toHaveBeenCalledOnce();expect(scene.children).toHaveLength(0);
});
