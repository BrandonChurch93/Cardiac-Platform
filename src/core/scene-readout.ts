import {Matrix4,Vector3,type BufferGeometry,type Mesh,type Object3D,type PerspectiveCamera} from 'three';
import type {FallbackKind} from './rate-fallback';

/** The read-only scene readout, contract version 1.
 *
 * `document.getElementById('priorbeat-heart').priorbeatReadout()` returns a
 * fresh plain object describing the frame that was drawn last. It reads the
 * live camera, meshes, canvas and host that drew it. It draws nothing, writes
 * nothing and starts no timer; nothing in the product reads it.
 *
 * Units. Positions: CSS px in viewport coordinates. Depths: mm from the camera
 * along the view axis. Buffer sizes: device px. Angles: degrees.
 * - camera.azimuth: 0 is the front view; positive moves the camera to the
 *   viewer's right (+x). camera.elevation: positive is above the heart.
 *   camera.focusDepth: depth of the point the camera is aimed at.
 * - frame.beatPhase: fraction of the beat cycle at the drawn frame's time.
 * - frame.beatScale: RECOMPUTED BY THE PRODUCT FROM ITS BEAT FORMULA. It is
 *   not a read of the drawn frame. It is recomputed on the CPU from a copy of
 *   the beat formula; the copy and the shader text are compared by test; what
 *   the GPU computes is not checked here. The value is the heart's length
 *   along its own long axis divided by that length at rest (1 at rest, under
 *   1 in contraction). The copy is `deformPoint`, the shader text is
 *   `heartDeform` (both in src/world/heart/beat.ts), the test is
 *   beat-mirror.test.ts. The copy is applied to the drawn meshes' vertices at
 *   the drawn frame's time. The same holds for heart.outline: the camera, the
 *   canvas box and the meshes are the live ones; the beat is the copy.
 * - frame.frozen: true while the scene's clock does not advance: a fixed
 *   study frame (?studyFrame=N). It is false under reduced motion, where the
 *   beat and the wave run on the same clock as in moving mode.
 * - heart.outline [l,t,r,b]: the box around every drawn heart vertex at ONE
 *   time, that of the frame last drawn to the canvas. It is not clipped to
 *   the canvas or the viewport. It is null when that frame was blended from
 *   more than one shutter sample (quality.samples > 1), which no visitor tier
 *   in use does. heart.centre: the centre of that box. heart.depth: depth of
 *   the centre of the drawn heart's bounding box in the room.
 * - canvas.pixelRatio: the ratio the scene applied when it sized the buffer.
 * - quality.log: the frame-rate fallback's steps, in the order taken; array
 *   order is the only order. from and to are a pixel ratio, or the long side
 *   of the reflection's buffer in device px. atFrame is the index of the
 *   first frame drawn with the step applied. quality.fallbackStep is the
 *   log's length. On a page whose clock does not advance the log is empty.
 * - quality.minFps is `perf.minFps`. quality.stepBelowFps is the rate in
 *   force under which a step is taken: 1000 / (1000 / minFps +
 *   `perf.fallback.toleranceMs`). The rate compared with it is the mean
 *   interval of one window of animation callbacks. A window is
 *   `perf.probeFrames` (90) intervals, or 3000 ms with at least 5 intervals,
 *   whichever comes first; a new window starts after every step and whenever
 *   the scene is hidden, off screen, resized or still. Both keys were added
 *   on the lead's condition of 3:53 PM MT, 4 December 2026.
 * - quality.tier is the level from `perf.tiers` the scene runs at. The
 *   fallback does not change it.
 * - floor.enabled: the floor's mirror pass ran for the frame last drawn, and
 *   its plane was drawn with that frame. floor.drawn: every object that pass
 *   drew onto the reflection's target, read from the renderer's own list for
 *   that draw; an object with no name is its type and scene id ("Mesh#41").
 *   floor.targetSize: the reflection target's size in device px.
 *   floor.planeDepthAtHeart: floor depth is taken along the view ray through
 *   the lowest drawn point of the heart; it is farther than the heart only if
 *   the heart stands above the floor as seen from the camera. That point is
 *   the drawn heart vertex lowest on screen (the bottom of heart.outline);
 *   the value is the depth of the point where the ray from the camera through
 *   it meets the floor's plane, and null when that ray does not meet the
 *   plane in front of the camera. When the pass did not run: enabled false,
 *   depth and size null, drawn empty.
 * - depthOrder.floor is floor.planeDepthAtHeart. depthOrder.heart is the
 *   depth of that same lowest drawn point of the heart, so floor and heart
 *   are compared on one view ray: the heart covers its reflection there when
 *   floor is greater than heart. It is not heart.depth, which is the depth of
 *   the centre; the tip of a heart that leans toward the camera is nearer
 *   than its centre. (One line to change if the lead rules otherwise.)
 * - depthOrder.room: null means the scene holds no room object. If one is
 *   ever added, the value is its view depth in the unit of heart.depth.
 *   depthOrder.floor is null on a frame where the floor pass did not run.
 * A part that does not exist is null, or false, or empty. Nothing is invented
 * for a scene that is broken. */

