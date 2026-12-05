import type {PerspectiveCamera,Vector3} from 'three';

/** The view's two measures of length: how far a point stands in front of the eye, and how many CSS px one mm takes there.
 * They stand in a module of their own so that the scene's own code (the drag: heart-drag.ts) and the readout (scene-readout.ts)
 * both take them from here: nothing in the product reads the readout or imports its module but the file that installs it. */

/** mm in front of the camera along its view axis. */
export function viewDepth(point:Vector3,camera:PerspectiveCamera){
  const e=camera.matrixWorldInverse.elements;
  return -(e[2]*point.x+e[6]*point.y+e[10]*point.z+e[14]);
}
/** CSS px to one mm, across the view, at `depth` mm in front of the eye. The picture's px are square, so one number serves both ways. */
export function pxPerMm(camera:PerspectiveCamera,depth:number,cssHeight:number){
  const across=2*Math.tan(camera.fov*Math.PI/360)*depth,out=cssHeight/across;
  return depth>0&&across>0&&Number.isFinite(out)?out:null;
}
