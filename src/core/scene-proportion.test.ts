import {describe,expect,it} from 'vitest';
import {PerspectiveCamera} from 'three';
import {SceneCore} from './SceneCore';
import cfg from '../../config/showcase.json';

/** The camera's proportion in SceneCore.size (lead, 8:36 AM MT, 5 December 2026: "YES, as priced, in SceneCore.size with the
 * optional argument"; "the film and the capture pages to the bit (a test says so: a call without the argument gives the proportion
 * it gives today)"). SceneCore.size and SceneCore.setFormat run on a stand-in that only records, as the other SceneCore tests do:
 * no renderer, no GPU. */
function stand(){
  const sizes:Record<string,[number,number]>={},shapes:number[]=[];
  const host:Record<string,unknown>={camera:new PerspectiveCamera(),fixture:{resize(aspect:number){shapes.push(aspect);}},
    renderer:{setSize(w:number,h:number,style:boolean){sizes.renderer=[w,h];expect(style).toBe(false);}},
    target:{setSize(w:number,h:number){sizes.target=[w,h];}},sum:{setSize(w:number,h:number){sizes.sum=[w,h];}},
    present:{uniforms:{texel:{value:{set(x:number,y:number){sizes.texel=[x,y];}}}}}};
  host.size=SceneCore.prototype.size;
  const camera=host.camera as PerspectiveCamera;
  return {host,sizes,shapes,camera,
    size:(...a:unknown[])=>Reflect.apply(SceneCore.prototype.size,host,a),
    setFormat:(name:string)=>Reflect.apply(SceneCore.prototype.setFormat,host,[name])};
}
/** The projection the camera would have for a proportion, by three.js itself. */
const projection=(aspect:number)=>{const c=new PerspectiveCamera();c.aspect=aspect;c.updateProjectionMatrix();return [...c.projectionMatrix.elements];};
/** Sizes as the film, the capture pages and the plain page of src/main.ts give them: whole, and a box times a ratio, not whole. */
const GIVEN:[number,number][]=[[3840,2160],[1280,720],[960,540],[192,192],[1600,800],[801,401],[600.75,300.75],[1279.6,719.4],[448.5,448.5],[1,1]];

describe('the camera\'s proportion in SceneCore.size',()=>{
  it('a call without the argument gives the proportion it gives today, to the bit: the whole px across over the whole px down',()=>{
    for(const [w,h] of GIVEN)for(const args of [[w,h],[w,h,'visitor'],[w,h,'custom',undefined]]){
      const s=stand(),today=Math.max(1,Math.floor(w))/Math.max(1,Math.floor(h));s.size(...args);
      expect(s.camera.aspect,`${w} by ${h}`).toBe(today);expect(s.shapes).toEqual([today]);
      expect([...s.camera.projectionMatrix.elements]).toEqual(projection(today));
    }
  });
  it('every format of the film is set without the argument: its proportion is its width over its height, to the bit',()=>{
    const formats=Object.entries(cfg.formats);expect(formats.length).toBeGreaterThan(0);
    for(const [name,f] of formats){
      const s=stand();s.setFormat(name);
      expect(s.camera.aspect,name).toBe(f.width/f.height);expect(s.shapes).toEqual([f.width/f.height]);expect(s.host.format).toBe(name);
      expect(s.sizes).toEqual({renderer:[f.width,f.height],target:[f.width,f.height],sum:[f.width,f.height],texel:[1/f.width,1/f.height]});
    }
  });
  it('with the argument the camera and the fixture take that proportion, and the picture\'s px are what they are without it',()=>{
    for(const [w,h] of GIVEN){
      const plain=stand();plain.size(w,h,'visitor');
      const s=stand(),asked=801/401;s.size(w,h,'visitor',asked);
      expect(s.camera.aspect,`${w} by ${h}`).toBe(asked);expect(s.shapes).toEqual([asked]);
      expect([...s.camera.projectionMatrix.elements]).toEqual(projection(asked));
      expect(s.sizes).toEqual(plain.sizes);expect([s.host.w,s.host.h,s.host.format]).toEqual([plain.host.w,plain.host.h,'visitor']);
    }
  });
  it('the argument is for that call only: the next call without it is today\'s again',()=>{
    const s=stand();s.size(601,301,'visitor',801/401);s.size(601,301,'visitor');
    expect(s.camera.aspect).toBe(601/301);expect(s.shapes).toEqual([801/401,601/301]);
  });
});
