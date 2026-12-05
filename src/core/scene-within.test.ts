import {describe,expect,it} from 'vitest';
import {PerspectiveCamera,Vector3} from 'three';
import {SceneCore} from './SceneCore';
import {samples} from './sampling';
import cfg from '../../config/showcase.json';

/** SceneCore.draw on a stand-in that records the times the fixture is asked for: no renderer, no GPU. */
function stand(count:number){
  const times:number[]=[];
  const host:Record<string,unknown>={fixture:{update(t:number){times.push(t);}},sampleCount:()=>count,camera:new PerspectiveCamera(),fieldWidthMm:null,w:16,h:9,scene:{background:null},stage:{},screenCam:{},
    target:{},sum:{},center:new Vector3(),viewElevation:0,azimuth:0,quad:{material:null},accumulate:{uniforms:{weight:{value:0}}},present:{},
    renderer:{info:{reset(){}},clear(){},setRenderTarget(){},setClearColor(){},render(){}}};
  return {host,times,draw:(...a:number[])=>{times.length=0;Reflect.apply(SceneCore.prototype.draw,host,a);return [...times];}};
}
const fps=cfg.film.fps,shutter=cfg.capture.shutterDeg;

describe('time between whole frames in SceneCore.draw',()=>{
  it('is not used by the film: draw(frame) asks for exactly the times of the frame\'s samples, as before',()=>{
    for(const count of [1,3,8])for(const frame of [0,7,24,1000]){
      const s=stand(count);
      expect(s.draw(frame)).toEqual(samples(frame,count,fps,shutter).map(r=>r.t));
      expect(s.draw(frame,0)).toEqual(s.draw(frame));
      expect(s.host.lastFrame).toBe(frame);expect(s.host.lastWithin).toBe(0);
    }
  });
  it('moves every sample later by that part of a frame when given one',()=>{
    const s=stand(1);
    expect(s.draw(12,.5)).toEqual([12.5/fps]);expect(s.host.lastFrame).toBe(12);expect(s.host.lastWithin).toBe(.5);
    expect(s.draw(12,.25)[0]).toBeCloseTo(12.25/fps,12);
    const three=stand(3),whole=three.draw(5),part=three.draw(5,.75);
    part.forEach((t,i)=>expect(t-whole[i]).toBeCloseTo(.75/fps,12));
  });
  it('still refuses a frame that is not a whole number: the part of a frame is the only way between frames',()=>{
    expect(()=>stand(1).draw(12.5)).toThrow(RangeError);
  });
});
