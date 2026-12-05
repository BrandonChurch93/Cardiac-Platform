/** The tissue map: what each cell of the wall's chart shows, made from the engine's own wall and the scar's base.
 *
 * The engine keeps the wall as one byte a cell (src/engine/index.mjs, `inspectWall`): what the tissue is, and which channel a cell
 * belongs to, if any. This module turns that into four fields the tissue's shader reads, one for the scar and one for each of
 * three channels, kept apart so each can come and go by itself.
 *
 * THE SCAR'S FIELD (lead, 1:16 AM MT, 5 December 2026). WHICH CELLS ARE SCAR is not a fact of this module or of the shader: it
 * comes in as data, one value a cell (`base`, not 0 where the cell is a scar cell). The scar's strength at a cell is the SHARE of
 * scar cells among the chart's cells whose middles lie within a disc of `radiusMm` round the cell's middle (config
 * look.layers.scar.edgeMm). Cells beyond the chart's edge are not counted at all. So the scar's edge toward healthy muscle,
 * toward a channel and toward whatever else the base leaves out is made by this one rule: a wide channel stays clear down its
 * middle, and a path one cell wide only dims the scar.
 *
 * A CHANNEL'S FIELD says, for every cell, how far inside the channel the cell is, in millimetres (a cell is a millimetre):
 * - a cell of the channel holds its distance to the nearest cell that is not of it, less half a cell: half a cell or more;
 * - every other cell holds minus half a cell.
 * Read between cells, the field therefore passes nought on the line where the channel's own cells end, and the shader can let a
 * channel rise softly from its own edge. The shader also asks the cell it is in outright (`member`), so a cell that is not of
 * the channel is never lit, however the soft reading falls.
 *
 * No runtime is imported here: the film's heart can take the same map. */
export type Wall={dimensions:readonly number[];tissue:ArrayLike<number>;channel:ArrayLike<number>};
/** How many channels the map keeps apart: the kit's three (kit/02-SUBJECT.md line 33, "Three channels run through it"). */
export const CHANNELS=3;
/** The fields of the map, in the order they are stored: the scar, then the channels by their number. */
export const FIELDS=1+CHANNELS;
/** The least a channel's field holds, in mm: every cell that is not of the channel. Half a cell, so nought falls on the channel's own edge. */
export const FIELD_MIN_MM=-.5;
/** The most a channel's field can say, in mm. A channel's edge (config look.layers.channels.edgeMm) cannot be asked wider than this. */
export const FIELD_MAX_MM=7.5;
/** A field is stored in one byte a cell. */
export const BYTE=255;
/** The byte that stands for a depth in mm, and the depth a byte stands for. */
export const toByte=(mm:number)=>Math.round((Math.min(FIELD_MAX_MM,Math.max(FIELD_MIN_MM,mm))-FIELD_MIN_MM)/(FIELD_MAX_MM-FIELD_MIN_MM)*BYTE);
export const toMm=(byte:number)=>byte/BYTE*(FIELD_MAX_MM-FIELD_MIN_MM)+FIELD_MIN_MM;

export type TissueMap={
  /** Cells across and down. */
  width:number;height:number;
  /** `FIELDS` bytes a cell, row by row from the chart's first row: the scar's share, then channel 1, channel 2, channel 3. */
  data:Uint8Array;
  /** True where cell (u,v) is of field `f`: 0 a scar cell of the base, 1 to 3 a cell of that channel. */
  member(f:number,u:number,v:number):boolean;
  /** The scar's strength at a cell, 0 to 1, as stored. */
  share(u:number,v:number):number;
  /** How far inside channel `k` (1 to 3) a cell is, in mm, as stored. */
  depthMm(k:number,u:number,v:number):number;
};

/** The map of a wall. `base` holds one value a cell, row by row: not 0 where the cell is a scar cell. `radiusMm` is the disc the
 * scar's share is taken over. The wall's layers through its thickness are read at the outside one; the engine's showcase wall is
 * the same through its thickness. */
export function tissueMap(wall:Wall,base:ArrayLike<number>,radiusMm:number):TissueMap{
  const [width,height,layers]=wall.dimensions,outer=(layers-1)*width*height,cells=width*height;
  if(base.length!==cells)throw Error('The scar\'s base holds one value for each cell of the chart');
  const of=new Uint8Array(cells*FIELDS),data=new Uint8Array(cells*FIELDS);
  for(let i=0;i<cells;i++){
    const channel=wall.channel[outer+i];
    if(channel>=1&&channel<=CHANNELS)of[i*FIELDS+channel]=1;
    if(base[i])of[i*FIELDS]=1;
  }
  // The scar: the share of scar cells among the chart's cells within the disc.
  const radius=Math.max(0,radiusMm),span=Math.floor(radius);
  for(let v=0;v<height;v++)for(let u=0;u<width;u++){
    let counted=0,scar=0;
    for(let y=Math.max(0,v-span);y<=Math.min(height-1,v+span);y++)for(let x=Math.max(0,u-span);x<=Math.min(width-1,u+span);x++){
      if(Math.hypot(x-u,y-v)>radius)continue;
      counted++;scar+=of[(y*width+x)*FIELDS];
    }
    data[(v*width+u)*FIELDS]=Math.round(scar/counted*BYTE);
  }
  // The channels. Far enough to look for the nearest cell outside the channel: past this the field says its most anyway.
  const reach=Math.ceil(FIELD_MAX_MM-FIELD_MIN_MM);
  for(let f=1;f<FIELDS;f++)for(let v=0;v<height;v++)for(let u=0;u<width;u++){
    const i=v*width+u;if(!of[i*FIELDS+f]){data[i*FIELDS+f]=toByte(FIELD_MIN_MM);continue;}
    let nearest=Infinity;
    // Past the chart's edge there is no channel: a channel that reaches the chart's edge ends there.
    for(let y=v-reach;y<=v+reach;y++)for(let x=u-reach;x<=u+reach;x++){
      if(x>=0&&y>=0&&x<width&&y<height&&of[(y*width+x)*FIELDS+f])continue;
      nearest=Math.min(nearest,Math.hypot(x-u,y-v));
    }
    data[i*FIELDS+f]=toByte(nearest+FIELD_MIN_MM);
  }
  const inside=(u:number,v:number)=>Number.isInteger(u)&&Number.isInteger(v)&&u>=0&&v>=0&&u<width&&v<height;
  return {width,height,data,
    member:(f,u,v)=>inside(u,v)&&of[(v*width+u)*FIELDS+f]===1,
    share:(u,v)=>inside(u,v)?data[(v*width+u)*FIELDS]/BYTE:0,
    depthMm:(k,u,v)=>inside(u,v)&&k>=1&&k<=CHANNELS?toMm(data[(v*width+u)*FIELDS+k]):FIELD_MIN_MM};
}
