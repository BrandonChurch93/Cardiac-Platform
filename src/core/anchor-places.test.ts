import {describe,expect,it} from 'vitest';
import {Group,PerspectiveCamera,Vector3} from 'three';
import {anchorsOf,anchorsUnknown,type AnchorSite,type AnchorView} from './anchor-sites';
import {beatTimes} from './heart-envelope';
import {anchorFacts,type ReadoutSources} from './scene-readout';

const sites:AnchorSite[]=[{id:'front',restMm:[0,0,0],normal:[0,0,1]},{id:'away',restMm:[0,0,0],normal:[0,0,-1]}];
function view():AnchorView{
  const camera=new PerspectiveCamera(90,1,.1,100);camera.position.z=8;camera.updateMatrixWorld(true);
  // Exact focal factor 1, so at z=0 a world unit is exactly 8 CSS px.
  camera.projectionMatrix.elements[0]=camera.projectionMatrix.elements[5]=1;
  return {camera,organ:new Group(),box:[0,0,128,128],seconds:.5,times:[1,0,.25,.5],
    deform:(p:Vector3,s:number,out:Vector3)=>out.set(p.x+2*s,p.y+s,p.z)};
}
describe('phase-aligned site places in the current view',()=>{
  it('appends only the new key: all legacy values match the reference fixture exactly, including facing and travel',()=>{
    const points=anchorsOf(sites,view()),expected=[[80,56],[64,64],[68,62],[72,60]];
    for(let i=0;i<sites.length;i++){
      const {placesThroughBeat,...legacy}=points[i];
      expect(legacy).toEqual({id:sites[i].id,scenePoint:[0,0,0],screen:[72,60],depth:8,
        facing:i===0,rest:[64,64],travel:Math.hypot(16,-8),visibleThroughBeat:i===0});
      expect(placesThroughBeat).toEqual(expected);
    }
  });
  it('uses the supplied beat and exact frame order, independent of the current time; travel is maximum reach to 1e-9 CSS px',()=>{
    for(const bpm of [72,70])for(const direction of [1,-1]){
      const v=view();v.times=beatTimes(30,bpm).times;v.seconds=.1234;
      v.deform=(p,s,out)=>out.set(p.x+direction*Math.sin(s*9.3),p.y+Math.cos(s*1.7),p.z);
      for(const a of anchorsOf(sites,v)){
        expect(a.placesThroughBeat).toHaveLength(bpm===72?25:48);
        for(const [i,t] of v.times.entries())expect(a.placesThroughBeat[i]).toEqual(anchorsOf([sites[0]],{...v,times:[],seconds:t})[0].screen);
        const furthest=Math.max(...a.placesThroughBeat.map(p=>Math.hypot(p![0]-a.rest![0],p![1]-a.rest![1])));
        expect(Math.abs(a.travel!-furthest)).toBeLessThanOrEqual(1e-9);
      }
    }
  });
  it('keeps phase indices past a missing projection in a valid view; unknown scene has no frames',()=>{
    const v=view();v.deform=(p,s,out)=>out.set(p.x+2*s,p.y+s,s===0?10+p.z:p.z);
    for(const a of anchorsOf(sites,v)){expect(a.placesThroughBeat).toEqual([[80,56],null,[68,62],[72,60]]);expect(a.travel).toBeNull();}
    for(const a of anchorsOf(sites,{...v,box:null})){expect(a.placesThroughBeat).toEqual([]);expect(a.travel).toBeNull();}
    for(const a of anchorsUnknown(sites)){expect(a.placesThroughBeat).toEqual([]);expect(a.travel).toBeNull();}
  });
  it('without a heart, camera, frame, or sized canvas the scene returns no made-up places',()=>{
    const v=view(),src:ReadoutSources={canvas:{width:128,height:128,getBoundingClientRect:()=>({left:0,top:0,width:128,height:128})},fps:30,
      core:{camera:v.camera,lastFrame:1},sites:()=>sites,heart:()=>({organ:v.organ,pointAtTime:v.deform,describe:()=>({restBpm:72})}),
      floor:()=>undefined,quality:()=>({pixelRatio:1,log:[],minFps:30,stepBelowFps:29}),frozen:()=>false};
    for(const s of [{...src,heart:()=>undefined},{...src,core:{...src.core,camera:undefined}},{...src,core:{...src.core,lastFrame:undefined}},
      {...src,canvas:{...src.canvas,getBoundingClientRect:()=>({left:0,top:0,width:0,height:128})}}])
      expect(anchorFacts(s).map(a=>a.placesThroughBeat)).toEqual([[],[]]);
  });
});
