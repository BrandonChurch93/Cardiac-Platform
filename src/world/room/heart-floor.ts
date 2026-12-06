import * as T from 'three';
import cfg from '../../../config/showcase.json';

// Local millimetres. This is a fixed room plane, not a follower snapped to
// the moving extremum. The normal visitor resizes the organ uniformly and
// orbits the camera; neither the body nor its materials are copied.
const GAP=1.1,EXTENT=360,RESOLUTION=384,RISE=11.0;
const vert=`
uniform mat4 reflectionVP;
varying vec3 worldP; varying vec4 mirrorClip;
void main(){
  vec4 p=modelMatrix*vec4(position,1.); worldP=p.xyz;
  mirrorClip=reflectionVP*p; gl_Position=projectionMatrix*viewMatrix*p;
}`;
const frag=`
uniform sampler2D heartMap,heartDepth;uniform mat4 inverseVP;
uniform vec2 texel;uniform float floorY,unit;
varying vec3 worldP;varying vec4 mirrorClip;
// Recover actual reflecting tissue height from the mirror's hardware depth.
// The farther the light travelled from the tissue to the receiver, the more
// the rough, dark finish absorbs it. The fade is in mm, not screen rows.
vec3 tap(vec2 uv,vec2 offset,float w){
  uv+=offset*texel;
  if(any(lessThanEqual(uv,vec2(0.)))||any(greaterThanEqual(uv,vec2(1.))))return vec3(0.);
  float z=texture2D(heartDepth,uv).r;if(z>=1.)return vec3(0.);
  vec4 h=inverseVP*vec4(uv*2.-1.,z*2.-1.,1.);
  vec3 hit=h.xyz/h.w; float rise=(hit.y-floorY)/unit;
  if(rise<0.)return vec3(0.);
  float range=length(hit-worldP)/unit;
  float band=1.-smoothstep(4.,${RISE.toFixed(1)},rise);
  float fall=exp(-range/80.)*band;
  return texture2D(heartMap,uv).rgb*(fall*w);
}
void main(){
  if(mirrorClip.w<=0.)discard;
  vec2 uv=mirrorClip.xy/mirrorClip.w*.5+.5;
  float incidence=clamp(normalize(cameraPosition-worldP).y,0.,1.);
  float grazing=.30+.42*pow(1.-incidence,3.);
  // A rubbed finish spreads the reflected source along the floor; every
  // tap still needs a real tissue depth, never a painted halo or duplicate.
  vec3 c=tap(uv,vec2(0.),.20);
  c+=tap(uv,vec2(1.5,0.),.12)+tap(uv,vec2(-1.5,0.),.12);
  c+=tap(uv,vec2(0.,2.2),.12)+tap(uv,vec2(0.,-2.2),.12);
  c+=tap(uv,vec2(2.4,2.4),.08)+tap(uv,vec2(-2.4,2.4),.08);
  c+=tap(uv,vec2(2.4,-2.4),.08)+tap(uv,vec2(-2.4,-2.4),.08);
  if(max(max(c.r,c.g),c.b)<1.e-7)discard;
  gl_FragColor=vec4(c*grazing,0.);
}`;

/** Call once after setting the production fixture's time and active camera
 * for EACH shutter sample, before the ordinary scene draw. No UI, clock,
 * animation loop, readback or additional scene/context. The default is off. */
