import {BYTE,FIELDS,FIELD_MAX_MM,FIELD_MIN_MM,toByte,type TissueMap} from './tissue-fields';
import {cellOf,HALF_CELL,type ChartFrame} from './tissue-chart';
import {patchCurve,patchFade,type PatchCurve} from './tissue-place';
import {KEY_ENVELOPE,WAVE_LOOK} from './wave-look';
import {illustrativeBandEnabled,lightPorts,maskMarker,channelSource} from './illustrative-band';

/** The term the tissue's shader works for the layers in the tissue: the scar, and the channels through it.
 *
 * kit/02-SUBJECT.md line 33: "The scar is pale inside the muscle. Three channels run through it. The chosen one is lit in the
 * view's accent and brightens while the others dim. Nothing blinks." Line 32: "Each layer comes and goes in the tissue. It is
 * never a sticker on the tissue."
 *
 * So the term is worked INSIDE the tissue's own program, on the muscle's own colour, before the fat, the vessels and the wet
 * film are laid over it (the scar is inside the muscle: fat that covers it still covers it). No second sheet is drawn.
 *
 * WHAT IT READS, at each drawn point of the muscle:
 * - `hRest`, the point's place at rest, which the tissue's program already carries. The flat chart of the pin (tissue-chart.ts)
 *   turns it into a place on the wall's chart;
 * - `hPlace`, how far inside the chart's patch the point is (tissue-place.ts): 0 wherever the registration gives no place, so
 *   the back wall, a second sheet and a grazing face get nothing, and 0 on a cell of the chart with no place; elsewhere the
 *   straight distance on the chart to the nearest such cell. Every layer is multiplied by the patch's fade of it, by the curve
 *   config names (look.layers.patchFadeCurve; `PATCH_PROGRAM`);
 * - the tissue map (tissue-map.ts): which layer the point's own cell belongs to, and how far inside it. A layer rises from
 *   its own edge over its edgeMm by the curve config names for it (look.layers.scar.edgeCurve, look.layers.channels.edgeCurve;
 *   `SCAR_EDGE_PROGRAM`, `CHANNEL_EDGE_PROGRAM`).
 *
 * WHAT IT DOES: the muscle's colour goes toward the scar's pale by the scar's strength; a channel adds light in the view's
 * accent by its level, less under fat.
 *
 * EVERY LAYER PAINTS ITS OWN CELLS ONLY (lead, 1:22 AM MT, 5 December 2026). The point's own cell is asked outright, with no
 * reading between cells: a cell that is not of a layer gets nothing of it, to the pixel. Inside its own cells a layer rises
 * from nought at its own edge: the map's field, read between cells, passes nought on that edge.
 *
 * WITH NO LAYER SHOWN the whole term is skipped (`tissueOn` is 0): the picture is the tissue's own, to the pixel.
 *
 * The term is carried from the heart's making: `carryTerm` puts it in the tissue's program before that program is first
 * compiled, from outside the heart's files. `tissue-term.test.ts` builds the heart's real material and fails if the lines this
 * hangs on are gone or no longer unique.
 *
 * `termAt` is the same arithmetic in TypeScript, for tests and for any judge. No runtime is imported here: the film's heart can
 * take the same term by one call to `carryTerm`. The plan's lines and the wave can read the same chart place (`tPlace`). */

/** The lines of the tissue's program the term hangs on (src/world/heart/tissue.ts). Each must be there exactly once. */
export const ANCHORS={
  /** Vertex: where the tissue hands its per-vertex numbers to the fragment. */
  vertex:'hFat=fatWeight;',
  /** Fragment: where the muscle's colour is finished and the fat is about to be laid over it. */
  fragment:'vec3 flesh=mix(muscle,lipid,fat);',
} as const;
/** The name of the per-vertex number: how far inside the chart's patch, in mm (tissue-place.ts). A geometry without it reads 0. */
export const PLACE_ATTRIBUTE='tissuePlace';
/** Added to the tissue's program key, with the names of the three curves after it, so a program with the term is never taken
 * for one without, nor one curve's program for another's. */
