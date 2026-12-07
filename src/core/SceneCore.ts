import * as THREE from 'three';
import cfg from '../../config/showcase.json';
import {samples} from './sampling';
import {visitorEdgeFragment} from './visitor-edge';
import {illustrativeBandEnabled,illustrativeView,IllustrativeMask} from './illustrative-band';
type Fixture={update(t:number):void;resize(aspect:number):void;describe():Record<string,unknown>;dispose():void;setBeat?:(n:number)=>void;
  beforeSample?:(renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera,format:string)=>void};
type Factory=(t:typeof THREE,scene:THREE.Scene,c:typeof cfg,options:{heavy:boolean})=>Fixture;
type Level=keyof typeof cfg.capture.tiers;
// Width/height of the full-density visitor's scene target, not a canvas DPR.
// 1.20x is 1.44x the shading area: the recorder and reduced-density visitor remain 1:1.
const visitorGrid=1.2;
const v=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const copy=`uniform sampler2D frameMap;uniform float weight;varying vec2 vUv;void main(){gl_FragColor=texture2D(frameMap,vUv)*weight;}`;
// The input contains only the light emitted by the illustrative Wave, never the scene colour.
const bloomStudy=`uniform sampler2D src;uniform vec2 stepUV;varying vec2 vUv;
void main(){float v=0.,w=0.;for(int i=-5;i<=5;i++){
  float x=float(i),k=exp(-x*x/7.8);v+=k*texture2D(src,vUv+stepUV*x).r;w+=k;
}gl_FragColor=vec4(vec3(v/w),1.);}`;
const output=`uniform sampler2D frameMap;uniform vec2 texel;varying vec2 vUv;
void main(){vec3 c=texture2D(frameMap,vUv).rgb;
vec3 b=max(vec3(0.),(texture2D(frameMap,vUv+texel*2.).rgb+texture2D(frameMap,vUv-texel*2.).rgb
+texture2D(frameMap,vUv+vec2(texel.x,-texel.y)*2.).rgb+texture2D(frameMap,vUv+vec2(-texel.x,texel.y)*2.).rgb)*.25-1.);
gl_FragColor=vec4(c+.035*b,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
/** The page never owns time for a computed frame. The only capture entry is draw(frame). */
export class SceneCore {
  renderer:THREE.WebGLRenderer;
  scene=new THREE.Scene();
  camera=new THREE.PerspectiveCamera(cfg.camera.fovDeg.max,1,1,1600);
  private stage=new THREE.Scene();
  private screenCam=new THREE.Camera();
  private target:THREE.WebGLRenderTarget;
  private sum:THREE.WebGLRenderTarget;
  private accumulate:THREE.ShaderMaterial;
  private present:THREE.ShaderMaterial;
  private quad:THREE.Mesh;
  private fixture:Fixture;
  private w=1;private h=1;
  /** The camera's proportion where the last `size` was given one; undefined where it was not, and the camera takes the px' own. */
  private proportion:number|undefined;
  private fieldWidthMm:number|null=null;
  private center=new THREE.Vector3();
  private viewElevation=0;
  private visitorSamples:number|null=null;
  /** Coverage alpha. Off unless the fourth constructor argument is true, and the film never passes it. When on, a frame is
   * drawn with no backdrop and the canvas carries alpha: 1 where the scene covers a pixel, 0 where nothing was drawn, so the
   * page behind shows through without any blend mode. May be set false for one draw to get the opaque picture back. */
  coverage:boolean;
  private presentCover:THREE.ShaderMaterial|null=null;
  private studyGlow:{h:THREE.WebGLRenderTarget;v:THREE.WebGLRenderTarget;pass:THREE.ShaderMaterial}|null=null;
  private waveMask:IllustrativeMask|null=null;
  private finerVisitor=false;
  private contourVisitor=false;
  lastFrame=0; lastWithin=0; tier:Level='draft'; visitorTier='balanced';format='custom';diagnostic='none'; azimuth=0;
  constructor(canvas:HTMLCanvasElement,factory:Factory,heavy=false,coverage=false){
    this.coverage=coverage;
    if(coverage&&illustrativeBandEnabled)this.waveMask=new IllustrativeMask();
    this.renderer=new THREE.WebGLRenderer({canvas,alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(1); this.renderer.setClearColor(0x000000,1);
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.AgXToneMapping;
    this.renderer.toneMappingExposure=Math.pow(2,cfg.look.grade.exposureStops);
    this.renderer.autoClear=false;
    this.renderer.info.autoReset=false;
    this.scene.background=new THREE.Color(0x11100f);
    this.camera.position.set(0,0,290*Math.tan(35*Math.PI/360)/Math.tan(this.camera.fov*Math.PI/360));
    try{this.fixture=factory(THREE,this.scene,cfg,{heavy});}
    catch(error){this.renderer.dispose();throw error;}
    const rt={type:THREE.HalfFloatType,format:THREE.RGBAFormat,colorSpace:THREE.LinearSRGBColorSpace,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false};
    this.target=new THREE.WebGLRenderTarget(1,1,rt);this.sum=new THREE.WebGLRenderTarget(1,1,{...rt,depthBuffer:false});
    this.accumulate=new THREE.ShaderMaterial({vertexShader:v,fragmentShader:copy,uniforms:{frameMap:{value:this.target.texture},weight:{value:1}},transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,depthTest:false,depthWrite:false,toneMapped:false});
    this.present=new THREE.ShaderMaterial({vertexShader:v,fragmentShader:output,uniforms:{frameMap:{value:this.sum.texture},texel:{value:new THREE.Vector2(1,1)}},depthTest:false,depthWrite:false,toneMapped:true});
    if(coverage)this.presentCover=new THREE.ShaderMaterial({vertexShader:v,fragmentShader:visitorEdgeFragment,
      uniforms:{...this.present.uniforms,frameMap:{value:this.sum.texture},edgeEnabled:{value:0},contourEnabled:{value:0},sourcePx:{value:new THREE.Vector2()},
        ...(illustrativeBandEnabled?{studyHalo:{value:null},studyHaloOn:{value:0}}:{})},depthTest:false,depthWrite:false,toneMapped:true});
    this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.accumulate);this.quad.frustumCulled=false;this.stage.add(this.quad);
  }
  /** The picture's px, and the camera's proportion. Without `proportion` the camera takes the px' own, w over h, as the film and
   * the capture pages have it. A caller whose picture is stretched to a box the px do not divide evenly (the visitor's page at a
   * step of the fallback) gives the box's proportion, so that the view is the same view whatever the px. `draw` keeps it. */
  size(w:number,h:number,name='custom',proportion?:number){
    this.w=Math.max(1,Math.floor(w));this.h=Math.max(1,Math.floor(h));this.format=name;this.proportion=proportion;
    this.renderer.setSize(this.w,this.h,false);this.sum.setSize(this.w,this.h);
    if(this.presentCover){
      // fit() already pays for device density and lowers it on a slow machine.
      // Never undo that step (or add work to thumbnails or the recorder).
      const cssWidth=this.renderer.domElement.getBoundingClientRect().width;
      const cap=cfg.perf.tiers.find(t=>t.id===this.visitorTier)?.pixelRatioMax??1;
      const full=Math.round(cssWidth*Math.min(window.devicePixelRatio||1,cap));
      this.contourVisitor=this.coverage&&name==='visitor'&&this.sampleCount()===1;
      this.presentCover.uniforms.contourEnabled.value=Number(this.contourVisitor);
      this.presentCover.uniforms.edgeEnabled.value=name==='visitor'&&full>0&&this.w>=full-1?1:0;
      this.finerVisitor=this.presentCover.uniforms.edgeEnabled.value===1&&this.sampleCount()===1&&
        Math.max(this.w,this.h)*visitorGrid<=this.renderer.capabilities.maxTextureSize;
      this.presentCover.uniforms.frameMap.value=this.sum.texture;
      this.presentCover.uniforms.sourcePx.value.set(0,0);
    }
    const sw=this.finerVisitor?Math.round(this.w*visitorGrid):this.w,sh=this.finerVisitor?Math.round(this.h*visitorGrid):this.h;
    this.target.setSize(sw,sh);
    this.camera.aspect=proportion??this.w/this.h;this.camera.updateProjectionMatrix();this.fixture.resize(this.camera.aspect);
    this.present.uniforms.texel.value.set(1/this.w,1/this.h);
  }
  setFormat(name:keyof typeof cfg.formats){const f=cfg.formats[name];if(!f)throw Error('Unknown format');this.size(f.width,f.height,name);}
  setBeat(rate:number){this.fixture.setBeat?.(rate);}
  setView(view:{fieldWidthMm?:number|null;center?:[number,number,number];azimuth?:number;elevation?:number}={}){
    if(view.fieldWidthMm===null)this.fieldWidthMm=null;
    else if(view.fieldWidthMm!==undefined){if(!Number.isFinite(view.fieldWidthMm)||view.fieldWidthMm<=0)throw Error('Invalid view width');this.fieldWidthMm=view.fieldWidthMm;}
    if(view.center)this.center.fromArray(view.center);
    if(view.azimuth!==undefined)this.azimuth=view.azimuth;
    if(view.elevation!==undefined)this.viewElevation=view.elevation;
    return {fieldWidthMm:this.fieldWidthMm,center:this.center.toArray(),azimuth:this.azimuth,elevation:this.viewElevation};
  }
  setTier(name:string){
    if(Object.hasOwn(cfg.capture.tiers,name)){this.tier=name as Level;this.visitorSamples=null;return;}
    const level=cfg.perf.tiers.find(x=>x.id===name);if(!level)throw Error('Unknown tier');
    this.visitorTier=level.id;this.visitorSamples=level.samples;
  }
  private sampleCount(){return this.visitorSamples??cfg.capture.tiers[this.tier].samples;}
  /** `within` is the part of a frame past the whole frame (0 to under 1), for a visitor's clock that runs between the film's frames while it
   * follows the time controls. The film and every other caller leave it out: the frame's own time, unchanged. */
  draw(frame:number,within=0){
    this.lastFrame=frame;this.lastWithin=within;
    const records=samples(frame,this.sampleCount(),cfg.film.fps,cfg.capture.shutterDeg);
    const r=this.renderer,cover=this.coverage===true&&!!this.presentCover,backdrop=cover?this.scene.background:null;
    const route=this.waveMask?r.domElement.parentElement?.dataset:undefined;
    const waveActive=this.waveMask?.prepare(this.scene,cover&&this.format==='visitor'&&illustrativeView(illustrativeBandEnabled,route?.screen,route?.section))??false;
    if(cover){this.scene.background=null;r.setClearColor(0x000000,0);}
    const direct=cover&&(this.finerVisitor||this.contourVisitor)&&records.length===1;
    // One visitor pose carries no temporal weights to accumulate: present its
    // source directly. Multiple samples and non-visitor draws keep their sum.
    if(cover&&(this.finerVisitor||this.contourVisitor)){
      const u=this.presentCover!.uniforms;
      u.contourEnabled.value=Number(this.contourVisitor&&direct);
      u.frameMap.value=direct?this.target.texture:this.sum.texture;
      u.sourcePx.value.set(direct&&this.finerVisitor?this.target.width:0,direct&&this.finerVisitor?this.target.height:0);
    }
    r.info.reset();if(!direct){r.setRenderTarget(this.sum);r.clear(true,false,false);}
    this.quad.material=this.accumulate;this.accumulate.uniforms.weight.value=1/records.length;
    const tangent=Math.tan(this.camera.fov*Math.PI/360);
    const z=this.fieldWidthMm===null?290*Math.tan(35*Math.PI/360)/tangent:this.fieldWidthMm/(2*this.camera.aspect*tangent);
    const ring=z*Math.cos(this.viewElevation);
    this.camera.position.set(ring*Math.sin(this.azimuth),z*Math.sin(this.viewElevation),ring*Math.cos(this.azimuth)).add(this.center);this.camera.lookAt(this.center);
    for (const s of records){
      this.camera.setViewOffset(this.w,this.h,s.x,s.y,this.w,this.h);
      // three.js sets the camera's proportion to the px it is given here. Where `size` was given one, that one is put back: the
      // sample is still moved by its own part of a px. Where it was not (the film, the capture pages) nothing is touched.
      if(this.proportion!==undefined){this.camera.aspect=this.proportion;this.camera.updateProjectionMatrix();}
      this.fixture.update(within?s.t+within/cfg.film.fps:s.t);
      // The painter receives the actual sub-sample pose and off-axis camera.
      // It must restore its renderer state before the ordinary scene draw.
      this.fixture.beforeSample?.(r,this.camera,this.format);
      r.setRenderTarget(this.target);r.clear();r.render(this.scene,this.camera);
      if(!direct){r.setRenderTarget(this.sum);r.render(this.stage,this.screenCam);}
    }
    if(cover&&this.waveMask&&this.presentCover!.uniforms?.studyHaloOn){
      const u=this.presentCover!.uniforms;
      u.studyHaloOn.value=0;
      if(waveActive&&records.length===1){
        const w=Math.max(1,Math.ceil(this.w/8)),h=Math.max(1,Math.ceil(this.h/8));
        const mask=this.waveMask!.draw(r,this.camera,w,h);
        const halo=mask?this.blurWaveMask(mask,w,h):null;
        if(halo){u.studyHalo.value=halo;u.studyHaloOn.value=1;}
      }
    }
    this.camera.clearViewOffset();
    this.quad.material=cover?this.presentCover!:this.present;r.setRenderTarget(null);r.clear();r.render(this.stage,this.screenCam);
    if(cover){this.scene.background=backdrop;r.setClearColor(0x000000,1);}
  }
  /** Optional visitor-only pass. Never reuse yesterday's light if a target is missing or incomplete. */
  private blurWaveMask(mask:THREE.Texture,w:number,h:number){
    const r=this.renderer,changed=this.studyGlow?.h.width!==w||this.studyGlow.h.height!==h;
    if(!this.studyGlow){
      const rt=()=>new THREE.WebGLRenderTarget(w,h,{depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
      this.studyGlow={h:rt(),v:rt(),pass:new THREE.ShaderMaterial({vertexShader:v,fragmentShader:bloomStudy,
        uniforms:{src:{value:null},stepUV:{value:new THREE.Vector2()}},depthTest:false,depthWrite:false,toneMapped:false})};
    }
    const g=this.studyGlow,p=g.pass.uniforms;
    if(changed){
      const gl=r.getContext();
      for(const target of [g.h,g.v]){
        target.setSize(w,h);r.setRenderTarget(target);
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){this.waveMask?.disableHalo();return null;}
      }
    }
    this.quad.material=g.pass;p.src.value=mask;p.stepUV.value.set(.82/w,0);
    r.setRenderTarget(g.h);r.render(this.stage,this.screenCam);
    p.src.value=g.h.texture;p.stepUV.value.set(0,.82/h);
    r.setRenderTarget(g.v);r.render(this.stage,this.screenCam);return g.v.texture;
  }
  info(){const fixture=this.fixture.describe(),atlas=fixture.id==='phase-1-atlas-heart';return {phase:atlas?'heart-test':'ground-truth',stage:atlas?'atlas-derived study (not accepted)':'calibration (not product)',fps:cfg.film.fps,frame:this.lastFrame,format:this.format,width:this.w,height:this.h,tier:this.tier,visitorTier:this.visitorTier,samples:this.sampleCount(),seed:cfg.seed,three:THREE.REVISION,keys:Object.fromEntries(cfg.keys.map(k=>[k.id,k.sha256])),standins:[atlas?'first-atlas-study':'calibration-fixture'],gpuCalls:this.renderer.info.render.calls,gpuTriangles:this.renderer.info.render.triangles,gpuTextures:this.renderer.info.memory.textures,fixture};}
  caps(){
    const gl=this.renderer.getContext() as WebGL2RenderingContext,x=gl.getExtension('WEBGL_debug_renderer_info');
    return {webgl2:gl instanceof WebGL2RenderingContext,vendor:x?gl.getParameter(x.UNMASKED_VENDOR_WEBGL):gl.getParameter(gl.VENDOR),renderer:x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),version:gl.getParameter(gl.VERSION),maxTexture:gl.getParameter(gl.MAX_TEXTURE_SIZE),floatColor:!!gl.getExtension('EXT_color_buffer_float'),extensions:gl.getSupportedExtensions(),shaderPrecision:gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)?.precision};
  }
  dispose(){this.fixture.dispose();this.quad.geometry.dispose();this.accumulate.dispose();this.present.dispose();this.presentCover?.dispose();this.studyGlow?.h.dispose();this.studyGlow?.v.dispose();this.studyGlow?.pass.dispose();this.waveMask?.dispose();this.target.dispose();this.sum.dispose();this.renderer.dispose();}
}
