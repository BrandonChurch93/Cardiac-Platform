import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {describe,expect,it} from 'vitest';
import {Vector3} from 'three';
import {beatSignals,deformPoint} from './beat';
import cfg from '../../../config/showcase.json';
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
});
