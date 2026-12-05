import {HALF_CELL,chartFrame,chartPlace,inBox,type ChartFrame} from './tissue-chart';

/** Which of the heart's outside has a place on the wall's chart, and how far inside the patch each vertex is.
 *
 * THE RULE (lead, 4:54 AM MT, 5 December 2026): "A layer of the patch (scar, channels) is drawn only where the tissue has a
 * place. Its strength at a place is what the chart holds there, risen from the layer's own edge over edgeMm as now, times the
 * patch's fade. The fade is nought at a cell with no place and full at patchFadeMm or more of straight distance on the chart
 * from the nearest cell with no place, whether that cell lies at the patch's edge or inside the patch."
 *
 * TWO THINGS ARE ASKED OF EACH VERTEX, each of its one judge:
 * - THE REGISTRATION (src/engine/registration/surface.mjs, `fromRest`) says whether the vertex is on the chart's sheet at all:
 *   the front sheet and not a wall behind it, not a face seen at a graze, not a second sheet in the patch's slab
 *   (`placedVertices`). A vertex it refuses is at nought. Nothing here, and nothing in the shader, forms a second opinion.
 * - THE SURVEY'S CELLS (src/core/placed-cells.json, read in tissue-cells.ts alone: one list for the scene and the surveyor's
 *   instrument) say which cells of the chart have no place. The vertex's place on the chart is the pin's flat chart
 *   (tissue-chart.ts, `chartPlace`), as the program's own.
 *
 * THE NUMBER (`insideMm`), in millimetres, one a vertex:
 * - 0 on a vertex the registration refuses, and on a vertex whose place lies on a cell with no place;
 * - on every other vertex, the straight distance on the chart from the vertex's place to the nearest cell with no place, and
 *   no more than `reachMm`. A cell is the millimetre square about its whole numbers; beyond the chart no cell has a place, so
 *   the chart's own edge is an edge of the patch. This is the instrument's own measure (tools/anchor-sites/
 *   scar-truth-core.mjs, `strengthField`), worked here again from the same cells: nothing is imported from tools/**.
 * The program reads the number between a face's corners and takes the fade's curve of it (`patchFade`; the curve is named in
 * config, look.layers.patchFadeCurve).
 *
 * NAMED LIMIT of this way (lead, 4:54 AM MT: "Where a point of the mesh is refused nothing is drawn at it, pockets included; on
 * a face with a refused corner the paint falls toward nought at that corner."): where the registration refuses vertices inside
 * the patch (a pocket of grazing faces, a second sheet), the cells under them may have a place, and the layer is still not
 * drawn there; across a face with a refused corner the number runs straight from that corner's nought to the other corners'
 * own, which is a fall over the face's width and not over patchFadeMm. Not mended here.
 *
 * No runtime is imported here, and no browser: the film's heart can take the same number. */
export type Registration={fromRest(p:number[]):{ok:boolean}};

/** One byte a vertex: 1 where the registration gives the vertex's place at rest a place on the chart. Only vertices inside the
 * pin's box are asked; outside it nothing is on the chart. */
export function placedVertices(reg:Registration,positions:Float32Array,frame:ChartFrame=chartFrame()):Uint8Array{
  const n=positions.length/3,placed=new Uint8Array(n);
  for(let i=0;i<n;i++){
    const p:[number,number,number]=[positions[3*i],positions[3*i+1],positions[3*i+2]];
    if(inBox(frame,p)&&reg.fromRest(p).ok)placed[i]=1;
  }
  return placed;
}

/** The cells of the chart: 1 where a cell has a place, row by row from the chart's first row. */
export type PlaceCells={width:number;height:number;has:Uint8Array};

/** How far inside the patch each vertex is, in mm: 0 where `placed` is 0 or the vertex lies on a cell with no place, elsewhere
 * the straight distance on the chart to the nearest cell with no place (beyond the chart none has one), at most `reachMm`. */
export function insideMm(positions:Float32Array,placed:Uint8Array,cells:PlaceCells,reachMm:number,frame:ChartFrame=chartFrame()):Float32Array{
  const n=positions.length/3,inside=new Float32Array(n),{width,height,has}=cells;
  if(!(reachMm>0))return inside;
  // A cell farther than this many cells from the vertex's own cannot be nearer than the reach.
  const around=Math.ceil(reachMm+HALF_CELL);
  for(let i=0;i<n;i++){
    if(!placed[i])continue;
    const [x,y]=chartPlace(frame,[positions[3*i],positions[3*i+1],positions[3*i+2]]),u0=Math.round(x),v0=Math.round(y);
    let best=reachMm;
    for(let v=v0-around;v<=v0+around&&best>0;v++)for(let u=u0-around;u<=u0+around;u++){
      if(u>=0&&v>=0&&u<width&&v<height&&has[u+width*v])continue;
      // The cell's square reaches half a cell each way from its whole numbers: the distance to the square, 0 inside it.
      const d=Math.hypot(Math.max(Math.abs(x-u)-HALF_CELL,0),Math.max(Math.abs(y-v)-HALF_CELL,0));
      if(d<best)best=d;
    }
    inside[i]=best;
  }
  return inside;
}

/** THE CURVES the patch's fade may take between nought and full, by the names config may give (look.layers.patchFadeCurve):
 * `t` is the distance inside over the fade's width, 0 to 1. "smoothstep" is the smooth step's own polynomial, t*t*(3-2t);
 * "linear" is the straight line. The program's text for each is beside the term (tissue-term.ts, `PATCH_PROGRAM`). */
export const PATCH_CURVES={
  smoothstep:(t:number)=>t*t*(3-2*t),
  linear:(t:number)=>t,
} as const;
export type PatchCurve=keyof typeof PATCH_CURVES;
/** The curve of a name, or null for a name that is not known (or for no name): then no layer is drawn. */
export const patchCurve=(name:unknown):PatchCurve|null=>typeof name==='string'&&Object.hasOwn(PATCH_CURVES,name)?name as PatchCurve:null;

/** The strength a layer is allowed at a depth inside the patch: 0 at nought, 1 from `fadeMm` in, by the named curve between.
 * The shader works the same curve (src/core/tissue-term.ts). */
export function patchFade(insideMm:number,fadeMm:number,curve:PatchCurve){
  if(!(fadeMm>0))return insideMm>0?1:0;
  return PATCH_CURVES[curve](Math.min(1,Math.max(0,insideMm/fadeMm)));
}
