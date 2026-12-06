import {expect,it,vi} from 'vitest';
import * as T from 'three';
import {channelSource,IllustrativeMask,lightPorts} from './illustrative-band';

function fixture(){
  const scene=new T.Scene(),mat=new T.MeshBasicMaterial(),mesh=new T.Mesh(new T.BufferGeometry(),mat);
  scene.add(mesh);mesh.userData.layer='muscle';
  const bytes=new Uint8Array(80*64*4),tex=new T.DataTexture(bytes,80,64);
  const port={on:{value:0},clock:{value:[150,.001] as [number,number]},arrival:{value:tex}};
  lightPorts.set(mat,port);
  const mask=new IllustrativeMask(),k=4*(80*channelSource.row+channelSource.first);
  return {scene,mesh,mat,port,bytes,tex,mask,k,done(){mask.dispose();tex.dispose();mat.dispose();mesh.geometry.dispose();}};
}
it('keeps the actual-arrival material selected when the clock runs but the registered source span is empty',()=>{
  const f=fixture();
  try{
    f.bytes.set([0,0,1,1],f.k); // Valid ordinary wall, not the channel that powers the illustration.
    expect(f.mask.prepare(f.scene,true)).toBe(false);expect(f.port.on.value).toBe(0);
    f.bytes.set([0,0,1,channelSource.kind],f.k);f.tex.needsUpdate=true;
    expect(f.mask.prepare(f.scene,true)).toBe(true);expect(f.port.on.value).toBe(2);
    f.bytes[f.k+3]=0;f.tex.needsUpdate=true;
    expect(f.mask.prepare(f.scene,true)).toBe(false);expect(f.port.on.value).toBe(0);
  }finally{f.done();}
});
it.each([true,false])('releases departed mask proxies without disposing source material or geometry (eligible=%s)',eligible=>{
  const f=fixture();let scene:T.Scene|undefined;
  const r={getContext:()=>({isContextLost:()=>false,FRAMEBUFFER:1,FRAMEBUFFER_COMPLETE:2,checkFramebufferStatus:()=>2}),
    setRenderTarget(){},clear(){},render(s:T.Scene){scene=s;}};
  const srcDispose=vi.spyOn(f.mat,'dispose'),geoDispose=vi.spyOn(f.mesh.geometry,'dispose');
  try{
    f.bytes.set([0,0,1,channelSource.kind],f.k);f.mask.prepare(f.scene,true);f.mask.draw(r as never,new T.Camera(),8,8);
    const proxy=scene!.children[0] as T.Mesh<T.BufferGeometry,T.Material>,dispose=vi.spyOn(proxy.material,'dispose');
    f.scene.remove(f.mesh);f.mask.prepare(f.scene,eligible);f.mask.prepare(f.scene,false);
    expect(scene!.children).not.toContain(proxy);expect(dispose).toHaveBeenCalledTimes(1);
    expect(srcDispose).not.toHaveBeenCalled();expect(geoDispose).not.toHaveBeenCalled();
    f.mask.dispose();expect(dispose).toHaveBeenCalledTimes(1);
  }finally{f.done();}
});
