import {afterEach,describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,Vector3,type PointLight} from 'three';
import config from '../../config/showcase.json';
import {mountVisitor} from './visitor-runtime';
import {forget,pump} from './between-callbacks.double';
import {TISSUE_LIGHT} from './pointer-light-scene';

/** The pointer's light, wired as the visitor's runtime wires it: a renderer that only remembers what the scene held when it was asked
 * to draw, and a document that hears events and has a body. No tree here: the event's target is the document itself, which answers
 * `closest` as an element over the heart (a dwell spot) would, or as one elsewhere on the page. */
const state=vi.hoisted(()=>({draws:[] as {lamp:boolean;level:number}[],core:null as null|{azimuth:number;scene:{children:{name:string}[]}}}));
vi.mock('./SceneCore',async()=>{
  const {PerspectiveCamera,Scene}=await import('three');
  return {SceneCore:class{
    camera=new PerspectiveCamera(30,2,10,3000);azimuth=0;lastFrame=Number.NaN;lastWithin=0;scene=new Scene();fixture:unknown;coverage:unknown;
    constructor(_canvas:unknown,factory:(t:unknown,scene:unknown,cfg:unknown,options:{heavy:boolean})=>unknown){this.fixture=factory({},{},{},{heavy:false});state.core=this;}
    setTier(){} setBeat(){} dispose(){}
    size(w:number,h:number){this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
    info(){return {fixture:{id:'CPU'},frame:this.lastFrame,samples:1,visitorTier:'balanced'};}
    draw(frame:number,within=0){
      this.camera.position.set(400*Math.sin(this.azimuth),0,400*Math.cos(this.azimuth));this.camera.lookAt(0,0,0);this.camera.updateMatrixWorld(true);
      this.lastFrame=frame;this.lastWithin=within;
      // What a renderer would be given: the lamps in the scene that are to be drawn.
      const lamp=this.scene.children.find(o=>o.name==='Pointer light') as PointLight|undefined;
      state.draws.push({lamp:!!lamp&&lamp.visible,level:lamp&&lamp.visible?lamp.intensity:0});
    }
  }};
});
vi.mock('./caseAtlasPreview',()=>({installCaseAtlasSource:()=>()=>{}}));
// The envelope's tasks between animation callbacks are held in a queue and run by hand, after each callback (between-callbacks.double.ts).
vi.mock('./between-callbacks',async()=>(await import('./between-callbacks.double')).double);

class El extends EventTarget{
  children:El[]=[];dataset:Record<string,string>={screen:'FI-4',section:''};tabIndex=-1;width=1600;height=800;gone=false;
  attributes=new Map<string,string>();
  style:Record<string,unknown>&{setProperty(name:string,value:string):void;removeProperty(name:string):void}={setProperty(){},removeProperty(){}};
  setAttribute(name:string,value:string){this.attributes.set(name,value);} getAttribute(name:string){return this.attributes.get(name)??null;}
  removeAttribute(name:string){this.attributes.delete(name);} hasAttribute(name:string){return this.attributes.has(name);}
  prepend(e:El){this.children.unshift(e);} append(e:El){this.children.push(e);} remove(){this.gone=true;} setPointerCapture(){}
  getBoundingClientRect(){return {left:100,top:50,right:900,bottom:450,width:800,height:400};}
}
class Doc extends EventTarget{
  hidden=false;reduced=false;documentElement={hasAttribute:()=>this.reduced};body=new El();made:El[]=[];on:'heart'|'page'='heart';
  createElement(){const e=new El();this.made.push(e);return e;}
  querySelectorAll(){return [];}
  closest(){return this.on==='heart'?{}:null;}
}
function heart(){
  const organ=new Group(),tissue=new Mesh(new BoxGeometry(60,100,40,2,2,2),new MeshBasicMaterial());
  tissue.userData.restSpace='heart-local millimetres';tissue.userData.layer='muscle';organ.add(tissue);organ.updateMatrixWorld(true);
  return {organ,pointAtTime:(p:Vector3,_seconds:number,out:Vector3)=>out.copy(p),describe:()=>({restBpm:72}),dispose(){}};
}
function setup({search='',reduced=false}={}){
  const raf=new Map<number,FrameRequestCallback>();let seq=0,now=100000;const doc=new Doc();doc.reduced=reduced;
  vi.stubGlobal('location',{search});vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('matchMedia',()=>({matches:reduced}));vi.stubGlobal('document',doc);
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf.set(++seq,f);return seq;});vi.stubGlobal('cancelAnimationFrame',(id:number)=>raf.delete(id));
  vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});vi.stubGlobal('IntersectionObserver',class{observe(){}disconnect(){}});
  const host=new El(),dispose=mountVisitor(host as unknown as HTMLElement,heart as never);
  /** Animation callbacks, sixty a second, for this many ms. */
  const run=(ms:number)=>{for(const end=now+ms;now<end;){now+=1000/60;const [id,f]=[...raf][0];raf.delete(id);f(now);pump();}};
  const pointer=(type:string,clientX:number,clientY:number,more:Record<string,unknown>={})=>{
    const e=Object.assign(new Event(type,{cancelable:true}),{pointerId:1,pointerType:'mouse',isPrimary:true,button:0,clientX,clientY,relatedTarget:null,...more});
    Object.defineProperty(e,'timeStamp',{value:now});doc.dispatchEvent(e);return e;
  };
  const lamp=()=>state.core!.scene.children.find(o=>o.name==='Pointer light') as unknown as PointLight|undefined;
  return {doc,host,run,pointer,dispose,lamp,glow:()=>doc.body.children[0]};
}
afterEach(()=>{vi.unstubAllGlobals();forget();state.draws.length=0;state.core=null;});

