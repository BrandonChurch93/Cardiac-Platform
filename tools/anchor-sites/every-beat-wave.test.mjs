// The every-beat wave, held to the engine's own walk.
//
// The wave of an ordinary beat comes up from the patch's low edge: 39 alive cells on the border of the
// placed cells, all at one time, on layer 0 as the pacing sites are. Its field is the least, cell by
// cell, of the engine's own single-start fields (src/engine/grid.mjs, arrival). The helper lives outside
// the engine and changes no engine file.
//
// Fails when
//   - the starts are not the 39 cells the rule gives on today's model,
//   - the field differs from one walk of the same wall begun at all the starts at once
//     (a walk written out again here, so the helper is not held to itself),
//   - a start does not fire at time 0, an alive cell is not reached, or a dead cell is,
//   - a visitor's lines are not respected.
import {describe,expect,it} from 'vitest';
import config from '../../config/showcase.json';
import spec from '../../src/engine/wall.json';
import placed from '../../src/core/placed-cells.json';
import {makeGrid,arrival} from '../../src/engine/grid.mjs';
import {caseId,fixturePaths,inspectWall,pacingSites,space} from '../../src/engine/index.mjs';
import {everyBeatWave,leastOf,lowEdge,starts} from './every-beat-wave.mjs';

const [nx,ny,nz]=spec.size,plane=nx*ny,id=(u,v,z=0)=>u+nx*v+z*plane;
const isPlaced=(u,v)=>u>=0&&v>=0&&u<nx&&v<ny&&placed.rows[v][u]!=='.';

/** One walk begun at many cells at one time. The engine's rule (six neighbours, whole ticks), written out again. */
function walkFromMany(g,sources){
  const dist=new Int32Array(g.n).fill(-1);let front=[];
  for(const s of sources)if(g.tissue[s]&&dist[s]!==0){dist[s]=0;front.push(s);}
  // Plain label-correcting search: slow, and with no heap to get wrong.
  while(front.length){
    const next=[];
    for(const v of front){
      const t=dist[v],x=v%g.nx,y=Math.floor(v/g.nx)%g.ny;
      const relax=(w,axis)=>{if(!g.tissue[w])return;const nt=t+g.edgeTicks[axis][g.tissue[v]][g.tissue[w]];
        if(dist[w]===-1||nt<dist[w]){dist[w]=nt;next.push(w);}};
      if(x>0)relax(v-1,0);if(x+1<g.nx)relax(v+1,0);if(y>0)relax(v-g.nx,0);if(y+1<g.ny)relax(v+g.nx,0);
      if(v>=g.plane)relax(v-g.plane,1);if(v+g.plane<g.n)relax(v+g.plane,1);
    }
    front=next;
  }
  return dist;
}

describe('the starts: the patch\'s low edge',()=>{
  it('are 39 cells, each alive, healthy, placed, on the border of the placed cells, on layer 0',()=>{
    const wall=inspectWall(caseId);
    expect(starts).toHaveLength(39);
    expect(new Set(starts.map(s=>s.u+','+s.v)).size).toBe(39);
    for(const s of starts){
      expect(s.layer).toBe(0);
      expect(wall.tissue[id(s.u,s.v,0)]).toBe(1);
      expect(isPlaced(s.u,s.v)).toBe(true);
      expect([[s.u-1,s.v],[s.u+1,s.v],[s.u,s.v-1],[s.u,s.v+1]].some(([u,v])=>!isPlaced(u,v))).toBe(true);
      expect(s.u).toBeLessThanOrEqual(lowEdge.lastColumn);
    }
  });
  it('are every such cell: none is left out',()=>{
    const wall=inspectWall(caseId),all=[];
    for(let v=0;v<ny;v++)for(let u=0;u<=lowEdge.lastColumn;u++)
      if(wall.tissue[id(u,v,0)]&&isPlaced(u,v)&&[[u-1,v],[u+1,v],[u,v-1],[u,v+1]].some(([a,b])=>!isPlaced(a,b)))all.push(u+','+v);
    expect(starts.map(s=>s.u+','+s.v)).toEqual(all);
  });
  it('lie in columns 14 to 18 and rows 12 to 47, as surveyed',()=>{
    const us=starts.map(s=>s.u),vs=starts.map(s=>s.v);
    expect([Math.min(...us),Math.max(...us),Math.min(...vs),Math.max(...vs)]).toEqual([14,18,12,47]);
    expect(lowEdge.lastColumn).toBe(18);
  });
  it('stand on the chart and the heart file the placed cells were read from',()=>{
    expect(placed.chart).toBe(space);
    expect(placed.dimensions).toEqual([nx,ny]);
  });
});

