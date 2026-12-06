import {expect,it} from 'vitest';
import * as T from 'three';
import {createCutMuscleFinish,createSectionSkin} from './atlas-section-skin';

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
it('makes a repeatable, rest-space fibre map, with private resources only when a caller opts in',()=>{
  const a=createCutMuscleFinish(T),b=createCutMuscleFinish(T);
  expect(a.map).not.toBe(b.map);expect(a.material.map).toBe(a.map);
  const x=a.map.image.data as Uint8Array,y=b.map.image.data as Uint8Array;
  expect(Buffer.from(x).equals(Buffer.from(y))).toBe(true);
  let low=255,high=0;for(let i=0;i<x.length;i+=4){low=Math.min(low,x[i]);high=Math.max(high,x[i]);}
  expect(high-low).toBeGreaterThan(55);expect(a.map.wrapT).toBe(T.RepeatWrapping);
  a.material.dispose();a.map.dispose();b.material.dispose();b.map.dispose();
});
it('shades the existing cap and rim without moving or discarding the section, and accepts the live beat',()=>{
  const {map,material}=createCutMuscleFinish(T);createSectionSkin(T).followTissueBeat(material);
  const sh={uniforms:{},vertexShader:'#include <begin_vertex>\n#include <project_vertex>',fragmentShader:
    ['color_fragment','roughnessmap_fragment','normal_fragment_maps','clearcoat_normal_fragment_begin','lights_fragment_end'].map(k=>'#include <'+k+'>').join('\n')} as Parameters<T.Material['onBeforeCompile']>[0];
  material.onBeforeCompile(sh,{} as T.WebGLRenderer);
  expect(sh.vertexShader).toContain('vCutRim=rimMm');expect(sh.vertexShader).toContain('transformed=heartDeform(position)');
  expect(sh.fragmentShader).toContain('clearcoatNormal=normalize(mix');expect(sh.fragmentShader).not.toMatch(/discard|gl_FragDepth/);
  material.dispose();map.dispose();
});
