import {afterEach,describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,Vector3} from 'three';
import config from '../../config/showcase.json';
import {mountVisitor} from './visitor-runtime';
import {forget,pump,waiting} from './between-callbacks.double';
import type {ReadoutV2} from './scene-readout';

/** THE SORT OFF THE PRESS (lead, 8:54 AM MT, 5 December 2026): "THE SORT off the press: YES, own commit, after (b): once between
 * callbacks after the ready mark and after each change of the drawn meshes."
 *
 * The sort is the one of tissue-hit.ts (`tissueGrid`): every drawn triangle of the heart into a grid of boxes, so that a ray meets
 * the tissue fast. It was made at the first ray: the first press on a held page, the first move of a pointer on a moving one.
 *
 * The visitor's runtime with a renderer that only counts its pictures; the sort itself is the product's, called through and
 * counted, with what stood on the element and on the test's own stack at each one. */
const state=vi.hoisted(()=>({draws:0,sorts:[] as {ready:string|undefined;during:string}[],during:'nothing',layersReady:true,arrived:(()=>{}) as ()=>void,
  host:null as null|{dataset:Record<string,string>},organ:null as unknown}));
vi.mock('./tissue-hit',async original=>{
  const real=await original<typeof import('./tissue-hit')>();
  return {...real,tissueGrid:(...given:Parameters<typeof real.tissueGrid>)=>{state.sorts.push({ready:state.host?.dataset.heartReady,during:state.during});return real.tissueGrid(...given);}};
});
vi.mock('./SceneCore',async()=>{
  const {PerspectiveCamera}=await import('three');
  return {SceneCore:class{
    camera=new PerspectiveCamera(30,2,10,3000);azimuth=0;lastFrame=Number.NaN;lastWithin=0;scene={};fixture:unknown;coverage:unknown;
    constructor(_canvas:unknown,factory:(t:unknown,scene:unknown,cfg:unknown,options:{heavy:boolean})=>unknown){this.fixture=factory({},{},{},{heavy:false});}
    setTier(){} setBeat(){} dispose(){}
    setView(){return {center:[0,0,0]};}
    size(w:number,h:number){this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
    info(){return {fixture:{id:'CPU'},frame:this.lastFrame,samples:1,visitorTier:'balanced'};}
    draw(frame:number,within=0){
      this.camera.position.set(0,0,400);this.camera.lookAt(0,0,0);this.camera.updateMatrixWorld(true);
      this.lastFrame=frame;this.lastWithin=within;state.draws++;
    }
  }};
});
// The layers' glue, which answers when the test says: on a held page the ready mark waits for it (tissue-layers-run.test.ts).
vi.mock('./tissue-layers',()=>({tissueLayers:()=>({
  ready:()=>state.layersReady,cannot:()=>state.layersReady?null:'loading',
  prepare(_name:string,arrived:()=>void){state.arrived=()=>{state.layersReady=true;arrived();};},
  show:()=>state.layersReady?'scar':'',dispose(){},
})}));
vi.mock('./caseAtlasPreview',()=>({installCaseAtlasSource:()=>()=>{}}));
vi.mock('./between-callbacks',async()=>(await import('./between-callbacks.double')).double);

type Handler=((e:unknown)=>void)|null;
const CANVAS={left:100,top:50,width:800,height:400};
class El extends EventTarget{
  children:El[]=[];style:Record<string,string>={};dataset:Record<string,string>={screen:'FI-4',section:''};tabIndex=-1;width=1600;height=800;
  onpointerdown:Handler=null;onpointermove:Handler=null;onpointerup:Handler=null;onpointercancel:Handler=null;onkeydown:Handler=null;
  setAttribute(){} prepend(e:El){this.children.unshift(e);} remove(){} setPointerCapture(){}
  getBoundingClientRect(){return CANVAS;}
}
/** A box deeper than it is wide: from the front its near wall stands farther in front of the turn's line than half its outline is
 * wide, so a press on it reads `tissue` only if the ray met it. */
const layer=(w:number,z=0)=>{
  const mesh=new Mesh(new BoxGeometry(w,100,80,2,2,2),new MeshBasicMaterial());
  mesh.userData.restSpace='heart-local millimetres';mesh.userData.layer='muscle';mesh.position.z=z;return mesh;
};
function heart(){
  const organ=new Group();organ.add(layer(60));organ.updateMatrixWorld(true);state.organ=organ;
  return {organ,pointAtTime:(p:Vector3,_s:number,out:Vector3)=>out.copy(p),describe:()=>({restBpm:72}),dispose(){}};
}
function setup({search='',data={} as Record<string,string>}={}){
  const raf=new Map<number,FrameRequestCallback>();let seq=0,canvas!:El,now=100000;
  vi.stubGlobal('location',{search});vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('matchMedia',()=>({matches:false}));
  vi.stubGlobal('document',Object.assign(new EventTarget(),{hidden:false,createElement:()=>canvas=new El(),documentElement:{hasAttribute:()=>false},closest:()=>null}));
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf.set(++seq,f);return seq;});vi.stubGlobal('cancelAnimationFrame',(id:number)=>raf.delete(id));
  vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});vi.stubGlobal('IntersectionObserver',class{observe(){}disconnect(){}});
  const host=new El();Object.assign(host.dataset,data);state.host=host;
  const doing=<T>(what:string,act:()=>T):T=>{const before=state.during;state.during=what;try{return act();}finally{state.during=before;}};
  const dispose=doing('the mount',()=>mountVisitor(host as unknown as HTMLElement,heart as never));
  /** One animation callback, and nothing after it. */
  const callback=(after=1000/60)=>doing('a callback',()=>{now+=after;const [id,f]=[...raf][0];raf.delete(id);f(now);});
  /** The tasks between this callback and the next. */
  const between=()=>doing('between callbacks',()=>pump());
  const press=(clientY=250)=>doing('a press',()=>{canvas.onpointerdown!({type:'pointerdown',pointerId:1,clientX:500,clientY,timeStamp:now});canvas.onpointerup!({type:'pointerup',pointerId:1,clientX:500,clientY,timeStamp:now});});
  const grab=()=>(host as unknown as {priorbeatReadout():ReadoutV2}).priorbeatReadout().grab;
  /** A turn by the arrow key on the heart. */
  const turn=()=>doing('a key',()=>canvas.onkeydown!({key:'ArrowRight',preventDefault(){}}));
  return {host,callback,between,tick:()=>{callback();between();},press,grab,turn,dispose,organ:()=>state.organ as Group};
}
afterEach(()=>{vi.unstubAllGlobals();forget();Object.assign(state,{draws:0,during:'nothing',layersReady:true,arrived:()=>{},host:null,organ:null});state.sorts.length=0;});

