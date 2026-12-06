import {afterEach,describe,expect,it,vi} from 'vitest';
import {PerspectiveCamera,Vector2,Vector3} from 'three';
import {SceneCore} from './SceneCore';

function stand(){
  vi.stubGlobal('window',{devicePixelRatio:1.5});
  const u={frameMap:{value:{}},sourcePx:{value:new Vector2()},edgeEnabled:{value:0},contourEnabled:{value:0}};
  const rt=()=>({texture:{},width:0,height:0,setSize(w:number,h:number){this.width=w;this.height=h;}});
  const target=rt(),sum=rt(),camera=new PerspectiveCamera(),presentCover={uniforms:u};
  const to:unknown[]=[],p={uniforms:{texel:{value:new Vector2()}}};
  const o={target,sum,present:p,presentCover,coverage:true,visitorTier:'balanced',camera,
    renderer:{setSize(){},domElement:{getBoundingClientRect:()=>({width:800})},capabilities:{maxTextureSize:8192},
      setRenderTarget:(t:unknown)=>to.push(t),setClearColor(){},clear(){},render(){},info:{reset(){}}},
    sampleCount:()=>1,fixture:{resize(){},update(){}},fieldWidthMm:null,center:new Vector3(),azimuth:0,viewElevation:0,
    accumulate:{uniforms:{weight:{value:0}}},scene:{background:null},stage:{},screenCam:{},quad:{material:{} as unknown}};
  return {o,u,target,sum,to,size:(w:number,name='visitor')=>Reflect.apply(SceneCore.prototype.size,o,[w,w/2,name,2]),
    draw:()=>{to.length=0;Reflect.apply(SceneCore.prototype.draw,o,[19]);}};
}
afterEach(()=>vi.unstubAllGlobals());
describe('visitor contour isolation and target cost',()=>{
  it('uses the original grid at every fallback, directly presents a single scene sample, and keeps the camera aspect',()=>{
    const s=stand();
    for(const [w,sw] of [[1200,1440],[800,800],[600,600],[400,400]]){
      s.size(w);s.draw();expect([s.target.width,s.target.height]).toEqual([sw,sw/2]);
      expect(s.o.camera.aspect).toBe(2);expect(s.u.contourEnabled.value).toBe(1);
      expect(s.u.sourcePx.value.toArray()).toEqual(sw===w?[0,0]:[sw,sw/2]);
      expect(s.u.frameMap.value).toBe(s.target.texture);expect(s.to).toEqual([s.target,null]);
    }
  });
  it('a change to temporal sampling without resizing restores the sum, never classifying temporal alpha as a silhouette',()=>{
    for(const w of [1200,600]){
      const s=stand();s.size(w);s.draw();s.o.sampleCount=()=>2;s.draw();
      expect(s.u.contourEnabled.value).toBe(0);expect(s.u.frameMap.value).toBe(s.sum.texture);
      expect(s.u.sourcePx.value.toArray()).toEqual([0,0]);expect(s.to).toEqual([s.sum,s.target,s.sum,s.target,s.sum,null]);
    }
  });
  it('the opaque gallery thumbnail and named film outputs never run the contour; restoring the visitor restores it',()=>{
    const s=stand();s.size(600);s.draw();
    for(const name of ['case-preview','final']){
      s.o.coverage=false;s.size(192,name);s.draw();expect(s.u.contourEnabled.value).toBe(0);
      expect(s.target.width).toBe(192);expect(s.o.quad.material).toBe(s.o.present);
    }
    s.o.coverage=true;s.size(600);s.draw();expect(s.u.contourEnabled.value).toBe(1);expect(s.o.quad.material).toBe(s.o.presentCover);
  });
});
