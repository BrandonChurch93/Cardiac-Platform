import type * as Three from 'three';
import {beatGLSL,type BeatConfig} from './beat';
type T3=typeof Three;

/** Seeded, seamless scalar volume. It is sampled in rest space: no UV seams, camera
 * dependence, screen-space swimming, photographic pixels, or generated imagery. */
export function noiseVolume(T:T3,seed:number){
  const n=48,a=new Uint8Array(n**3);let s=(seed|0)||1;
  for(let i=0;i<a.length;i++){s^=s<<13;s^=s>>>17;s^=s<<5;a[i]=s>>>24;}
  const t=new T.Data3DTexture(a,n,n,n);t.format=T.RedFormat;t.type=T.UnsignedByteType;
  t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t;
}
const bodyColor={
  muscle:[.193,.025,.040],atrium:[.141,.021,.045],vein:[.083,.028,.054],
  artery:[.176,.028,.036],outflow:[.33,.092,.075],cavity:[.13,.027,.039]
} as const;
export function tissue(T:T3,layer:string,volume:Three.Data3DTexture,signal:Three.Vector2,c:BeatConfig,heavy:boolean){
  const m=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.48,metalness:0,
    clearcoat:.56,clearcoatRoughness:.22,ior:1.38,specularIntensity:.73});
  m.name='Epicardial study / '+layer;
  m.onBeforeCompile=s=>{
    s.uniforms.heartSignal={value:signal};
    s.uniforms.heartMechanics={value:new T.Vector4(c.tipTurnDeg*Math.PI/180,c.baseTurnDeg*Math.PI/180,c.longAxisShortening,c.ringToTipMm.septum)};
    s.uniforms.heartSideMm={value:c.ringToTipMm.sideWall};
    s.uniforms.heartNoise={value:volume};s.uniforms.heartBase={value:new T.Vector3(...(bodyColor[layer as keyof typeof bodyColor]??bodyColor.muscle))};
    s.vertexShader=beatGLSL+'\nattribute float fatWeight;attribute vec4 tissueRegion;varying vec4 hR;varying float hFat;varying vec3 hRest;\n'+s.vertexShader;
    s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    hFat=fatWeight;hRest=position;hR=tissueRegion;
    vec3 P0=heartDeform(position);
    vec3 hx=heartDeform(position+vec3(.05,0,0))-P0,hy=heartDeform(position+vec3(0,.05,0))-P0,hz=heartDeform(position+vec3(0,0,.05))-P0;
    objectNormal=normalize(objectNormal.x*cross(hy,hz)+objectNormal.y*cross(hz,hx)+objectNormal.z*cross(hx,hy));`);
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=P0;');
    s.fragmentShader=`precision highp sampler3D;uniform sampler3D heartNoise;uniform vec3 heartBase;varying vec4 hR;varying float hFat;varying vec3 hRest;
    float grain(vec3 p){vec3 i=floor(p),f=fract(p);return texture(heartNoise,(i+f*f*(3.-2.*f)+.5)/48.).r;}
    vec3 microNormal(vec3 pos,vec3 n,float h){
      vec3 tx=dFdx(pos),ty=dFdy(pos),a=cross(ty,n),b=cross(n,tx);
      float det=dot(tx,a);return normalize(abs(det)*n-sign(det)*(dFdx(h)*a+dFdy(h)*b));
    }
    `+s.fragmentShader;
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 p=hRest;float broad=grain(p*.083), mid=grain(p*.215+vec3(3.7,0.,0.)), fleck=grain(p*.65);
      vec3 q=p+vec3(5.2*broad+1.1*mid+2.*sin(p.y*.057+p.z*.021),2.7*mid+.9*sin(p.x*.095),3.7*broad);
      float k=.44+.36*tanh(p.y*.045)+.23*sin(p.z*.041)-hR.y*.94,cc=cos(k),ss=sin(k);
      vec3 oriented=vec3(cc*q.x+ss*q.y,-ss*q.x+cc*q.y,q.z);
      float ridge=grain(oriented*vec3(.09,.87,.36));
      float fibre=grain(oriented*vec3(.13,1.72,.69))+.31*grain(oriented*vec3(.34,2.43,.84));
      float fine=grain(q*1.68+vec3(mid)),wet=smoothstep(.21,.83,.50*mid+.33*fleck+.17*fine);
      float fat=smoothstep(.075,.96,hFat+(.29*mid+.20*fleck-.245));
      vec3 native=mix(heartBase,vec3(.118,.014,.032),hR.x);
      native=mix(native,vec3(.306,.081,.064),hR.y);
      vec3 muscle=native*mix(.48,1.35,broad)*mix(.71,1.25,mid);
      muscle+=vec3(.070,.016,.024)*(fibre-.65)+vec3(.030,-.004,-.006)*(fleck-.5);
      float fascicle=smoothstep(.50,.90,ridge)*smoothstep(.19,.62,mid);
      muscle=mix(muscle,vec3(.277,.080,.094),.32*fascicle);
      float membrane=pow(clamp((fibre-.53)*1.5,0.,1.),2.)*(.25+.75*mid);
      muscle=mix(muscle,vec3(.325,.145,.153),membrane*.21);
      vec3 lipid=mix(vec3(.283,.120,.052),vec3(.607,.331,.143),.51*mid+.49*fleck);
      diffuseColor.rgb=mix(muscle,lipid,fat)*(1.-.63*hR.z);
      float relief=(.094*fibre+.033*fine+.145*mid+.15*ridge)*(1.-.57*fat)+fat*(.27*fleck+.14*mid);
      `);
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=.36+.23*(1.-wet)+.08*fat;`);
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      normal=microNormal(-vViewPosition,normal,relief);`);
    s.fragmentShader=s.fragmentShader.replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
      clearcoatNormal=microNormal(-vViewPosition,clearcoatNormal,relief*.71+.035*fleck);`);
    s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
      material.clearcoat=(.19+.57*wet)*(1.-.48*hR.z);material.clearcoatRoughness=.115+.23*(1.-wet);
      material.specularColor*=(.73+.33*wet)*(1.-.48*hR.z);`);
    s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.8);
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.25,.095,.044)*edge*(.44+fat);`);
  };
  m.customProgramCacheKey=()=> 'registered-tissue-v1-'+(heavy?'study':'live');return m;
}
