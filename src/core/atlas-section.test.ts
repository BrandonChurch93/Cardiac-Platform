import {expect,it} from 'vitest';
import {outside,section,type Segment} from '../app/sliceMesh';
import {sectionBands,sectionMesh,sectionNormal} from './atlas-section';

it('projects local millimetres onto the same normal used to clip the live skin',()=>{
  const xyz=new Float32Array([3,-2,7,-4,6,9,10,5,-1]),index=new Uint16Array([0,1,2]);
  const mesh=sectionMesh(outside,{xyz,index}),[nx,,nz]=sectionNormal;
  expect(mesh.idx).toBe(index);expect(mesh.xyz).not.toBe(xyz);
  for(let i=0;i<xyz.length;i+=3){
    expect(mesh.xyz[i+1]).toBeCloseTo(nx*xyz[i]+nz*xyz[i+2],5);
    expect(mesh.xyz[i+2]).toBe(xyz[i+1]);
  }
  const cut=section([mesh],4,8);expect(cut.lines[outside]).toHaveLength(1);
});
it('returns rest-space triangles on the requested plane with matched UV and rim attributes',()=>{
  const loop:Segment[]=[[-2,-3,2,-3],[2,-3,2,3],[2,3,-2,3],[-2,3,-2,-3]];
  const {pos,uv,rim}=sectionBands({index:1,rad:5,y:2.5,lines:{[outside]:loop}});
  expect(pos.length).toBe(18);expect(uv.length).toBe(12);expect(rim.length).toBe(12);
  for(let i=0;i<6;i++)expect(pos[3*i]*sectionNormal[0]+pos[3*i+2]*sectionNormal[2]).toBeCloseTo(2.5,5);
});
