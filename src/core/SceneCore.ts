import * as THREE from 'three';
import cfg from '../../config/showcase.json';
import {samples} from './sampling';
import {PresentationSource,noSample} from './presentation-channel';
import type {PresentedFixture,readWorldSample} from './presentation';
type Fixture=PresentedFixture&{update(t:number):void;resize(aspect:number):void;describe():Record<string,unknown>;dispose():void;setBeat?:(n:number)=>void;
  beforeSample?:(renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera,format:string)=>void};
type Factory=(t:typeof THREE,scene:THREE.Scene,c:typeof cfg,options:{heavy:boolean})=>Fixture;
type Level=keyof typeof cfg.capture.tiers;
const v=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const copy=`uniform sampler2D frameMap;uniform float weight;varying vec2 vUv;void main(){gl_FragColor=texture2D(frameMap,vUv)*weight;}`;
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
  private readonly presentations:PresentationSource;
  private w=1;private h=1;
  private fieldWidthMm:number|null=null;
  private center=new THREE.Vector3();
  private viewElevation=0;
  private visitorSamples:number|null=null;
  lastFrame=0; tier:Level='draft'; visitorTier='balanced';format='custom';diagnostic='none'; azimuth=0;
  constructor(canvas:HTMLCanvasElement,factory:Factory,heavy=false){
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
    this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.accumulate);this.quad.frustumCulled=false;this.stage.add(this.quad);
    this.presentations=new PresentationSource(canvas);
  }
  size(w:number,h:number,name='custom'){
    // Retire the old sample immediately, but notify only once the resize
    // finishes: a listener may synchronously request a new draw.
    if(this.presentations.begin()<0)return;
    try{
      this.w=Math.max(1,Math.floor(w));this.h=Math.max(1,Math.floor(h));this.format=name;
      this.renderer.setSize(this.w,this.h,false);this.target.setSize(this.w,this.h);this.sum.setSize(this.w,this.h);
      this.camera.aspect=this.w/this.h;this.camera.updateProjectionMatrix();this.fixture.resize(this.camera.aspect);
      this.present.uniforms.texel.value.set(1/this.w,1/this.h);
    }finally{this.presentations.reset('resize');}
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
  resetPresentation(){this.presentations.reset('scene-reset');}
  draw(frame:number,exclude?:'hidden'|'detail-pending'|'detail-unconfirmed'){
    const tap=this.presentations,ticket=tap.begin();if(ticket<0)return;
    try{this.drawFrame(frame,ticket,exclude);}catch(error){tap.reset('draw-failed');throw error;}
  }
  private drawFrame(frame:number,ticket:number,exclude?:'hidden'|'detail-pending'|'detail-unconfirmed'){
    const tap=this.presentations,observer=tap.reader;
    const reject=this.format==='case-preview'?'case-preview':exclude??(observer && tap.hiddenOrDetached?'hidden':null);
    const read=reject?null:observer;
    let result:ReturnType<typeof readWorldSample>|undefined;
    this.lastFrame=frame;
    const records=samples(frame,this.sampleCount(),cfg.film.fps,cfg.capture.shutterDeg);
    const r=this.renderer;r.info.reset();r.setRenderTarget(this.sum);r.clear(true,false,false);
    this.quad.material=this.accumulate;this.accumulate.uniforms.weight.value=1/records.length;
    const tangent=Math.tan(this.camera.fov*Math.PI/360);
    const z=this.fieldWidthMm===null?290*Math.tan(35*Math.PI/360)/tangent:this.fieldWidthMm/(2*this.camera.aspect*tangent);
    const ring=z*Math.cos(this.viewElevation);
    this.camera.position.set(ring*Math.sin(this.azimuth),z*Math.sin(this.viewElevation),ring*Math.cos(this.azimuth)).add(this.center);this.camera.lookAt(this.center);
    for (const s of records){
      this.camera.setViewOffset(this.w,this.h,s.x,s.y,this.w,this.h);
      this.fixture.update(s.t);
      // The painter receives the actual sub-sample pose and off-axis camera.
      // It must restore its renderer state before the ordinary scene draw.
      this.fixture.beforeSample?.(r,this.camera,this.format);
      r.setRenderTarget(this.target);r.clear();
      // The room can submit its own reflected pass in beforeSample. Never
      // attribute its triangle count, target, or reflected camera to the organ.
      const sample=records.length===1?read:null;
      const calls=sample?r.info.render.calls:0,triangles=sample?r.info.render.triangles:0;
      r.render(this.scene,this.camera);
      if(sample)try{result=sample(r,this.scene,this.camera,this.fixture,s.t,this.w,this.h,calls,triangles);}
      catch{result=noSample('snapshot-failed');}
      const sumCalls=sample?r.info.render.calls:0,sumTriangles=sample?r.info.render.triangles:0;
      r.setRenderTarget(this.sum);r.render(this.stage,this.screenCam);
      if(sample&&(r.info.render.calls!==sumCalls+1||r.info.render.triangles!==sumTriangles+2))result=noSample('unconfirmed-composition');
    }
    const calls=read?r.info.render.calls:0,triangles=read?r.info.render.triangles:0;
    this.camera.clearViewOffset();this.quad.material=this.present;r.setRenderTarget(null);r.clear();r.render(this.stage,this.screenCam);
    if(read){
      if(records.length!==1)result=noSample('multi-sample');
      try{if(r.getContext().isContextLost()){tap.reset('context-lost');return;}}catch{result=noSample('snapshot-failed');}
      if(r.getRenderTarget()!==null||r.info.render.calls!==calls+1||r.info.render.triangles!==triangles+2){tap.reset('unconfirmed-composition');return;}
      if(tap.hiddenOrDetached)result=noSample('hidden');
    }
    tap.finish(ticket,frame,observer&&reject?noSample(reject):result);
  }
  info(){const fixture=this.fixture.describe(),atlas=fixture.id==='phase-1-atlas-heart';return {phase:atlas?'heart-test':'ground-truth',stage:atlas?'atlas-derived study (not accepted)':'calibration (not product)',fps:cfg.film.fps,frame:this.lastFrame,format:this.format,width:this.w,height:this.h,tier:this.tier,visitorTier:this.visitorTier,samples:this.sampleCount(),seed:cfg.seed,three:THREE.REVISION,keys:Object.fromEntries(cfg.keys.map(k=>[k.id,k.sha256])),standins:[atlas?'first-atlas-study':'calibration-fixture'],gpuCalls:this.renderer.info.render.calls,gpuTriangles:this.renderer.info.render.triangles,gpuTextures:this.renderer.info.memory.textures,fixture};}
  caps(){
    const gl=this.renderer.getContext() as WebGL2RenderingContext,x=gl.getExtension('WEBGL_debug_renderer_info');
    return {webgl2:gl instanceof WebGL2RenderingContext,vendor:x?gl.getParameter(x.UNMASKED_VENDOR_WEBGL):gl.getParameter(gl.VENDOR),renderer:x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),version:gl.getParameter(gl.VERSION),maxTexture:gl.getParameter(gl.MAX_TEXTURE_SIZE),floatColor:!!gl.getExtension('EXT_color_buffer_float'),extensions:gl.getSupportedExtensions(),shaderPrecision:gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)?.precision};
  }
  dispose(){this.presentations.dispose();this.fixture.dispose();this.quad.geometry.dispose();this.accumulate.dispose();this.present.dispose();this.target.dispose();this.sum.dispose();this.renderer.dispose();}
}
