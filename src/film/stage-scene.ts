import * as T from 'three';
import {config} from '../app/routes';
import {makeFilmAtlas} from './atlas-fixture';
import {filmBeatCycles} from './beat-clock';
import {beatSignals,deformPoint} from '../world/heart/beat';
import {verifyRegistration,type Source,type Destination} from './stage-layout';
import {transferAt,transferFrames} from './stage-transfer';

/** Private F-05 geometric study only: no renderer, live DOM mutations, stage
 * navigation, global, picture API or clearance. The source is a CSS emblem,
 * not patient geometry. The moving object is the existing atlas study. */
export function createStageTransferStudy(source:Source,destination:Destination){
  verifyRegistration(source,destination);
  const emblem={...source.interior},c={...destination.canvas},{w,h}=source.viewport;
  const aspect=destination.buffer.w/destination.buffer.h,fov=config.camera.fovDeg.max;
  // Neutral, untouched visitor fit (no drag, zoom or forced film framing).
  const stage=new T.PerspectiveCamera(fov,aspect,1,1600);
  stage.position.z=290*Math.tan(35*Math.PI/360)/Math.tan(fov*Math.PI/360);stage.updateMatrixWorld();
  const camera=stage.clone(),scene=new T.Scene(),atlas=makeFilmAtlas(T,scene,config,{heavy:false});
  atlas.resize(aspect);scene.updateMatrixWorld(true);
  const meshes:T.Mesh<T.BufferGeometry>[]=[];
  scene.traverseVisible(o=>{if(o instanceof T.Mesh)meshes.push(o);});
  if(meshes.length!==1||meshes[0].name!=='Fused epicardium and outflow walls'){
    atlas.dispose();throw Error('Re-register changed visible atlas geometry');
  }
  const mesh=meshes[0],positions=mesh.geometry.getAttribute('position');
  const ids=new Uint32Array(new Set(mesh.geometry.getIndex()!.array));
  const p=new T.Vector3(),affine=new T.Matrix4(),mechanics=config.heart.beat;
  let closed=false;
  return {scene,camera,vertexCount:ids.length,seek(frame:number,worldOut?:Float64Array){
    if(closed||!Number.isInteger(frame)||frame<transferFrames.first||frame>transferFrames.contact)throw RangeError('Outside open F-05 study');
    if(worldOut&&worldOut.length!==ids.length*3)throw RangeError('Wrong atlas coordinate buffer');
    const seconds=frame/config.film.fps;
    atlas.update(seconds);
    // Same physical endpoints as the film fixture; oracle tests read the actual
    // material uniform independently and project the pinned original GLB.
    const signal=beatSignals(filmBeatCycles(frame)*60/mechanics.restBpm,
      {...mechanics,upperLeadMs:(filmBeatCycles((seconds+mechanics.upperLeadMs/1000)*config.film.fps)-filmBeatCycles(frame))*60000/mechanics.restBpm});
    let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
    let offset=0;
    for(const i of ids){
      p.fromBufferAttribute(positions,i);deformPoint(p,mechanics,signal,p).applyMatrix4(mesh.matrixWorld);
      if(worldOut){p.toArray(worldOut,offset);offset+=3;}
      p.project(stage);
      const x=c.x+c.w*(1+p.x)/2,y=c.y+c.h*(1-p.y)/2;
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
    const exterior={x:l,y:t,w:r-l,h:b-t};
    const pose=transferAt(frame,emblem,exterior),{scale:s,tx,ty}=pose;
    // Embed the real stage projection into the film viewport, then apply the
    // screen-space similarity. z/w are untouched: no fabricated floor plane.
    affine.makeScale(s*c.w/w,s*c.h/h,1).setPosition(2*(s*(c.x+c.w/2)+tx)/w-1,1-2*(s*(c.y+c.h/2)+ty)/h,0);
    camera.projectionMatrix.multiplyMatrices(affine,stage.projectionMatrix);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    return {frame,exterior,pose,vertexCount:ids.length};
  },dispose(){if(!closed)atlas.dispose();closed=true;}};
}
