import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {describe,it,expect} from 'vitest';
import {contourId,outside,pixels,readSliceMeshes,section,type Mesh} from './sliceMesh';
import {flags,selectedContour} from './intake';
import {config,demo} from './routes';
import {emptyBook,sessionReducer as reduce,prepareHandoff} from './caseSession';
const meshes=readSliceMeshes(readFileSync('src/world/heart/cardiac-atlas.glb')),count=config.cases.wren.scans.mri.slices.value;
const hash=(d:Uint8ClampedArray)=>createHash('sha256').update(d).digest('hex');
describe('synthetic atlas section source and human decisions',()=>{
  it('intersects an analytic box at the requested plane and honors a changed vertex',()=>{
    const m:Mesh={name:outside,xyz:new Float32Array([-1,-1,-1,1,-1,-1,1,1,-1,-1,1,-1,-1,-1,1,1,-1,1,1,1,1,-1,1,1]),idx:new Uint16Array([0,1,2,0,2,3,4,6,5,4,7,6,0,3,7,0,7,4,1,5,6,1,6,2])};
    const s=section([m],2,3);expect(s.y).toBe(0);expect(s.lines[outside]).toHaveLength(8);
    expect(s.lines[outside].flat().every(v=>[-1,0,1].includes(v))).toBe(true);
    const old=contourId(s.lines[outside]);m.xyz[0]-=.75;expect(contourId(section([m],2,3).lines[outside])).not.toBe(old);
  });
  it('reconstructs actual distinct MRI-like fixtures; holds veto signing, candidate vs reference alters selected geometry',()=>{
    expect(meshes.map(m=>m.name).sort()).toEqual(['LV','RV','RA','LA',outside].sort());const ids=new Set(),images=new Set();
    let b=reduce(emptyBook(),{type:'enter',code:'TW-4'});expect(reduce(b,{type:'decide',id:flags[0].id,decision:'correct'})).toBe(b);
    const records=flags.map(f=>{const s=section(meshes,f.slice,count),lines=s.lines[f.mesh],h=contourId(lines);
      expect(lines.length).toBeGreaterThan(10);ids.add(h);images.add(hash(pixels(s)));
      const e={id:f.id,slice:f.slice,mesh:f.mesh,segments:lines.length,hash:h,proposalHash:contourId(lines.map(([a,b,c,d])=>[a+f.dx,b+f.dz,c+f.dx,d+f.dz]))};
      b=reduce(b,{type:'seen',e});b=reduce(b,{type:'decide',id:f.id,decision:f.id==='A'?'hold':f.id==='B'?'keep':'correct'});return e;});
    expect(ids.size).toBe(4);expect(images.size).toBe(4);expect(b.current!.remaining).toBe(1);expect(reduce(b,{type:'signTwin'})).toBe(b);
    b=reduce(b,{type:'decide',id:'A',decision:'correct'});expect(reduce(b,{type:'loadTwinRecord'})).toBe(b);expect(reduce(b,{type:'signTwin'})).toBe(b);
    expect(selectedContour(b.current!.intake.decisions.B)).toBe(records[1].proposalHash);expect(selectedContour(b.current!.intake.decisions.A)).toBe(records[0].hash);
    b=reduce(b,{type:'focusFlag',id:'B'});b=reduce(b,{type:'decide',id:'B',decision:'correct'});b=reduce(b,{type:'signTwin'});expect(b.current!.twinSign).toBe('record');expect(b.current!.intake.decisions.B.history).toEqual(['keep','correct']);
    b=reduce(b,{type:'choose',version:'v2'});b=reduce(b,{type:'signPlan'});const body=prepareHandoff(b.current!,{id:demo.id,name:demo.patient});expect(body.ok&&body.payload.twin.syntheticOutlineReview?.length).toBe(4);
    const src=section(meshes,flags[1].slice,count);expect(hash(pixels(section(meshes,flags[1].slice+1,count)))).not.toBe(hash(pixels(src)));expect(hash(pixels(section(meshes,src.index,count)))).toBe(hash(pixels(src)));
  });
});
