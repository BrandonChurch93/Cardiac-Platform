import {expect,it} from 'vitest';
import * as T from 'three';
import config from '../../config/showcase.json';
import {tissueLayers} from './tissue-layers';
import {tissue} from '../world/heart/tissue';

// No case map or registered overlay in this fixture: the lean shell belongs
// to every visitor screen, including Cases, not only to mapped myocardium.
it('keeps the identical site flank program from chapter 8 into Cases and every named application screen',()=>{
  const volume=new T.Data3DTexture(new Uint8Array(8),2,2,2),fields={membrane:new T.Texture(),vascular:new T.Texture()};
  const m=tissue(T,'muscle',volume,fields,new T.Vector2(),config.heart.beat as never,false);
  const mesh=new T.Mesh(new T.BufferGeometry(),m);mesh.userData.layer='muscle';
  const l=tissueLayers(T,new T.Group().add(mesh)),levels={scar:0,channels:[0,0,0] as [number,number,number]};
  const program=()=>{const s={uniforms:{},vertexShader:T.ShaderLib.physical.vertexShader,fragmentShader:T.ShaderLib.physical.fragmentShader};
    m.onBeforeCompile(s as never,undefined as never);return [m.customProgramCacheKey(),s.vertexShader,s.fragmentShader];};
  try{
    const inactive=program();l.show(levels,undefined,undefined,'S-8');const site=program(),version=m.version;
    expect(site).not.toEqual(inactive);
    for(const screen of ['IN-2',...config.screens.map(s=>s.code)]){
      expect(l.show(levels,screen,undefined,'')).toBe('');expect(m.customProgramCacheKey(),screen).toBe(site[0]);
      expect(program(),screen).toEqual(site);expect(m.version).toBe(version);
    }
    // An unknown screen or an application id put in the chapter slot is not a visitor route.
    for(const [screen,section] of [['FI-99',''],['FI-4','S-99'],['','FI-4']]){
      l.show(levels,screen,undefined,section);expect(program()).toEqual(inactive);
    }
  }finally{l.dispose();mesh.geometry.dispose();m.dispose();volume.dispose();fields.membrane.dispose();fields.vascular.dispose();}
});
