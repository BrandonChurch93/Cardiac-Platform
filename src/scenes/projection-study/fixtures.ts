// Isolated numerical poses for verification only. No SceneCore construction,
// canvas, scene draw, RAF, product wiring or semantic landmark invention.
import {Euler,Matrix4,PerspectiveCamera,Quaternion,Vector3} from 'three';
import cfg from '../../../config/showcase.json';
import {samples} from '../../core/sampling';
import {beatSignals} from '../../world/heart/beat';
import {caseId} from '../../engine/index.mjs';
import {registrationPin} from '../../engine/registration/surface.mjs';
import {readPinnedExterior} from '../../engine/registration/read-atlas.mjs';
import {registrationHash,type Sample,type Stamp,type Target} from './contract';
import type {Rect} from './geometry';

const bc=cfg.heart.beat;
export function pinnedGeometry(){
  const {positions,indices}=readPinnedExterior();
  if(!(positions instanceof Float32Array)||!(indices instanceof Uint32Array))throw Error('Incorrect reference accessor type');
  return {positions,indices};
}
export function fixture(opts:Partial<{
  frame:number;drawId:number;screen:Stamp['screen'];selection:string;rect:Rect;dpr:number;
  pose:'home-reconstruction'|'patch-facing';patchNormal:readonly number[];world:Matrix4;
  bpm:number;strength:number;azimuth:number;near:number;far:number;
}>={}){
  const {frame=19,drawId=1,screen='PL-2',selection=screen==='PL-2'?'v2':'findings',
    rect={left:51.25,top:83.125,width:683.75,height:479.375},dpr=1.5,pose='home-reconstruction',
    bpm=bc.restBpm,strength=bc.referencePumpingStrength,azimuth=0,near=1,far=1600}=opts;
  const stamp:Stamp={canvasId:'offline-test-canvas',drawId,frame,layoutEpoch:1,selectionRevision:1,caseId,screen,selection};
  const raster=[Math.round(rect.width*dpr),Math.round(rect.height*dpr)] as const;
  const aspect=raster[0]/raster[1],cam=new PerspectiveCamera(cfg.camera.fovDeg.max,aspect,near,far);
  const z=290*Math.tan(35*Math.PI/360)/Math.tan(cam.fov*Math.PI/360);
  if(pose==='patch-facing'){
    if(!opts.patchNormal)throw Error('Use measured chart normal for the fixture');
    const center=new Vector3(0,-2,0),dir=new Vector3().fromArray(opts.patchNormal).applyAxisAngle(new Vector3(0,1,0),azimuth);
    cam.position.copy(center).addScaledVector(dir,252);cam.lookAt(center);
  }else{
    cam.position.set(z*Math.sin(azimuth),0,z*Math.cos(azimuth));cam.lookAt(0,0,0);
  }
  const [rec]=samples(frame,1,cfg.film.fps,cfg.capture.shutterDeg);
  cam.setViewOffset(...raster,rec.x,rec.y,...raster);cam.updateMatrixWorld(true);
  const scale=cfg.heart.lengthMm/120*Math.min(1,aspect/.79);
  const world=opts.world?.clone()??new Matrix4().makeScale(scale,scale,scale);
  const signal=beatSignals(rec.t,bc,bpm,strength);
  const sample:Sample={provenance:'offline-fixture',stamp,index:0,count:1,t:rec.t,...signal,bpm,strength,
    projection:cam.projectionMatrix.toArray(),view:cam.matrixWorldInverse.toArray(),model:world.toArray(),
    mechanics:[bc.tipTurnDeg*Math.PI/180,bc.baseTurnDeg*Math.PI/180,bc.longAxisShortening,bc.ringToTipMm.septum,bc.ringToTipMm.sideWall],
    visibleMeshes:[registrationPin.mesh],drawPolicy:'full-opaque-front-shell',raster,contentBox:rect};
  return {stamp,sample,cam,world};
}
export const tiltedWorld=()=>new Matrix4().compose(new Vector3(1.7,-.9,.8),
  new Quaternion().setFromEuler(new Euler(.03,-.08,.035)),new Vector3(.94,1.02,1.05));
export function target(stamp:Stamp,ref:Target['ref']):Target{
  return {stamp,ref,mesh:registrationPin.mesh,space:registrationPin.space,surfaceHash:registrationPin.glbSha256,registrationHash};
}
