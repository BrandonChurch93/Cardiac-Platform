import type { Vector3 } from 'three';

export interface BeatConfig {
  restBpm:number; tipTurnDeg:number; baseTurnDeg:number; upperLeadMs:number;
  longAxisShortening:number; ringToTipMm:{septum:number;sideWall:number}; referencePumpingStrength:number;
}
const sat=(x:number)=>Math.max(0,Math.min(1,x));
const smooth=(a:number,b:number,x:number)=>{const u=sat((x-a)/(b-a));return u*u*(3-2*u);};
export function beatSignals(t:number,c:BeatConfig,bpm=c.restBpm,strength=c.referencePumpingStrength) {
  const phase=(Number.isFinite(t)?t:0)*bpm/60;
  const pulse=(p:number,end:number)=>{p=p-Math.floor(p);return Math.pow(Math.sin(Math.PI*sat(p/end)),1.6);};
  return {vent:pulse(phase,.53)*strength/c.referencePumpingStrength,atrial:pulse(phase+c.upperLeadMs*bpm/60000,.38)};
}
/** Millimetres in local rest space. The same field runs for all fixed and moving layers. */
export function deformPoint(p:Vector3,c:BeatConfig,signal:{vent:number;atrial:number},out=p.clone()){
  const {x,y,z}=p,h=sat((y+57)/76),upper=smooth(7,38,y),v=signal.vent,a=signal.atrial;
  const r=(c.tipTurnDeg+(c.baseTurnDeg-c.tipTurnDeg)*h)*Math.PI/180*v*(1-.64*upper);
  const axis=12-20*h,cy=x-axis,rr=1-.075*v*Math.sin(Math.PI*h)-.034*a*upper;
  const ring=c.ringToTipMm.septum+(c.ringToTipMm.sideWall-c.ringToTipMm.septum)*smooth(-15,30,x);
  return out.set(axis+(cy*Math.cos(r)+z*Math.sin(r))*rr,
    y-h*(.42*76*c.longAxisShortening+.58*ring)*v*(1-.73*upper)-2.4*a*upper,
    (-cy*Math.sin(r)+z*Math.cos(r))*rr);
}
export const beatGLSL=`
uniform vec2 heartSignal;uniform vec4 heartMechanics;uniform float heartSideMm;
vec3 heartDeform(vec3 p){
 float h=clamp((p.y+57.)/76.,0.,1.),u=smoothstep(7.,38.,p.y),v=heartSignal.x,a=heartSignal.y;
 float r=mix(heartMechanics.x,heartMechanics.y,h)*v*(1.-.64*u);
 float axis=12.-20.*h,rr=1.-.075*v*sin(3.14159265*h)-.034*a*u;
 float t=mix(heartMechanics.w,heartSideMm,smoothstep(-15.,30.,p.x));
 vec2 xz=mat2(cos(r),-sin(r),sin(r),cos(r))*vec2(p.x-axis,p.z)*rr;
 return vec3(xz.x+axis,p.y-h*(.42*76.*heartMechanics.z+.58*t)*v*(1.-.73*u)-2.4*a*u,xz.y);
}`;