const row=config.motion.interactions.find(r=>r.n===9)!,full=TISSUE_LIGHT.level*TISSUE_LIGHT.liftMm**2;
// The canvas is 800 by 400 at 100, 50; the heart here is a box 60 by 100 by 40 mm at its middle, seen from 400 mm in front.
const MIDDLE=[500,250] as const,BESIDE=[130,80] as const;

describe('the pointer\'s light, in the running scene',()=>{
  it('states the times it is tested against',()=>{expect([row.ms.in,row.ms.out]).toEqual([120,200]);});
  it('has no lamp in the scene until a pointer is on the tissue',()=>{
    const s=setup();s.run(200);
    expect(s.lamp()).toBeUndefined();expect(state.draws.every(d=>!d.lamp)).toBe(true);expect(s.host.dataset.pointerLit).toBeUndefined();
    // Over the canvas but beside the heart: still none.
    s.pointer('pointermove',...BESIDE);s.run(300);
    expect(s.lamp()).toBeUndefined();expect(s.host.dataset.pointerLit).toBeUndefined();
  });
  it('pointer in: the lamp comes up to its full level in ms.in, on the point under the pointer, and the scene is drawn with it',()=>{
    const s=setup();s.run(100);const before=state.draws.length;
    s.pointer('pointermove',...MIDDLE);s.run(row.ms.in/2);
    const part=s.lamp()!.intensity;expect(s.lamp()!.visible).toBe(true);expect(part).toBeGreaterThan(0);expect(part).toBeLessThan(full);
    s.run(row.ms.in/2+40);
    expect(s.lamp()!.intensity).toBeCloseTo(full,9);expect(s.host.dataset.pointerLit).toBe('tissue');
    // The front face of the box is 20 mm toward the eye; the lamp stands liftMm off it, on the line to the eye.
    const p=s.lamp()!.position;expect([p.x,p.y]).toEqual([expect.closeTo(0,6),expect.closeTo(0,6)]);expect(p.z).toBeCloseTo(20+TISSUE_LIGHT.liftMm,6);
    expect(state.draws.slice(before).some(d=>d.lamp&&Math.abs(d.level-full)<1e-9)).toBe(true);
  });
  it('the readout\'s light says the light as it is applied: nothing before a pointer, then its place and whether it is on tissue',()=>{
    type Light={active:boolean;screen:[number,number]|null;onTissue:boolean;nearestPanel:string|null;othersDim:number;ring:unknown}|null;
    const s=setup(),read=():Light=>(s.host as unknown as {priorbeatReadout():{light:Light}}).priorbeatReadout().light;
    s.run(100);expect(read()).toEqual({active:false,screen:null,onTissue:false,nearestPanel:null,othersDim:0,ring:null});
    s.pointer('pointermove',...MIDDLE);s.run(row.ms.in+60);expect(read()).toEqual({active:true,screen:[...MIDDLE],onTissue:true,nearestPanel:null,othersDim:0,ring:null});
    s.pointer('pointermove',...BESIDE);s.run(row.ms.out+60);expect(read()).toEqual({active:true,screen:[...BESIDE],onTissue:false,nearestPanel:null,othersDim:0,ring:null});
    // The panel's box is not carried. `ring` is the scene's ring (pointer-ring-wiring.test.ts); a pointer on an element over the
    // heart, as here, has none.
    expect(Object.keys(read()!)).toEqual(['active','screen','onTissue','nearestPanel','othersDim','ring']);
  });
  it('pointer out: the lamp goes down in ms.out and the scene is drawn again as it was, with no lamp',()=>{
    const s=setup();s.run(100);s.pointer('pointermove',...MIDDLE);s.run(row.ms.in+60);
    expect(state.draws.at(-1)).toEqual({lamp:true,level:expect.closeTo(full,9)});
    // The pointer leaves the window.
    s.pointer('pointerout',-1,250);s.run(row.ms.out/2);
    expect(s.lamp()!.visible).toBe(true);expect(s.lamp()!.intensity).toBeLessThan(full);
    s.run(row.ms.out/2+40);
    expect(s.lamp()!.visible).toBe(false);expect(s.host.dataset.pointerLit).toBeUndefined();
    expect(state.draws.at(-1)).toEqual({lamp:false,level:0});
    // And from the heart to bare canvas beside it: the same.
    s.pointer('pointermove',...MIDDLE);s.run(row.ms.in+60);expect(state.draws.at(-1)!.lamp).toBe(true);
    s.pointer('pointermove',...BESIDE);s.run(row.ms.out+60);
    expect(state.draws.at(-1)).toEqual({lamp:false,level:0});expect(s.host.dataset.pointerLit).toBeUndefined();
  });
  it('a pointer that is not over the heart\'s canvas lights no tissue, wherever it is on the page',()=>{
    const s=setup();s.run(100);s.doc.on='page';
    s.pointer('pointermove',...MIDDLE);s.run(400);
    expect(s.lamp()).toBeUndefined();expect(s.host.dataset.pointerLit).toBeUndefined();
  });
  it('a finger gives nothing, and puts out a mouse\'s light',()=>{
    const s=setup();s.run(100);
    s.pointer('pointermove',...MIDDLE,{pointerType:'touch'});s.run(400);
    expect(s.lamp()).toBeUndefined();expect(s.host.dataset.pointerLit).toBeUndefined();expect(state.draws.every(d=>!d.lamp)).toBe(true);
    s.pointer('pointermove',...MIDDLE);s.run(row.ms.in+60);expect(s.lamp()!.visible).toBe(true);
    s.pointer('pointermove',...MIDDLE,{pointerType:'touch'});s.run(row.ms.out+60);
    expect(s.lamp()!.visible).toBe(false);expect(s.host.dataset.pointerLit).toBeUndefined();
  });
  it('a pen carries the light as a mouse does',()=>{
    const s=setup();s.run(100);s.pointer('pointermove',...MIDDLE,{pointerType:'pen'});s.run(row.ms.in+60);
    expect(s.lamp()!.intensity).toBeCloseTo(full,9);
  });
  it('under reduced motion the light is the same: a fade is not travel, and nothing here moves by itself',()=>{
    const s=setup({reduced:true});s.run(100);
    s.pointer('pointermove',...MIDDLE);s.run(row.ms.in/2);
    expect(s.lamp()!.intensity).toBeGreaterThan(0);expect(s.lamp()!.intensity).toBeLessThan(full);
    s.run(row.ms.in/2+40);expect(s.lamp()!.intensity).toBeCloseTo(full,9);expect(s.host.dataset.pointerLit).toBe('tissue');
    s.pointer('pointerout',-1,250);s.run(row.ms.out+60);
    expect(s.lamp()!.visible).toBe(false);expect(state.draws.at(-1)).toEqual({lamp:false,level:0});
  });
  it('a held study frame is never lit',()=>{
    const s=setup({search:'?studyFrame=7'});s.run(100);const drawn=state.draws.length;
    s.pointer('pointermove',...MIDDLE);s.run(400);
    expect(s.lamp()).toBeUndefined();expect(s.host.dataset.pointerLit).toBeUndefined();expect(state.draws.length).toBe(drawn);
  });
  it('makes one element of its own on the page, hidden from assistive technology, and takes it and the lamp away with the scene',()=>{
    const s=setup();s.run(100);
    expect(s.doc.body.children).toHaveLength(1);
    expect(s.glow().getAttribute('data-pointer-glow')).toBe('');expect(s.glow().getAttribute('aria-hidden')).toBe('true');
    s.pointer('pointermove',...MIDDLE);s.run(row.ms.in+60);expect(s.lamp()).toBeDefined();
    s.dispose();
    expect(s.glow().gone).toBe(true);expect(s.lamp()).toBeUndefined();expect(s.host.dataset.pointerLit).toBeUndefined();
  });
});
// Mounted route regressions. Use distinct nodes even when React reuses the panel's id.
// The ordinary pointer-out/fade and idle behaviour are covered independently above.
function routedGlass(){
  const s=setup({search:'?studyFrame=19',reduced:true});s.doc.on='page';
  type Rect=[number,number,number,number];
  class Panel extends El{
    id='panel-views';role='supporting';child:Panel|null=null;home=false;isConnected=false;
    constructor(public rect:Rect){super();this.dataset.layoutRole=this.role;}
    getBoundingClientRect(){const [left,top,right,bottom]=this.rect;return {left,top,right,bottom,width:right-left,height:bottom-top};}
    closest(q:string){if(q.includes('[data-case-home]'))return this.home?this:null;return null;}
    querySelector(q:string){return q.includes('data-room-glass')?this.child:null;}
  }
  const panel=(rect:Rect)=>new Panel(rect);
  let live:Panel[]=[];s.doc.querySelectorAll=(()=>live) as typeof s.doc.querySelectorAll;
  const route=(screen:string)=>s.host.dispatchEvent(Object.assign(new Event('priorbeat:scene'),{detail:{screen,case:'c-0417',state:'rest',section:''}}));
  return {...s,panel,show:(...nodes:Panel[])=>{for(const n of live)n.isConnected=false;for(const n of nodes)n.isConnected=true;live=nodes;},route};
}