export interface ReadoutLogEntry {step:number;kind:FallbackKind;from:number;to:number;atFrame:number}
export interface ReadoutV1 {
  version:1;
  frame:{index:number|null;beatPhase:number|null;beatScale:number|null;frozen:boolean};
  canvas:{backing:[number,number]|null;cssBox:[number,number,number,number]|null;pixelRatio:number|null};
  quality:{tier:string|null;samples:number|null;fallbackStep:number;log:ReadoutLogEntry[];minFps:number|null;stepBelowFps:number|null};
  heart:{outline:[number,number,number,number]|null;centre:[number,number]|null;depth:number|null};
  camera:{fovDeg:number|null;azimuth:number|null;elevation:number|null;focusDepth:number|null};
  floor:{enabled:boolean;planeDepthAtHeart:number|null;targetSize:[number,number]|null;drawn:string[]};
  depthOrder:{room:null;floor:number|null;heart:number|null};
  light:{active:boolean;screen:[number,number]|null;onTissue:boolean;nearestPanel:string|null;othersDim:number}|null;
  anchors:{id:string;scenePoint:[number,number,number];screen:[number,number]|null;depth:number|null;facing:boolean}[]|null;
  route:{screen:string|null;section:string|null;heartState:string|null;renderedState:string|null};
}

type Deform=(p:Vector3,seconds:number,out:Vector3)=>Vector3;
export interface HeartSource {organ:Object3D;pointAtTime:Deform;describe():{restBpm?:number}}
export interface FloorSource {describe():{enabled:boolean;visible:boolean;planeY:number;target:number[];drawn:string[]}}
export interface CoreSource {
  camera?:PerspectiveCamera;lastFrame?:number;
  info?():{samples?:number;visitorTier?:string;fps?:number};
  setView?():{center:number[]};
}
export interface ReadoutSources {
  host:{dataset:Record<string,string|undefined>};
  canvas:{width:number;height:number;getBoundingClientRect():{left:number;top:number;width:number;height:number}};
  core:CoreSource;
  heart():HeartSource|undefined;
  floor():FloorSource|undefined;
  quality():{pixelRatio:number|null;log:readonly ReadoutLogEntry[];minFps:number|null;stepBelowFps:number|null};
  frozen():boolean;
  fps:number;
}

const finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);
const deg=(r:number)=>r*180/Math.PI;
const shown=(o:Object3D|null)=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
/** The same test the floor's mirror pass uses to tell heart tissue from anything else parented to it. */
export const isHeartMesh=(o:Object3D):o is Mesh<BufferGeometry>=>(o as Mesh).isMesh===true&&
  o.userData.restSpace==='heart-local millimetres'&&typeof o.userData.layer==='string';

