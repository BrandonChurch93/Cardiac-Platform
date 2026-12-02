import * as T from "three";
import {beatGLSL,beatSignals,deformPoint,type BeatConfig} from "../../world/heart/beat";
type Vec=[number,number,number];
type SurfaceMesh=T.Mesh<T.BufferGeometry,T.Material>;
const vec=()=>new T.Vector3();
type Layer={source:SurfaceMesh,proxy:T.Mesh<T.BufferGeometry,T.RawShaderMaterial>,base:number,faces:number,
  cache:Float64Array,cacheTime:number};

/** Separate lossless, depth-tested face ID attachment. No atlas, shader, or
 * registration values are modified. Only this diagnostic pays the unindex cost. */
export function facePainter(renderer:T.WebGLRenderer,organ:T.Group,c:BeatConfig,w:number,h:number){
  const scene=new T.Scene(),layers:Layer[]=[],signal=new T.Vector2(),gl=renderer.getContext();
  if(!gl.getExtension("EXT_color_buffer_float"))throw Error("GPU position witness needs a float render target");
  const idMat=(base:number,side:T.Side)=>new T.RawShaderMaterial({
    glslVersion:T.GLSL3,side,blending:T.NoBlending,toneMapped:false,depthTest:true,depthWrite:true,
    uniforms:{heartSignal:{value:signal},heartMechanics:{value:new T.Vector4(c.tipTurnDeg*Math.PI/180,c.baseTurnDeg*Math.PI/180,c.longAxisShortening,c.ringToTipMm.septum)},heartSideMm:{value:c.ringToTipMm.sideWall},baseId:{value:base}},
    vertexShader:`precision highp float;precision highp int;
      uniform mat4 projectionMatrix,modelViewMatrix;in vec3 position;uniform int baseId;flat out int triangleId;out vec3 localDeformed;
      ${beatGLSL}
      void main(){triangleId=baseId+gl_VertexID/3;localDeformed=heartDeform(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(localDeformed,1.0);}`,
    fragmentShader:`precision highp float;precision highp int;flat in int triangleId;in vec3 localDeformed;
      layout(location=0) out vec4 outId;layout(location=1) out vec4 outLocal;
      void main(){outId=vec4(float(triangleId&255),float((triangleId>>8)&255),float((triangleId>>16)&255),255.)/255.;outLocal=vec4(localDeformed,1.);}`
  });
  let base=1;organ.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return;
    const source=obj as SurfaceMesh,g=source.geometry,p=g.getAttribute("position"),idx=g.getIndex();
    if(!idx||Array.isArray(source.material)||source.material.transparent||!source.material.depthWrite||!source.material.depthTest
      ||source.material.alphaTest>0||source.material.opacity!==1||source.material.clippingPlanes?.length||source.material.polygonOffset
      ||("wireframe" in source.material&&source.material.wireframe))
      throw Error("Unsupported rendering primitive; refusing picking approximation.");
    if(g.drawRange.start!==0||g.drawRange.count<idx.count||g.groups.length)throw Error("Unsupported partial draw");
    const faces=idx.count/3,positions=new Float32Array(idx.count*3);
    for(let i=0;i<idx.count;i++){const j=idx.getX(i);positions[3*i]=p.getX(j);positions[3*i+1]=p.getY(j);positions[3*i+2]=p.getZ(j);}
    const expanded=new T.BufferGeometry();expanded.setAttribute("position",new T.BufferAttribute(positions,3));
    const proxy=new T.Mesh(expanded,idMat(base,source.material.side));
    proxy.matrixAutoUpdate=false;proxy.frustumCulled=false;scene.add(proxy);
    layers.push({source,proxy,base,faces,cache:new Float64Array(0),cacheTime:NaN});base+=faces;
  });
  if(base>=2**24)throw Error("24-bit primitive IDs exhausted.");
  const target=new T.WebGLRenderTarget(w,h,{format:T.RGBAFormat,type:T.UnsignedByteType,
    colorSpace:T.NoColorSpace,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:true,samples:0,count:2});
  target.textures[1].type=T.FloatType;target.textures[1].internalFormat="RGBA32F";
  const live=(obj:T.Object3D)=>{for(let p:T.Object3D|null=obj;p;p=p.parent)if(!p.visible)return false;return true};
  function draw(camera:T.PerspectiveCamera,t:number){
    const s=beatSignals(t,c);signal.set(s.vent,s.atrial);
    for(const l of layers){
      l.proxy.visible=live(l.source)&&l.source.material.visible&&camera.layers.test(l.source.layers);
      l.proxy.matrix.copy(l.source.matrixWorld);l.proxy.matrixWorldNeedsUpdate=true;l.proxy.renderOrder=l.source.renderOrder;
    }
    const oldTarget=renderer.getRenderTarget(),oldColor=renderer.getClearColor(new T.Color()),oldAlpha=renderer.getClearAlpha();
    const dither=gl.isEnabled(gl.DITHER);gl.disable(gl.DITHER);
    renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,camera);
    renderer.setRenderTarget(oldTarget);renderer.setClearColor(oldColor,oldAlpha);if(dither)gl.enable(gl.DITHER);
  }
  function decode(x:number,y:number){
    const rgb=new Uint8Array(4);renderer.readRenderTargetPixels(target,x,h-1-y,1,1,rgb);
    const id=rgb[0]+(rgb[1]<<8)+(rgb[2]<<16);if(!id)return null;
    const layer=layers.find(l=>id>=l.base&&id<l.base+l.faces);
    if(!layer||!layer.proxy.visible)throw Error("Invalid GPU face code "+id);
    const local=new Float32Array(4);renderer.readRenderTargetPixels(target,x,h-1-y,1,1,local,undefined,1);
    if(local[3]!==1||!local.every(Number.isFinite))throw Error("Invalid GPU position witness");
    return {layer,face:id-layer.base,id,gpuLocal:[local[0],local[1],local[2]] as Vec};
  }
  const cachePose=(l:Layer,t:number)=>{
    if(l.cacheTime===t)return;
    const p=l.source.geometry.getAttribute("position"),s=beatSignals(t,c),q=vec();
    if(l.cache.length!==p.count*3)l.cache=new Float64Array(p.count*3);
    for(let j=0;j<p.count;j++){q.fromBufferAttribute(p,j);deformPoint(q,c,s,q);q.toArray(l.cache,j*3);}
    l.cacheTime=t;
  };
  const vertex=(l:Layer,id:number,t:number,v:T.Vector3)=>{cachePose(l,t);return v.fromArray(l.cache,id*3)};
  function mirrorHit(l:Layer,f:number,ray:T.Ray,t:number){
    const idx=l.source.geometry.index!,indices:[number,number,number]=[idx.getX(3*f),idx.getX(3*f+1),idx.getX(3*f+2)];
    const [a,b,c]=indices.map(j=>vertex(l,j,t,vec())),dir=ray.clone().applyMatrix4(l.source.matrixWorld.clone().invert());
    const hit=dir.intersectTriangle(a,b,c,false,vec());
    if(!hit)return null;return {indices,tri:[a.toArray(),b.toArray(),c.toArray()] as [Vec,Vec,Vec],
      local:hit,world:hit.clone().applyMatrix4(l.source.matrixWorld),dir:dir.direction,bary:T.Triangle.getBarycoord(hit,a,b,c,vec())!.toArray()};
  }
  /** Independent, intentionally slow reference: deform ORIGINAL indexed vertices;
   * test every visible triangle, using winding, transforms and camera clip planes.
   * Never raycast an undeformed THREE.Mesh or snap to the nearest point. */
  function nearest(ray:T.Ray,t:number,camera:T.PerspectiveCamera){
    let best:{mesh:string,face:number,world:Vec,distance:number}|null=null,triangles=0,intersections=0;
    const a=vec(),b=vec(),c=vec(),hit=vec(),view=vec();
    for(const l of layers){
      if(!l.proxy.visible)continue;if(l.source.matrixWorld.determinant()<=0)throw Error("Mirrored transform not implemented");
      cachePose(l,t);const local=ray.clone().applyMatrix4(l.source.matrixWorld.clone().invert());
      const idx=l.source.geometry.index!,side=l.source.material.side;
      for(let f=0;f<l.faces;f++){
        triangles++;a.fromArray(l.cache,3*idx.getX(3*f));b.fromArray(l.cache,3*idx.getX(3*f+1));c.fromArray(l.cache,3*idx.getX(3*f+2));
        if(!(side===T.BackSide?local.intersectTriangle(c,b,a,true,hit):local.intersectTriangle(a,b,c,side===T.FrontSide,hit)))continue;
        hit.applyMatrix4(l.source.matrixWorld);view.copy(hit).applyMatrix4(camera.matrixWorldInverse);
        if(-view.z<camera.near||-view.z>camera.far)continue;
        intersections++;const distance=ray.origin.distanceTo(hit);
        if(!best||distance<best.distance)best={mesh:l.source.name,face:f,world:hit.toArray(),distance};
      }
    }
    return {best,triangles,intersections};
  }
  function idImage(){
    const raw=new Uint8Array(w*h*4);renderer.readRenderTargetPixels(target,0,0,w,h,raw);
    return (x:number,y:number)=>{const j=4*((h-1-y)*w+x);return raw[j]+(raw[j+1]<<8)+(raw[j+2]<<16)};
  }
  return {draw,decode,mirrorHit,nearest,idImage,baseFor:(mesh:SurfaceMesh)=>layers.find(l=>l.source===mesh)!.base,
    visible:()=>layers.filter(l=>l.proxy.visible).map(l=>({mesh:l.source.name,triangles:l.faces}))};
}
