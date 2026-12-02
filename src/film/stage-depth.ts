import * as T from 'three';
import {createStageTransferStudy} from './stage-scene';
import {transferFrames as f} from './stage-transfer';
import type {Source,Destination} from './stage-layout';

function box(points:Float64Array){
  const b=new T.Box3(),p=new T.Vector3();
  for(let i=0;i<points.length;i+=3)b.expandByPoint(p.fromArray(points,i));return b;
}
/** Isolated, CPU-only collision study. The visitor has no support mesh. This
 * bounded, horizontal private face is fitted ONCE, not re-fitted to each beat.
 * The authored depth/lift are study choices, not recovered room coordinates. */
export function createStageDepthStudy(source:Source,destination:Destination){
  const base=createStageTransferStudy(source,destination),points=new Float64Array(3*base.vertexCount);
  const {scene}=base,c={...destination.canvas},{w,h}=source.viewport;
  const organ=scene.getObjectByName('Registered specimen')!,parent=organ.parent!;
  const carrier=new T.Group();carrier.name='Private F-05 physical carrier';parent.add(carrier);carrier.add(organ);
  base.seek(f.contact,points);
  const terminal=box(points),floor=terminal.min.y,extent=terminal.getSize(new T.Vector3());
  const lo=terminal.min,hi=terminal.max,v=(x:number,z:number)=>new T.Vector3(x,floor,z);
  const A=v(lo.x,lo.z),B=v(lo.x,hi.z),C=v(hi.x,hi.z),D=v(hi.x,lo.z);
  const support=[new T.Triangle(A,B,C),new T.Triangle(A,C,D)]; // +Y winding
  const plane=new T.Plane(new T.Vector3(0,1,0),-floor);
  const sourcePose=base.seek(f.release,points).pose,releaseBox=box(points);
  const native=base.camera.clone();
  native.updateProjectionMatrix();native.updateMatrixWorld();
  const camera=native.clone(),optics=native.projectionMatrix.clone(),Z=native.position.z;
  // Half of the specimen's measured thickness toward the eye; no observed
  // card Z exists. Back-project the release registration through neutral optics.
  const startZ=extent.z/2,peakLift=extent.y/4;
  const originX=c.x+c.w/2,originY=c.y+c.h/2,tan=Math.tan(native.fov*Math.PI/360);
  const xAt=(x:number,z:number)=>(x-originX)*2/c.w*(Z-z)*tan*native.aspect;
  const yAt=(y:number,z:number)=>(originY-y)*2/c.h*(Z-z)*tan;
  const startY=yAt(sourcePose.scale*originY+sourcePose.ty,startZ);
  const startScale=sourcePose.scale*(Z-startZ)/Z;
  const startGap=startY+startScale*releaseBox.min.y-floor;
  if(!(startZ>0&&startZ<Z&&startGap>0)){base.dispose();throw Error('Release cannot clear private support');}
  const p=new T.Vector3(),clip=new T.Matrix4();let closed=false;
  return {scene,camera,carrier,
    // Copies: consumers cannot move the fixed face through a returned triangle.
    getSupport:()=>support.map(t=>t.clone()),
    seek(frame:number){
      if(closed||!Number.isInteger(frame)||frame<f.first||frame>f.contact)throw RangeError('Outside open F-05 depth study');
      carrier.position.set(0,0,0);carrier.scale.setScalar(1);scene.updateMatrixWorld(true);
      const {pose,exterior}=base.seek(frame,points),q=pose.progress,minY=box(points).min.y;
      const z=(1-q)*startZ,k=pose.scale*(Z-z)/Z;
      const gap=(1-q)*startGap+4*q*(1-q)*peakLift;
      const x=xAt(pose.scale*originX+pose.tx,z),y=floor+gap-k*minY;
      carrier.position.set(x,y,z);carrier.scale.setScalar(k);scene.updateMatrixWorld(true);
      // At release sightlines coincide with the old card registration. The
      // camera stops tracking as the carrier travels; intermediate vertices
      // retain real depth parallax. At contact the camera is exactly neutral.
      camera.position.copy(native.position).multiplyScalar(k).add(carrier.position).lerp(native.position,q);
      camera.updateMatrixWorld();camera.projectionMatrix.copy(optics);
      let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity,clearance=Infinity;
      const lowest=new T.Vector3();
      for(let i=0;i<points.length;i+=3){
        p.fromArray(points,i).applyMatrix4(carrier.matrixWorld);
        const distance=plane.distanceToPoint(p);if(distance<clearance){clearance=distance;lowest.copy(p);}
        p.project(camera);const px=c.x+c.w*(1+p.x)/2,py=c.y+c.h*(1-p.y)/2;
        left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);
      }
      // Keep the accepted bounding rectangle, not a second fabricated mesh.
      // This affine lens adjustment changes no world distance or z ordering.
      const sx=exterior.w*pose.scale/(right-left),sy=exterior.h*pose.scale/(bottom-top);
      const tx=exterior.x*pose.scale+pose.tx-sx*left,ty=exterior.y*pose.scale+pose.ty-sy*top;
      clip.makeScale(sx*c.w/w,sy*c.h/h,1).setPosition(2*(sx*originX+tx)/w-1,1-2*(sy*originY+ty)/h,0);
      camera.projectionMatrix.multiplyMatrices(clip,optics);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      return {frame,phase:pose.phase,clearanceMm:clearance,lowestMm:lowest.toArray(),
        overPrivateFace:lowest.x>=lo.x&&lowest.x<=hi.x&&lowest.z>=lo.z&&lowest.z<=hi.z};
    },dispose(){if(!closed)base.dispose();closed=true;}
  };
}