export const TERM_KEY='+layers-wave-v2';
/** The patch's fade as the program works it, for each curve config may name (tissue-place.ts, `PATCH_CURVES`: the same
 * arithmetic in TypeScript). `hPlace` is the distance inside in mm, `tissueEdge.z` the fade's width. */
export const PATCH_PROGRAM:Record<PatchCurve,string>={
  smoothstep:'smoothstep(0.,tissueEdge.z,hPlace)',
  linear:'clamp(hPlace/tissueEdge.z,0.,1.)',
};
/** The scar's rise from its own edge as the program works it, for each curve config may name (look.layers.scar.edgeCurve; the
 * names are the patch's, `PATCH_CURVES`). `tDepth.r` is the depth inside the scar in mm, `tissueEdge.x` the edge's width. */
export const SCAR_EDGE_PROGRAM:Record<PatchCurve,string>={
  smoothstep:'smoothstep(0.,tissueEdge.x,tDepth.r)',
  linear:'clamp(tDepth.r/tissueEdge.x,0.,1.)',
};
/** The channels' rise from their own edges, likewise (look.layers.channels.edgeCurve): `tDepth.gba` the depth inside each of
 * the three, `tissueEdge.y` the edge's width. */
export const CHANNEL_EDGE_PROGRAM:Record<PatchCurve,string>={
  smoothstep:'smoothstep(vec3(0.),vec3(tissueEdge.y),tDepth.gba)',
  linear:'clamp(tDepth.gba/tissueEdge.y,0.,1.)',
};
/** The three curves the term takes, each by the name config gives it: the patch's fade (look.layers.patchFadeCurve), the scar's
 * edge (look.layers.scar.edgeCurve), the channels' edge (look.layers.channels.edgeCurve). */
export type TermCurves={patch:unknown;scar:unknown;channels:unknown};
/** The three as known names, or null when any one of them is not known. */
const named=(curves:TermCurves)=>{
  const patch=patchCurve(curves.patch),scar=patchCurve(curves.scar),channels=patchCurve(curves.channels);
  return patch===null||scar===null||channels===null?null:{patch,scar,channels};
};
/** The least width a soft edge may be asked, in mm: a width of nothing has no curve to work. */
export const LEAST_EDGE_MM=1e-3;