describe('glass follows the rendered screen, not the removed owner',()=>{
  it('does not fade a removed panel in the empty room under a parked pointer',()=>{
    const s=routedGlass(),a=s.panel([80,70,260,350]);try{
      s.route('IN-2');s.show(a);s.pointer('pointermove',105,150);s.run(320);
      expect(s.glow().getAttribute('data-edge')).toBe('left');
      s.show();s.route('FI-7');
      expect(s.glow().getAttribute('data-edge')).toBeNull();s.run(40);
      expect(s.glow().getAttribute('data-edge')).toBeNull();
    }finally{s.dispose();}
  });
  it('severs the old DOM owner at commit even if the new screen reuses its id; relights the replacement with no pointer event',()=>{
    const s=routedGlass(),a=s.panel([80,70,260,350]),b=s.panel([32,100,110,300]);try{
      s.route('FI-7');s.show(a);s.pointer('pointermove',105,150);s.run(320);
      expect(a.getAttribute('data-pointer-lit')).toBe('left');s.show(b);s.route('FI-9');
      expect(a.getAttribute('data-pointer-lit')).toBeNull();s.run(240);
      expect(b.getAttribute('data-pointer-lit')).toBe('right');
    }finally{s.dispose();}
  });
  it('excludes the wide Case home bare band and naked record, and lights the actual story edge',()=>{
    const s=routedGlass(),parent=s.panel([70,280,410,756]),story=s.panel([80,435,390,750]),record=s.panel([1410,100,1810,850]);try{
      parent.home=record.home=true;parent.child=story;record.id='panel-record';
      s.route('FI-1');s.show(parent,record);s.pointer('pointermove',240,300);s.run(320);
      expect(s.glow().getAttribute('data-edge')).toBeNull();s.pointer('pointermove',235,440);s.run(320);
      expect(story.getAttribute('data-pointer-lit')).toBe('top');
      s.pointer('pointermove',1500,190);s.run(320);expect(s.glow().getAttribute('data-edge')).toBeNull();
    }finally{s.dispose();}
  });
});
