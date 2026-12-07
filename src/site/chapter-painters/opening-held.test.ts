import {afterEach,expect,it,vi} from 'vitest';
import {Group,PerspectiveCamera,Scene,Vector3} from 'three';
import {mountVisitor} from '../../core/visitor-runtime';
const s=vi.hoisted(()=>({owed:false,settled:false,loaded:0,draws:[] as number[]}));
vi.mock('./host',()=>({withChapterPainters:(_t:unknown,_h:unknown,_a:unknown,f:unknown)=>f,openingPicture:()=>s}));
vi.mock('../../core/SceneCore',()=>({SceneCore:class{
  camera=new PerspectiveCamera(35,2,1,3000);scene=new Scene();azimuth=0;lastFrame=17;
  constructor(_c:unknown,make:Function){make({},{},{},{heavy:false});this.camera.position.z=400;this.camera.updateMatrixWorld();}
  setView(){return {center:[0,0,0]};}setTier(){}setBeat(){}size(){}dispose(){}
  info(){return {fixture:{id:'CPU'},frame:17,samples:1,visitorTier:'balanced'};}
  draw(f:number,within=0){s.draws.push(f+within);s.owed=false;s.settled=s.loaded===2;}
}}));
vi.mock('../../core/caseAtlasPreview',()=>({installCaseAtlasSource:()=>()=>{}}));
class El extends EventTarget{
  dataset:Record<string,string>={section:'S-1'};style={};width=800;height=400;
  setAttribute(){}prepend(){}remove(){}getBoundingClientRect(){return {left:0,top:0,width:800,height:400};}
}
afterEach(()=>{vi.unstubAllGlobals();s.draws=[];s.settled=false;s.owed=false;s.loaded=0;});
function held(){
  const host=new El();let next!:FrameRequestCallback,pageClock=50000;
  vi.stubGlobal('document',{hidden:false,createElement:()=>new El()});vi.stubGlobal('devicePixelRatio',1);
  vi.stubGlobal('performance',{now:()=>pageClock});vi.stubGlobal('location',{search:'?studyFrame=17'});
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{next=f;return 1});vi.stubGlobal('cancelAnimationFrame',()=>{});
  vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});vi.stubGlobal('IntersectionObserver',class{observe(){}disconnect(){}});
  const events:number[]=[];host.addEventListener('priorbeat:drawn',e=>events.push((e as CustomEvent).detail.pictureMs));
  const end=mountVisitor(host as unknown as HTMLElement,(()=>({organ:new Group(),describe:()=>({restBpm:72}),dispose(){},pointAtTime:(p:Vector3,_s:number,out:Vector3)=>out.copy(p)})) as never);
  const tick=()=>next((pageClock+=10000));return {host,end,tick,events};
}
it('draws one more held picture for each late arrival; neither the beat nor the published picture time takes the advancing page clock',()=>{
  const a=held();try{
    const first=a.events[0];a.tick();expect(s.draws).toEqual([17]);a.host.dispatchEvent(new Event('priorbeat:picture'));a.tick();expect(s.draws).toEqual([17]);
    s.loaded=1;s.owed=true;a.tick();expect(s.draws).toEqual([17,17]);a.tick();expect(s.draws).toHaveLength(2);
    s.loaded=2;s.owed=true;a.tick();a.tick();expect(s.draws).toEqual([17,17,17]);expect(a.events).toEqual([first,first,first]);expect(first).toBe(17*1000/30);
  }finally{a.end();}
});
it('holds the mark for a missing asset and reports ready only after the picture that carries both',()=>{
  const a=held();try{expect(a.host.dataset.heartReady).toBeUndefined();expect(a.host.dataset.heartWaits).toBe('picture');
    s.loaded=1;s.owed=true;a.tick();a.tick();expect(a.host.dataset.heartReady).toBeUndefined();
    s.loaded=2;s.owed=true;expect(a.host.dataset.heartReady).toBeUndefined();a.tick();expect(a.host.dataset.heartReady).toBe('true');
  }finally{a.end();}
});
