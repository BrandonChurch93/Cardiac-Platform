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
  muscle:[.235,.048,.045],atrium:[.215,.043,.058],vein:[.118,.055,.077],
  artery:[.232,.057,.044],outflow:[.388,.122,.091],cavity:[.13,.027,.039]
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
    s.vertexShader=beatGLSL+'\nattribute float fatWeight;varying float hFat;varying vec3 hRest;\n'+s.vertexShader;
    s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    hFat=fatWeight;hRest=position;
    vec3 P0=heartDeform(position);
    vec3 hx=heartDeform(position+vec3(.05,0,0))-P0,hy=heartDeform(position+vec3(0,.05,0))-P0,hz=heartDeform(position+vec3(0,0,.05))-P0;
    objectNormal=normalize(objectNormal.x*cross(hy,hz)+objectNormal.y*cross(hz,hx)+objectNormal.z*cross(hx,hy));`);
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=P0;');
    s.fragmentShader=`precision highp sampler3D;uniform sampler3D heartNoise;uniform vec3 heartBase;varying float hFat;varying vec3 hRest;
    float grain(vec3 p){return texture(heartNoise,p/48.).r;}
    vec3 microNormal(vec3 pos,vec3 n,float h){
      vec3 tx=dFdx(pos),ty=dFdy(pos),a=cross(ty,n),b=cross(n,tx);
      float det=dot(tx,a);return normalize(abs(det)*n-sign(det)*(dFdx(h)*a+dFdy(h)*b));
    }
    `+s.fragmentShader;
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 p=hRest;float broad=grain(p*.083), mid=grain(p*.215+vec3(3.7,0.,0.)), fleck=grain(p*.65);
      vec3 q=p+vec3(4.4*broad+1.35*mid,2.4*mid,2.7*broad);
      float k=.39+.34*tanh(p.y*.025),cc=cos(k),ss=sin(k);
      vec3 oriented=vec3(cc*q.x+ss*q.y,-ss*q.x+cc*q.y,q.z);
      float fibre=grain(oriented*vec3(.125,1.43,.68))+ .37*grain(oriented*vec3(.41,2.57,1.22));
      float fine=grain(q*1.83+vec3(mid)),wet=smoothstep(.22,.80,.55*mid+.32*fleck+.13*fine);
      float fat=smoothstep(.12,.89,hFat+(.22*mid+.18*fleck-.20));
      vec3 muscle=heartBase*mix(.68,1.29,broad)*mix(.83,1.17,mid);
      muscle+=vec3(.050,.012,.020)*(fibre-.63)+vec3(.036,-.006,-.008)*(fleck-.5);
      muscle=mix(muscle,vec3(.180,.062,.087),.31*smoothstep(.48,.82,broad));
      vec3 lipid=mix(vec3(.34,.165,.080),vec3(.65,.410,.201),.56*mid+.44*fleck);
      diffuseColor.rgb=mix(muscle,lipid,fat);
      float relief=(.115*fibre+.042*fine+.095*mid)*(1.-.57*fat)+fat*(.17*fleck+.12*mid);
      `);
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=.36+.23*(1.-wet)+.08*fat;`);
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      normal=microNormal(-vViewPosition,normal,relief);`);
    s.fragmentShader=s.fragmentShader.replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
      clearcoatNormal=microNormal(-vViewPosition,clearcoatNormal,relief*.71+.035*fleck);`);
    s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
      material.clearcoat=.32+.49*wet;material.clearcoatRoughness=.145+.21*(1.-wet);
      material.specularColor*=.77+.34*wet;`);
    s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.8);
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.25,.095,.044)*edge*(.44+fat);`);
  };
  m.customProgramCacheKey=()=> 'registered-tissue-v1-'+(heavy?'study':'live');return m;
}