export function createHeartFloor(scene:T.Scene,organ:T.Group){
  const shell=organ.getObjectByName('Fused epicardium and outflow walls') as T.Mesh<T.BufferGeometry>|undefined;
  if(!shell?.isMesh)throw Error('Floor requires the existing ordinary atlas organ');
  if(!shell.geometry.boundingBox)shell.geometry.computeBoundingBox();
  const localTip=shell.geometry.boundingBox!.min.y;
  const normalGeometry=shell.geometry,p=normalGeometry.getAttribute('position'),index=normalGeometry.getIndex();
  const native=new Set<T.Object3D>(),lights=new Set<T.Object3D>();
  organ.traverse(o=>{if(o instanceof T.Mesh&&o.userData.restSpace==='heart-local millimetres'&&typeof o.userData.layer==='string')native.add(o);});
  organ.parent?.getObjectByName('R4-F study rig')?.traverse(o=>{if(o instanceof T.Light)lights.add(o);});
  if(!native.has(shell)||!lights.size)throw Error('Floor needs native atlas sources and its ordinary light rig');
  if(!index||normalGeometry.groups.length||normalGeometry.drawRange.start!==0||normalGeometry.drawRange.count<index.count)
    throw Error('Floor needs the ordinary indexed atlas draw');
  // Only for the ordinary visitor's reference-strength beat. Its public
  // SceneCore.setBeat accepts BPM, not strength. Across ALL phases both
  // contraction signals are in [0,1]. From beat.ts's Y equation,
  // y' >= y - h*(.42*76*shortening + .58*maxRing) - (upper>0 ? 2.4 : 0).
  // Every triangle is affine between its deformed vertices. If all three
  // lower bounds exceed the nonzero receiver band it cannot contribute.
  // Since the mirror eye is BELOW the floor, any such hit is also farther
  // along that ray than a potential contributing hit, so cannot hide it.
  const c=cfg.heart.beat,travel=.42*76*c.longAxisShortening+.58*Math.max(c.ringToTipMm.sideWall,c.ringToTipMm.septum);
  const low=new Float64Array(p.count),ceiling=localTip-GAP+RISE+.30;
  for(let i=0;i<low.length;i++){const y=p.getY(i);low[i]=y-Math.max(0,Math.min(1,(y+57)/76))*travel-(y>7?2.4:0);}
  const kept:number[]=[];let lowestExcluded=Infinity;
  for(let i=0;i<index.count;i+=3){const a=index.getX(i),b=index.getX(i+1),d=index.getX(i+2),bound=Math.min(low[a],low[b],low[d]);
    if(bound<=ceiling)kept.push(a,b,d);else lowestExcluded=Math.min(lowestExcluded,bound);}
  const cap=new T.BufferGeometry();for(const [key,attr] of Object.entries(normalGeometry.attributes))cap.setAttribute(key,attr);
  cap.setIndex(new T.Uint32BufferAttribute(kept,1));cap.boundingSphere=normalGeometry.boundingSphere;cap.boundingBox=normalGeometry.boundingBox;
  const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,colorSpace:T.LinearSRGBColorSpace,
    // Sample matching color+depth texels, not a bilinear color from a different
    // unbounded-depth neighbour. The stable nine-tap floor lobe does the blur.
    minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false,depthBuffer:true});
  target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  const mirror=new T.PerspectiveCamera(),vp=new T.Matrix4(),inv=new T.Matrix4(),texel=new T.Vector2();
  const material=new T.ShaderMaterial({name:'Rough planar heart response',vertexShader:vert,fragmentShader:frag,
    uniforms:{reflectionVP:{value:vp},inverseVP:{value:inv},heartMap:{value:target.texture},heartDepth:{value:target.depthTexture},
      texel:{value:texel},floorY:{value:0},unit:{value:1}},
    transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation,
    depthTest:true,depthWrite:false,toneMapped:false});
  const geom=new T.PlaneGeometry(EXTENT,EXTENT);geom.rotateX(-Math.PI/2);
  const plane=new T.Mesh(geom,material);plane.name='FI-4 rough floor · heart only';plane.visible=false;plane.raycast=()=>{};scene.add(plane);
  const up=new T.Vector3(0,1,0),eye=new T.Vector3(),forward=new T.Vector3(),cameraUp=new T.Vector3(),at=new T.Vector3();
  const clear=new T.Color(),origin=new T.Vector3();
  let enabled=false,disposed=false,samples=0,resolution=RESOLUTION;
  const remove:T.Object3D[]=[];
  // What the mirror's last draw put on its target: read from the renderer's own list for that draw, after culling.
  const drawn:string[]=[];
  // An unrelated annotation may even be parented to the organ. Reflect
  // only identified atlas meshes and their original fixture lights, retaining
  // each ancestor's native visibility. Other painters must not enter this pass.
  function filter(o:T.Object3D){
    if(!o.visible)return;
    if((o instanceof T.Mesh&&!native.has(o))||o instanceof T.Sprite||o instanceof T.Line||o instanceof T.Points||
      (o instanceof T.Light&&!lights.has(o))){
      o.visible=false;remove.push(o);return;
    }
    for(const kid of o.children)filter(kid);
  }
  function sample(r:T.WebGLRenderer,camera:T.PerspectiveCamera,fullIndex=false){
    plane.visible=false;drawn.length=0;if(!enabled||disposed)return;
    scene.updateMatrixWorld(true);camera.updateWorldMatrix(true,false);
    const m=organ.matrixWorld.elements,scale=m[5],floorY=m[13]+(localTip-GAP)*scale;
    // Product uses an upright, uniformly scaled atlas. Do not silently use its
    // local bounds as world-up bounds if a future fixture tips it onto its side.
    if(scale<=0||Math.abs(m[1])+Math.abs(m[9])>1e-6||shell!.geometry!==normalGeometry||shell!.parent!==organ||!shell!.matrix.equals(identity))return;
    eye.setFromMatrixPosition(camera.matrixWorld);if(eye.y<=floorY)return;
    origin.setFromMatrixPosition(organ.matrixWorld);plane.position.set(origin.x,floorY,origin.z);plane.scale.setScalar(scale);plane.updateMatrixWorld(true);
    const h=Math.round(resolution/Math.max(1,camera.aspect)),w=Math.round(h*camera.aspect);
    target.setSize(Math.max(1,w),Math.max(1,h));texel.set(1/target.width,1/target.height);
    const M=material.uniforms;M.floorY.value=floorY;M.unit.value=scale;
    camera.getWorldDirection(forward).reflect(up);
    cameraUp.setFromMatrixColumn(camera.matrixWorld,1).normalize().reflect(up);
    mirror.position.set(eye.x,2*floorY-eye.y,eye.z);mirror.up.copy(cameraUp);
    mirror.lookAt(at.copy(mirror.position).add(forward));mirror.updateMatrixWorld(true);
    mirror.near=camera.near;mirror.far=camera.far;mirror.layers.mask=camera.layers.mask;
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.projectionMatrix.elements[8]*=-1; // mirrors the horizontal shutter/view offset
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
    vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);inv.copy(vp).invert();
    const previous=r.getRenderTarget(),face=r.getActiveCubeFace(),mip=r.getActiveMipmapLevel(),bg=scene.background,original=shell!.geometry,
      alpha=r.getClearAlpha(),xr=r.xr.enabled,shadow=r.shadowMap.autoUpdate,auto=r.autoClear;
    r.getClearColor(clear);
    try{
      // The original geometry object, its index, vertex buffers, and root fit
      // are never edited. Only assign the index view for this one draw.
      if(!fullIndex)shell!.geometry=cap;
      remove.length=0;filter(scene);scene.background=null;r.xr.enabled=false;r.shadowMap.autoUpdate=false;
      r.autoClear=false;r.setRenderTarget(target);r.setClearColor(0,0);r.clear(true,true,false);
      r.render(scene,mirror);samples++;
      const list=r.renderLists.get(scene,0),seen=new Set<T.Object3D>();
      for(const item of [...list.opaque,...list.transmissive,...list.transparent])if(!seen.has(item.object)){
        seen.add(item.object);drawn.push(item.object.name||item.object.type+'#'+item.object.id);}
    }finally{
      shell!.geometry=original;
      for(const o of remove)o.visible=true;remove.length=0;scene.background=bg;
      r.setRenderTarget(previous,face,mip);r.setClearColor(clear,alpha);r.xr.enabled=xr;r.shadowMap.autoUpdate=shadow;r.autoClear=auto;
    }
    plane.visible=true;
  }
  const identity=new T.Matrix4();
  return {get enabled(){return enabled},set enabled(on:boolean){enabled=on;if(!on){plane.visible=false;drawn.length=0;}},
    /** Long side of the mirror's target in device px. The frame-rate fallback may lower it; nothing raises it. */
    get resolution(){return resolution},set resolution(px:number){if(Number.isFinite(px)&&px>=1)resolution=Math.round(px);},
    sample:(r:T.WebGLRenderer,camera:T.PerspectiveCamera)=>sample(r,camera),
    sampleFullIndexForProof:(r:T.WebGLRenderer,camera:T.PerspectiveCamera)=>sample(r,camera,true),
    describe(){return {enabled,visible:plane.visible,normal:[0,1,0],planeY:plane.position.y,restMinY:localTip,
      localGapMm:GAP,planeCenter:plane.position.toArray(),widthMm:EXTENT*plane.scale.x,target:[target.width,target.height],samples,drawn:[...drawn],
      capTriangles:kept.length/3,fullTriangles:index.count/3,bandCeiling:localTip-GAP+RISE,capCeiling:ceiling,lowestExcluded,
      virtualEye:mirror.position.toArray(),mirrorViewProjection:vp.toArray()};},
    dispose(){if(disposed)return;disposed=true;enabled=false;scene.remove(plane);geom.dispose();material.dispose();target.dispose();
      // The cap owns its index ONLY; do not dispose the atlas's shared attributes.
      for(const key of Object.keys(cap.attributes))cap.deleteAttribute(key);cap.dispose();}
  };
}
