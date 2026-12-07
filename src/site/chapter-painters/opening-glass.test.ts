import {expect,it,vi} from 'vitest';
import * as T from 'three';
import {createPlates} from './opening-plates';

it('keeps one six-slice mesh and borrows, rather than owns, the registered key and studio',async()=>{
  const scene=new T.Scene(),rig=new T.Group(),key=new T.DirectionalLight(0xffeee0,3.72),studio=new T.DataTexture();
  rig.name='R4-F study rig';key.name='key';key.position.set(-111,86,52);rig.add(key);scene.add(rig);scene.environment=studio;
  const dispose=vi.spyOn(studio,'dispose'),load=vi.fn(async()=>({} as HTMLImageElement)),plate=createPlates(T,scene,load);
  await load.mock.results[0].value;plate.sample(1,new T.PerspectiveCamera(45,16/9));
  const group=scene.getObjectByName('S-1 six coronal glass plates')!,mesh=group.children[0] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
  expect(group.children).toEqual([mesh]);expect(mesh.material.forceSinglePass).toBe(true);
  expect(mesh.geometry.index!.count/3).toBe(720);expect(mesh.geometry.getAttribute('normal').count).toBe(mesh.geometry.getAttribute('position').count);
  expect(mesh.material.uniforms.studio.value).toBe(studio);expect(mesh.material.uniforms.keyGain.value).toBe(key.intensity);
  expect(mesh.material.uniforms.keyDir.value.distanceTo(key.position.clone().normalize())).toBeLessThan(1e-8);
  const lights:T.Object3D[]=[];scene.traverse(o=>{if((o as T.Light).isLight)lights.push(o);});expect(lights).toEqual([key]);
  plate.dispose();expect(scene.environment).toBe(studio);expect(dispose).not.toHaveBeenCalled();expect(scene.children).toEqual([rig]);studio.dispose();
});
