import * as T from 'three';

/** Look builds opt in once at build time. The ordinary build stays on actual arrivals. */
export const illustrativeBandEnabled=(import.meta as ImportMeta & {env?:Record<string,string>}).env?.VITE_FI4_ILLUSTRATIVE_BAND==='1';
export function illustrativeView(enabled:boolean,screen?:string,section?:string){
  return enabled&&screen==='FI-4'&&!section;
}
/** Shared between the native tissue term and its independent, low-resolution Wave light mask. */
export const channelSource={row:30,first:38,last:55,kind:2,fadeEndMs:185} as const;
type Port={on:{value:number};clock:{value:[number,number]};arrival:{value:unknown}};
export const lightPorts=new WeakMap<object,Port>();
type Window={version:number;span:readonly [number,number]|null};
const windows=new WeakMap<object,Window>();
/** Possible light, based on the actual packed ticks of this case, not a phase guess.
 * The small bounding interval only culls entirely dark passes; GLSL judges each receiver. */
function sourceWindow({arrival}:Port){
  const tex=arrival.value as {version?:number;image?:{data?:Uint8Array;width:number;height:number}}|null;
  const im=tex?.image;if(!tex||!im?.data||im.height<=channelSource.row||im.width<=channelSource.last)return null;
  const version=tex.version??0;let entry=windows.get(tex);
  if(!entry||entry.version!==version){
    let first=Infinity,last=-Infinity;
    for(let i=channelSource.first;i<=channelSource.last;i++){
      const k=(i+im.width*channelSource.row)*4,a=im.data;if(a[k+3]!==channelSource.kind)continue;
      const t=a[k]+256*a[k+1]+65536*a[k+2];first=Math.min(first,t);last=Math.max(last,t);
    }
    entry={version,span:first<=last?[first,last]:null};windows.set(tex,entry);
  }
  return entry.span;
}
function lightState(port:Port){
  const [ms,tick]=port.clock.value,span=tick>0?sourceWindow(port):null;
  if(!span)return 0; // No usable illustrative source: keep the actual-arrival material.
  return ms>span[0]*tick&&ms<span[1]*tick+channelSource.fadeEndMs?2:1;
}
export function possibleLight(port:Port){return lightState(port)===2;}
export const maskMarker='// Wave-only mask boundary.';
/** Separate light-only pass. Reuse the native deformation, texture holders, clock and shading
 * calculation on the real organ meshes. Non-emitting atlas layers still occlude the light. */
export class IllustrativeMask{
  private scene=new T.Scene();
  private proxies=new Map<T.Mesh,{mesh:T.Mesh;source:T.Material;material:T.Material}>();
  private sources=new Set<T.Mesh>();
  private lastPorts=new Set<Port>();
  private blocked=false;
  private target:T.WebGLRenderTarget|null=null;
  disableHalo(){this.blocked=true;}
  prepare(scene:T.Scene,eligible:boolean){
    let active=false;this.sources.clear();
    for(const port of this.lastPorts)port.on.value=0;
    this.lastPorts.clear();
    if(eligible)scene.traverseVisible(obj=>{
      const m=obj as T.Mesh;if(!m.isMesh||Array.isArray(m.material)||!m.userData.layer)return;
      const port=lightPorts.get(m.material);
      if(port){
        this.lastPorts.add(port);port.on.value=lightState(port);active||=port.on.value===2;
      }
      this.sources.add(m);
    });
    for(const [src,p] of this.proxies)if(!this.sources.has(src)){
      this.scene.remove(p.mesh);p.material.dispose();this.proxies.delete(src);
    }
    return active;
  }
  draw(renderer:T.WebGLRenderer,camera:T.Camera,w:number,h:number){
    if(this.blocked||renderer.getContext().isContextLost())return null;
    for(const {mesh} of this.proxies.values())mesh.visible=false;
    for(const src of this.sources){
      const mat=src.material as T.Material;
      let p=this.proxies.get(src);
      if(!p||p.source!==mat){
        if(p){this.scene.remove(p.mesh);p.material.dispose();}
        const material=mat.clone(),emitter=lightPorts.has(mat);
        material.transparent=false;material.depthWrite=true;material.toneMapped=false;
        material.onBeforeCompile=(shader,r)=>{
          mat.onBeforeCompile(shader,r);
          if(emitter&&shader.fragmentShader.includes('#define K1_FRONT_STUDY')&&shader.fragmentShader.includes(maskMarker))
            shader.fragmentShader=shader.fragmentShader.replace(maskMarker,'gl_FragColor=vec4(vec3(clamp(waveLight,0.,1.)),1.);return;');
          else shader.fragmentShader='void main(){gl_FragColor=vec4(0.,0.,0.,1.);}';
        };
        material.customProgramCacheKey=()=>mat.customProgramCacheKey()+'/wave-mask/'+Number(emitter);
        const mesh=new T.Mesh(src.geometry,material);mesh.matrixAutoUpdate=false;mesh.frustumCulled=src.frustumCulled;
        this.scene.add(mesh);p={mesh,source:mat,material};this.proxies.set(src,p);
      }
      p.mesh.visible=true;p.mesh.geometry=src.geometry;p.mesh.matrix.copy(src.matrixWorld);
      p.mesh.matrixWorldNeedsUpdate=true;
    }
    if(!this.target||this.target.width!==w||this.target.height!==h){
      if(!this.target)this.target=new T.WebGLRenderTarget(w,h,{depthBuffer:true});
      else this.target.setSize(w,h);
      renderer.setRenderTarget(this.target);
      const gl=renderer.getContext();
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){this.blocked=true;return null;}
    }else renderer.setRenderTarget(this.target);
    renderer.clear();renderer.render(this.scene,camera);
    return this.target.texture;
  }
  dispose(){for(const p of this.proxies.values())p.material.dispose();this.proxies.clear();this.target?.dispose();}
}
