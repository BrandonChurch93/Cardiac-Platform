import type * as Three from 'three';
import {beatGLSL} from '../world/heart/beat';

// One binding per independent atlas view. The optional rest switch belongs
// to the caller. No scene, route, render callback or clock is installed.
export function createSectionSkin(T:typeof Three,atRest:()=>boolean=()=>false){
  let beat:Record<string,{value:unknown}>|undefined;
  const idleSignal=new T.Vector2(),idleMechanics=new T.Vector4();
  return {
    // Caller owns the cloned material; source geometry, textures and material
    // are borrowed. Attach the clone to the source geometry in rest space.
    cutSkin(source:Three.Material,normal:readonly [number,number,number],backWall=false){
      const material=source.clone(),plane={value:new T.Vector4(...normal,0)};
      if(backWall)material.side=T.DoubleSide;
      material.onBeforeCompile=(shader,renderer)=>{
        // Three does not clone custom callbacks. Run the actual live chain
        // first (including today's tissue fields), then add only a plane.
        source.onBeforeCompile.call(source,shader,renderer);
        if(shader.uniforms.heartSignal){
          const liveSignal=shader.uniforms.heartSignal;
          shader.uniforms.heartSignal={get value(){return atRest()?idleSignal:liveSignal.value}};
          beat=shader.uniforms;
        }
        shader.uniforms.chapterCutPlane=plane;
        shader.vertexShader='varying vec3 chapterCutRest;\n'+shader.vertexShader.replace('#include <project_vertex>',
          'chapterCutRest=position;\n#include <project_vertex>');
        shader.fragmentShader='varying vec3 chapterCutRest;uniform vec4 chapterCutPlane;\n'+shader.fragmentShader
          .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(dot(chapterCutRest,chapterCutPlane.xyz)>chapterCutPlane.w)discard;');
      };
      material.customProgramCacheKey=()=>source.customProgramCacheKey()+'/chapter-cut-rest-v1';

      return {material,setDepth(depth:number){plane.value.w=depth;}};
    },
    // Enrich a caller-owned material. Without an explicit donor it follows
    // the most recently compiled clipped skin, including later recompiles.
    followTissueBeat(material:Three.Material,donor?:Three.Material){
      const make=material.onBeforeCompile,key=material.customProgramCacheKey();
      material.onBeforeCompile=function(shader,renderer){
        // Ask the artery's real material recipe for its beat on an isolated
        // compile descriptor. Its geometry, material, cache key and uniforms
        // on the native program are never written. This also follows a beat
        // changed by the visitor; no independent clock is needed.
        let live=beat;
        if(donor){const scratch={...shader,uniforms:{}} as typeof shader;
          donor.onBeforeCompile.call(donor,scratch,renderer);live=scratch.uniforms;}
        make.call(this,shader,renderer);
        // The canonical deformation field, driven by the live tissue's own
        // uniform objects. No second clock or reconstructed pose parameters.
        shader.uniforms.heartSignal={get value(){return (donor?live:beat)?.heartSignal?.value??idleSignal}};
        shader.uniforms.heartMechanics={get value(){return (donor?live:beat)?.heartMechanics?.value??idleMechanics}};
        shader.uniforms.heartSideMm={get value(){return (donor?live:beat)?.heartSideMm?.value??0}};
        shader.vertexShader=beatGLSL+'\n'+shader.vertexShader.replace('#include <project_vertex>',
          'transformed=heartDeform(position);\n#include <project_vertex>');
      };
      material.customProgramCacheKey=()=>key+'/chapter-native-beat-v1'+(donor?'/artery':'');
    }
  };
}

