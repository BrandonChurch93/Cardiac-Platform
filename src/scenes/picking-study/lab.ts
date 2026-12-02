import * as T from "three";
import cfg from "../../../config/showcase.json";
import {makeAtlasHeart} from "../../world/heart";
import {beatSignals} from "../../world/heart/beat";
import {registerExterior,registrationPin,type Anchor,type XYZ} from "../../engine/registration/surface.mjs";
import {pacingSites} from "../../engine/index.mjs";
import {facePainter} from "./face-painter";

const canvas=document.querySelector("canvas")!,report=document.querySelector("#report")!,W=canvas.width,H=canvas.height;
const renderer=new T.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true,alpha:false});
renderer.setPixelRatio(1);renderer.setSize(W,H,false);renderer.toneMapping=T.AgXToneMapping;
const scene=new T.Scene();scene.background=new T.Color(0x171514);
const camera=new T.PerspectiveCamera(cfg.camera.fovDeg.max,W/H,1,1600);
const heart=makeAtlasHeart(T,scene,cfg);heart.resize(W/H);
// Deliberately nonidentity specimen transform: bounds, rays, world/local hits
// and saved anchors must all pass through this same matrix, not a root-scale guess.
heart.root.position.set(1.7,-.9,.8);heart.root.rotation.z=.035;
const outer=heart.organ.getObjectByName(registrationPin.mesh) as T.Mesh<T.BufferGeometry,T.Material>;
if(!outer)throw Error("Registration exterior is absent");
const reg=await registerExterior({positions:outer.geometry.getAttribute("position").array as Float32Array,
  indices:outer.geometry.index!.array as Uint32Array});