const glsl=(n:number)=>Number.isInteger(n)?n+'.':String(n);
const head=`
uniform float tissueOn;uniform sampler2D tissueMap;uniform vec2 tissueSize;uniform vec4 tissueChartU;uniform vec4 tissueChartV;
uniform vec4 tissueScar;uniform vec3 tissueEdge;uniform vec3 tissueAccent;uniform vec3 tissueChannels;varying float hPlace;
uniform float restingWeave;
uniform sampler2D waveArrival;uniform sampler2D waveOptics;uniform vec2 waveClock;uniform vec4 waveEnvelope;
// Recover integer bytes before reconstructing ticks. No hardware filtering across dead cells.
vec4 waveCell(ivec2 cell){
  if(any(lessThan(cell,ivec2(0)))||any(greaterThanEqual(cell,ivec2(tissueSize))))return vec4(0.);
  return floor(texelFetch(waveArrival,cell,0)*255.+.5);
}
float waveTicks(vec4 cell){return dot(cell.rgb,vec3(1.,256.,65536.));}
float waveOwnAge;
#ifdef K1_FRONT_STUDY
uniform float illustrativeOn;
// Optical art direction only. This anterior wash is not an activation map.
// The registered first channel supplies the clock. The two rest-space curves
// shape where its scattered light is seen, not where the model conducts.
vec2 studyArc(vec2 a,vec2 b,vec2 c,vec2 d,float t){
  float s=1.-t;return s*s*(s*a+3.*t*b)+t*t*(3.*s*c+t*d);
}
vec2 studyBand(vec2 p){
  vec2 best=vec2(1e5,0.),a=vec2(-47.,3.);
  for(int j=1;j<=16;j++){
    float t=float(j<=8?j:j-8)/8.;
    vec2 b=j<=8?studyArc(vec2(-47.,3.),vec2(-32.,-11.),vec2(-13.,-11.),vec2(0.,-17.),t)
                :studyArc(vec2(0.,-17.),vec2(10.,-21.5),vec2(7.,-36.),vec2(17.,-59.),t);
    vec2 v=b-a;float k=clamp(dot(p-a,v)/dot(v,v),0.,1.);float dd=length(p-a-k*v);
    if(dd<best.x)best=vec2(dd,(float(j-1)+k)/16.);a=b;
  }return best;
}
#endif
vec3 waveAt(vec2 chart,ivec2 own){
  vec4 c=waveCell(own);
  waveOwnAge=c.a>0.?waveClock.x-waveTicks(c)*waveClock.y:-1.;
  if(c.a==0.)return vec3(0.);
  // Interpolate arrival over the local, connected, same-kind neighbourhood only.
  // At a missing neighbour, extend the own-cell time to its boundary; never give the missing cell light.
  vec2 delta=chart-vec2(own),f=abs(delta);ivec2 side=ivec2(sign(delta));
  vec4 x=waveCell(own+ivec2(side.x,0)),y=waveCell(own+ivec2(0,side.y));
  vec4 xy=waveCell(own+side);float a=waveTicks(c);
  float tx=x.a==c.a?waveTicks(x):a,ty=y.a==c.a?waveTicks(y):a;
  float txy=(xy.a==c.a&&(x.a==c.a||y.a==c.a))?waveTicks(xy):.5*(tx+ty);
  float age=waveClock.x-mix(mix(a,tx,f.x),mix(ty,txy,f.x),f.y)*waveClock.y;
  if(age<=0.||age>=${glsl(WAVE_LOOK.shoulderEndMs)})return vec3(0.);
  float rise=smoothstep(0.,waveEnvelope.x,age);
  float cooling=smoothstep(waveEnvelope.x,${glsl(WAVE_LOOK.shoulderEndMs)},age);
  float core=1.-smoothstep(waveEnvelope.x,waveEnvelope.y,age);
  return vec3(rise*(waveEnvelope.z*core+waveEnvelope.w*(1.-cooling)));
}
`;
const body=(patch:string,scar:string,channels:string)=>`
      // The layers in the tissue (src/core/tissue-term.ts). Actual-arrival and optional illustrative modes.
#ifdef K1_FRONT_STUDY
      bool keyView=illustrativeOn>.5&&waveClock.y>0.;float keyChroma=0.;float waveLight=0.;
      if(illustrativeOn>1.5&&hRest.z>11.&&hRest.x<25.&&hRest.x> -46.&&hRest.y<7.&&hRest.y> -64.){
        float strand=.48*fabric.r+.34*fascia.g+.18*micro.r;
        vec2 p=hRest.xy+vec2(.75*(mid-.5)+.38*(micro.r-.5),.86*(mid-.5)+.42*(fabric.g-.5));
        vec2 band=studyBand(p);
        // The middle of channel 1 is real tissue; no arrival is fabricated at
        // the receiving points of this much wider optical distribution.
        float sx=mix(${channelSource.first}.,${channelSource.last}.,band.y);
        ivec2 cell=ivec2(floor(sx+.5),${channelSource.row});
        vec4 s0=waveCell(cell),s1=waveCell(ivec2(floor(sx),cell.y)),s2=waveCell(ivec2(ceil(sx),cell.y));
        float age=waveClock.x-mix(waveTicks(s1.a==s0.a?s1:s0),waveTicks(s2.a==s0.a?s2:s0),fract(sx))*waveClock.y;
        float lit=s0.a==${channelSource.kind}.?smoothstep(0.,18.,age)*(1.-smoothstep(78.,${channelSource.fadeEndMs}.,age)):0.;
        float depth=smoothstep(12.,28.,hRest.z)*smoothstep(-41.,-29.,hRest.x);
        float tip=smoothstep(.77,.98,band.y);
        float d=band.x,w=(.76+.27*mid+.20*strand)*(1.+.82*tip);
        float core=exp(-.5*d*d/(.15*w*w));
        float inner=exp(-.5*d*d/(1.46*w*w)),outer=exp(-.5*d*d/(9.*w*w));
        float peak=max(max(tissueAccent.r,tissueAccent.g),tissueAccent.b);
        vec3 tint=tissueAccent/max(peak,.00001);
        vec3 orange=peak*pow(tint,vec3(4.8)),ember=peak*pow(tint,vec3(7.5)),hot=peak*pow(tint,vec3(3.9));
        float through=depth*(1.-(.57-.24*tip)*fat)*(1.-.84*max(hC.r,hC.g))*(1.-.68*max(vessel.r,vessel.g));
        float grainLight=.26+1.24*smoothstep(.20,.75,.32*mid+.42*strand+.26*fleck);
        muscle+=lit*through*(.37*ember*outer+.75*orange*inner)*grainLight;
        totalEmissiveRadiance+=lit*through*grainLight*(8.4*hot*core+1.82*orange*inner+.105*ember*outer)*(1.+.74*tip);
        waveLight=lit*through*grainLight*(core+.54*inner+.09*outer);
        keyChroma=lit*through*clamp(.27*outer+1.05*inner+.56*core,0.,1.);
      }
      ${maskMarker}
#else
      bool keyView=false;
#endif
      if(tissueOn>0.&&hPlace>0.){
        vec2 tPlace=vec2(dot(vec4(hRest,1.),tissueChartU),dot(vec4(hRest,1.),tissueChartV));
        ivec2 tCell=ivec2(floor(tPlace+${glsl(HALF_CELL)}));
        if(tCell.x>=0&&tCell.y>=0&&tCell.x<int(tissueSize.x)&&tCell.y<int(tissueSize.y)){
          vec4 tOf=step(${glsl(toByte(0)/BYTE)},texelFetch(tissueMap,tCell,0));
          vec4 tDepth=texture2D(tissueMap,(tPlace+${glsl(HALF_CELL)})/tissueSize)*${glsl(FIELD_MAX_MM-FIELD_MIN_MM)}+(${glsl(FIELD_MIN_MM)});
          float tPatch=${patch};
          // Stain the existing muscle and its strands, rather than filling the cell with flat cream.
          float tStrand=clamp(.65*fabric.r+.29*fascia.r+.16*micro.r,0.,1.);
          float tVeil=clamp(.65*fabric.g+.41*fascia.g+.15*micro.g,0.,1.);
          vec3 tPale=muscle+tissueScar.rgb*(.22+.30*mid+.85*tStrand+.32*tVeil);
          // On the two Wave views the quiet scar is identified by its fibrous
          // pigment, not by an even pale field. Use the same strands as the
          // surrounding myocardium, in rest space; do not move its contour.
          if(restingWeave>0.){
            float tFibre=smoothstep(.12,.81,.62*tStrand+.38*tVeil);
            tPale=muscle+tissueScar.rgb*(.045+.09*mid+.43*tFibre)*vec3(.81,.93,1.);
          }
          muscle=mix(muscle,tPale,tOf.r*${scar}*tPatch*tissueScar.a);
          vec3 tLit=tOf.gba*${channels}*tissueChannels*tPatch;
          if(restingWeave>0.){
            // Most of a resting channel's colour follows the wall's lighting;
            // leave a small, fibre-broken amber trace when it turns from the key.
            float tFixed=tLit.x+tLit.y+tLit.z;
            float tThread=.63*tStrand+.37*tVeil;
            vec2 tStain=vec2(.24+.60*tThread,.08+.19*tThread);
            // Only the broad first channel has a flat end to soften. Its
            // distance and fibres break up the pigment from the inside;
            // the two finer channels keep their trace, selected or dim.
            if(tLit.x>0.){
              tFixed*=.34+.66*smoothstep(0.,2.8*tissueEdge.y,tDepth.g);
              tThread=smoothstep(.08,.72,tThread);
              tStain=vec2(.14+.91*tThread,.042+.24*tThread);
            }
            muscle+=tissueAccent*tFixed*tStain.x;
            totalEmissiveRadiance+=tissueAccent*tFixed*tStain.y*(1.-fat);
          }else totalEmissiveRadiance+=tissueAccent*(tLit.x+tLit.y+tLit.z)*(1.-fat);
          if(waveClock.y>0.&&!keyView){
            vec2 optics=texture2D(waveOptics,(tPlace+vec2(.5))/tissueSize).rg;
            // Look up the arrival once. The wider light is softly confined
            // within the arrived footprint; the own-cell age is a final guard.
            vec3 registered=tissueAccent*waveAt(tPlace,tCell)*tPatch*(1.-fat);
            float source=max(max(registered.r,registered.g),registered.b);
            float core=optics.r*smoothstep(0.,.07,source);
            float arrived=smoothstep(0.,8.,waveOwnAge);
            float scatter=optics.g*arrived;
            // Scalar exposure and saturation only: no independently authored hue.
            // A black token stays black, including the brightest part of the core.
            float peak=max(max(tissueAccent.r,tissueAccent.g),tissueAccent.b);
            vec3 tint=tissueAccent/max(peak,.00001);
            vec3 warm=peak*pow(tint,vec3(2.4)),hot=peak*pow(tint,vec3(.77));
            vec3 shoulder=peak*pow(tint,vec3(3.8));
            float show=tPatch*(1.-fat)*(1.-.79*max(max(vessel.r,vessel.g),max(hC.r,hC.g)));
            float fibre=clamp(.28+.40*tStrand+.27*tVeil+.34*mid,0.,1.);
            float relief=smoothstep(.12,.76,.35*micro.r+.37*tStrand+.20*tVeil+.16*mid);
            vec3 localPigment=clamp(muscle*vec3(7.,19.,15.),vec3(.1),vec3(1.3));
            muscle+=tPatch*4.58*shoulder*scatter*(.19+.81*relief)*(.22+.78*localPigment);
            float collar=core*(1.-core)*arrived;
            totalEmissiveRadiance+=show*((6.4*warm*core+8.8*hot*core*core*core
                                      +2.13*warm*collar)*(.67+.33*fibre)
                                      +15.54*shoulder*scatter*(.18+.82*relief));
          }
        }
      }
      `;

