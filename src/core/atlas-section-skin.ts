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
