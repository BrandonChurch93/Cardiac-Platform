import {afterEach,describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,Vector3} from 'three';
import config from '../../config/showcase.json';
import {mountVisitor} from './visitor-runtime';
import {forget,pump} from './between-callbacks.double';
import {LAYER_MOTION,type Levels} from './tissue-levels';

/** THE SWITCHES COUNT ON THE SCREENS THAT HAVE THEM (lead, 11:29 PM MT, 6 December 2026: "On every other screen the scene draws
 * that screen's own layers whatever was switched, and data-layers-off is written empty at the change of screen"; "The visitor's
 * switches are kept and stand again on return to a screen that has them"). The Layers panel is mounted in three places: the key
 * screen (FI-4), the phone room (the same screen below the medium breakpoint) and chapter 6 of the site (S-6). Measured in the
 * built page by the label holder: Scar off on the key screen, then the Scar screen: the scar was not drawn, and no switch there.
 * The harness is the one of tissue-layers-run.test.ts (a renderer that counts its pictures, the layers' glue replaced by one
 * that remembers what each picture was told to show); the host's screen and section are set as a screen sets them. */
const state=vi.hoisted(()=>({draws:0,shown:[] as {levels:{scar:number;channels:number[]};screen:string|undefined;at:number}[],
  bare:false,ready:false,cannot:null as string|null,prepared:[] as string[],arrived:(()=>{}) as ()=>void,never:(()=>{}) as (code:string)=>void,disposed:0,marks:[] as (string|undefined)[],host:null as null|{dataset:Record<string,string>}}));
vi.mock('./SceneCore',async()=>{
  const {PerspectiveCamera}=await import('three');
  return {SceneCore:class{
    camera=new PerspectiveCamera(30,2,10,3000);azimuth=0;lastFrame=Number.NaN;lastWithin=0;scene={};fixture:unknown;coverage:unknown;
    // `state.bare`: a scene in which no heart was ever made.
    constructor(_canvas:unknown,factory:(t:unknown,scene:unknown,cfg:unknown,options:{heavy:boolean})=>unknown){this.fixture=state.bare?null:factory({},{},{},{heavy:false});}
    setTier(){} setBeat(){} dispose(){(this.fixture as {dispose():void}|null)?.dispose();}
    size(w:number,h:number){this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
    info(){return {fixture:{id:'CPU'},frame:this.lastFrame,samples:1,visitorTier:'balanced'};}
    draw(frame:number,within=0){
      this.camera.position.set(0,0,400);this.camera.lookAt(0,0,0);this.camera.updateMatrixWorld(true);
      // The mark as it stood while the picture was being drawn: the picture before's.
      this.lastFrame=frame;this.lastWithin=within;state.draws++;state.marks.push(state.host?.dataset.tissueLayers);
    }
  }};
});
vi.mock('./tissue-layers',async()=>{
  const {shownNames}=await import('./tissue-levels');
  return {tissueLayers:()=>({
    ready:()=>state.ready,cannot:()=>state.cannot??(state.ready?null:'loading'),
    prepare(name:string,arrived:()=>void,never?:()=>void){if(state.prepared.at(-1)===name)return;state.prepared.push(name);
      state.arrived=()=>{state.ready=true;arrived();};state.never=code=>{state.cannot=code;never?.();};},
    show(levels:Levels,screen:string|undefined){state.shown.push({levels:{scar:levels.scar,channels:[...levels.channels]},screen,at:state.draws});return state.ready?shownNames(levels):'';},
    dispose(){state.disposed++;},
  })};
});
vi.mock('./caseAtlasPreview',()=>({installCaseAtlasSource:()=>()=>{}}));
vi.mock('./between-callbacks',async()=>(await import('./between-callbacks.double')).double);

class El extends EventTarget{
  children:El[]=[];style:Record<string,string>={};dataset:Record<string,string>={screen:'FI-4',section:''};tabIndex=-1;width=1600;height=800;
  setAttribute(){} prepend(e:El){this.children.unshift(e);} remove(){} setPointerCapture(){}
  getBoundingClientRect(){return {left:100,top:50,width:800,height:400};}
}
function heart(){
  const organ=new Group(),tissue=new Mesh(new BoxGeometry(60,100,40,2,2,2),new MeshBasicMaterial());
  tissue.userData.restSpace='heart-local millimetres';tissue.userData.layer='muscle';organ.add(tissue);organ.updateMatrixWorld(true);
  return {organ,pointAtTime:(p:Vector3,_s:number,out:Vector3)=>out.copy(p),describe:()=>({restBpm:72}),dispose(){}};
}
/** The page as it is when a screen has named its case and state before the heart is mounted; the map and the places are in. */
function setup(data:Record<string,string>={},search=''){
  const raf=new Map<number,FrameRequestCallback>();let seq=0,canvas!:El,now=100000;
  vi.stubGlobal('location',{search});vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('matchMedia',()=>({matches:false}));
  vi.stubGlobal('document',{hidden:false,createElement:()=>canvas=new El(),documentElement:{hasAttribute:()=>false}});
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf.set(++seq,f);return seq;});vi.stubGlobal('cancelAnimationFrame',(id:number)=>raf.delete(id));
  vi.stubGlobal('performance',{now:()=>now});
  vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});vi.stubGlobal('IntersectionObserver',class{observe(){}disconnect(){}});
  const host=new El();Object.assign(host.dataset,{case:'c-0417'},data);state.host=host;
  const dispose=mountVisitor(host as unknown as HTMLElement,heart as never);
  const tick=(after=1000/60)=>{now+=after;const [id,f]=[...raf][0];raf.delete(id);f(now);pump();};
  const ticks=(n:number)=>{for(let i=0;i<n;i++)tick();},settle=()=>ticks(Math.ceil(LAYER_MOTION.comeMs/(1000/60))+2);
  ticks(2);state.arrived();settle();
  return {host,ticks,settle,dispose,
    /** A switch of the Layers panel, as the panel sends it; then the pictures its move takes. */
    control:(layer:string,enabled:boolean)=>{host.dispatchEvent(new CustomEvent('priorbeat:controls',{bubbles:true,detail:{layer,enabled}}));settle();},
    /** A change of screen, as a screen makes it: its marks on the element, then the scene event; then the pictures a move takes. */
    go:(screen:string,section:string,heartState:string)=>{Object.assign(host.dataset,{screen,section,heartState});
      host.dispatchEvent(new CustomEvent('priorbeat:scene',{bubbles:true}));settle();},
    last:()=>state.shown.at(-1)!.levels,drawn:()=>host.dataset.tissueLayers,off:()=>host.dataset.layersOff};
}
afterEach(()=>{vi.unstubAllGlobals();forget();Object.assign(state,{draws:0,bare:false,ready:false,cannot:null,arrived:()=>{},never:()=>{},disposed:0,host:null});state.shown.length=0;state.prepared.length=0;state.marks.length=0;});

