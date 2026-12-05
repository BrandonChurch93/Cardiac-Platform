import {inspectWall} from '../engine/index.mjs';
import {tissueMap,type TissueMap,type Wall} from './tissue-map';

/** The tissue map of a case, from the engine's own wall. Loaded only when a heart that carries a case is first shown: nothing
 * here is in the page's first download.
 *
 * THE SCAR'S BASE is data, one value a cell (lead, 1:16 AM MT, 5 December 2026: a cell is a scar cell when it is dead, has a
 * place on the heart and lies over the main chamber; the survey publishes that with the registration). UNTIL THAT DATA IS HERE
 * the base is every cell the engine leaves dead (`deadCells`), which is too much: it also takes cells with no place and cells
 * over the right chamber. `caseMap` takes the base as an argument so the survey's data replaces this in one line. */
/** The engine's byte for a cell it never sets: dead (src/engine/grid.mjs). */
const DEAD=0;
export function deadCells(wall:Wall):Uint8Array{
  const [width,height,layers]=wall.dimensions,outer=(layers-1)*width*height;
  return Uint8Array.from({length:width*height},(_,i)=>wall.tissue[outer+i]===DEAD?1:0);
}
/** The map of the case the heart carries, or null when the engine holds no wall for it. */
export function caseMap(caseName:string,base:(wall:Wall)=>ArrayLike<number>=deadCells):TissueMap|null{
  let wall:Wall;
  try{wall=inspectWall(caseName) as unknown as Wall;}catch{return null;}
  return tissueMap(wall,base(wall));
}