const ids=facePainter(renderer,heart.organ,cfg.heart.beat,W,H);
const origin=new T.Vector3(0,-2,0),sweep=new T.Vector3(0,1,0),base=new T.Vector3(...reg.frame.norm);
let frame=0,orbit=0,t=0,last:Record<string,unknown>|null=null,saved:Anchor|null=null;
let lastRay:T.Ray|null=null;
const cursor=document.querySelector<HTMLElement>("#cursor")!;
function pose(f:number,angle:number){
  if(!Number.isInteger(f)||!Number.isFinite(angle))throw Error("Invalid deterministic pose");
  frame=f;orbit=angle;t=f/cfg.film.fps;
  cursor.style.display="none";lastRay=null;last=null;
  const dir=base.clone().applyAxisAngle(sweep,angle*Math.PI/180);
  camera.position.copy(origin).addScaledVector(dir,252);camera.lookAt(origin);camera.updateMatrixWorld(true);
  heart.update(t);scene.updateMatrixWorld(true);renderer.setRenderTarget(null);renderer.render(scene,camera);ids.draw(camera,t);
  return {frame,seconds:t,orbit,signals:beatSignals(t,cfg.heart.beat),visible:ids.visible(),worldMatrix:outer.matrixWorld.toArray()};
}
function screen(world:T.Vector3){
  const p=world.clone().project(camera),rect=canvas.getBoundingClientRect();
  return {x:rect.left+(p.x+1)*rect.width/2,y:rect.top+(1-p.y)*rect.height/2,
    raster:[(p.x+1)*W/2,(1-p.y)*H/2],depth:p.z};
}
const deform=(rest:XYZ)=>heart.pointAtTime(new T.Vector3(...rest),t).toArray();
function projectAnchor(a:Anchor){
  const local=new T.Vector3(...reg.attached(a,deform)),world=local.clone().applyMatrix4(outer.matrixWorld);
  return {face:a.faceIndex,indices:a.indices,bary:a.bary,uv:a.uv,rest:a.rest,local:local.toArray(),world:world.toArray(),
    displacementMm:local.distanceTo(new T.Vector3(...a.rest)),cameraDistance:camera.position.distanceTo(world),screen:screen(world)};
}
function site(id:number){
  const s=pacingSites().find(s=>s.id===id);if(!s)throw Error("No such site");
  const a=reg.toSurface([s.u,s.v]);return a.ok?{...projectAnchor(a),site:id,ok:true}:{...a,site:id,uv:[s.u,s.v]};
}
function pick(event:PointerEvent){
  const rect=canvas.getBoundingClientRect(),rx=(event.clientX-rect.left)*W/rect.width,ry=(event.clientY-rect.top)*H/rect.height;
  const x=Math.floor(rx),y=Math.floor(ry);if(x<0||y<0||x>=W||y>=H)throw Error("Off canvas");
  // Recover the centre of the actual framebuffer sample, not the unrounded
  // continuous cursor position. Report that input quantization separately.
  const ndc=new T.Vector2((x+.5)/W*2-1,1-(y+.5)/H*2),raycaster=new T.Raycaster();
  raycaster.setFromCamera(ndc,camera);const ray=raycaster.ray;
  const gpu=ids.decode(x,y),cpu=ids.nearest(ray,t,camera);
  lastRay=ray.clone();
  cursor.style.display="block";cursor.style.left=100*(x+.5)/W+"%";cursor.style.top=100*(y+.5)/H+"%";
  const agree=(!gpu&&!cpu.best)||!!(gpu&&cpu.best&&gpu.layer.source.name===cpu.best.mesh&&gpu.face===cpu.best.face);
  const result:Record<string,unknown>={frame,seconds:t,orbit,trusted:event.isTrusted,pointerType:event.pointerType,
    client:[event.clientX,event.clientY],continuousRaster:[rx,ry],pixel:[x,y],centreQuantizationPx:Math.hypot(x+.5-rx,y+.5-ry),
    gpu:gpu?{id:gpu.id,mesh:gpu.layer.source.name,face:gpu.face,local:gpu.gpuLocal}:null,cpu,gpuCpuAgree:agree,chart:null};
  if(!agree)result.status="unresolved-raster-edge";
  else if(!gpu)result.status="background";
  else{
    const h=ids.mirrorHit(gpu.layer,gpu.face,ray,t);
    if(!h)result.status="unresolved-deformation";
    else if(h.local.distanceTo(new T.Vector3(...gpu.gpuLocal))>cfg.checks.beatMirrorMm)result.status="gpu-mirror-disagreement";
    else{
      result.indices=h.indices;result.deformedTriangle=h.tri;result.visibleLocal=h.local.toArray();result.visibleWorld=h.world.toArray();
      result.gpuMirrorLocalMm=h.local.distanceTo(new T.Vector3(...gpu.gpuLocal));
      result.bary=h.bary;result.incomingLocalRay=h.dir.toArray();result.hitDistanceMm=ray.origin.distanceTo(h.world);
      if(gpu.layer.source!==outer)result.status="visible-unregistered-mesh";
      else{
        const a=reg.fromDeformedFace(gpu.face,h.local.toArray(),h.tri,h.dir.toArray());
        if(!a.ok){result.status="visible-chart-rejected";result.engineReason=a.reason;}
        else{
          const check=reg.fromRest(a.rest);if(!check.ok)throw Error("Accepted chart did not invert");
          const p=projectAnchor(a);const screenPx=p.screen.raster;
          result.status="accepted";result.chart={uv:a.uv,rest:a.rest,indices:a.indices,face:a.faceIndex,bary:a.bary};
          result.roundTrip={localMm:new T.Vector3(...p.local).distanceTo(h.local),worldMm:new T.Vector3(...p.world).distanceTo(h.world),
            targetPixelPx:Math.hypot(screenPx[0]-(x+.5),screenPx[1]-(y+.5)),inverseUvMm:Math.hypot(a.uv[0]-check.uv[0],a.uv[1]-check.uv[1])};
          saved=a;
        }
      }
    }
  }
  last=result;report.textContent=JSON.stringify({frame,orbit,status:result.status,triangle:gpu?.face??null,reason:result.engineReason??null,
    chart:result.chart?(result.chart as {uv:number[]}).uv:null,trusted:event.isTrusted},null,2);
}
/** Test witness only: follow the *same actual pointer sample ray* farther
 * into the scene after selection. Never participates in picking or fallback. */
