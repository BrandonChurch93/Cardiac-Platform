import type { Vector3 } from 'three';

import type {BeatConfig} from './beat';
export type {BeatConfig} from './beat';
const sat=(x:number)=>Math.max(0,Math.min(1,x));
const smooth=(a:number,b:number,x:number)=>{const u=sat((x-a)/(b-a));return u*u*(3-2*u);};
export function beatSignals(t:number,c:BeatConfig,bpm=c.restBpm,strength=c.referencePumpingStrength) {
  const phase=(Number.isFinite(t)?t:0)*bpm/60;
  const cycle=(x:number)=>x-Math.floor(x),p=cycle(phase),u=cycle(phase+c.upperLeadMs*bpm/60000);
  // Illustrative mechanics, not a reconstruction of this patient's pressure
  // or volume. Ejection builds rapidly, carries through a shoulder rather
  // than freezing, then recoils into rapid early and slower late filling.
  const vent=smooth(0,.17,p)*(1-.042*smooth(.17,.30,p))*(1-smooth(.30,.455,p));
  // Positive: active atrial kick, just before ventricular ejection. Negative:
  // passive reservoir expansion during ejection, emptying in early diastole.
  // Lead places the pulse; it must not also resize it (the film adapter
  // varies lead solely to map its physical endpoints into the exposure clock).
  const kick=smooth(0,.192,u)*(1-smooth(.192,.267,u));
  // The reservoir empties into the relaxed ventricle after ejection. Keep
  // a declining residual load to the P onset; do not zero the whole heart
  // when active ventricular force reaches zero at the end of T.
  const d=sat((u-.56)/.44);
  const reservoir=smooth(.245,.56,u)*(1-d)*(.65+.35*(1-d)*(1-d));
  return {vent:vent*strength/c.referencePumpingStrength,atrial:kick-.65*reservoir};
}
/** Millimetres in local rest space. The same field runs for all fixed and moving layers. */
export function deformPoint(p:Vector3,c:BeatConfig,signal:{vent:number;atrial:number},out=p.clone()){
  const {x,y,z}=p,h=sat((y+58)/77),upper=smooth(6,33,y),neck=smooth(30,40,y),v=signal.vent,a=signal.atrial;
  const kick=sat(a),fill=sat(-a),wall=Math.sin(Math.PI*h),load=.96*v+.43*fill/.65;
  // The RA wraps down the atlas's negative-X flank; the LA sits posteriorly.
  // A horizontal "upper" slice alone mostly contracts the outflow trunks.
  const ra=(1-smooth(-28,-7,x))*(1-smooth(18,43,z)),la=1-smooth(-24,-3,z);
  const atr=smooth(-39,-6,y)*(1-smooth(25,42,y))*Math.max(ra,la);
  // The actual distal 3 mm of this atlas have median x,z = 16.7,21.4.
  // Rotation about that line is not a lateral orbit of the tip.
  const ax=16.7-24.7*h,az=21.4-15.4*h,dx=x-ax,dz=z-az;
  const twist=.70*v+.30*smooth(.035,.68,v),r=(c.tipTurnDeg+(c.baseTurnDeg-c.tipTurnDeg)*h)*Math.PI/180*twist*(1-.78*upper);
  // Only the kick-driven radial expansion on the outer LV flank tapers off.
  // Heart-local mm (not a screen clamp); the upper outflow mouths are outside it.
  const flank=smooth(32,44,x)*(1-smooth(-5,15,y));
  const rr=1-.155*load*wall*(1-.54*atr)+.125*kick*wall*(1-atr)*(1-flank)+(.12*fill-.135*kick)*atr;
  const ring=c.ringToTipMm.septum+(c.ringToTipMm.sideWall-c.ringToTipMm.septum)*smooth(-15,30,x);
  // Soft spatial partitions of the two resolved atlas outflow necks, not
  // a pressure calculation or separate motion of a free-floating vessel.
  const split=smooth(-2,4,x),vx=-8+20*split,vz=6+3*split-5*smooth(44,58,y),distend=.033*neck*smooth(.10,.85,v);
  // Two registered 8 mm epicardial pads (atlas vertices 59175 and 71759):
  // 98.8% and 93.2% of the nearby vertices have baked fatWeight > .5. The
  // smooth field resists the initial snap and settles as the reservoir drains.
  // This is local compliance of supported tissue, not a phase lag on all fat.
  const x1=x+23.02,y1=y-4.15,z1=z-36.81,x2=x-18.2,y2=y+11.34,z2=z-45.92;
  const pad=2-smooth(9,64,x1*x1+y1*y1+z1*z1)-smooth(9,64,x2*x2+y2*y2+z2*z2);
  const settle=pad*(.92*v-1.10*fill);
  // Fade the shared axial pull down each neck, from its oblique atlas rim into its root.
  // Only ejection supplies this correction: no new clock, change of radius or twist.
  let axialLoad=load;
  if(y>22&&v>0){
    const X=x+9.8,Y=y-52.1,Z=z-8.3,U=x-9.3,V=y-34.3,W=z-18.9;
    const aortic=smooth(-13,-1,-.14*X+.8*Y+.59*Z)*(1-smooth(196,361,X*X+Y*Y+Z*Z));
    const pulmonary=smooth(-13,-1,-.14*U+.8*V+.59*W)*(1-smooth(361,529,U*U+V*V+W*W));
    axialLoad-=.52*.96*v*smooth(22,24,y)*Math.max(aortic,pulmonary);
  }
  const descend=h*(.42*76*c.longAxisShortening+.58*ring)*axialLoad*(1-.65*upper);
  // The AV plane descends along this specimen's slanted long axis, not world Y.
  return out.set(ax+(dx*Math.cos(r)+dz*Math.sin(r))*rr+(x-vx)*distend+descend*(24.7/77),
    y-descend+atr*(2.2*fill-3.1*kick)+settle,
    az+(-dx*Math.sin(r)+dz*Math.cos(r))*rr+(z-vz)*distend+descend*(15.4/77));
}
export const beatGLSL=`
uniform vec2 heartSignal;uniform vec4 heartMechanics;uniform float heartSideMm;
vec3 heartDeform(vec3 p){
 float h=clamp((p.y+58.)/77.,0.,1.),u=smoothstep(6.,33.,p.y),neck=smoothstep(30.,40.,p.y),v=heartSignal.x,a=heartSignal.y;
 float kick=clamp(a,0.,1.),fill=clamp(-a,0.,1.),wall=sin(3.14159265*h),load=.96*v+.43*fill/.65;
 float ra=(1.-smoothstep(-28.,-7.,p.x))*(1.-smoothstep(18.,43.,p.z)),la=1.-smoothstep(-24.,-3.,p.z);
 float atr=smoothstep(-39.,-6.,p.y)*(1.-smoothstep(25.,42.,p.y))*clamp(ra,la,1.);
 float ax=16.7-24.7*h,az=21.4-15.4*h,twist=.70*v+.30*smoothstep(.035,.68,v);
 float r=mix(heartMechanics.x,heartMechanics.y,h)*twist*(1.-.78*u);
 float flank=smoothstep(32.,44.,p.x)*(1.-smoothstep(-5.,15.,p.y));
 float rr=1.-.155*load*wall*(1.-.54*atr)+.125*kick*wall*(1.-atr)*(1.-flank)+(.12*fill-.135*kick)*atr;
 float t=mix(heartMechanics.w,heartSideMm,smoothstep(-15.,30.,p.x));
 float split=smoothstep(-2.,4.,p.x),vx=-8.+20.*split,vz=6.+3.*split-5.*smoothstep(44.,58.,p.y),distend=.033*neck*smoothstep(.10,.85,v);
 float x1=p.x+23.02,y1=p.y-4.15,z1=p.z-36.81,x2=p.x-18.2,y2=p.y+11.34,z2=p.z-45.92;
 float pad=2.-smoothstep(9.,64.,x1*x1+y1*y1+z1*z1)-smoothstep(9.,64.,x2*x2+y2*y2+z2*z2),settle=pad*(.92*v-1.10*fill);
 vec2 xz=mat2(cos(r),-sin(r),sin(r),cos(r))*vec2(p.x-ax,p.z-az)*rr;
 float axialLoad=load;
 if(p.y>22.&&v>0.){
  float X=p.x+9.8,Y=p.y-52.1,Z=p.z-8.3,U=p.x-9.3,V=p.y-34.3,W=p.z-18.9;
  float aortic=smoothstep(-13.,-1.,-.14*X+.8*Y+.59*Z)*(1.-smoothstep(196.,361.,X*X+Y*Y+Z*Z));
  float pulmonary=smoothstep(-13.,-1.,-.14*U+.8*V+.59*W)*(1.-smoothstep(361.,529.,U*U+V*V+W*W));
  axialLoad-=.52*.96*v*smoothstep(22.,24.,p.y)*clamp(aortic,pulmonary,1.);
 }
 float descend=h*(.42*76.*heartMechanics.z+.58*t)*axialLoad*(1.-.65*u);
 return vec3(ax+xz.x+(p.x-vx)*distend+descend*(24.7/77.),p.y-descend+atr*(2.2*fill-3.1*kick)+settle,az+xz.y+(p.z-vz)*distend+descend*(15.4/77.));
}`;
