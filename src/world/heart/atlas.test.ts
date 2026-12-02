import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {describe,expect,it} from 'vitest';
import {Vector3} from 'three';
import {beatSignals,deformPoint} from './beat';
import cfg from '../../../config/showcase.json';
import {unpackGeometry} from './unpack';
import provenance from './atlas-members.json';
const blob=readFileSync('src/world/heart/cardiac-atlas.glb');
const jl=blob.readUInt32LE(12),doc=JSON.parse(blob.toString('utf8',20,20+jl)),start=28+jl;
function indices(m:any){
  const a=doc.accessors[m.primitives[0].indices],v=doc.bufferViews[a.bufferView];
  const C=a.componentType===5125?Uint32Array:Uint16Array;
  return new C(blob.buffer,blob.byteOffset+start+v.byteOffset,a.count);
}
describe('registered atlas and time function',()=>{
  it('pins real source IDs and the derivative; five surfaces have two incident faces on every edge',()=>{
    expect(createHash('sha256').update(blob).digest('hex')).toBe(provenance.derivedGlbSHA256);
    expect(new Set(provenance.members.map(m=>m.member)).size).toBe(69);
    expect(provenance.members.every(m=>/^[0-9a-f]{64}$/.test(m.sha256))).toBe(true);
    const shells=doc.meshes.filter((m:any)=>['muscle','cavity'].includes(m.extras.layer));
    expect(shells.map((m:any)=>m.name)).toEqual(['LV','RV','RA','LA','Fused epicardium and outflow walls']);
    for (const m of shells){
      const idx=indices(m),edges=new Map<number,number>();
      for(let i=0;i<idx.length;i+=3)for(let k=0;k<3;k++){
        const a=idx[i+k],b=idx[i+(k+1)%3],edge=Math.min(a,b)*1000000+Math.max(a,b);
        edges.set(edge,(edges.get(edge)??0)+1);
      }
      expect([...edges.values()].every(n=>n===2),m.name).toBe(true);
    }
  });
  it('can seek an arbitrary beat and return; the atrial pulse leads ventricular contraction',()=>{
    const c=cfg.heart.beat,p=new Vector3(17,11,30),t=.23;
    const a=deformPoint(p,c,beatSignals(t,c));deformPoint(p,c,beatSignals(9.371,c));
    expect(deformPoint(p,c,beatSignals(t,c)).toArray()).toEqual(a.toArray());
    expect(a.distanceTo(p)).toBeGreaterThan(7);
    expect(beatSignals(0,c).atrial).toBeGreaterThan(.9);expect(beatSignals(0,c).vent).toBe(0);
    expect(deformPoint(p,c,beatSignals(t+60/c.restBpm,c)).distanceTo(a)).toBeLessThan(1e-8);
  });
  it('budgets an indexed exterior and stores both coronary crests and their contact band',()=>{
    expect(createHash('sha256').update(unpackGeometry(readFileSync('src/world/heart/geometry.field'))).digest('hex')).toBe(provenance.derivedGlbSHA256);
    const shell=doc.meshes.find((m:any)=>m.extras.layer==='muscle'),primitive=shell.primitives[0];
    expect(indices(shell).length/3).toBeLessThan(150000);
    const access=doc.accessors[primitive.attributes._CROWN],position=doc.accessors[primitive.attributes.POSITION];
    expect(access.count).toBe(position.count);expect(access.type).toBe('VEC4');expect(access.normalized).toBe(true);
    const view=doc.bufferViews[access.bufferView],field=blob.subarray(start+view.byteOffset,start+view.byteOffset+view.byteLength);
    const counts=[0,0,0,0];
    for(let i=0;i<field.length;i++) if(field[i]>110)counts[i%4]++;
    expect(counts.every(n=>n>80)).toBe(true);
    expect(doc.meshes.filter((m:any)=>['artery','vein'].includes(m.extras.layer))).toHaveLength(61);
  });
  it('pins the compact original tissue exemplar without shipping draft patches',()=>{
    const tile=readFileSync('src/world/heart/membrane.field');
    expect(tile.length).toBeLessThan(700000);expect(tile.readUInt16LE(0)).toBe(512);expect(tile.readUInt16LE(2)).toBe(512);
    expect(createHash('sha256').update(tile).digest('hex')).toBe('cca03d934871d701b784e2a0b02803ad0a15b30c38ab59b5686c29509f3447ac');
    const l=JSON.parse(readFileSync('src/world/heart/square-statistics.json','utf8'));
    expect(Object.keys(l.classes).sort()).toEqual(['bed','lipid','muscle']);
    for (const t of Object.values(l.classes) as any[]) {
      expect(t.orientationFractionsSixBinsPerOctave).toHaveLength(6);
      expect(t.orientationFractionsSixBinsPerOctave.every((r:number[])=>r.length===6)).toBe(true);
    }
  });
});
