import {describe,expect,it} from 'vitest';
import {PerspectiveCamera,Vector3} from 'three';
import * as readout from './scene-readout';
import {pxPerMm,viewDepth} from './view-scale';

const FOV=30,ASPECT=2,NEAR=10,FAR=3000,AWAY=400,HEIGHT=400;
function eye(){
  const camera=new PerspectiveCamera(FOV,ASPECT,NEAR,FAR);
  camera.position.set(0,0,AWAY);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  return camera;
}
describe('the view\'s two measures of length',()=>{
  it('viewDepth is the mm in front of the eye along its view axis, whatever the point\'s place across',()=>{
    const camera=eye();
    expect(viewDepth(new Vector3(0,0,0),camera)).toBeCloseTo(AWAY,9);
    expect(viewDepth(new Vector3(70,-30,0),camera)).toBeCloseTo(AWAY,9);
    expect(viewDepth(new Vector3(0,0,AWAY/4),camera)).toBeCloseTo(AWAY*3/4,9);
    expect(viewDepth(new Vector3(0,0,AWAY*2),camera)).toBeLessThan(0);
  });
  it('pxPerMm is the CSS px one mm takes across the view at a depth; null where there is no such length',()=>{
    const camera=eye(),across=2*Math.tan(FOV*Math.PI/360);
    expect(pxPerMm(camera,AWAY,HEIGHT)).toBeCloseTo(HEIGHT/(across*AWAY),9);
    expect(pxPerMm(camera,AWAY*2,HEIGHT)).toBeCloseTo(HEIGHT/(across*AWAY*2),9);
    for(const depth of [0,-5,Number.NaN])expect(pxPerMm(camera,depth,HEIGHT),String(depth)).toBeNull();
    expect(pxPerMm(camera,AWAY,Number.NaN)).toBeNull();
  });
  it('the readout gives on these two and no others of its own',()=>{
    expect(readout.pxPerMm).toBe(pxPerMm);expect(readout.viewDepth).toBe(viewDepth);
  });
});
