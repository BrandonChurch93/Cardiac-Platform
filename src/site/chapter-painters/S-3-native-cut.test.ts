import {afterEach,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {outside,pixels,readSliceMeshes,section,type Segment,type Slice} from '../../app/sliceMesh';
import {sectionBands,sectionMesh,station} from './S-3.painter';
import {withChapterPainters} from './host';
import type {Painter} from './contract';
afterEach(()=>vi.unstubAllGlobals());

const box=(x0:number,y0:number,x1:number,y1:number):Segment[]=>[[x0,y0,x1,y0],[x1,y0,x1,y1],[x1,y1,x0,y1],[x0,y1,x0,y0]];
function area(s:Slice){
  const b=sectionBands(s),p=b.pos;let sum=0;
  const u=(i:number)=>Math.cos(.72)*p[i]-Math.sin(.72)*p[i+2];
  for(let i=0;i<p.length;i+=9){
    const ax=u(i+3)-u(i),bx=u(i+6)-u(i);
    sum+=Math.abs(ax*(p[i+7]-p[i+1])-bx*(p[i+4]-p[i+1]))*.5;
  }
  return sum;
}
it('cuts subpixel vertices on the exact oblique plane and subtracts the union of overlapping cavities once',()=>{
  const s={index:4,rad:9,y:2.037,lines:{[outside]:box(-4.037,-4,4.037,4),A:box(-2,-2,1,2),B:box(-1,-1,2,1)}};
  expect(area(s)).toBeCloseTo(8.074*8-(12+6-4),4);
  const {pos,rim,uv}=sectionBands(s);
  expect(uv.length).toBe(pos.length*2/3);expect(rim.length).toBe(uv.length);
  for(let i=0;i<pos.length;i+=3)expect(Math.sin(.72)*pos[i]+Math.cos(.72)*pos[i+2]).toBeCloseTo(s.y,5);
  expect([...rim].every(Number.isFinite)).toBe(true);
});
it('splits crossing boundaries inside a band, keeping an open cavity open where it crosses the exterior',()=>{
  const a:Segment[]=[[-3,-2,3,-2],[3,-2,0,2],[0,2,-3,-2]],b:Segment[]=[[-3,-2,0,-2],[0,-2,3,2],[3,2,-3,2],[-3,2,-3,-2]];
  // Triangle area 12. Cavity ends on x=0.75*(y+2), crossing
  // the right side at y=0; the two integral pieces removed total 9.
  expect(area({index:1,rad:6,y:0,lines:{[outside]:a,A:b}})).toBeCloseTo(3,4);
});
it('agrees in area with an independent 512-square scan conversion of all three real cuts',()=>{
  const src=readSliceMeshes(readFileSync(new URL('../../world/heart/cardiac-atlas.glb',import.meta.url)));
  const meshes=src.map(m=>sectionMesh(m.name,{xyz:m.xyz,index:m.idx}));
  for(const p of [.24,.48,.8]){
    const s=section(meshes,station(p),160),raster=pixels(s,512);let filled=0;
    for(let i=0;i<raster.length;i+=4)if(raster[i]>=100)filled++;
    const mm2=filled*(2*s.rad/512)**2;
    expect(Math.abs(area(s)-mm2)/mm2).toBeLessThan(.008);
  }
});
it('uses the live tissue callback, key, attributes and beat without changing or disposing shared resources',async()=>{
  vi.stubGlobal('innerHeight',1000);let reduced=false;vi.stubGlobal('matchMedia',()=>({matches:reduced}));
  const el=Object.assign(new EventTarget(),{dataset:{section:'S-3'},getAttribute:()=>null,setAttribute:vi.fn(),removeAttribute:vi.fn(),
    closest:()=>({querySelector:()=>({getBoundingClientRect:()=>({height:1000,top:0})})})});
  const organ=new T.Group(),cavities=new T.Group(),vessels=new T.Group(),g=new T.BoxGeometry(),m=new T.MeshPhysicalMaterial();
  const shell=new T.Mesh(g,m);shell.name=outside;shell.userData={restSpace:'heart-local millimetres',layer:'muscle'};organ.add(shell);
  const texture=new T.Texture(),sig={value:new T.Vector2(.2,.3)};let recipe='tissue-A';
  const hook=m.onBeforeCompile=vi.fn(shader=>{shader.uniforms.heartSignal=sig;shader.uniforms.liveTexture={value:texture};shader.fragmentShader+='\n// '+recipe;});
  const program=m.customProgramCacheKey=()=>recipe;
  const dropNative=vi.spyOn(m,'dispose'),dropGeo=vi.spyOn(g,'dispose'),dropTex=vi.spyOn(texture,'dispose');
  const side=new T.MeshBasicMaterial();
  const painter:Painter={fullDetail:false,poster:.5,description:'cut',enter(s){const set=s.cutSkin(outside,[0,0,1]);s.followTissueBeat(s.own(side));
    s.visible(outside,false);return {update(){set(2)}}}};
  const base={update:vi.fn((_s:number)=>{}),beforeSample:vi.fn((_r:T.WebGLRenderer,_c:T.PerspectiveCamera,_s:string)=>{}),dispose:vi.fn()};
  const f=withChapterPainters(T,el as unknown as HTMLElement,{organ,cavities,vessels},{...base},72,()=>true,{'./S-3.painter.ts':async()=>({default:painter})});
  const draw=(format:string)=>{f.update(1);f.beforeSample({} as T.WebGLRenderer,{} as T.PerspectiveCamera,format)};
  const compile=(mat:T.Material)=>{const s={uniforms:{},vertexShader:'void main(){\n#include <project_vertex>\n}',fragmentShader:'void main(){\n#include <clipping_planes_fragment>\n}'} as Parameters<T.Material['onBeforeCompile']>[0];
    mat.onBeforeCompile(s,{} as T.WebGLRenderer);return s;};
  await Promise.resolve();draw('film');expect(organ.children).toEqual([shell]);draw('visitor');
  const room=organ.getObjectByName('Story S-3')!,copy=room.children[0] as T.Mesh<T.BufferGeometry,T.Material>;
  const dropCopy=vi.spyOn(copy.material,'dispose');
  expect(copy.geometry).toBe(g);expect(copy.material).not.toBe(m);
  recipe='tissue-B';const cut=compile(copy.material),cap=compile(side);
  expect(copy.material.customProgramCacheKey()).toContain('tissue-B/');expect(cut.fragmentShader).toContain('// tissue-B');
  expect(cut.uniforms.liveTexture.value).toBe(texture);expect(cut.uniforms.chapterCutPlane.value.w).toBe(2);
  expect(cap.uniforms.heartSignal.value).toBe(sig.value);expect(cut.uniforms.heartSignal.value).toBe(sig.value);
  reduced=true;draw('visitor');expect(cut.uniforms.heartSignal.value.toArray()).toEqual([0,0]);expect(sig.value.toArray()).toEqual([.2,.3]);
  reduced=false;draw('visitor');expect(cap.uniforms.heartSignal.value).toBe(sig.value);
  draw('case-preview');expect(room.visible).toBe(false);expect(shell.visible).toBe(true);
  el.dispatchEvent(Object.assign(new Event('priorbeat:scene'),{detail:{section:''}}));
  expect(f.beforeSample).toBe(base.beforeSample);expect(m.onBeforeCompile).toBe(hook);expect(m.customProgramCacheKey).toBe(program);
  expect(compile(m).uniforms.chapterCutPlane).toBeUndefined();expect(dropCopy).toHaveBeenCalledOnce();
  f.dispose();for(const d of [dropNative,dropGeo,dropTex])expect(d).not.toHaveBeenCalled();
});