/** How often `anchor` stands in `text`. */
const count=(text:string,anchor:string)=>text.split(anchor).length-1;
/** The tissue's two shaders with the term in them, the patch's fade and each layer's edge by the curves named; or null when a
 * line the term hangs on is missing or stands more than once, or a curve's name is not known. */
export function withTerm(vertexShader:string,fragmentShader:string,curves:TermCurves):{vertexShader:string;fragmentShader:string}|null{
  const by=named(curves);
  if(by===null||count(vertexShader,ANCHORS.vertex)!==1||count(fragmentShader,ANCHORS.fragment)!==1)return null;
  return {
    vertexShader:`attribute float ${PLACE_ATTRIBUTE};varying float hPlace;\n`+vertexShader.replace(ANCHORS.vertex,ANCHORS.vertex+`hPlace=${PLACE_ATTRIBUTE};`),
    fragmentShader:head+fragmentShader.replace(ANCHORS.fragment,body(PATCH_PROGRAM[by.patch],SCAR_EDGE_PROGRAM[by.scar],CHANNEL_EDGE_PROGRAM[by.channels])+ANCHORS.fragment),
  };
}

/** What the term is given. Each is a holder the program reads at every picture: change `value`, and the next picture has it. */
export type TermUniforms={
  /** Above 0 when any layer has any strength. At 0 the term is skipped. */
  tissueOn:{value:number};
  /** The tissue map as a texture of four bytes a cell, read between cells; null until there is one. */
  tissueMap:{value:unknown};
  /** Cells across and down. */
  tissueSize:{value:[number,number]};
  /** The chart's two axes and, fourth, what to add: a place at rest (x,y,z,1) dotted with each gives the place on the chart. */
  tissueChartU:{value:[number,number,number,number]};tissueChartV:{value:[number,number,number,number]};
  /** The scar's pale (linear red, green, blue) and, fourth, its strength now: look.layers.scar.amount times its level. */
  tissueScar:{value:[number,number,number,number]};
  /** Widths in mm: the scar's soft edge, the channels' soft edge, the fade at the patch's rim. */
  tissueEdge:{value:[number,number,number]};
  /** The view's accent (linear red, green, blue). */
  tissueAccent:{value:[number,number,number]};
  /** The light of each channel now: look.layers.channels.glow times the channel's level. */
  tissueChannels:{value:[number,number,number]};
  waveArrival:{value:unknown};waveClock:{value:[number,number]};
  waveEnvelope:{value:readonly [number,number,number,number]};
  waveOptics:{value:unknown};
  restingWeave:{value:number};
};
export function termUniforms():TermUniforms{
  return {tissueOn:{value:0},tissueMap:{value:null},tissueSize:{value:[1,1]},tissueChartU:{value:[0,0,0,0]},tissueChartV:{value:[0,0,0,0]},
    tissueScar:{value:[0,0,0,0]},tissueEdge:{value:[1,1,1]},tissueAccent:{value:[0,0,0]},tissueChannels:{value:[0,0,0]},
    waveArrival:{value:null},waveClock:{value:[0,0]},waveEnvelope:{value:KEY_ENVELOPE},waveOptics:{value:null},restingWeave:{value:0}};
}
/** The chart's frame as the program takes it: axis and what to add, so that dot((rest,1),it) is the place on the chart. */
export function chartUniform(frame:ChartFrame):{u:[number,number,number,number];v:[number,number,number,number]}{
  const add=(axis:readonly number[],at:number)=>at-(frame.origin[0]*axis[0]+frame.origin[1]*axis[1]+frame.origin[2]*axis[2]);
  return {u:[frame.u[0],frame.u[1],frame.u[2],add(frame.u,frame.chartOrigin[0])],v:[frame.v[0],frame.v[1],frame.v[2],add(frame.v,frame.chartOrigin[1])]};
}
/** A soft edge's width as the program takes it. */
export const edgeMm=(mm:number)=>Math.min(FIELD_MAX_MM,Math.max(LEAST_EDGE_MM,mm));