const [SCAR]=config.heart.layers.scar.states;
describe('the sort of the heart\'s triangles, in the running scene',()=>{
  for(const search of ['','?studyFrame=19'])describe(search?'a held page':'a moving page',()=>{
    it('is made once, in a task between callbacks, after the ready mark: not in the mount, not in a picture, not in a callback',()=>{
      const a=setup({search});
      expect(a.host.dataset.heartReady).toBe('true');expect(state.sorts).toEqual([]);expect(waiting()).toBeGreaterThan(0);
      a.callback();expect(state.sorts).toEqual([]);
      a.between();expect(state.sorts).toEqual([{ready:'true',during:'between callbacks'}]);
      for(let i=0;i<20;i++)a.tick();
      expect(state.sorts).toHaveLength(1);
      a.dispose();
    });
    it('a press after it sorts nothing, and meets the tissue',()=>{
      const a=setup({search});a.tick();expect(state.sorts).toHaveLength(1);
      a.press();a.press();a.tick();
      expect(state.sorts).toHaveLength(1);expect(a.grab()!.count).toBe(2);expect(a.grab()!.by).toBe('tissue');
      a.dispose();
    });
    it('a press that comes before the task has run sorts for itself, so the tissue is met; the task then sorts nothing more',()=>{
      const a=setup({search});a.press();
      expect(state.sorts).toEqual([{ready:'true',during:'a press'}]);expect(a.grab()!.by).toBe('tissue');
      for(let i=0;i<5;i++)a.tick();
      expect(state.sorts).toHaveLength(1);
      a.dispose();
    });
    it('after a change of the drawn meshes it is made again, once, between callbacks after the picture that draws them: not in a press',()=>{
      const a=setup({search});a.tick();expect(state.sorts).toHaveLength(1);
      // A layer more in the heart, in front of the first; then a picture that draws it (a turn by the keys draws one on any page).
      const more=layer(20,60);a.organ().add(more);a.organ().updateMatrixWorld(true);
      a.turn();a.callback();a.callback();
      expect(state.sorts).toHaveLength(1);
      a.between();
      expect(state.sorts).toHaveLength(2);expect(state.sorts[1]).toEqual({ready:'true',during:'between callbacks'});
      a.press();for(let i=0;i<5;i++)a.tick();
      expect(state.sorts).toHaveLength(2);
      // The layer taken out of the picture again: the same.
      more.visible=false;a.turn();a.callback();a.callback();
      expect(state.sorts).toHaveLength(2);
      a.between();for(let i=0;i<5;i++)a.tick();
      expect(state.sorts).toHaveLength(3);expect(state.sorts[2]).toEqual({ready:'true',during:'between callbacks'});
      a.dispose();
    });
    it('taken down before the task has run, nothing is sorted',()=>{
      const a=setup({search});a.dispose();a.between();expect(state.sorts).toEqual([]);
    });
  });
  it('on a held page whose mark waits for its layers nothing is sorted while it waits; the sort follows the mark',()=>{
    state.layersReady=false;
    const a=setup({search:'?studyFrame=19',data:{case:'c-0417',heartState:SCAR}});
    for(let i=0;i<10;i++)a.tick();
    expect(a.host.dataset.heartReady).toBeUndefined();expect(state.sorts).toEqual([]);
    state.arrived();for(let i=0;i<10;i++)a.tick();
    expect(a.host.dataset.heartReady).toBe('true');expect(state.sorts).toEqual([{ready:'true',during:'between callbacks'}]);
    a.dispose();
  });
});