const [SCAR]=config.heart.layers.scar.states,BOTH=config.heart.layers.channels.states[0],UNPICKED=config.look.layers.channels.level.unpicked;
const ALL=[UNPICKED,UNPICKED,UNPICKED],NO=[0,0,0];
// The key screen and chapter 6 of the site have the switches. The others here are any screen and any chapter that have none.
const KEY=['FI-4',''] as const,SCAR_SCREEN=['FI-2',''] as const,CHANNELS_SCREEN=['FI-3',''] as const,WALL=['FI-1',''] as const;
const CHAPTER_6=['','S-6'] as const,CHAPTER_5=['','S-5'] as const;

describe('the Layers switches count on the screens that have them',()=>{
  it('Scar off on the key screen: the Scar screen draws its scar, and the element names no layer off there',()=>{
    const a=setup({heartState:BOTH});
    a.control('Scar',false);expect(a.last()).toEqual({scar:0,channels:ALL});expect(a.off()).toBe('Scar');expect(a.drawn()).toBe('channels');
    a.go(...SCAR_SCREEN,SCAR);
    expect(a.last()).toEqual({scar:1,channels:NO});expect(a.drawn()).toBe('scar');expect(a.off()).toBe('');
    a.dispose();
  });
  it('Channels off on the key screen: the Channels screen draws its channels',()=>{
    const a=setup({heartState:BOTH});
    a.control('Channels',false);expect(a.last()).toEqual({scar:1,channels:NO});expect(a.off()).toBe('Channels');
    a.go(...CHANNELS_SCREEN,BOTH);
    expect(a.last()).toEqual({scar:1,channels:ALL});expect(a.drawn()).toBe('scar channels');expect(a.off()).toBe('');
    a.dispose();
  });
  it('Scar off on the key screen, to the Wall screen: the element names no layer off there, for the label that reads it',()=>{
    const a=setup({heartState:BOTH});
    a.control('Scar',false);a.go(...WALL,SCAR);
    expect(a.off()).toBe('');expect(a.last().scar).toBe(1);
    a.dispose();
  });
  it('the visitor\'s switches are kept: back on the key screen Scar is off again, on the element and in the picture',()=>{
    const a=setup({heartState:BOTH});
    a.control('Scar',false);a.go(...WALL,SCAR);a.go(...SCAR_SCREEN,SCAR);expect(a.off()).toBe('');
    a.go(...KEY,BOTH);
    expect(a.off()).toBe('Scar');expect(a.last()).toEqual({scar:0,channels:ALL});expect(a.drawn()).toBe('channels');
    // And the switch there turns it on again, as before.
    a.control('Scar',true);expect(a.off()).toBe('');expect(a.last()).toEqual({scar:1,channels:ALL});
    a.dispose();
  });
  it('chapter 6 of the site has the switches: off there, the screen\'s own layers in another chapter, off again on return',()=>{
    const a=setup({screen:'',section:'S-6',heartState:BOTH});
    a.control('Channels',false);expect(a.off()).toBe('Channels');expect(a.last()).toEqual({scar:1,channels:NO});
    a.go(...CHAPTER_5,BOTH);expect(a.off()).toBe('');expect(a.last()).toEqual({scar:1,channels:ALL});
    a.go(...CHAPTER_6,BOTH);expect(a.off()).toBe('Channels');expect(a.last()).toEqual({scar:1,channels:NO});
    a.dispose();
  });
  it('a page on which no switch was pressed carries no data-layers-off, through a change of screen and back',()=>{
    const a=setup({heartState:BOTH});
    expect(a.off()).toBeUndefined();a.go(...SCAR_SCREEN,SCAR);expect(a.off()).toBeUndefined();a.go(...KEY,BOTH);expect(a.off()).toBeUndefined();
    a.dispose();
  });
  it('a switch sent on a screen that has none changes no picture there and is not named on the element; it is kept',()=>{
    const a=setup({screen:'FI-2',heartState:SCAR});
    expect(a.last().scar).toBe(1);
    a.control('Scar',false);expect(a.last().scar).toBe(1);expect(a.drawn()).toBe('scar');expect(a.off()??'').toBe('');
    a.go(...KEY,BOTH);expect(a.off()).toBe('Scar');expect(a.last()).toEqual({scar:0,channels:ALL});
    a.dispose();
  });
  it('on the key screen itself the switches work as before',()=>{
    const a=setup({heartState:BOTH});
    a.control('Scar',false);a.control('Channels',false);expect(a.off()).toBe('Scar Channels');expect(a.last()).toEqual({scar:0,channels:NO});expect(a.drawn()).toBe('');
    a.control('Channels',true);expect(a.off()).toBe('Scar');expect(a.last()).toEqual({scar:0,channels:ALL});
    a.dispose();
  });
  // Lead, about 11:39 PM MT, 6 December 2026, ruling (b): "A reader of a held frame keeps the old behaviour on every screen, as
  // ruled on 5 December" (12:48 AM MT, 5 December 2026: what reads a held frame must be able to ask a layer off).
  it('under ?studyFrame=N a reader of the held frame asks a layer off on every screen, and it stands through a change of screen',()=>{
    const a=setup({screen:'FI-2',heartState:SCAR},'?studyFrame=19');
    expect(a.last().scar).toBe(1);expect(a.drawn()).toBe('scar');expect(a.off()).toBeUndefined();
    a.control('Scar',false);expect(a.last().scar).toBe(0);expect(a.drawn()).toBe('');expect(a.off()).toBe('Scar');
    a.go(...CHANNELS_SCREEN,BOTH);expect(a.last()).toEqual({scar:0,channels:ALL});expect(a.drawn()).toBe('channels');expect(a.off()).toBe('Scar');
    a.control('Scar',true);expect(a.last()).toEqual({scar:1,channels:ALL});expect(a.drawn()).toBe('scar channels');expect(a.off()).toBe('');
    a.dispose();
  });
});
