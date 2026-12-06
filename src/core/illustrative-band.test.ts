import {describe,expect,it} from 'vitest';
import * as T from 'three';
import {channelSource,illustrativeView,lightPorts,possibleLight,IllustrativeMask} from './illustrative-band';
import config from '../../config/showcase.json';

describe('the FI-4 look build only',()=>{
  it('requires the named switch and application Wave, never a site or another screen',()=>{
    for(const enabled of [false,true])for(const screen of [undefined,...config.screens.map(s=>s.code)])
      for(const section of [undefined,'',...config.site.sections.map(s=>s.code)])
        expect(illustrativeView(enabled,screen,section)).toBe(enabled&&screen==='FI-4'&&!section);
  });
  it('clears the material and disables the mask on Wave-off and navigation, even after an emitting frame',()=>{
    const m=new T.MeshBasicMaterial(),mesh=new T.Mesh(new T.BufferGeometry(),m),s=new T.Scene();
    const data=new Uint8Array(80*64*4),k=(38+80*30)*4;
    data.set([0,0,1,channelSource.kind],k);
    const a={on:{value:0},clock:{value:[212,.001] as [number,number]},arrival:{value:{image:{data,width:80,height:64}}}};
    lightPorts.set(m,a);mesh.userData.layer='muscle';s.add(mesh);
    const mask=new IllustrativeMask();
    try{
      expect(mask.prepare(s,true)).toBe(true);expect(a.on.value).toBe(2);
      for(const quiet of [0,65.536,250.536,700]){
        a.clock.value[0]=quiet;expect(possibleLight(a)).toBe(false);expect(mask.prepare(s,true)).toBe(false);expect(a.on.value).toBe(1);
      }
      a.clock.value[0]=212;
      a.clock.value[1]=0;expect(mask.prepare(s,true)).toBe(false);expect(a.on.value).toBe(0);
      a.clock.value[1]=.001;expect(mask.prepare(s,true)).toBe(true);
      expect(mask.prepare(s,false)).toBe(false);expect(a.on.value).toBe(0);
      expect(mask.prepare(s,true)).toBe(true);
      expect(mask.draw({getContext:()=>({isContextLost:()=>true})} as never,new T.Camera(),8,8)).toBeNull();
    }finally{mask.dispose();m.dispose();mesh.geometry.dispose();}
  });
  it('falls back to the lit tissue without sampling an incomplete optional framebuffer',()=>{
    const mask=new IllustrativeMask(),calls:string[]=[];
    const r={setRenderTarget(){calls.push('target');},render(){calls.push('draw');},getContext(){
      return {isContextLost:()=>false,FRAMEBUFFER:1,FRAMEBUFFER_COMPLETE:2,checkFramebufferStatus:()=>3};}};
    try{expect(mask.draw(r as never,new T.Camera(),8,8)).toBeNull();
      expect(mask.draw(r as never,new T.Camera(),8,8)).toBeNull();expect(calls).toEqual(['target']);
    }finally{mask.dispose();}
  });
});