// A repeatable cut-muscle finish in millimetres. This is presentation grain,
// never a claim about measured fibre orientation.
export function createCutMuscleFinish(T:typeof Three){
  const n=256,bytes=new Uint8Array(n*n*4),tau=Math.PI*2;
  const hash=(x:number,y:number)=>{let h=Math.imul(x+17,73856093)^Math.imul(y+51,19349663);h=Math.imul(h^(h>>>16),2246822519);return (h>>>0)/4294967296;};
  function field(u:number,v:number,w:number,h:number){
    const x=(u-Math.floor(u))*w,y=(v-Math.floor(v))*h,ix=Math.floor(x),iy=Math.floor(y);
    let a=x-ix,b=y-iy;a=a*a*(3-2*a);b=b*b*(3-2*b);
    const q=(dx:number,dy:number)=>hash((ix+dx)%w,(iy+dy)%h);
    return (q(0,0)*(1-a)+q(1,0)*a)*(1-b)+(q(0,1)*(1-a)+q(1,1)*a)*b;
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/n;
    const wave=.042*Math.sin(tau*u)+.019*Math.sin(tau*(v-u))+.073*field(u,v,3,4);
    const strand=v+u+wave,fine=field(u,strand,13,91),bundle=field(u,strand,6,26),broad=field(u,v,5,4);
    const fleck=Math.max(0,(bundle-.62)*2.65)*Math.max(0,(fine-.3)*1.45);
    const pigment=.38*broad+.41*bundle+.21*fine,k=4*(i+n*j);
    bytes[k]=111+89*pigment+33*fleck;bytes[k+1]=37+49*pigment+42*fleck;
    bytes[k+2]=38+38*pigment+32*fleck;bytes[k+3]=255;
  }
  const map=new T.DataTexture(bytes,n,n);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;
  const material=new T.MeshPhysicalMaterial({map,side:T.DoubleSide,flatShading:true,roughness:.43,specularIntensity:.69,clearcoat:.32,clearcoatRoughness:.29});
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 rimMm;varying vec2 vCutRim;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvCutRim=rimMm;');
    shader.fragmentShader=`varying vec2 vCutRim;
float cutLobeWidth(float width,vec3 direction,float gate){
  vec3 nx=dFdx(direction),ny=dFdy(direction);
  float variance=gate*min(.16,.35*(dot(nx,nx)+dot(ny,ny)));
  return variance>0.?sqrt(min(1.,width*width+variance)):width;
}
`+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
float grain=diffuseColor.r;
// Keep the pigment and the cut rim at their native resolution. Only
// the fine slope that steers a reflection needs a wider sample at distance.
vec2 texel=vMapUv*vec2(textureSize(map,0));
float footprint=max(length(dFdx(texel)),length(dFdy(texel)));
float distant=smoothstep(.35,1.50,footprint);
float coarseGrain=texture2D(map,vMapUv,.85).r;
float r=min(vCutRim.x,vCutRim.y),w=clamp(fwidth(r),.03,.6);
float edge=1.-smoothstep(.10,.43+w,r),band=1.-smoothstep(.50,1.9+w,r);
float rimRelief=.24*smoothstep(0.,1.4,r);
diffuseColor.rgb*=mix(vec3(1.),vec3(.67,.59,.63),band);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.16,.115),.53*edge);`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(.64-.67*grain-.08*edge,.27,.54);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),rx=cross(sy,normal),ry=cross(normal,sx);
float det=dot(sx,rx);
vec2 grainSlope=mix(vec2(dFdx(grain),dFdy(grain)),vec2(dFdx(coarseGrain),dFdy(coarseGrain)),.36*distant);
vec2 reliefSlope=1.65*grainSlope+vec2(dFdx(rimRelief),dFdy(rimRelief));
vec3 grad=sign(det)*(reliefSlope.x*rx+reliefSlope.y*ry)/max(abs(det),.00001);
normal=normalize(normal-.88*grad);`)
      .replace('#include <clearcoat_normal_fragment_begin>','#include <clearcoat_normal_fragment_begin>\nclearcoatNormal=normalize(mix(clearcoatNormal,normal,.76));')
      .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
float wet=smoothstep(.22,.48,grain);material.clearcoat=mix(.14,.72,wet);
material.roughness=cutLobeWidth(material.roughness,normal,distant);
material.clearcoatRoughness=cutLobeWidth(mix(.38,.16+.025*distant,wet),clearcoatNormal,distant);`)
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*.19;');
  };
  return {map,material};
}
