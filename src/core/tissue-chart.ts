import pin from '../engine/registration/pin.json';

/** The wall's chart on the heart: where a place on the heart at rest falls on the engine's chart of the wall.
 *
 * The chart is pinned to the heart by src/engine/registration/pin.json, a flat projection: a place at rest, in heart-local
 * millimetres, is carried to the chart by two axes that lie in the chart's plane, one millimetre a cell. The registration
 * (src/engine/registration/surface.mjs) builds the same frame from the same pin; `tissue-chart.test.ts` holds this one to it.
 * Every number here is read from the pin. Nothing is typed again.
 *
 * This is only where a place falls. Whether a place on the heart has a place on the chart at all (the front sheet, not a back
 * wall, not a grazing face, inside the patch) is the registration's word alone: src/core/tissue-place.ts.
 *
 * No runtime is imported here: the film's heart can take the same chart. The plan's lines and the wave are drawn on this chart too. */
type Vec3=readonly [number,number,number];
const dot=(a:Vec3,b:Vec3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a:Vec3,b:Vec3):Vec3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=(a:Vec3):Vec3=>{const l=Math.hypot(a[0],a[1],a[2]);return [a[0]/l,a[1]/l,a[2]/l];};
/** The world's up, from which the chart's level axis is taken before the pin's roll: the registration's own choice. */
const UP:Vec3=[0,1,0];
const DEGREES=Math.PI/180;

export type ChartFrame={
  /** The place at rest, in heart-local millimetres, that falls on the chart at `chartOrigin`. */
  origin:Vec3;
  /** The chart's two axes on the heart, unit vectors: a millimetre along `u` is a cell to the right, along `v` a cell down the chart. */
  u:Vec3;v:Vec3;
  /** Out of the chart, toward the eye that looks at it. */
  norm:Vec3;
  /** The chart cell that `origin` falls on. */
  chartOrigin:readonly [number,number];
  /** The box of the heart, at rest, outside which nothing is on the chart: [low, high] for x, y and z, in millimetres. */
  boxMm:readonly [readonly [number,number],readonly [number,number],readonly [number,number]];
};

/** The frame of a pin. With no argument, the product's pin. */
export function chartFrame(p:{originMm:number[];normalDirection:number[];rollDeg?:number;chartOrigin:number[];xyzBoundsMm:number[][]}=pin):ChartFrame{
  const norm=unit(p.normalDirection as unknown as Vec3),east=unit(cross(UP,norm)),up=cross(norm,east),angle=(p.rollDeg??0)*DEGREES;
  const u=east.map((t,i)=>Math.cos(angle)*t+Math.sin(angle)*up[i]) as unknown as Vec3,v=cross(norm,u);
  return {origin:[p.originMm[0],p.originMm[1],p.originMm[2]],u,v,norm,chartOrigin:[p.chartOrigin[0],p.chartOrigin[1]],
    boxMm:p.xyzBoundsMm.map(b=>[b[0],b[1]] as const) as unknown as ChartFrame['boxMm']};
}

/** Where a place at rest falls on the chart, in cells and parts of a cell. A cell stands on whole numbers: the place belongs to
 * the cell whose numbers are nearest (`cellOf`). */
export function chartPlace(frame:ChartFrame,rest:Vec3):[number,number]{
  const d:Vec3=[rest[0]-frame.origin[0],rest[1]-frame.origin[1],rest[2]-frame.origin[2]];
  return [dot(d,frame.u)+frame.chartOrigin[0],dot(d,frame.v)+frame.chartOrigin[1]];
}
/** The chart cell a place on the chart belongs to: the whole numbers nearest it. */
export const cellOf=(place:readonly [number,number]):[number,number]=>[Math.floor(place[0]+HALF_CELL),Math.floor(place[1]+HALF_CELL)];
/** A cell reaches half a cell each way from its whole numbers. */
export const HALF_CELL=.5;
/** True where a place at rest is inside the pin's box of the heart. Outside it nothing is on the chart. */
export const inBox=(frame:ChartFrame,rest:Vec3)=>rest.every((q,i)=>q>=frame.boxMm[i][0]&&q<=frame.boxMm[i][1]);
