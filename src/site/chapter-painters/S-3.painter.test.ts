import {readFileSync} from 'node:fs';
import {afterEach,expect,it,vi} from 'vitest';
import * as T from 'three';
import {outside,readSliceMeshes,section,type Segment} from '../../app/sliceMesh';
import {withChapterPainters} from './host';
import cutaway,{faceInk,sectionMesh,station} from './S-3.painter';

afterEach(()=>vi.unstubAllGlobals());
const atlas=()=>readSliceMeshes(readFileSync(new URL('../../world/heart/cardiac-atlas.glb',import.meta.url)));
it('projects local-mm triangles without moving their source, changing indices, or distorting distances',()=>{
  const xyz=new Float32Array([0,0,0,3,4,0,0,0,2]),index=new Uint16Array([2,0,1]);
  const m=sectionMesh(outside,{xyz,index});
  expect(m.idx).toBe(index);expect([...xyz]).toEqual([0,0,0,3,4,0,0,0,2]);expect(m.xyz).not.toBe(xyz);
  expect(Math.hypot(...m.xyz.slice(3,6))).toBeCloseTo(5,5);
  expect(m.xyz[5]).toBe(4);expect(m.xyz[7]).toBeGreaterThan(0);
});
it('fills only the cut wall, preserving the outside, the open chamber, and distinct shell and cavity rims',()=>{
  const box=(r:number):Segment[]=>[[-r,-r,r,-r],[r,-r,r,r],[r,r,-r,r],[-r,r,-r,-r]];
  const n=48,data=faceInk({index:1,rad:6,y:0,lines:{[outside]:box(4),LV:box(2)}},n,new Uint8Array(n*n*4));
  const pixel=(x:number,y:number)=>[...data.slice(4*(y*n+x),4*(y*n+x)+4)];
  expect(pixel(1,24)[3]).toBe(0);expect(pixel(24,24)[3]).toBe(0);
  expect(pixel(8,24)).toEqual([239,197,162,255]);expect(pixel(12,24)).toEqual([177,96,79,255]);
  expect(pixel(15,24)).toEqual([219,157,118,255]);
});
it('meets different actual shell and chamber triangles as the cut advances, and stops at both ends',()=>{
  const meshes=atlas().map(m=>sectionMesh(m.name,{xyz:m.xyz,index:m.idx}));
  const cuts=[.24,.48,.8].map(p=>section(meshes,station(p),160));
  expect(station(-1)).toBe(station(0));expect(station(1)).toBe(station(2));
  expect(cuts[0].y).toBeGreaterThan(cuts[1].y);expect(cuts[1].y).toBeGreaterThan(cuts[2].y);
  for(const s of cuts)expect(s.lines[outside].length).toBeGreaterThan(0);
  expect(Object.entries(cuts[1].lines).filter(([id,lines])=>id!==outside&&lines.length>0).length).toBeGreaterThanOrEqual(2);
  expect(cuts[1].lines[outside]).not.toEqual(cuts[2].lines[outside]);
});
it('draws the same reduced cut on ordinary samples only; the original surface returns for a thumbnail and on leaving',async()=>{
  vi.stubGlobal('innerHeight',1000);vi.stubGlobal('matchMedia',()=>({matches:true}));
  let top=200;
  const el=Object.assign(new EventTarget(),{dataset:{section:'S-3',case:'wren'},getAttribute:()=>null,setAttribute:vi.fn(),removeAttribute:vi.fn(),
    closest:()=>({querySelector:()=>({getBoundingClientRect:()=>({height:1000,top})})})});
  const organ=new T.Group(),cavities=new T.Group(),vessels=new T.Group();organ.add(cavities,vessels);cavities.visible=false;
  const src=atlas();const original=new T.MeshBasicMaterial();let shell!:T.Mesh;
  for(const m of src){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(m.xyz,3));g.setIndex(new T.BufferAttribute(m.idx,1));
    const item=new T.Mesh(g,original);item.name=m.name;item.userData={restSpace:'heart-local millimetres',layer:m.name===outside?'muscle':'cavity'};
    if(m.name===outside){shell=item;organ.add(item)}else cavities.add(item);
  }
  const native={update:vi.fn((_s:number)=>{}),beforeSample:vi.fn((_r:T.WebGLRenderer,_c:T.PerspectiveCamera,_format:string)=>{}),dispose:vi.fn()};
  const f=withChapterPainters(T,el as unknown as HTMLElement,{organ,cavities,vessels},{...native},72,()=>true,{'./S-3.painter.ts':async()=>({default:cutaway})});
  const draw=(s:number,format:string)=>{f.update(s);f.beforeSample({} as T.WebGLRenderer,{} as T.PerspectiveCamera,format)};
  await Promise.resolve();expect(shell.visible).toBe(true);
  draw(0,'film');expect(organ.getObjectByName('Story S-3')).toBeUndefined();expect(shell.visible).toBe(true);
  draw(0,'visitor');const room=organ.getObjectByName('Story S-3')!;
  const face=room.children.find(c=>c.type==='Group')!,pos=face.position.clone();
  const cap=face.children[0] as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>,map=cap.material.map!;
  const version=map.version,dispose=vi.spyOn(map,'dispose');
  expect(shell.visible).toBe(false);top=-400;draw(4,'visitor');expect(face.position.equals(pos)).toBe(true);expect(map.version).toBe(version);
  draw(8,'case-preview');expect(shell.visible).toBe(true);expect(room.visible).toBe(false);
  draw(9,'visitor');expect(shell.visible).toBe(false);expect(room.visible).toBe(true);
  el.dispatchEvent(Object.assign(new Event('priorbeat:scene'),{detail:{section:'S-4',case:'wren'}}));
  expect(room.parent).toBeNull();expect(shell.visible).toBe(true);expect(shell.material).toBe(original);expect(dispose).toHaveBeenCalledOnce();
  expect(f.beforeSample).toBe(native.beforeSample);f.dispose();
});
