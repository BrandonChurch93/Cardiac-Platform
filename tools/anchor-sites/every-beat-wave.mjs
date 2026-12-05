// The every-beat wave: the field of an ordinary beat over the conduction model's wall.
//
// It comes up from the patch's low edge: every alive cell on the border of the placed cells, in the
// chart's columns up to `lowEdge.lastColumn`, all at one time, on layer 0 as the pacing sites are.
// Its field is the least, cell by cell, of the engine's own single-start fields
// (src/engine/grid.mjs, `arrival`). That equals one walk begun at all the starts at once; the test
// beside this file holds it to such a walk.
//
// This helper is outside the engine. It changes no engine file and does not go through the worker.
// It reads no file at run time and uses nothing of the browser or of node.
// It stands under tools/, and the product imports nothing from tools/**: the product does not read this file.
// If the product is ever to read a wave field, the data moves to src/core by a tracked move, when someone asks.
import config from '../../config/showcase.json' with {type:'json'};
import spec from '../../src/engine/wall.json' with {type:'json'};
import placed from '../../src/core/placed-cells.json' with {type:'json'};
import {checkedPaths} from '../../src/engine/geometry.mjs';
import {makeGrid,arrival} from '../../src/engine/grid.mjs';
import {caseId,space} from '../../src/engine/index.mjs';

/** The rule for the starts. The column bound is the surveyed end of the low edge on today's model. */
export const lowEdge=Object.freeze({lastColumn:18,layer:0});

const [nx,ny]=spec.size;
const hasPlace=(u,v)=>u>=0&&v>=0&&u<nx&&v<ny&&placed.rows[v][u]!=='.';

/** The starts: alive with no line drawn, placed, on the border of the placed cells, in the low edge's columns. */
export const starts=Object.freeze((()=>{
  if(placed.chart!==space||placed.dimensions[0]!==nx||placed.dimensions[1]!==ny)throw Error('The placed cells are not of this chart');
  const g=makeGrid(config,spec,[]),out=[];
  for(let v=0;v<ny;v++)for(let u=0;u<=lowEdge.lastColumn;u++)
    if(g.tissue[g.id(u,v,lowEdge.layer)]&&hasPlace(u,v)&&(!hasPlace(u-1,v)||!hasPlace(u+1,v)||!hasPlace(u,v-1)||!hasPlace(u,v+1)))
      out.push(Object.freeze({u,v,layer:lowEdge.layer}));
  return out;
})());

/** The least time, cell by cell, of fields of one size. -1 (dead or not reached) is no time; a cell no field reaches stays -1. */
export function leastOf(fields){
  const list=[...fields];
  if(!list.length)throw new RangeError('No field to take the least of');
  const n=list[0].length,out=new Int32Array(n).fill(-1);
  for(const f of list){
    if(f.length!==n)throw new RangeError('Fields of unequal size');
    for(let i=0;i<n;i++){const t=f[i];if(t>=0&&(out[i]<0||t<out[i]))out[i]=t;}
  }
  return out;
}

/**
 * The every-beat wave on the built-in case, with the visitor's lines (`paths`, as the engine takes them).
 * `ticks[u + nx*(v + ny*layer)]` is the arrival in ticks of `tickMs`; -1 where the wall is dead, cut or not reached.
 * A start under a line does not fire; `startsAlive` says how many did.
 */
export function everyBeatWave(id,paths=[]){
  if(id!==caseId)throw new RangeError('Only the built-in showcase case is supported');
  const g=makeGrid(config,spec,checkedPaths(paths,spec.size));
  const cells=starts.map(s=>g.id(s.u,s.v,s.layer)),fields=cells.map(c=>arrival(g,c));
  return {space,tickMs:spec.tickMs,dimensions:spec.size.slice(),starts,
    startsAlive:fields.reduce((n,f,i)=>n+(f[cells[i]]===0),0),ticks:leastOf(fields)};
}
