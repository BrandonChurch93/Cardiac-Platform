import {expect,it} from 'vitest';
import * as T from 'three';
import {createSectionSkin} from './atlas-section-skin';

function compile(m:T.Material){
  const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <clipping_planes_fragment>'} as Parameters<T.Material['onBeforeCompile']>[0];
  m.onBeforeCompile(shader,{} as T.WebGLRenderer);return shader;
}
it('late-binds an owned cap to its own skin even when the cap compiles first; independent views stay independent',()=>{
  const native=new T.MeshPhysicalMaterial(),live={value:new T.Vector2(.2,.8)};
  native.onBeforeCompile=s=>{s.uniforms.heartSignal=live;};
  let rest=false;const view=createSectionSkin(T,()=>rest),other=createSectionSkin(T);
  const cap=new T.MeshPhysicalMaterial(),secondCap=cap.clone();
  view.followTissueBeat(cap);other.followTissueBeat(secondCap);
  const a=compile(cap),b=compile(secondCap);expect(a.uniforms.heartSignal.value.toArray()).toEqual([0,0]);
  const {material,setDepth}=view.cutSkin(native,[0,0,1],true);const cut=compile(material);
  setDepth(-7);expect(cut.uniforms.chapterCutPlane.value.toArray()).toEqual([0,0,1,-7]);
  expect(native.side).toBe(T.FrontSide);expect(material.side).toBe(T.DoubleSide);
  expect(a.uniforms.heartSignal.value).toBe(live.value);expect(b.uniforms.heartSignal.value.toArray()).toEqual([0,0]);
  rest=true;expect(a.uniforms.heartSignal.value.toArray()).toEqual([0,0]);expect(live.value.toArray()).toEqual([.2,.8]);
  expect(compile(native).uniforms.chapterCutPlane).toBeUndefined();material.dispose();cap.dispose();secondCap.dispose();native.dispose();
});