export function drawnHeartMeshes(organ:Object3D){
  const out:Mesh<BufferGeometry>[]=[];
  organ.traverse(o=>{if(isHeartMesh(o)&&shown(o)&&o.geometry?.getAttribute('position'))out.push(o);});
  return out;
}

export interface HeartMeasure {
  /** Normalised device coordinates, x right and y up. */
  ndc:{minX:number;minY:number;maxX:number;maxY:number}|null;
  /** Centre of the drawn heart's bounding box in the room, mm. */
  centre:Vector3|null;
  depth:number|null;
  /** The drawn vertex lowest on screen, in the room, mm. */
  lowest:Vector3|null;
  /** Deformed over rest length along the heart's own long axis. */
  scale:number|null;
  vertices:number;
}
/** Reads matrices as the last render left them. Updates none. */
export function measureHeart(meshes:readonly Mesh<BufferGeometry>[],deform:Deform,seconds:number,camera:PerspectiveCamera):HeartMeasure{
  const v=new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements;
  const rest=new Vector3(),moved=new Vector3(),world=new Vector3(),lowest=new Vector3();
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,vertices=0;
  const lo=new Vector3(Infinity,Infinity,Infinity),hi=new Vector3(-Infinity,-Infinity,-Infinity);
  let restLo=Infinity,restHi=-Infinity,movedLo=Infinity,movedHi=-Infinity;
  for(const mesh of meshes){
    const position=mesh.geometry.getAttribute('position');
    for(let i=0;i<position.count;i++){
      rest.fromBufferAttribute(position,i);deform(rest,seconds,moved);
      restLo=Math.min(restLo,rest.y);restHi=Math.max(restHi,rest.y);movedLo=Math.min(movedLo,moved.y);movedHi=Math.max(movedHi,moved.y);
      world.copy(moved).applyMatrix4(mesh.matrixWorld);lo.min(world);hi.max(world);vertices++;
      // Behind the eye a projection means nothing, and such a vertex is never drawn.
      const w=v[3]*world.x+v[7]*world.y+v[11]*world.z+v[15];
      if(!(w>0))continue;
      const x=(v[0]*world.x+v[4]*world.y+v[8]*world.z+v[12])/w,y=(v[1]*world.x+v[5]*world.y+v[9]*world.z+v[13])/w;
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);if(y<minY){minY=y;lowest.copy(world);}
    }
  }
  if(!vertices)return {ndc:null,centre:null,depth:null,lowest:null,scale:null,vertices:0};
  const centre=lo.clone().add(hi).multiplyScalar(.5),depth=viewDepth(centre,camera);
  return {ndc:[minX,maxX,minY,maxY].every(finite)?{minX,minY,maxX,maxY}:null,centre:[centre.x,centre.y,centre.z].every(finite)?centre:null,
    depth:finite(depth)?depth:null,lowest:finite(minY)&&[lowest.x,lowest.y,lowest.z].every(finite)?lowest:null,scale:restHi>restLo&&finite(movedHi-movedLo)?(movedHi-movedLo)/(restHi-restLo):null,vertices};
}
/** mm in front of the camera along its view axis. */
export function viewDepth(point:Vector3,camera:PerspectiveCamera){
  const e=camera.matrixWorldInverse.elements;
  return -(e[2]*point.x+e[6]*point.y+e[10]*point.z+e[14]);
}
/** Depth of the point where the ray from the camera through `through` meets the level plane at height `planeY`;
 * null when the ray runs level, or meets the plane behind the camera. */
export function planeDepthAlongRay(camera:PerspectiveCamera,through:Vector3,planeY:number){
  const e=camera.matrixWorld.elements,eye=new Vector3(e[12],e[13],e[14]),ray=through.clone().sub(eye),along=(planeY-eye.y)/ray.y;
  if(!finite(along)||!(along>0))return null;
  const depth=viewDepth(eye.addScaledVector(ray,along),camera);
  return finite(depth)&&depth>0?depth:null;
}
export function cameraAngles(camera:PerspectiveCamera){
  const e=camera.matrixWorld.elements,fx=-e[8],fy=-e[9],fz=-e[10];
  return {azimuth:deg(Math.atan2(-fx,-fz)),elevation:deg(Math.asin(Math.max(-1,Math.min(1,-fy)))),forward:new Vector3(fx,fy,fz),
    position:new Vector3(e[12],e[13],e[14])};
}
const text=(value:string|undefined)=>typeof value==='string'?value:null;