describe('leastOf',()=>{
  it('takes the least time cell by cell, and a cell no field reaches stays -1',()=>{
    expect([...leastOf([Int32Array.of(5,-1,7,-1),Int32Array.of(6,3,-1,-1),Int32Array.of(5,9,0,-1)])]).toEqual([5,3,0,-1]);
  });
  it('gives one field back unchanged, as a new array',()=>{
    const f=Int32Array.of(1,-1,2),out=leastOf([f]);
    expect([...out]).toEqual([1,-1,2]);expect(out).not.toBe(f);
  });
  it('refuses no field, and fields of unequal size',()=>{
    expect(()=>leastOf([])).toThrow(RangeError);
    expect(()=>leastOf([new Int32Array(2),new Int32Array(3)])).toThrow(RangeError);
  });
});

describe('the every-beat wave',()=>{
  const base=everyBeatWave(caseId),g=makeGrid(config,spec,[]);
  it('says what it is',()=>{
    expect(base.space).toBe(space);expect(base.tickMs).toBe(spec.tickMs);expect(base.dimensions).toEqual(spec.size);
    expect(base.ticks).toBeInstanceOf(Int32Array);expect(base.ticks).toHaveLength(nx*ny*nz);
    expect(base.starts).toEqual(starts);expect(base.startsAlive).toBe(39);
  });
  it('is the least of the engine\'s single-start fields',()=>{
    expect(base.ticks).toEqual(leastOf(starts.map(s=>arrival(g,id(s.u,s.v,s.layer)))));
  });
  it('equals one walk begun at all 39 starts at one time',()=>{
    expect(base.ticks).toEqual(walkFromMany(g,starts.map(s=>id(s.u,s.v,s.layer))));
  });
  it('fires every start at time 0, on layer 0 only',()=>{
    for(const s of starts){
      expect(base.ticks[id(s.u,s.v,0)]).toBe(0);
      expect(base.ticks[id(s.u,s.v,1)]).toBe(g.edgeTicks[1][1][1]);
    }
    expect(base.ticks.reduce((n,t)=>n+(t===0),0)).toBe(39);
  });
  it('reaches every alive cell and no dead one',()=>{
    for(let i=0;i<g.n;i++)expect(base.ticks[i]>=0).toBe(g.tissue[i]!==0);
  });
  it('is never later, anywhere, than a beat begun at one of its starts alone',()=>{
    const one=arrival(g,id(starts[0].u,starts[0].v,0));
    for(let i=0;i<g.n;i++)if(one[i]>=0)expect(base.ticks[i]).toBeLessThanOrEqual(one[i]);
  });
  it('is the same every time',()=>{
    expect(everyBeatWave(caseId).ticks).toEqual(base.ticks);
  });
  it('respects a visitor\'s lines: the stored plans',()=>{
    for(const name of ['v1','v2']){
      const paths=fixturePaths(name),cut=makeGrid(config,spec,paths),w=everyBeatWave(caseId,paths);
      expect(w.ticks).toEqual(walkFromMany(cut,starts.map(s=>id(s.u,s.v,s.layer))));
      for(let i=0;i<cut.n;i++)if(cut.blocked[i%plane])expect(w.ticks[i]).toBe(-1);
      expect(w.startsAlive).toBe(39);
    }
  });
  it('a line over some starts: they do not fire, the rest carry the wave',()=>{
    const paths=[[[13,20],[19,20]],[[13,30],[19,30]]],cut=makeGrid(config,spec,paths),w=everyBeatWave(caseId,paths);
    const dead=starts.filter(s=>cut.blocked[s.u+nx*s.v]);
    expect(dead.length).toBeGreaterThan(0);
    expect(w.startsAlive).toBe(39-dead.length);
    for(const s of dead)expect(w.ticks[id(s.u,s.v,0)]).toBe(-1);
    expect(w.ticks).toEqual(walkFromMany(cut,starts.map(s=>id(s.u,s.v,s.layer))));
  });
  it('refuses any case but the built-in one, and lines off the wall',()=>{
    expect(()=>everyBeatWave('other')).toThrow(RangeError);
    expect(()=>everyBeatWave(caseId,[[[0,0],[999,0]]])).toThrow(RangeError);
  });
  it('is not a pacing site\'s field: no pacing site is a start',()=>{
    const keys=new Set(starts.map(s=>s.u+','+s.v));
    expect(pacingSites().some(s=>keys.has(s.u+','+s.v))).toBe(false);
  });
});
