/** What the tissue map holds, and how a depth is kept in a byte: the part of the map that the tissue's program and the levels
 * need from the first picture on. The making of a map (tissue-map.ts) is not here: it is fetched only when a heart that
 * carries a case is first shown (lead, 1:22 AM MT, 5 December 2026: "engine, map and worker by dynamic import"). */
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
