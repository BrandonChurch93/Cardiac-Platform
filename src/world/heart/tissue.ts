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
export function tissue(T:T3,layer:string,volume:Three.Data3DTexture,fields:{membrane:Three.Texture;vascular:Three.Texture},signal:Three.Vector2,c:BeatConfig,heavy:boolean){
  const m=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.48,metalness:0,
    clearcoat:.56,clearcoatRoughness:.22,ior:1.38,specularIntensity:.73});
  m.name='Epicardial study / '+layer;
  m.onBeforeCompile=s=>{
    s.uniforms.heartSignal={value:signal};
    s.uniforms.heartMechanics={value:new T.Vector4(c.tipTurnDeg*Math.PI/180,c.baseTurnDeg*Math.PI/180,c.longAxisShortening,c.ringToTipMm.septum)};
    s.uniforms.heartSideMm={value:c.ringToTipMm.sideWall};
    s.uniforms.heartNoise={value:volume};s.uniforms.heartBase={value:new T.Vector3(...(bodyColor[layer as keyof typeof bodyColor]??bodyColor.muscle))};
    s.uniforms.heartLamina={value:fields.membrane};s.uniforms.heartTree={value:fields.vascular};
    s.vertexShader=beatGLSL+'\nattribute float fatWeight;attribute vec4 tissueRegion;varying vec4 hR;varying float hFat;varying vec3 hRest;varying vec3 hRestN;\n'+s.vertexShader;
    s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    hFat=fatWeight;hRest=position;hR=tissueRegion;hRestN=normal;
    vec3 P0=heartDeform(position);
    vec3 hx=heartDeform(position+vec3(.05,0,0))-P0,hy=heartDeform(position+vec3(0,.05,0))-P0,hz=heartDeform(position+vec3(0,0,.05))-P0;
    objectNormal=normalize(objectNormal.x*cross(hy,hz)+objectNormal.y*cross(hz,hx)+objectNormal.z*cross(hx,hy));`);
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=P0;');
    s.fragmentShader=`precision highp sampler3D;uniform sampler3D heartNoise;uniform sampler2D heartLamina;uniform sampler2D heartTree;
    uniform vec3 heartBase;varying vec4 hR;varying float hFat;varying vec3 hRest;varying vec3 hRestN;
    float grain(vec3 p){vec3 i=floor(p),f=fract(p);return texture(heartNoise,(i+f*f*(3.-2.*f)+.5)/48.).r;}
    vec3 sheet(vec3 q,vec3 w){return texture2D(heartLamina,q.yz+vec2(.17,.57)).rgb*w.x+
      texture2D(heartLamina,q.xz+vec2(.69,.24)).rgb*w.y+texture2D(heartLamina,q.xy).rgb*w.z;}
    vec3 microNormal(vec3 pos,vec3 n,float h){
      vec3 tx=dFdx(pos),ty=dFdy(pos),a=cross(ty,n),b=cross(n,tx);
      float det=dot(tx,a);return normalize(abs(det)*n-sign(det)*(dFdx(h)*a+dFdy(h)*b));
    }
    `+s.fragmentShader;
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 p=hRest;float broad=grain(p*.087);float mid=grain(p*.237+vec3(1.7,3.8,0.));float fleck=grain(p*.91);
      vec3 q=p+vec3(3.1*grain(p*.078+vec3(9.,0.,0.)),2.7*grain(p*.102+vec3(0.,6.,0.)),3.3*broad);
      vec3 w=pow(abs(normalize(hRestN)),vec3(3.5));w/=max(.001,w.x+w.y+w.z);
      float curl=.37*sin(q.y*.048+q.z*.032)+.23*sin(q.x*.096-q.y*.044)-hR.y*.72;
      vec3 fcoord=vec3(q.x*cos(curl)+q.y*sin(curl),-q.x*sin(curl)+q.y*cos(curl),q.z);
      vec3 fabric=sheet(fcoord/24.1,w);
      vec3 micro=sheet((vec3(.76*q.x-.65*q.y,.65*q.x+.76*q.y,q.z)+vec3(13.,6.,8.))/9.65,w);
      vec3 fascia=sheet((fcoord+vec3(12.1,4.7,6.8)+2.*vec3(mid,broad,fleck))/60.8,w);
      float fine=grain(q*8.92),strands=.68*fabric.r+.32*micro.r;
      vec3 wall=normalize(p-vec3(0.,-13.,0.));vec2 chart=vec2(atan(wall.z,wall.x)/6.28318531+.5,asin(clamp(wall.y,-1.,1.))/3.14159265+.5);
      vec4 vessel=texture2D(heartTree,chart)*(1.-smoothstep(.12,.72,hR.y));
      float sept=(.66*fabric.b+.34*micro.b)*smoothstep(.22,.78,hFat);
      float fat=smoothstep(.045,.99,hFat+.14*(mid-.5)+.07*(fleck-.5)-.16*sept);
      vec3 native=mix(vec3(.106,.021,.028),vec3(.252,.043,.039),smoothstep(.15,.83,broad));
      native=mix(native,vec3(.136,.023,.039),hR.x*.64);
      native=mix(native,mix(vec3(.206,.055,.051),vec3(.350,.109,.072),broad),hR.y*.89);
      vec3 muscle=native*mix(.74,1.24,mid);
      muscle+=vec3(.021,.010,.009)*(fleck-.50);
      vec3 lipid=mix(vec3(.257,.109,.048),vec3(.515,.283,.125),.54*mid+.46*fleck);
      vec3 flesh=mix(muscle,lipid,fat);
      flesh=mix(flesh,vec3(.210,.077,.061),.14*vessel.b);
      flesh=mix(flesh,vec3(.175,.025,.030),vessel.r*.83);
      flesh=mix(flesh,vec3(.086,.042,.058),vessel.g*.86);
      // One translucent connective film crosses adipose, arteries and muscle.
      // Short overlapping strands scatter a warm neutral tint without a painted net.
      float collagen=(.27*fabric.r+.32*fabric.g+.16*micro.r+.12*micro.g+.29*fascia.g+.19*fascia.r)*(.53+.47*mid);
      flesh=mix(flesh,vec3(.422,.207,.178),collagen*(.84+.16*fat));
      flesh=mix(flesh,vec3(.337,.162,.083),sept*.15);
      flesh=mix(flesh,vec3(.068,.015,.022),hR.w*.73);
      diffuseColor.rgb=flesh*(1.-.61*hR.z)*(1.-.24*hR.w);
      float wet=smoothstep(.15,.87,.34*mid+.25*fleck+.24*fabric.g+.17*micro.r);
      float relief=.060*fabric.r+.054*fabric.g+.038*fascia.r+.078*fascia.g+.013*micro.r+.012*micro.g+.008*fine
        +.038*fleck+.035*mid-.060*sept+.24*vessel.a;
      `);
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=.34+.22*(1.-wet)+.035*fat;`);
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      normal=microNormal(-vViewPosition,normal,relief);`);
    s.fragmentShader=s.fragmentShader.replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
      clearcoatNormal=microNormal(-vViewPosition,clearcoatNormal,relief*.45+.011*fleck+.006*fine);`);
    s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
      material.clearcoat=(.36+.56*wet)*(1.-.48*hR.z);material.clearcoatRoughness=.085+.15*(1.-wet);
      material.specularColor*=(.73+.33*wet)*(1.-.48*hR.z);`);
    s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.8);
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.25,.095,.044)*edge*(.44+fat);`);
  };
  m.customProgramCacheKey=()=> 'registered-tissue-v1-'+(heavy?'study':'live');return m;
}