function targetDepth(id:number){
  if(!lastRay||!last)throw Error("No current pointer sample");
  const s=pacingSites().find(p=>p.id===id);if(!s)throw Error("Unknown site");
  const a=reg.toSurface([s.u,s.v]);if(!a.ok)return a;
  const pos=outer.geometry.getAttribute("position");
  const [v0,v1,v2]=a.indices.map(j=>heart.pointAtTime(new T.Vector3().fromBufferAttribute(pos,j),t).applyMatrix4(outer.matrixWorld));
  const pt=lastRay.intersectTriangle(v0,v1,v2,false,new T.Vector3());if(!pt)return {ok:false,reason:"sample-misses-target-face",face:a.faceIndex};
  const targetDistance=lastRay.origin.distanceTo(pt),visibleDistance=(last.cpu as ReturnType<typeof ids.nearest>).best?.distance??null;
  return {ok:true,targetFace:a.faceIndex,targetDistance,visibleDistance,depthGapMm:visibleDistance===null?null:targetDistance-visibleDistance,
    targetFrontFacing:new T.Vector3().crossVectors(v1.clone().sub(v0),v2.clone().sub(v0)).dot(lastRay.direction)<0,
    world:pt.toArray(),faceBary:T.Triangle.getBarycoord(pt,v0,v1,v2,new T.Vector3())!.toArray()};
}
function vessels(visible:boolean){heart.vessels.visible=visible;return pose(frame,orbit)}
/** Fixture-only positive-control discovery. Unlike pick(), this compares two
 * drawn scenes to locate an actual native branch over an already mapped face.
 * It only proposes a stimulus. Real pointerdown events must then verify both. */
function findBranchStimulus(){
  vessels(false);const coveredOff=ids.idImage();vessels(true);const coveredOn=ids.idImage();vessels(false);
  const [x0,y0,x1,y1]=reg.boundsUV,base=ids.baseFor(outer),rect=canvas.getBoundingClientRect();
  for(let v=y0;v<=y1;v++)for(let u=x0;u<=x1;u++){
    const a=reg.toSurface([u,v]);if(!a.ok)continue;
    const p=projectAnchor(a),[x,y]=p.screen.raster.map(Math.floor);
    if(x<2||y<2||x>=W-2||y>=H-2||coveredOff(x,y)!==base+a.faceIndex||coveredOn(x,y)===coveredOff(x,y))continue;
    let stable=true;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(coveredOff(x+i,y+j)===coveredOn(x+i,y+j))stable=false;
    if(stable)return {x:rect.x+(x+.5)/W*rect.width,y:rect.y+(y+.5)/H*rect.height,uv:a.uv,expectedFace:a.faceIndex,pixel:[x,y]};
  }
  return null;
}
canvas.addEventListener("pointerdown",pick);
document.querySelector("#step")!.addEventListener("click",()=>pose(frame+1,orbit));
document.querySelector("#orbit")!.addEventListener("click",()=>pose(frame,orbit+15));
document.querySelector("#reset")!.addEventListener("click",()=>pose(0,0));
pose(0,0);report.textContent="Ready. A visible hit outside the registered chart is rejected.";
Object.assign(window,{pickingStudy:{pose,site,targetDepth,vessels,findBranchStimulus,last:()=>last,projectSaved:()=>saved?projectAnchor(saved):null,
  info:()=>({pin:registrationPin,sites:pacingSites().map(s=>({id:s.id,ok:site(s.id).ok})),frame,orbit,W,H,
    faces:ids.visible(),fps:cfg.film.fps,framebuffer:renderer.getContext().getParameter(renderer.getContext().VERSION)})}});
