import * as T from 'three';
import {expect,it,vi} from 'vitest';
import {createCutMuscleFinish} from './atlas-section-skin';

it('preserves the global slope moments when filtered and releases the companion texture with its material',()=>{
  const {material,map}=createCutMuscleFinish(T);
  const sh={uniforms:{},vertexShader:'',fragmentShader:''} as Parameters<T.Material['onBeforeCompile']>[0];
  material.onBeforeCompile(sh,{} as T.WebGLRenderer);
  const t=sh.uniforms.cutSlopeMoments.value as T.DataTexture;
  expect(t).not.toBe(map);expect(t.type).toBe(T.HalfFloatType);expect(t.colorSpace).toBe(T.NoColorSpace);
  const mips=t.mipmaps as {width:number;data:Uint16Array}[];
  expect(mips.map(l=>l.width)).toEqual([256,128,64,32,16,8,4,2,1]);
  const finest=mips[0].data,last=mips[8].data;
  for(let j=0;j<3;j++){
    let sum=0;for(let i=j;i<finest.length;i+=4)sum+=T.DataUtils.fromHalfFloat(finest[i]);
    expect(T.DataUtils.fromHalfFloat(last[j])).toBeCloseTo(sum/(finest.length/4),3);
  }
  expect(T.DataUtils.fromHalfFloat(last[2])).toBeGreaterThan(0);
  const dispose=vi.fn();t.addEventListener('dispose',dispose);material.dispose();expect(dispose).toHaveBeenCalledOnce();map.dispose();
});
