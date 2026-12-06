import {expect,it} from 'vitest';
import * as T from 'three';
import config from '../../config/showcase.json';
import {tissue} from '../world/heart/tissue';
import {tissueLayers} from './tissue-layers';
import {TERM_KEY,withTerm} from './tissue-term';

const make=()=>{
  const volume=new T.Data3DTexture(new Uint8Array(8),2,2,2),fields={membrane:new T.Texture(),vascular:new T.Texture()};
  const material=tissue(T,'muscle',volume,fields,new T.Vector2(),config.heart.beat as never,false);
  const compile=()=>{const s={uniforms:{},vertexShader:T.ShaderLib.physical.vertexShader,fragmentShader:T.ShaderLib.physical.fragmentShader};
    material.onBeforeCompile(s as never,undefined as never);return [s.vertexShader,s.fragmentShader] as const;};
  const raw=compile(),key=material.customProgramCacheKey(),look=config.look.layers;
  const curves={patch:look.patchFadeCurve,scar:look.scar.edgeCurve,channels:look.channels.edgeCurve};
  const original=withTerm(...raw,curves)!;
  const mesh=new T.Mesh(new T.BufferGeometry(),material);mesh.userData.layer='muscle';
  const layer=tissueLayers(T,new T.Group().add(mesh)),show=(section?:string,screen?:string)=>
    layer.show({scar:0,channels:[0,0,0]},screen,undefined,section);
  return {material,compile,show,original,appKey:key+TERM_KEY+[curves.patch,curves.scar,curves.channels].join('/'),
    done(){layer.dispose();mesh.geometry.dispose();material.dispose();volume.dispose();fields.membrane.dispose();fields.vascular.dispose();}};
};
it('all eight site chapters light the same shell without asking any overlay, and without another compile between chapters',()=>{
  const s=make(),v=s.material.version;
  try{let first='';
    for(const chapter of config.site.sections){
      expect(s.show(chapter.code,chapter.opensOn)).toBe('');
      const [vertex,fragment]=s.compile();
      expect(fragment).toContain('float flankReturn');expect(vertex).toBe(s.original.vertexShader);
      if(!first)first=fragment;expect(fragment).toBe(first);
      expect(s.material.version).toBe(v+1);expect(s.material.customProgramCacheKey()).not.toBe(s.appKey);
    }
  }finally{s.done();}
});
it('restores the unchanged base program and key outside a real route; a screen id in the section slot cannot grant it',()=>{
  const s=make();
  try{s.show('S-4');expect(s.compile()[1]).not.toBe(s.original.fragmentShader);
    for(const route of [undefined,'','S-40','FI-4'])for(const screen of [undefined,'','S-4']){
      s.show(route,screen);expect(s.compile()).toEqual([s.original.vertexShader,s.original.fragmentShader]);
      expect(s.material.customProgramCacheKey()).toBe(s.appKey);
    }
  }finally{s.done();}
});