export function readScene(source:ReadoutSources):ReadoutV1{
  const {core,host,canvas}=source,camera=core.camera,info=core.info?.(),index=finite(core.lastFrame)?core.lastFrame:null;
  const rect=canvas.getBoundingClientRect(),box:[number,number,number,number]|null=
    [rect.left,rect.top,rect.width,rect.height].every(finite)?[rect.left,rect.top,rect.width,rect.height]:null;
  const quality=source.quality(),log=quality.log.map(entry=>({...entry}));
  const heart=source.heart(),frozen=source.frozen();
  const out:ReadoutV1={version:1,
    frame:{index,beatPhase:null,beatScale:null,frozen},
    canvas:{backing:finite(canvas.width)&&finite(canvas.height)?[canvas.width,canvas.height]:null,cssBox:box,pixelRatio:quality.pixelRatio},
    quality:{tier:info?.visitorTier??null,samples:info?.samples??null,fallbackStep:log.length,log,minFps:quality.minFps,stepBelowFps:quality.stepBelowFps},
    heart:{outline:null,centre:null,depth:null},
    camera:{fovDeg:null,azimuth:null,elevation:null,focusDepth:null},
    floor:{enabled:false,planeDepthAtHeart:null,targetSize:null,drawn:[]},depthOrder:{room:null,floor:null,heart:null},light:null,anchors:null,
    route:{screen:text(host.dataset.screen),section:text(host.dataset.section),heartState:text(host.dataset.heartState),renderedState:text(host.dataset.renderedState)}};
  let lowest:Vector3|null=null;
  if(index!==null&&heart){
    const bpm=heart.describe().restBpm,count=info?.samples??1,t=index/source.fps;
    if(finite(bpm)){const cycles=t*bpm/60;out.frame.beatPhase=cycles-Math.floor(cycles);}
    if(camera&&count===1){
      const measured=measureHeart(drawnHeartMeshes(heart.organ),heart.pointAtTime,t,camera);lowest=measured.lowest;
      out.frame.beatScale=measured.scale;out.heart.depth=measured.depth;
      if(measured.ndc&&box){
        const [l,top,w,h]=box,n=measured.ndc;
        out.heart.outline=[l+(n.minX+1)/2*w,top+(1-n.maxY)/2*h,l+(n.maxX+1)/2*w,top+(1-n.minY)/2*h];
        out.heart.centre=[(out.heart.outline[0]+out.heart.outline[2])/2,(out.heart.outline[1]+out.heart.outline[3])/2];
      }
    }
  }
  if(camera){
    const a=cameraAngles(camera),aim=core.setView?.().center;
    out.camera={fovDeg:camera.fov,azimuth:a.azimuth,elevation:a.elevation,
      focusDepth:aim&&aim.length===3&&aim.every(finite)?viewDepth(new Vector3(aim[0],aim[1],aim[2]),camera):null};
  }
  // The floor: only what its pass did for the last drawn frame. A pass that did not run reports nothing drawn.
  const floor=source.floor()?.describe();
  if(floor?.enabled&&floor.visible){
    const size=floor.target,under=camera&&lowest&&finite(floor.planeY)?planeDepthAlongRay(camera,lowest,floor.planeY):null;
    out.floor={enabled:true,planeDepthAtHeart:under,
      targetSize:size.length===2&&size.every(finite)?[size[0],size[1]]:null,drawn:[...floor.drawn]};
    out.depthOrder.floor=out.floor.planeDepthAtHeart;
  }
  out.depthOrder.heart=camera&&lowest?viewDepth(lowest,camera):null;
  return out;
}
