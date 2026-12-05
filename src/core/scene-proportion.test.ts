import {describe,expect,it} from 'vitest';
import {PerspectiveCamera,Vector3} from 'three';
import {SceneCore} from './SceneCore';
import {samples} from './sampling';
import cfg from '../../config/showcase.json';

/** The camera's proportion in SceneCore.size (lead, 8:36 AM MT, 5 December 2026: "YES, as priced, in SceneCore.size with the
 * optional argument"; "the film and the capture pages to the bit (a test says so: a call without the argument gives the proportion
 * it gives today)"). SceneCore.size and SceneCore.setFormat run on a stand-in that only records, as the other SceneCore tests do:
 * no renderer, no GPU. */
function stand(){
  const sizes:Record<string,[number,number]>={},shapes:number[]=[];
  // What the camera is at each sample of a draw, as the fixture's painter receives it: its proportion and its projection.
  const sampled:{aspect:number;projection:number[]}[]=[];
  const camera=new PerspectiveCamera();
  const host:Record<string,unknown>={camera,
    fixture:{resize(aspect:number){shapes.push(aspect);},update(){},beforeSample(){sampled.push({aspect:camera.aspect,projection:[...camera.projectionMatrix.elements]});}},
    renderer:{setSize(w:number,h:number,style:boolean){sizes.renderer=[w,h];expect(style).toBe(false);},info:{reset(){}},clear(){},setRenderTarget(){},setClearColor(){},render(){}},
    target:{setSize(w:number,h:number){sizes.target=[w,h];}},sum:{setSize(w:number,h:number){sizes.sum=[w,h];}},
    present:{uniforms:{texel:{value:{set(x:number,y:number){sizes.texel=[x,y];}}}}},
    sampleCount:()=>1,fieldWidthMm:null,scene:{background:null},stage:{},screenCam:{},center:new Vector3(),viewElevation:0,azimuth:0,quad:{material:null},accumulate:{uniforms:{weight:{value:0}}}};
  host.size=SceneCore.prototype.size;
  return {host,sizes,shapes,camera,sampled,
    size:(...a:unknown[])=>Reflect.apply(SceneCore.prototype.size,host,a),
    setFormat:(name:string)=>Reflect.apply(SceneCore.prototype.setFormat,host,[name]),
    /** One draw with `count` samples; returns what the camera was at each of them. */
    draw:(frame:number,count:number)=>{host.sampleCount=()=>count;sampled.length=0;Reflect.apply(SceneCore.prototype.draw,host,[frame]);return [...sampled];}};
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

/** SceneCore.draw moves the camera by a part of a px at each sample (three.js `setViewOffset`, which also sets the camera's
 * proportion to the px it is given). A proportion asked of `size` has to live through that, or the first draw undoes it: MEASURED
 * in the built page at 9:11 AM MT, 5 December 2026, where the envelope still changed at a step with `size` alone mended. */
describe('the camera\'s proportion through SceneCore.draw',()=>{
  const W=601,H=301,BOX=801/401,FRAMES=[0,7,24],COUNTS=[1,3,8];
  /** The off-axis part of a projection: how far the frustum is moved across and down, as a share of its own width and height. */
  const moved=(m:number[])=>[m[8],m[9]];
  it('a proportion asked of size is the camera\'s at every sample of a draw and after it, whatever the px',()=>{
    for(const count of COUNTS)for(const frame of FRAMES){
      const s=stand();s.size(W,H,'visitor',BOX);const during=s.draw(frame,count);
      expect(during).toHaveLength(count);
      for(const at of during){expect(at.aspect,`${count} samples, frame ${frame}`).toBe(BOX);expect(at.projection[5]/at.projection[0]).toBeCloseTo(BOX,12);}
      expect(s.camera.aspect).toBe(BOX);expect([...s.camera.projectionMatrix.elements]).toEqual(projection(BOX));
      // And again at the next draw.
      for(const at of s.draw(frame+1,count))expect(at.aspect).toBe(BOX);
      expect(s.camera.aspect).toBe(BOX);
    }
  });
  it('each sample is still moved by its own part of a px of the picture, as without the proportion',()=>{
    for(const count of COUNTS)for(const frame of FRAMES){
      const plain=stand();plain.size(W,H,'visitor');const today=plain.draw(frame,count);
      const s=stand();s.size(W,H,'visitor',BOX);const during=s.draw(frame,count);
      const records=samples(frame,count,cfg.film.fps,cfg.capture.shutterDeg);
      during.forEach((at,k)=>{
        const [x,y]=moved(at.projection),[tx,ty]=moved(today[k].projection);
        expect(x).toBeCloseTo(tx,12);expect(y).toBeCloseTo(ty,12);
        // By the px themselves: a sample moved s.x px across a picture W px wide moves the frustum 2 s.x / W of its width.
        expect(x).toBeCloseTo(2*records[k].x/W,12);expect(y).toBeCloseTo(-2*records[k].y/H,12);
      });
    }
  });
  it('without the argument a draw is today\'s, to the bit: the camera three.js makes from the px alone, at every sample and after',()=>{
    for(const [w,h] of [[W,H],[3840,2160],[1280,720],[960,540]])for(const count of COUNTS)for(const frame of FRAMES){
      const s=stand();s.size(w,h);const during=s.draw(frame,count);
      const records=samples(frame,count,cfg.film.fps,cfg.capture.shutterDeg),ref=new PerspectiveCamera();
      during.forEach((at,k)=>{
        ref.setViewOffset(w,h,records[k].x,records[k].y,w,h);
        expect(at.aspect).toBe(w/h);expect(at.projection).toEqual([...ref.projectionMatrix.elements]);
      });
      expect(s.camera.aspect).toBe(w/h);expect([...s.camera.projectionMatrix.elements]).toEqual(projection(w/h));
    }
  });
});
