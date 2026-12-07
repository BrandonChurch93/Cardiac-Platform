import {afterEach,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {patients} from '../../app/routes';
import {record} from '../../copy/record';
import {readAtlas} from '../../world/heart/read-atlas';
import flow,{loadedPinFace,pinSite,pinWords,revealAt} from './S-5.painter';
import {withChapterPainters} from './host';
import type {Studio} from './contract';
afterEach(()=>vi.unstubAllGlobals());
it('reveals the independent field, branch and pin in order, and reverses the same path',()=>{
  expect(revealAt(0)).toEqual({field:0,branch:0,pin:0});
  expect(revealAt(.4)).toMatchObject({branch:0,pin:0});expect(revealAt(.4).field).toBeGreaterThan(.5);
  expect(revealAt(.65).branch).toBeGreaterThan(.5);expect(revealAt(.65).pin).toBeLessThan(.02);
  expect(revealAt(flow.poster)).toEqual({field:1,branch:1,pin:1});
  const steps=[.1,.4,.6,.8,1];expect(steps.map(revealAt).reverse()).toEqual([...steps].reverse().map(revealAt));
});
it('prints the Osei FI-7 row and declares an illustrative location rather than claiming lesion registration',()=>{
  const r=record('FI-7',patients.find(p=>p.data==='osei'));
  expect({key:pinWords.label,value:pinWords.value}).toEqual(r.rows[0]);
  expect(pinWords).toEqual({label:'Lowest score',value:'0.71',caption:'Illustrative location'});
  expect(()=>flow.enter({caseId:'c-0417'} as Studio)).toThrow('Osei');
});
it('pins the anterior station to a vertex of the true artery, not a vein or an arbitrary screen point',()=>{
  const ms=readAtlas(T,readFileSync(new URL('../../world/heart/cardiac-atlas.glb',import.meta.url))),a=ms.find(m=>m.name.startsWith('FJ2631 '))!;
  expect(a.layer).toBe('artery');const xyz=a.g.getAttribute('position').array as Float32Array,copy=xyz.slice();
  const pin=pinSite({xyz,index:a.g.index!.array as Uint16Array});let distance=Infinity;
  for(let i=0;i<xyz.length;i+=3)distance=Math.min(distance,Math.hypot(pin.x-xyz[i],pin.y-xyz[i+1],pin.z-xyz[i+2]));
  expect(distance).toBeLessThanOrEqual(2.351);expect(pin.z).toBeGreaterThan(30);expect(Math.abs(pin.y+15)).toBeLessThan(3);
  expect(xyz).toEqual(copy);ms.forEach(m=>m.g.dispose());
});
it('borrows the native artery beat only for owned passes, keeps the poster fixed, and releases everything on exit',async()=>{
  let reduced=false,top=480;vi.stubGlobal('innerHeight',1000);vi.stubGlobal('matchMedia',()=>({matches:reduced}));
  const rows:{textContent:string}[]=[],attrs=new Map<string,string>(),overlay={hidden:false,style:{},offsetWidth:100,offsetHeight:64,append:(row:{textContent:string})=>rows.push(row),setAttribute:(k:string,v:string)=>attrs.set(k,v),getAttribute:(k:string)=>attrs.get(k),remove:vi.fn()};
  vi.stubGlobal('document',{createElement:(tag:string)=>tag==='div'?overlay:{},querySelector:()=>({getBoundingClientRect:()=>({width:800,height:800,left:0,top:0}),parentElement:{append:vi.fn()},addEventListener:vi.fn()})});
  const host=Object.assign(new EventTarget(),{dataset:{section:'S-5',case:'c-0419'},getAttribute:()=>null,setAttribute:vi.fn(),removeAttribute:vi.fn(),closest:()=>({querySelector:()=>({getBoundingClientRect:()=>({top,height:1000})})})});
  const organ=new T.Group(),vessels=new T.Group(),cavities=new T.Group();organ.add(vessels,cavities);cavities.add(new T.Group());vessels.visible=false;
  const g=new T.BoxGeometry(),m=new T.MeshStandardMaterial(),a=new T.Mesh(g,m);vessels.add(a);a.name='FJ2631 registered';a.userData={restSpace:'heart-local millimetres',layer:'artery'};
  const sig={value:new T.Vector2(.2,.3)};const native=m.onBeforeCompile=vi.fn(s=>{s.uniforms.heartSignal=sig;s.vertexShader+='\n// only native';});
  const base={update:vi.fn((_s:number)=>{}),beforeSample:vi.fn((_r:T.WebGLRenderer,_c:T.PerspectiveCamera,_s:string)=>{}),dispose:vi.fn()};
  const f=withChapterPainters(T,host as unknown as HTMLElement,{organ,vessels,cavities,pointAtTime:(p:T.Vector3,_t:number,out:T.Vector3)=>out.copy(p)},{...base},72,()=>true,{'./S-5.painter.ts':async()=>({default:flow})});
  const camera=new T.PerspectiveCamera(35,1,.1,1000);camera.position.z=100;camera.lookAt(0,0,0);const draw=(s:string)=>{f.update(0);f.beforeSample({} as T.WebGLRenderer,camera,s)};
  await Promise.resolve();draw('film');expect(organ.getObjectByName('Story S-5')).toBeUndefined();draw('visitor');
  const room=organ.getObjectByName('Story S-5')!,parts=room.children as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>[];
  expect(parts.map(m=>m.visible)).toEqual([false,false,false]);expect(rows.map(row=>row.textContent)).toEqual([pinWords.label,pinWords.value,pinWords.caption]);expect(overlay.getAttribute('aria-hidden')).toBe('true');expect(overlay.hidden).toBe(true);expect(vessels.visible).toBe(false);
  const compile=(mat:T.Material)=>{const s={uniforms:{},vertexShader:'void main(){\n#include <begin_vertex>\n#include <project_vertex>\n}',fragmentShader:'void main(){\n#include <clipping_planes_fragment>\n}'} as Parameters<T.Material['onBeforeCompile']>[0];mat.onBeforeCompile(s,{} as T.WebGLRenderer);return s};
  const s=compile(parts[1].material);expect(s.vertexShader).toContain('transformed=heartDeform(position)');expect(s.vertexShader).not.toContain('only native');expect(s.uniforms.heartSignal.value).toBe(sig.value);
  top=-50;draw('visitor');expect(parts.map(m=>m.visible)).toEqual([true,true,false]);
  reduced=true;top=400;draw('visitor');expect(parts.map(m=>m.visible)).toEqual([true,true,true]);expect(parts[2].material.opacity).toBe(1);expect(overlay.hidden).toBe(false);
  expect(s.uniforms.heartSignal.value).toBe(sig.value);draw('case-preview');expect(room.visible).toBe(false);
  const dropped=parts.map(p=>vi.spyOn(p.geometry,'dispose')),nativeDrop=vi.spyOn(m,'dispose');
  host.dispatchEvent(Object.assign(new Event('priorbeat:scene'),{detail:{section:'S-6'}}));expect(room.parent).toBeNull();expect(vessels.visible).toBe(false);expect(m.onBeforeCompile).toBe(native);
  expect(overlay.remove).toHaveBeenCalledOnce();expect(f.beforeSample).toBe(base.beforeSample);for(const d of dropped)expect(d).toHaveBeenCalledOnce();expect(nativeDrop).not.toHaveBeenCalled();f.dispose();
});
it('waits for both actual UI weights, not a fallback or an empty FontFaceSet match',async()=>{
  const face={family:'"Cardiac Platform UI"',status:'loaded'} as FontFace;let finish!:(v:FontFace[])=>void;
  const load=vi.fn((spec:string)=>spec.startsWith('600')?new Promise<FontFace[]>(r=>{finish=r}):Promise.resolve([face]));
  let ready=false;const result=loadedPinFace({load}).then(v=>ready=v);await Promise.resolve();expect(ready).toBe(false);
  finish([face]);await result;expect(ready).toBe(true);expect(load).toHaveBeenCalledTimes(2);
  expect(await loadedPinFace({load:async()=>[]})).toBe(false);
  expect(await loadedPinFace({load:async()=>[{...face,family:'Arial'} as FontFace]})).toBe(false);
  expect(await loadedPinFace({load:async()=>{throw Error('offline face unavailable')}})).toBe(false);
});
it('gives both registered coats a lit wet response while keeping the opaque reveal plane and triangle count',()=>{
  vi.stubGlobal('document',{createElement:()=>({})});
  const group=new T.Group(),owned:{dispose():void}[]=[],xyz=new Float32Array([0,0,2,1,-1,2,-1,-1,2]);
  flow.enter({group,caseId:'c-0419',parts:[{id:'FJ2631 test artery',layer:'artery',snapshot:()=>({xyz,index:new Uint16Array([0,1,2])})}],
    own:(r:{dispose():void})=>{owned.push(r);return r},followTissueBeat:()=>{}} as unknown as Studio);
  for(const g of group.children.slice(0,2) as T.Mesh<T.BufferGeometry,T.MeshPhysicalMaterial>[]){
    expect(g.geometry.index?.count).toBe(3);const m=g.material;
    expect(m.isMeshPhysicalMaterial).toBe(true);expect(m.clearcoat).toBeGreaterThan(0);expect(m.emissiveIntensity).toBeLessThan(.1);
    expect(m.transparent).toBe(false);expect(m.depthWrite).toBe(true);
    const sh={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <clipping_planes_fragment>\n#include <roughnessmap_fragment>\n#include <lights_physical_fragment>'} as Parameters<T.Material['onBeforeCompile']>[0];
    m.onBeforeCompile(sh,{} as T.WebGLRenderer);expect(sh.fragmentShader).toContain('if(arteryStation<flowFront)discard;');expect(sh.fragmentShader).toContain('roughnessFactor+=.072*flowGrain');
  }
  owned.reverse().forEach(x=>x.dispose());
});
