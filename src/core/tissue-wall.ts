import {inspectWall} from '../engine/index.mjs';
import placed from './placed-cells.json';
import {tissueMap,type TissueMap,type Wall} from './tissue-map';

/** The tissue map of a case, from the engine's own wall and the survey's placed cells. Loaded only when a heart that carries a
 * case is first shown: nothing here is in the page's first download.
 *
 * THIS IS WHERE EACH LAYER'S LIST OF CELLS IS MADE. The scene's own code (tissue-map.ts, tissue-term.ts, tissue-levels.ts, the
 * runtime) is handed lists and knows no cell, state or chamber.
 * - A channel's cells are the engine's (the wall's `channel`, read in tissue-map.ts).
 * - THE SCAR'S BASE (lead, 1:16 AM MT, 5 December 2026): "A cell is a scar cell when its byte is dead AND it has a place AND
 *   it lies over the main chamber." Dead is the engine's byte. The place and the chamber are the survey's data, one letter a
 *   cell (src/core/placed-cells.json, `rows[v][u]`: the surveyor's one file in the product tree, written by his tool and pinned by
 *   its test, tools/anchor-sites/sites.test.mjs; nothing of the product imports from tools/**):
 *   `scarCells` takes the cells whose letter is `SCAR_LETTER`. No cell is counted or tested here. */
/** The engine's byte for a cell it never sets: dead (src/engine/grid.mjs). */
const DEAD=0;
/** The letter of the survey's data that a scar cell carries: a place, over the main pumping chamber (the file's `letters`). */
export const SCAR_LETTER='M';
type Placed={dimensions:readonly number[];rows:readonly string[]};
/** One value a cell, row by row from the chart's first row: 1 where the cell is a scar cell. Throws when the survey's data is
 * not of this wall's chart: then no map is made, and no layer is drawn. */
export function scarCells(wall:Wall,cells:Placed=placed):Uint8Array{
  const [width,height,layers]=wall.dimensions,outer=(layers-1)*width*height;
  if(cells.dimensions[0]!==width||cells.dimensions[1]!==height||cells.rows.length!==height||cells.rows.some(r=>r.length!==width))
    throw Error('The placed cells are not of this wall\'s chart');
  return Uint8Array.from({length:width*height},(_,i)=>wall.tissue[outer+i]===DEAD&&cells.rows[Math.floor(i/width)][i%width]===SCAR_LETTER?1:0);
}
/** The map of the case the heart carries, or null when the engine holds no wall for it or the base cannot be made. */
export function caseMap(caseName:string,base:(wall:Wall)=>ArrayLike<number>=scarCells):TissueMap|null{
  try{const wall=inspectWall(caseName) as unknown as Wall;return tissueMap(wall,base(wall));}catch{return null;}
}
