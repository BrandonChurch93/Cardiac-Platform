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
const windows=new WeakMap<object,readonly [number,number]>();
/** Possible light, based on the actual packed ticks of this case, not a phase guess.
 * The small bounding interval only culls entirely dark passes; GLSL judges each receiver. */
export function possibleLight({clock,arrival}:Port){
  const tex=arrival.value as {image?:{data?:Uint8Array;width:number;height:number}}|null;
  const im=tex?.image;if(!tex||!im?.data||im.height<=channelSource.row||im.width<=channelSource.last)return false;
  let span=windows.get(tex);
  if(!span){
    let first=Infinity,last=-Infinity;
    for(let i=channelSource.first;i<=channelSource.last;i++){
      const k=(i+im.width*channelSource.row)*4,a=im.data;if(a[k+3]!==channelSource.kind)continue;
      const t=a[k]+256*a[k+1]+65536*a[k+2];first=Math.min(first,t);last=Math.max(last,t);
    }
    span=[first,last];windows.set(tex,span);
  }
  const [ms,tick]=clock.value;
  return tick>0&&ms>span[0]*tick&&ms<span[1]*tick+channelSource.fadeEndMs;
}
export const maskMarker='// Wave-only mask boundary.';
/** Separate light-only pass. Reuse the native deformation, texture holders, clock and shading
 * calculation on the real organ meshes. Non-emitting atlas layers still occlude the light. */
export class IllustrativeMask{
  private scene=new T.Scene();
  private proxies=new Map<T.Mesh,{mesh:T.Mesh;source:T.Material;material:T.Material}>();
  private sources:T.Mesh[]=[];
  private lastPorts=new Set<Port>();
  private blocked=false;
  private target:T.WebGLRenderTarget|null=null;
  disableHalo(){this.blocked=true;}
  prepare(scene:T.Scene,eligible:boolean){
    let active=false;this.sources.length=0;
    for(const port of this.lastPorts)port.on.value=0;
    this.lastPorts.clear();
    if(!eligible)return false;
    scene.traverseVisible(obj=>{
      const m=obj as T.Mesh;if(!m.isMesh||Array.isArray(m.material)||!m.userData.layer)return;
      const port=lightPorts.get(m.material);
      if(port){
        this.lastPorts.add(port);const light=possibleLight(port);
        // 0: ordinary path, 1: illustrative route but no source emits, 2: evaluate its optical band.
        port.on.value=light?2:Number(port.clock.value[1]>0);active||=light;
      }
      this.sources.push(m);
    });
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
