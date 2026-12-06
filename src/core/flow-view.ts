import type {Material,Mesh,Object3D,PerspectiveCamera,WebGLRenderer} from 'three';
import config from '../../config/showcase.json';
import {reducedMotion} from './reduced-motion';

const offered=new Set(config.cases.list.filter(c=>c.screens.includes('FI-7')).map(c=>c.slug));
export type FlowRoute={caseId?:string;screen?:string;heartState?:string;section?:string};
export function flowCase(a:FlowRoute):string|undefined {
  return !a.section&&a.screen==='FI-7'&&a.heartState==='flow'&&a.caseId&&offered.has(a.caseId)?a.caseId:undefined;
}

// A single illustrative wipe across the existing registered crests. The
// quiet accent after entry follows the very same signal that deforms the mesh.
const anchor='#include <alphamap_fragment>';
const pigment=`
  float crest=smoothstep(.075,.69,hC.r)*(1.-smoothstep(.035,.27,max(hC.g,vessel.g)));
  // The draped crown can cover both faces of the basal auricular fold.
  // Only there does the independently baked artery chart arbitrate its edge.
  float rootFold=(1.-smoothstep(-10.,0.,hRest.x))*smoothstep(2.,10.,hRest.y)
    *smoothstep(.15,.70,max(hR.x,hR.z));
  crest*=1.-rootFold*(1.-smoothstep(.025,.18,vessel.r));
  float shown=smoothstep(-5.,5.,hRest.y-mix(34.,-68.,flowReveal));
  float accent=.85+.10*flowLive*clamp(heartSignal.x,0.,1.);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.49,.72,.81)*(.88+.12*mid),crest*shown*accent);
`;
type Fixture={beforeSample(r:WebGLRenderer,c:PerspectiveCamera,f:string):void;dispose():void};
export function withFlowView<F extends Fixture>(organ:Object3D,fixture:F,route:()=>FlowRoute,held:()=>boolean):F {
  const reveal={value:0},live={value:0},materials=new Set<Material>();
  organ.traverse(o=>{const m=o as Mesh;if(m.isMesh&&m.userData.layer==='muscle')
    for(const material of Array.isArray(m.material)?m.material:[m.material])materials.add(material);});
  let on=false,entry:string|undefined,previous:number|undefined,elapsed=0;
  const restore=[...materials].map(material=>{
    const make=material.onBeforeCompile,key=material.customProgramCacheKey;
    material.onBeforeCompile=function(s,r){
      make.call(this,s,r);if(!on)return;
      s.uniforms.flowReveal=reveal;s.uniforms.flowLive=live;
      s.fragmentShader='uniform float flowReveal,flowLive; uniform vec2 heartSignal;\n'+s.fragmentShader.replace(anchor,pigment+anchor);
    };
    material.customProgramCacheKey=function(){return key.call(this)+(on?'/fi7-crest-v2':'');};
    return ()=>{material.onBeforeCompile=make;material.customProgramCacheKey=key;};
  });
  const prior=fixture.beforeSample,dispose=fixture.dispose;
  return {...fixture,beforeSample(r,c,f){
    const next=flowCase(route());if(next!==entry){entry=next;previous=undefined;elapsed=0;}
    const draw=!!next&&f==='visitor';
    if(draw!==on){on=draw;for(const m of materials)m.needsUpdate=true;}
    if(draw){
      const now=performance.now();
      const still=held()||reducedMotion();
      // Compilation, a background tab or a slow renderer must not eat the wipe.
      // Normal frames keep wall-clock timing; after a stall show the next part.
      elapsed=still?1150:Math.min(1150,elapsed+Math.min(145,Math.max(0,now-(previous??now))));
      previous=now;reveal.value=elapsed/1150;live.value=still?0:1;
    }
    prior.call(fixture,r,c,f);
  },dispose(){for(const release of restore)release();dispose.call(fixture);}};
}
