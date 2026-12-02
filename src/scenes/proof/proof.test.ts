import {describe,expect,it} from 'vitest';
import * as T from 'three';
import {makeProof} from './index';
import config from '../../../config/showcase.json';

describe('synthetic workload fixture',()=>{
  it('uses physical geometry, distinct map channels, a nominal rest scale and actual layout changes',()=>{
    const scene=new T.Scene(),proof=makeProof(T,scene,config),stats=proof.describe();
    expect(stats.plateCount).toBe(3);expect(stats.heavy).toBe(false);expect(stats.tissueMaps).toBe(3);
    expect(stats.heartBodyTriangles).toBe(2*144*(100-1));expect(stats.textures.filter(t=>t.width===512&&t.height===512)).toHaveLength(3);
    expect(stats.textureBytes).toBeGreaterThan(8*1024*1024);
    const mantle=scene.getObjectByName('Ventricular mantle') as T.Mesh<T.BufferGeometry,T.MeshPhysicalMaterial>;
    const box=new T.Box3().setFromObject(mantle.parent!,true);
    expect(box.min.y).toBeCloseTo(-config.heart.lengthMm/2,4);expect(box.max.y).toBeCloseTo(config.heart.lengthMm/2,4);
    const material=mantle.material;
    expect(new Set([material.map,material.normalMap,material.roughnessMap]).size).toBe(3);
    const turn=(s:number)=>{proof.update(s);return mantle.parent!.rotation.y;};
    const b=turn(1.48);expect(turn(.3)).not.toBe(b);expect(turn(1.48)).toBe(b);
    proof.resize(390/844);expect(proof.describe().layout).toBe('stacked');
    proof.resize(1920/1080);expect(proof.describe().layout).toBe('wings');
    proof.dispose();proof.dispose();expect(scene.children).toHaveLength(0);expect(scene.environment).toBe(null);
  });
});
