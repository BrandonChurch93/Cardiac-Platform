import placed from './placed-cells.json';
import type {PlaceCells} from './tissue-place';

/** THE CELLS OF THE CHART THAT HAVE A PLACE: ONE LIST (lead, 4:54 AM MT, 5 December 2026: "The cells with no place must be one
 * list for the scene and the instrument. The instrument's is src/core/placed-cells.json.").
 *
 * This is the only file of the product that reads src/core/placed-cells.json, the surveyor's one file in the product tree
 * (written by his tool and pinned by its test, tools/anchor-sites/sites.test.mjs; nothing of the product imports from tools/**).
 * `rows[v][u]` is one letter a cell. The scar's base takes its letter from the same rows (tissue-wall.ts); the patch's fade
 * takes from them which cells have no place (tissue-place.ts, `insideMm`). No cell is counted, named or tested here. */
export type Placed={dimensions:readonly number[];rows:readonly string[]};
/** The survey's data as it stands in the file. */
export const placedCells:Placed&typeof placed=placed;
/** The letter of the survey's data that a cell with no place carries (the file's `letters`). */
export const NO_PLACE_LETTER='.';
/** One byte a cell, row by row from the chart's first row: 1 where the cell has a place. Throws when the rows are not of their
 * own dimensions: then no fade can be worked, and no layer is drawn. */
export function placeCells(cells:Placed=placed):PlaceCells{
  const [width,height]=cells.dimensions;
  if(cells.rows.length!==height||cells.rows.some(r=>r.length!==width))throw Error('The placed cells are not of their own dimensions');
  return {width,height,has:Uint8Array.from({length:width*height},(_,i)=>cells.rows[Math.floor(i/width)][i%width]===NO_PLACE_LETTER?0:1)};
}