/** A colour written "#rrggbb" as the tissue's program counts colour: linear red, green and blue (the sRGB curve undone). */
export function linearColor(hex:string):[number,number,number]{
  const m=/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);if(!m)throw Error('A colour is written #rrggbb: '+hex);
  // The sRGB curve, IEC 61966-2-1: its own numbers.
  const linear=(c:number)=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
  return [linear(parseInt(m[1],16)/BYTE),linear(parseInt(m[2],16)/BYTE),linear(parseInt(m[3],16)/BYTE)];
}

type Material={onBeforeCompile:(shader:{uniforms:Record<string,unknown>;vertexShader:string;fragmentShader:string},renderer:never)=>void;customProgramCacheKey:()=>string};
// The exposed lean wall on the right flank turns past the study key. In the
// visitor's site and application, return some incident light on the tissue side of the
// terminator. The window is in atlas rest mm, not the camera or the chart.
// The native muscle and collagen bound the return even under the scar stain.
const flankLight=`
      #ifdef K1_FRONT_STUDY
        // A broad frontal return in the material, not a global exposure lift.
        if(illustrativeOn>1.5){
          vec4 source=waveCell(ivec2(${Math.floor((channelSource.first+channelSource.last)/2)},${channelSource.row}));
          float age=waveClock.x-waveTicks(source)*waveClock.y;
          float power=source.a==${channelSource.kind}.?smoothstep(0.,18.,age)*(1.-smoothstep(78.,${channelSource.fadeEndMs}.,age)):0.;
          reflectedLight.indirectDiffuse+=power*material.diffuseColor*vec3(.66,.59,.36)*(1.-.72*hR.z)*(1.-.82*hR.w);
        }
      #endif
      #if NUM_DIR_LIGHTS > 0
        vec3 flankOffset=(hRest-vec3(28.,-27.,38.))/vec3(22.,44.,23.);
        float flankReturn=1.-smoothstep(.38,1.,length(flankOffset));
        float flankCore=max(max(hC.r,hC.g),max(vessel.r,vessel.g));
        flankReturn*=(1.-smoothstep(.012,.13,fat))*(1.-smoothstep(.025,.20,flankCore));
        flankReturn*=1.-smoothstep(.015,.10,max(hR.w,max(hR.x,hR.y)));
        float flankKey=dot(nonPerturbedNormal,directionalLights[0].direction);
        float flankWrap=max(0.,(flankKey+.74)/1.74)-max(0.,flankKey);
        vec3 flankPigment=min(material.diffuseColor,mix(native*mix(.74,1.24,mid),vec3(.52,.285,.207),collagen));
        reflectedLight.directDiffuse+=directionalLights[0].color*RECIPROCAL_PI*max(flankPigment,vec3(0.))*(.74*flankWrap*flankReturn);
      #endif
`;
/** Put the term in a tissue material's program, the patch's fade and each layer's edge by the curves named (config look.layers).
 * Call it before the material is first drawn. The material's own making of its program runs first, untouched; if the lines the
 * term hangs on are not there, or a curve's name is not known, the program is left as the heart made it and `carried()` says so. */
