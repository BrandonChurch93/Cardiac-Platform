/** The tissue map: what each cell of the wall's chart shows, made from the engine's own wall and the scar's base.
 *
 * The engine keeps the wall as one byte a cell (src/engine/index.mjs, `inspectWall`): what the tissue is, and which channel a cell
 * belongs to, if any. This module turns that into four fields the tissue's shader reads, one for the scar and one for each of
 * three channels, kept apart so each can come and go by itself.
 *
 * A FIELD says, for every cell, how far inside its layer the cell is, in millimetres (a cell is a millimetre):
 * - a cell of the layer holds its distance to the nearest cell that is not of the layer, less half a cell: half a cell or more;
 * - every other cell holds minus half a cell.
 * Read between cells, a field therefore passes nought on the line where the layer's own cells end, and the shader can let a layer
 * rise softly from its own edge. The shader also asks the cell it is in outright (`member`), so a cell that is not of the layer is
 * never touched, however the soft reading falls: nothing spills on to healthy tissue.
 *
 * EVERY LAYER PAINTS ITS OWN CELLS ONLY (lead, 1:22 AM MT, 5 December 2026). The scar's strength is nought on every cell that
 * is not a scar cell and rises inward from the scar's own edge, as a channel rises from its own. An alive path one cell wide
 * through the scar is therefore a clear line of its true width.
 *
 * WHICH CELLS ARE SCAR is not a fact of this module or of the shader. It comes in as data, one value a cell (`base`, not 0
 * where the cell is a scar cell). A cell of a channel is that channel's and never scar, whatever the base says.
 *
 * No runtime is imported here: the film's heart can take the same map. */
export type Wall={dimensions:readonly number[];tissue:ArrayLike<number>;channel:ArrayLike<number>};
/** How many channels the map keeps apart: the kit's three (kit/02-SUBJECT.md line 33, "Three channels run through it"). */
export const CHANNELS=3;
/** The fields of the map, in the order they are stored: the scar, then the channels by their number. */
export const FIELDS=1+CHANNELS;
/** The least a field holds, in mm: every cell that is not of the layer. Half a cell, so nought falls on the layer's own edge. */
export const FIELD_MIN_MM=-.5;
/** The most a field can say, in mm. A layer's edge (config look.layers.*.edgeMm) cannot be asked wider than this. */
export const FIELD_MAX_MM=7.5;
/** A field is stored in one byte a cell. */
export const BYTE=255;
/** The byte that stands for a depth in mm, and the depth a byte stands for. */
export const toByte=(mm:number)=>Math.round((Math.min(FIELD_MAX_MM,Math.max(FIELD_MIN_MM,mm))-FIELD_MIN_MM)/(FIELD_MAX_MM-FIELD_MIN_MM)*BYTE);
export const toMm=(byte:number)=>byte/BYTE*(FIELD_MAX_MM-FIELD_MIN_MM)+FIELD_MIN_MM;

export type TissueMap={
  /** Cells across and down. */
  width:number;height:number;
  /** `FIELDS` bytes a cell, row by row from the chart's first row: scar, channel 1, channel 2, channel 3. */
  data:Uint8Array;
  /** True where cell (u,v) is of field `f` (0 the scar, 1 to 3 the channels). */
  member(f:number,u:number,v:number):boolean;
  /** The field's depth at a cell, in mm, as stored. */
  depthMm(f:number,u:number,v:number):number;
};

/** The map of a wall. `base` holds one value a cell, row by row from the chart's first row: not 0 where the cell is a scar cell.
 * The wall's layers through its thickness are read at the outside one; the engine's showcase wall is the same through its
 * thickness. */
export function tissueMap(wall:Wall,base:ArrayLike<number>):TissueMap{
  const [width,height,layers]=wall.dimensions,outer=(layers-1)*width*height,cells=width*height;
  if(base.length!==cells)throw Error('The scar\'s base holds one value for each cell of the chart');
  const of=new Uint8Array(cells*FIELDS);
  for(let i=0;i<cells;i++){
    const channel=wall.channel[outer+i];
    if(channel>=1&&channel<=CHANNELS)of[i*FIELDS+channel]=1;
    else if(base[i])of[i*FIELDS]=1;
  }
  // Far enough to look for the nearest cell outside the layer: past this the field says its most anyway.
  const reach=Math.ceil(FIELD_MAX_MM-FIELD_MIN_MM),data=new Uint8Array(cells*FIELDS);
  for(let f=0;f<FIELDS;f++)for(let v=0;v<height;v++)for(let u=0;u<width;u++){
    const i=v*width+u;if(!of[i*FIELDS+f]){data[i*FIELDS+f]=toByte(FIELD_MIN_MM);continue;}
    let nearest=Infinity;
    // Past the chart's edge there is no layer: a layer that reaches the chart's edge ends there.
    for(let y=v-reach;y<=v+reach;y++)for(let x=u-reach;x<=u+reach;x++){
      if(x>=0&&y>=0&&x<width&&y<height&&of[(y*width+x)*FIELDS+f])continue;
      nearest=Math.min(nearest,Math.hypot(x-u,y-v));
    }
    data[i*FIELDS+f]=toByte(nearest+FIELD_MIN_MM);
  }
  const inside=(u:number,v:number)=>Number.isInteger(u)&&Number.isInteger(v)&&u>=0&&v>=0&&u<width&&v<height;
  return {width,height,data,
    member:(f,u,v)=>inside(u,v)&&of[(v*width+u)*FIELDS+f]===1,
    depthMm:(f,u,v)=>inside(u,v)?toMm(data[(v*width+u)*FIELDS+f]):FIELD_MIN_MM};
}
