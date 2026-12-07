import * as T from 'three';
import cfg from '../../../config/showcase.json';
import {blackGlass,blackGlassRig,blackGlassVertex,entranceGlass} from './black-glass';
import {createStudyEntrances,type EntranceSlots} from './study-entrances';
import type {RingFootprint} from './black-glass-fit';
import {organBeatProfiles} from '../heart/beat-profile';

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
uniform sampler2D heartMap,heartDepth;uniform mat4 inverseVP,reflectionVP;
uniform vec2 tipXZ;
uniform vec2 texel;uniform float floorY,unit;
varying vec3 worldP;varying vec4 mirrorClip;
// Recover actual reflecting tissue height from the mirror's hardware depth.
// The farther the light travelled from the tissue to the receiver, the more
// the rough, dark finish absorbs it. The fade is in mm, not screen rows.
vec4 returned(vec2 uv){
  if(any(lessThanEqual(uv,vec2(0.)))||any(greaterThanEqual(uv,vec2(1.))))return vec4(0.);
  float z=texture2D(heartDepth,uv).r;if(z>=1.)return vec4(0.);
  vec4 h=inverseVP*vec4(uv*2.-1.,z*2.-1.,1.);
  vec3 hit=h.xyz/h.w; float rise=(hit.y-floorY)/unit;
  if(rise<0.)return vec4(0.);
  float range=length(hit-worldP)/unit;
  float band=1.-smoothstep(3.,${RISE.toFixed(1)},rise);
  float fall=exp(-range/27.)*band;
  return vec4(texture2D(heartMap,uv).rgb,1.)*fall;
}
vec4 centerReturn(vec2 uv){
  // Filter returned light, never raw depth. Missing tissue contributes zero.
  vec2 px=uv/texel-.5,lo=(floor(px)+.5)*texel,f=fract(px);
  return mix(mix(returned(lo),returned(lo+vec2(texel.x,0.)),f.x),
             mix(returned(lo+vec2(0.,texel.y)),returned(lo+texel),f.x),f.y);
}
vec4 tap(vec2 uv,vec2 offset,float w){
  // Each outer tap uses one texel's colour and that same texel's depth and ray.
  return w*returned((floor(uv/texel+offset)+.5)*texel);
}
// Look straight up from this floor station at three physical heights. Reproject
// into the existing reflected depth and accept only a nearby real underside.
// The tip coordinate bounds the work; it does not paint a shadow on its own.
float nearby(vec2 uv){
  if(any(lessThanEqual(uv,vec2(0.)))||any(greaterThanEqual(uv,vec2(1.))))return 0.;
  float z=texture2D(heartDepth,uv).r;if(z>=1.)return 0.;
  vec4 h=inverseVP*vec4(uv*2.-1.,z*2.-1.,1.);
  vec3 hit=(h.xyz/h.w-worldP)/unit;
  if(hit.y<0.||hit.y>11.)return 0.;
  float spread=2.+.35*hit.y;
  return (1.-smoothstep(6.,11.,hit.y))*exp(-dot(hit.xz,hit.xz)/(2.*spread*spread)-hit.y/6.);
}
float cover(float height){
  vec4 q=reflectionVP*vec4(worldP+vec3(0.,height*unit,0.),1.);
  vec2 samplePx=(q.xy/q.w*.5+.5)/texel-.5;
  vec2 lo=(floor(samplePx)+.5)*texel,f=fract(samplePx);
  // Filter coverage, never depth: mixing far/background depth would invent
  // a depth at the silhouette, precisely where the penumbra is visible.
  return mix(mix(nearby(lo),nearby(lo+vec2(texel.x,0.)),f.x),
             mix(nearby(lo+vec2(0.,texel.y)),nearby(lo+texel),f.x),f.y);
}
void main(){
  if(mirrorClip.w<=0.)discard;
  vec2 uv=mirrorClip.xy/mirrorClip.w*.5+.5;
  float incidence=clamp(normalize(cameraPosition-worldP).y,0.,1.);
  float grazing=.15+.32*pow(1.-incidence,3.);
  // A rubbed finish spreads the reflected source along the floor; every
  // tap still needs a real tissue depth, never a painted halo or duplicate.
  vec4 c=.20*centerReturn(uv);
  c+=tap(uv,vec2(1.,0.),.14)+tap(uv,vec2(-1.,0.),.14);
  c+=tap(uv,vec2(0.,1.),.14)+tap(uv,vec2(0.,-1.),.14);
  c+=tap(uv,vec2(2.4,2.4),.06)+tap(uv,vec2(-2.4,2.4),.06);
  c+=tap(uv,vec2(2.4,-2.4),.06)+tap(uv,vec2(-2.4,-2.4),.06);
  float contact=0.;
  if(distance(worldP.xz,tipXZ)<30.*unit)contact=max(cover(2.),max(cover(5.),cover(9.)));
  if(max(c.a,contact)<1.e-7)discard;
  // Mirror energy replaces part of the underlying room in the page
  // composite. A dark reflected facet is not a transparent hole in a glow.
  // The charcoal finish returns less chroma than the wet organ. A soft
  // shoulder on the covered radiance keeps the pale fat seam distinguishable
  // without letting the brightest red facet become a separate light source.
  float peak=max(c.r,max(c.g,c.b))/max(c.a,.001);
  vec3 reflected=mix(c.rgb,vec3(dot(c.rgb,vec3(.2126,.7152,.0722))),.32);
  reflected*=1.4*grazing/(.38+1.6*peak);
  gl_FragColor=vec4(reflected,1.-(1.-.54*contact)*(1.-grazing*c.a));
}`;

/** Call once after setting the production fixture's time and active camera
 * for EACH shutter sample, before the ordinary scene draw. No UI, clock,
 * animation loop, readback or additional scene/context. The default is off. */
export function createHeartFloor(scene:T.Scene,organ:T.Group,wantsBlackGlass:()=>boolean=()=>false,ringFit:()=>RingFootprint|null=()=>null,reflectionEnd:()=>number=()=>2,travellingWhole:()=>number|null=()=>null,entranceSlots:()=>EntranceSlots=()=>null){
  const shell=organ.getObjectByName('Fused epicardium and outflow walls') as T.Mesh<T.BufferGeometry>|undefined;
  if(!shell?.isMesh)throw Error('Floor requires the existing ordinary atlas organ');
  if(!shell.geometry.boundingBox)shell.geometry.computeBoundingBox();
  const localTip=shell.geometry.boundingBox!.min.y;
  const normalGeometry=shell.geometry,p=normalGeometry.getAttribute('position'),index=normalGeometry.getIndex();
  let tip=0;for(let i=1;i<p.count;i++)if(p.getY(i)<p.getY(tip))tip=i;
  const returnAt=new T.Vector3(p.getX(tip)+18,localTip-GAP+1,p.getZ(tip)+17);
  // A finite warm return from the workspace floor. Off on every non-floor
  // route; it lights existing lower facets, never the material or the UI.
  const bounce=new T.PointLight(0xffac65,310,48,2);bounce.name='Warm floor return';
  bounce.visible=false;
  const native=new Set<T.Object3D>(),lights=new Set<T.Object3D>();
  organ.traverse(o=>{if(o instanceof T.Mesh&&o.userData.restSpace==='heart-local millimetres'&&typeof o.userData.layer==='string')native.add(o);});
  organ.parent?.getObjectByName('R4-F study rig')?.traverse(o=>{if(o instanceof T.Light)lights.add(o);});
  if(!native.has(shell)||!lights.size)throw Error('Floor needs native atlas sources and its ordinary light rig');
  if(!index||normalGeometry.groups.length||normalGeometry.drawRange.start!==0||normalGeometry.drawRange.count<index.count)
    throw Error('Floor needs the ordinary indexed atlas draw');
  // The receiver reflects the studio-lit tissue. Keep its own synthetic
  // diffuse return on the visible organ, not inside that first-order mirror.
  scene.add(bounce);
  // Only for the ordinary visitor's reference-strength beat. Its public
  // SceneCore.setBeat accepts BPM, not strength. Across ALL phases both
  // historical contraction signals are in [0,1]. From beat.ts's Y equation,
  // y' >= y - h*(.42*76*shortening + .58*maxRing) - (upper>0 ? 2.4 : 0).
  // Every triangle is affine between its deformed vertices. If all three
  // lower bounds exceed the nonzero receiver band it cannot contribute.
  // Since the mirror eye is BELOW the floor, any such hit is also farther
  // along that ray than a potential contributing hit, so cannot hide it.
  const c=cfg.heart.beat,travel=.42*76*c.longAxisShortening+.58*Math.max(c.ringToTipMm.sideWall,c.ringToTipMm.septum);
  const low=new Float64Array(p.count),ceiling=localTip-GAP+RISE+.30;
  // A visitor's signed atrial reservoir and larger shortening require its
  // own all-phase lower bound; keep the same physical receiver cutoff.
  const lowerY=organBeatProfiles.get(organ)?.floorLowerY;
  for(let i=0;i<low.length;i++){const y=p.getY(i);low[i]=lowerY?lowerY(y,travel):y-Math.max(0,Math.min(1,(y+57)/76))*travel-(y>7?2.4:0);}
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
      texel:{value:texel},tipXZ:{value:new T.Vector2()},floorY:{value:0},unit:{value:1},poolRing:{value:new T.Vector4()},poolReference:{value:new T.Vector3()},glassClip:{value:new T.Vector2(0,2)}},
    transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation,
    depthTest:true,depthWrite:false,toneMapped:false});
  const geom=new T.PlaneGeometry(EXTENT,EXTENT);geom.rotateX(-Math.PI/2);
  const plane=new T.Mesh(geom,material);plane.name='FI-4 rough floor · heart only';plane.visible=false;plane.raycast=()=>{};scene.add(plane);
  const up=new T.Vector3(0,1,0),eye=new T.Vector3(),forward=new T.Vector3(),cameraUp=new T.Vector3(),at=new T.Vector3();
  const clear=new T.Color(),origin=new T.Vector3();
  let enabled=false,disposed=false,samples=0,limit=Infinity,glass=false;
  let rig:ReturnType<typeof blackGlassRig>|undefined;
  let entrances:ReturnType<typeof createStudyEntrances>|undefined;
  const resolution=()=>Math.min(limit,glass?640:RESOLUTION);
  function select(on:boolean){
    if(glass===on){rig?.show(on);return;}
    glass=on;
    // One receiver and one target. Release stale attachments even when the
    // fallback has already made both looks the same size, since their colour
    // filters differ. Reallocate lazily at the next actual mirror sample.
    target.dispose();target.texture.minFilter=target.texture.magFilter=on?T.LinearFilter:T.NearestFilter;
    material.vertexShader=on?blackGlassVertex:vert;material.fragmentShader=on?blackGlass:frag;material.needsUpdate=true;
    if(on)rig??=blackGlassRig(scene);
    rig?.show(on);
  }
  const remove:T.Object3D[]=[];
  // What the mirror's last draw put on its target: read from the renderer's own list for that draw, after culling.
  const drawn:string[]=[];
  // An unrelated annotation may even be parented to the organ. Reflect
  // only identified atlas meshes and their original fixture lights, retaining
  // each ancestor's native visibility. Other painters must not enter this pass.
  function filter(o:T.Object3D){
    if(!o.visible)return;
    if((o instanceof T.Mesh&&!native.has(o))||o instanceof T.Sprite||o instanceof T.Line||o instanceof T.Points||
      (o instanceof T.Light&&!lights.has(o)&&!(glass&&(o===bounce||rig?.lights.has(o))))){
      o.visible=false;remove.push(o);return;
    }
    for(const kid of o.children)filter(kid);
  }
  function sample(r:T.WebGLRenderer,camera:T.PerspectiveCamera,fullIndex=false){
    plane.visible=false;bounce.visible=false;drawn.length=0;if(!enabled||disposed)return;
    const wanted=wantsBlackGlass();if(!wanted)select(false);
    scene.updateMatrixWorld(true);camera.updateWorldMatrix(true,false);
    const m=organ.matrixWorld.elements,scale=m[5],floorY=m[13]+(localTip-GAP)*scale;
    // Product uses an upright, uniformly scaled atlas. Do not silently use its
    // local bounds as world-up bounds if a future fixture tips it onto its side.
    if(scale<=0||Math.abs(m[1])+Math.abs(m[9])>1e-6||shell!.geometry!==normalGeometry||shell!.parent!==organ||!shell!.matrix.equals(identity)){rig?.show(false);return;}
    eye.setFromMatrixPosition(camera.matrixWorld);if(eye.y<=floorY){rig?.show(false);return;}
    select(wanted);
    if(glass&&rig){rig.mount.position.setFromMatrixPosition(organ.matrixWorld);rig.mount.scale.setScalar(scale);rig.mount.updateMatrixWorld(true);}
    bounce.position.copy(returnAt).applyMatrix4(organ.matrixWorld);
    bounce.intensity=310*scale*scale;bounce.distance=48*scale;bounce.visible=true;
    origin.set(p.getX(tip),localTip,p.getZ(tip)).applyMatrix4(organ.matrixWorld);
    material.uniforms.tipXZ.value.set(origin.x,origin.z);
    origin.setFromMatrixPosition(organ.matrixWorld);plane.position.set(origin.x,floorY,origin.z);plane.scale.setScalar(scale);plane.updateMatrixWorld(true);
    const h=Math.round(resolution()/Math.max(1,camera.aspect)),w=Math.round(h*camera.aspect);
    target.setSize(Math.max(1,w),Math.max(1,h));texel.set(1/target.width,1/target.height);
    const M=material.uniforms;M.floorY.value=floorY;M.unit.value=scale;
    const slots=glass?entranceSlots():null;if(slots)entrances??=createStudyEntrances(scene);
    const fitted=entrances?.fit(camera,floorY,slots);
    if(glass){const shader=fitted?entranceGlass:blackGlass;if(material.fragmentShader!==shader){material.fragmentShader=shader;material.needsUpdate=true;}
      if(fitted){M.entranceFeet={value:entrances!.footprints};M.orbFocus={value:Number(slots![0].hot)};}}
    if(glass){
      const fit=ringFit(),k=1/Math.tan(camera.fov*Math.PI/360);
      // Use the actually visible group, including an in-flight closing peel,
      // not a screen id or a borrowed tissue material/geometry.
      const open=organ.children.some(o=>o.visible&&o.name==='Structure / atlas section');
      const whole=open?(travellingWhole()??0):1;
      rig!.section(open,whole);M.glassClip.value.set(1-whole,reflectionEnd());
      if(fit)M.poolRing.value.fromArray(fit);else M.poolRing.value.set(0,0,0,0);
      // The reference camera never follows the orbit or visitor zoom. Its projection
      // defines one fixed conic on the world plane until the stage itself is fitted again.
      M.poolReference.value.set(290*Math.tan(35*Math.PI/360)*k,k/camera.aspect,k);
    }
    camera.getWorldDirection(forward).reflect(up);
    cameraUp.setFromMatrixColumn(camera.matrixWorld,1).normalize().reflect(up);
    mirror.position.set(eye.x,2*floorY-eye.y,eye.z);mirror.up.copy(cameraUp);
    mirror.lookAt(at.copy(mirror.position).add(forward));mirror.updateMatrixWorld(true);
    mirror.near=camera.near;mirror.far=camera.far;mirror.layers.mask=camera.layers.mask;
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.projectionMatrix.elements[8]*=-1; // mirrors the horizontal shutter/view offset
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
    vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);inv.copy(vp).invert();
    const lane=fitted?Math.max(slots![0].bandTop-.018,.5*(1+M.poolRing.value.y+M.poolRing.value.w)+.006):1;
    if(fitted){M.entranceEdge={value:lane+.010};M.entranceEnd={value:(1-slots![0].bottom)*.5};}
    const previous=r.getRenderTarget(),face=r.getActiveCubeFace(),mip=r.getActiveMipmapLevel(),bg=scene.background,original=shell!.geometry,
      alpha=r.getClearAlpha(),xr=r.xr.enabled,shadow=r.shadowMap.autoUpdate,auto=r.autoClear;
    r.getClearColor(clear);let completed=false;
    try{
      // The original geometry object, its index, vertex buffers, and root fit
      // are never edited. Only assign the index view for this one draw.
      if(!fullIndex&&!glass)shell!.geometry=cap;
      if(fitted)entrances!.root.visible=false;
      remove.length=0;filter(scene);scene.background=null;r.xr.enabled=false;r.shadowMap.autoUpdate=false;
      r.autoClear=false;r.setRenderTarget(target);r.setClearColor(0,0);r.clear(true,true,false);
      r.render(scene,mirror);samples++;
      const list=r.renderLists.get(scene,0),seen=new Set<T.Object3D>();
      for(const item of [...list.opaque,...list.transmissive,...list.transparent])if(!seen.has(item.object)){
        seen.add(item.object);drawn.push(item.object.name||item.object.type+'#'+item.object.id);}
      if(fitted){entrances!.root.visible=true;drawn.push(...entrances!.mirrorLane(r,mirror,target,lane+.010));entrances!.presented(slots,r.domElement);}
      completed=true;
    }finally{
      shell!.geometry=original;
      for(const o of remove)o.visible=true;remove.length=0;scene.background=bg;
      r.setRenderTarget(previous,face,mip);r.setClearColor(clear,alpha);r.xr.enabled=xr;r.shadowMap.autoUpdate=shadow;r.autoClear=auto;
      if(!completed){entrances?.clear();bounce.visible=false;rig?.show(false);drawn.length=0;}
    }
    plane.visible=true;
  }
  const identity=new T.Matrix4();
  return {get enabled(){return enabled},set enabled(on:boolean){enabled=on;if(!on){entrances?.clear();rig?.show(false);plane.visible=false;bounce.visible=false;drawn.length=0;}},
    /** Long side of the mirror's target in device px. The frame-rate fallback may lower it; nothing raises it. */
    get resolution(){return resolution()},set resolution(px:number){if(Number.isFinite(px)&&px>=1)limit=Math.round(px);},
    sample:(r:T.WebGLRenderer,camera:T.PerspectiveCamera)=>sample(r,camera),
    sampleFullIndexForProof:(r:T.WebGLRenderer,camera:T.PerspectiveCamera)=>sample(r,camera,true),
    describe(){return {enabled,visible:plane.visible,normal:[0,1,0],planeY:plane.position.y,restMinY:localTip,
      localGapMm:GAP,planeCenter:plane.position.toArray(),widthMm:EXTENT*plane.scale.x,target:[target.width,target.height],samples,drawn:[...drawn],
      capTriangles:kept.length/3,fullTriangles:index.count/3,bandCeiling:localTip-GAP+RISE,capCeiling:ceiling,lowestExcluded,
      virtualEye:mirror.position.toArray(),mirrorViewProjection:vp.toArray()};},
    dispose(){if(disposed)return;disposed=true;enabled=false;scene.remove(plane,bounce);bounce.dispose();geom.dispose();material.dispose();target.dispose();
      entrances?.dispose();rig?.dispose();
      // The cap owns its index ONLY; do not dispose the atlas's shared attributes.
      for(const key of Object.keys(cap.attributes))cap.deleteAttribute(key);cap.dispose();}
  };
}