export function carryTerm(material:Material,uniforms:TermUniforms,curves:TermCurves,visitorFlank?:()=>boolean):{carried():boolean|null}{
  const made=material.onBeforeCompile,key=material.customProgramCacheKey;let carried:boolean|null=null;
  const illustrativeOn={value:0};
  if(illustrativeBandEnabled&&visitorFlank)lightPorts.set(material,{on:illustrativeOn,clock:uniforms.waveClock,arrival:uniforms.waveArrival});
  material.onBeforeCompile=function(shader,renderer){
    made.call(this,shader,renderer);
    const both=withTerm(shader.vertexShader,shader.fragmentShader,curves);carried=both!==null;if(!both)return;
    Object.assign(shader.uniforms,uniforms);shader.vertexShader=both.vertexShader;
    shader.fragmentShader=visitorFlank?.()?both.fragmentShader.replace('#include <aomap_fragment>',flankLight+'#include <aomap_fragment>'):both.fragmentShader;
    if(visitorFlank?.()&&illustrativeBandEnabled){
      shader.uniforms.illustrativeOn=illustrativeOn;
      shader.fragmentShader='#define K1_FRONT_STUDY\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
        `if(illustrativeOn>1.5)outgoingLight.b=mix(outgoingLight.b,-.081*outgoingLight.r,keyChroma);
        #include <opaque_fragment>`);
    }
  };
  material.customProgramCacheKey=function(){return key.call(this)+TERM_KEY+[curves.patch,curves.scar,curves.channels].map(String).join('/')+(visitorFlank?.()?'/visitor-flank-v1':'');};
  return {carried:()=>carried};
}

/** The same term in TypeScript: what the program adds at a place on the chart, `insideMm` inside the patch.
 * `scar` is how far the muscle's colour goes to the scar's pale (0 to 1 before the scar's strength); `channels` how lit each
 * channel is (0 to 1 before its level). The fat is the tissue's own and is not counted here. */
export function termAt(map:TissueMap,place:readonly [number,number],insideMm:number,edges:{scarMm:number;scarCurve:unknown;channelMm:number;channelCurve:unknown;patchFadeMm:number;patchFadeCurve:unknown}){
  const none={scar:0,channels:[0,0,0] as [number,number,number]};
  const by=named({patch:edges.patchFadeCurve,scar:edges.scarCurve,channels:edges.channelCurve});
  if(by===null||!(insideMm>0))return none;
  const [u,v]=cellOf(place);if(u<0||v<0||u>=map.width||v>=map.height)return none;
  // Read between cells as the texture is: four cells, each as far as the place is from it, held at the chart's edge.
  const x0=Math.floor(place[0]),y0=Math.floor(place[1]),fx=place[0]-x0,fy=place[1]-y0;
  const byte=(f:number,x:number,y:number)=>map.data[(Math.min(map.height-1,Math.max(0,y))*map.width+Math.min(map.width-1,Math.max(0,x)))*FIELDS+f];
  const depth=(f:number)=>((byte(f,x0,y0)*(1-fx)+byte(f,x0+1,y0)*fx)*(1-fy)+(byte(f,x0,y0+1)*(1-fx)+byte(f,x0+1,y0+1)*fx)*fy)/BYTE*(FIELD_MAX_MM-FIELD_MIN_MM)+FIELD_MIN_MM;
  // A layer's rise from its own edge is the patch's arithmetic over the edge's width, by the layer's own curve.
  const patch=patchFade(insideMm,edges.patchFadeMm,by.patch),at=(f:number,edge:number,curve:PatchCurve)=>map.member(f,u,v)?patchFade(depth(f),edgeMm(edge),curve)*patch:0;
  const lit=(f:number)=>at(f,edges.channelMm,by.channels);
  return {scar:at(0,edges.scarMm,by.scar),channels:[lit(1),lit(2),lit(3)] as [number,number,number]};
}
