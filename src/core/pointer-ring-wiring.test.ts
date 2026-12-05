import {afterEach,describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,Vector3} from 'three';
import config from '../../config/showcase.json';
import {mountVisitor} from './visitor-runtime';
import {forget,pump} from './between-callbacks.double';
import {POINTER_RING,RING_RATE} from './pointer-ring';
import {POINTER_RING_MARK} from './pointer-image';

/** THE RING, wired as the visitor's runtime wires it (lead, 8:54, 10:32 and 10:56 AM MT, 5 December 2026). A renderer that only
 * remembers the ring the scene held when it was asked to draw, a document that hears events, and one clock for the page: the
 * animation callbacks, the events' times and `performance.now()` all read it, and a picture may be made to cost time on it. */
interface Drawn {ring:boolean;opacity:number;lean:number;at:[number,number,number]|null}
const state=vi.hoisted(()=>({draws:[] as Drawn[],now:100000,costMs:0,core:null as null|{azimuth:number;scene:{children:{name:string}[]}}}));
vi.mock('./SceneCore',async()=>{
  const {PerspectiveCamera,Scene,Vector3}=await import('three');
  return {SceneCore:class{
    camera=new PerspectiveCamera(30,2,10,3000);azimuth=0;lastFrame=Number.NaN;lastWithin=0;scene=new Scene();fixture:unknown;coverage:unknown;
    constructor(_canvas:unknown,factory:(t:unknown,scene:unknown,cfg:unknown,options:{heavy:boolean})=>unknown){this.fixture=factory({},{},{},{heavy:false});state.core=this;}
    setTier(){} setBeat(){} dispose(){}
    size(w:number,h:number){this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
    info(){return {fixture:{id:'CPU'},frame:this.lastFrame,samples:1,visitorTier:'balanced'};}
    draw(frame:number,within=0){
      this.camera.position.set(400*Math.sin(this.azimuth),0,400*Math.cos(this.azimuth));this.camera.lookAt(0,0,0);this.camera.updateMatrixWorld(true);
      this.lastFrame=frame;this.lastWithin=within;
      // What a renderer would be given: the ring in the scene, if it is to be drawn, and how it lies to the camera.
      const ring=this.scene.children.find(o=>o.name==='Pointer ring') as unknown as {visible:boolean;material:{opacity:number};position:InstanceType<typeof Vector3>;getWorldDirection(v:InstanceType<typeof Vector3>):InstanceType<typeof Vector3>}|undefined;
      const shown=!!ring&&ring.visible;
      state.draws.push({ring:shown,opacity:shown?ring.material.opacity:0,
        lean:shown?ring.getWorldDirection(new Vector3()).angleTo(this.camera.getWorldDirection(new Vector3()).negate()):0,
        at:shown?[ring.position.x,ring.position.y,ring.position.z]:null});
      // The picture's cost, on the page's one clock.
      state.now+=state.costMs;
    }
  }};
});
vi.mock('./caseAtlasPreview',()=>({installCaseAtlasSource:()=>()=>{}}));
vi.mock('./between-callbacks',async()=>(await import('./between-callbacks.double')).double);

class El extends EventTarget{
  children:El[]=[];dataset:Record<string,string>={screen:'FI-4',section:''};tabIndex=-1;width=1600;height=800;gone=false;
  attributes=new Map<string,string>();
  style:Record<string,unknown>&{setProperty(name:string,value:string):void;removeProperty(name:string):void}={setProperty(){},removeProperty(){}};
  setAttribute(name:string,value:string){this.attributes.set(name,value);} getAttribute(name:string){return this.attributes.get(name)??null;}
  removeAttribute(name:string){this.attributes.delete(name);} hasAttribute(name:string){return this.attributes.has(name);}
  prepend(e:El){this.children.unshift(e);} append(e:El){this.children.push(e);} remove(){this.gone=true;} setPointerCapture(){}
  closest(){return null;}
  getBoundingClientRect(){return {left:100,top:50,right:900,bottom:450,width:800,height:400};}
}
class Doc extends EventTarget{
  hidden=false;reduced=false;documentElement={hasAttribute:()=>this.reduced};body=new El();made:El[]=[];
  createElement(){const e=new El();this.made.push(e);return e;}
  querySelectorAll(){return [];}
}
function heart(){
  const organ=new Group(),tissue=new Mesh(new BoxGeometry(60,100,40,2,2,2),new MeshBasicMaterial());
  tissue.userData.restSpace='heart-local millimetres';tissue.userData.layer='muscle';organ.add(tissue);organ.updateMatrixWorld(true);
  return {organ,pointAtTime:(p:Vector3,_seconds:number,out:Vector3)=>out.copy(p),describe:()=>({restBpm:72}),dispose(){}};
}
type Ring={at:[number,number];on:'tissue'|'canvas'}|null;
function setup({search='',reduced=false,forced=false,costMs=0}={}){
  const raf=new Map<number,FrameRequestCallback>();let seq=0;const doc=new Doc();doc.reduced=reduced;
  state.now=100000;state.costMs=costMs;
  const colours={matches:forced};
  vi.stubGlobal('location',{search});vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('document',doc);
  vi.stubGlobal('matchMedia',(query:string)=>/forced-colors/.test(query)?colours:{matches:reduced});
  vi.stubGlobal('performance',{now:()=>state.now});
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf.set(++seq,f);return seq;});vi.stubGlobal('cancelAnimationFrame',(id:number)=>raf.delete(id));
  vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});
  let seen:(entries:{isIntersecting:boolean}[])=>void=()=>{};
  vi.stubGlobal('IntersectionObserver',class{constructor(f:typeof seen){seen=f;}observe(){}disconnect(){}});
  const host=new El(),dispose=mountVisitor(host as unknown as HTMLElement,heart as never),canvas=host.children[0]!;
  /** Animation callbacks, each `step` ms after the one before began or after its picture ended, whichever is later, for this many ms. */
  const run=(ms:number,step=1000/60)=>{let due=state.now+step;for(const end=state.now+ms;state.now<end;){state.now=Math.max(due,state.now);due=state.now+step;const [id,f]=[...raf][0]!;raf.delete(id);f(state.now);pump();}};
  /** A pointer event the document hears. On the canvas itself unless `on` says the page (an element that is not over the heart)
   * or a spot (an element of the page that lies over the heart, as a hairline's dwell spot does). */
  const spot=Object.assign(new El(),{closest:()=>({})});
  const pointer=(type:string,clientX:number,clientY:number,more:Record<string,unknown>={},on:'canvas'|'page'|'spot'='canvas')=>{
    const e=Object.assign(new Event(type,{cancelable:true}),{pointerId:1,pointerType:'mouse',isPrimary:true,button:0,clientX,clientY,relatedTarget:null,...more});
    Object.defineProperty(e,'timeStamp',{value:state.now});Object.defineProperty(e,'target',{value:on==='canvas'?canvas:on==='spot'?spot:doc.body});doc.dispatchEvent(e);return e;
  };
  const send=(detail:unknown)=>host.dispatchEvent(new CustomEvent('priorbeat:controls',{bubbles:true,detail}));
  const ring=():Ring=>(host as unknown as {priorbeatReadout():{light:{ring:Ring}|null}}).priorbeatReadout().light?.ring??null;
  const object=()=>state.core!.scene.children.find(o=>o.name==='Pointer ring');
  return {doc,host,canvas,run,pointer,send,dispose,ring,object,colours,seen:(on:boolean)=>seen([{isIntersecting:on}]),mark:()=>host.dataset.pointerRing};
}
afterEach(()=>{vi.unstubAllGlobals();forget();state.draws.length=0;state.core=null;state.costMs=0;});

const row=config.motion.interactions.find(r=>r.n===9)!,LIMIT_MS=1000/config.perf.minFps;
// The canvas is 800 by 400 at 100, 50; the heart here is a box 60 by 100 by 40 mm at its middle, seen from 400 mm in front.
const MIDDLE=[500,250] as const,BESIDE=[130,80] as const,last=()=>state.draws.at(-1)!;
/** A page that has run long enough at the screen's rate for the scene to have taken the ring. */
const taken=(options:Parameters<typeof setup>[0]={})=>{const s=setup(options);s.run(400);return s;};

describe('the ring, in the running scene',()=>{
  it('states what it is tested against: the Heart hover times, the least rate, and the mark\'s name',()=>{
    expect([row.ms.in,row.ms.out]).toEqual([120,200]);expect(LIMIT_MS).toBeCloseTo(1000/30,9);expect(POINTER_RING_MARK).toBe('data-pointer-ring');
  });
  it('has no ring, no mark and nothing in the readout until a pointer is on the canvas',()=>{
    const s=taken();
    expect(s.object()).toBeUndefined();expect(s.mark()).toBeUndefined();expect(s.ring()).toBeNull();expect(state.draws.every(d=>!d.ring)).toBe(true);
  });
  it('off the tissue it faces the eye about the pointer; the mark is on the heart\'s element and the readout says where and on what',()=>{
    const s=taken();s.pointer('pointermove',...BESIDE);s.run(row.ms.in+60);
    expect(last()).toEqual({ring:true,opacity:1,lean:expect.closeTo(0,9),at:expect.anything()});
    expect(s.mark()).toBe('');expect(s.ring()).toEqual({at:[expect.closeTo(BESIDE[0],6),expect.closeTo(BESIDE[1],6)],on:'canvas'});
  });
  it('on the tissue it lies in the surface\'s plane, on the point met, a hair toward the eye',()=>{
    const s=taken();s.pointer('pointermove',...MIDDLE);s.run(row.ms.in+60);
    // The front face of the box is 20 mm toward the eye and faces it.
    expect(last().ring).toBe(true);expect(last().at).toEqual([expect.closeTo(0,6),expect.closeTo(0,6),expect.closeTo(20+POINTER_RING.towardEyeMm,6)]);
    expect(s.ring()).toEqual({at:[expect.closeTo(MIDDLE[0],6),expect.closeTo(MIDDLE[1],6)],on:'tissue'});expect(s.mark()).toBe('');
    // Near the box's edge, where the mesh's own normals lean (a box's corners carry the face's normal: flat here), still the face.
    expect(last().lean).toBeCloseTo(0,6);
  });
  it('comes in ms.in and goes in ms.out at the canvas\'s edge; the mark stands only while a picture carries the ring',()=>{
    const s=taken();s.pointer('pointermove',...BESIDE);s.run(row.ms.in/2);
    expect(last().ring).toBe(true);expect(last().opacity).toBeGreaterThan(0);expect(last().opacity).toBeLessThan(1);expect(s.mark()).toBe('');
    s.run(row.ms.in/2+40);expect(last().opacity).toBe(1);
    // Onto an element of the page: the ring goes, and the image carries its own once it has gone.
    s.pointer('pointermove',950,250,{},'page');s.run(row.ms.out/2);
    expect(last().ring).toBe(true);expect(last().opacity).toBeLessThan(1);expect(s.mark()).toBe('');
    s.run(row.ms.out/2+40);
    expect(last().ring).toBe(false);expect(s.mark()).toBeUndefined();expect(s.ring()).toBeNull();
    // Out of the window: the same.
    s.pointer('pointermove',...BESIDE);s.run(row.ms.in+60);expect(last().opacity).toBe(1);
    s.pointer('pointerout',-1,250);s.run(row.ms.out+60);
    expect(last().ring).toBe(false);expect(s.mark()).toBeUndefined();expect(s.ring()).toBeNull();
  });
  it('turns from the eye to the surface and back in the same times, and under reduced motion takes its new lie at once',()=>{
    // A surface that leans from the eye: the heart turned a little.
    const leaning=(reduced:boolean)=>{const s=taken({reduced});state.core!.azimuth=.6;s.pointer('pointermove',...BESIDE);s.run(row.ms.in+60);return s;};
    const s=leaning(false);expect(last().lean).toBeCloseTo(0,9);
    s.pointer('pointermove',...MIDDLE);s.run(row.ms.in/2);
    const part=last().lean;expect(part).toBeGreaterThan(0);
    s.run(row.ms.in/2+40);const whole=last().lean;expect(whole).toBeGreaterThan(part);expect(last().opacity).toBe(1);
    s.pointer('pointermove',...BESIDE);s.run(row.ms.out/2);expect(last().lean).toBeGreaterThan(0);expect(last().lean).toBeLessThan(whole);
    s.run(row.ms.out/2+40);expect(last().lean).toBeCloseTo(0,9);
    s.dispose();vi.unstubAllGlobals();forget();state.draws.length=0;
    // Lead, 10:56 AM MT: "under reduced motion the ring does not turn between eye and surface; it takes its new lie at once."
    const r=leaning(true);r.pointer('pointermove',...MIDDLE);r.run(1000/60+1);
    expect(last().lean).toBeCloseTo(whole,6);
    r.pointer('pointermove',...BESIDE);r.run(1000/60+1);expect(last().lean).toBeCloseTo(0,9);expect(last().ring).toBe(true);
  });
  it('a finger has no ring, and puts out a mouse\'s; a pen has one as a mouse does',()=>{
    const s=taken();s.pointer('pointermove',...BESIDE,{pointerType:'touch'});s.run(400);
    expect(s.object()).toBeUndefined();expect(s.mark()).toBeUndefined();
    s.pointer('pointermove',...BESIDE,{pointerType:'pen'});s.run(row.ms.in+60);expect(last().ring).toBe(true);expect(s.mark()).toBe('');
    s.pointer('pointermove',...BESIDE,{pointerType:'touch'});s.run(row.ms.out+60);
    expect(last().ring).toBe(false);expect(s.mark()).toBeUndefined();expect(s.ring()).toBeNull();
  });
  it('an element over the canvas has the image\'s own ring: none from the scene there',()=>{
    const s=taken();s.pointer('pointermove',...MIDDLE,{},'page');s.run(400);
    expect(s.object()).toBeUndefined();expect(s.mark()).toBeUndefined();expect(s.ring()).toBeNull();
    // An element that lies over the heart: the tissue under it is lit as built, and the ring is still the image's.
    s.pointer('pointermove',...MIDDLE,{},'spot');s.run(400);
    expect(s.host.dataset.pointerLit).toBe('tissue');expect(s.object()).toBeUndefined();expect(s.mark()).toBeUndefined();expect(s.ring()).toBeNull();
  });
  it('a held study frame has no ring, no mark and no picture for the pointer, ever',()=>{
    const s=setup({search:'?studyFrame=7'});s.run(400);const drawn=state.draws.length;
    s.pointer('pointermove',...BESIDE);s.run(400);s.pointer('pointermove',...MIDDLE);s.run(400);
    expect(s.object()).toBeUndefined();expect(s.mark()).toBeUndefined();expect(s.ring()).toBeNull();expect(state.draws.length).toBe(drawn);
  });
  it('under forced colours the scene draws no ring and sets no mark; when they end it takes the ring again',()=>{
    const s=taken({forced:true});s.pointer('pointermove',...BESIDE);s.run(400);
    expect(s.object()).toBeUndefined();expect(s.mark()).toBeUndefined();expect(s.ring()).toBeNull();
    s.colours.matches=false;s.run(400);s.pointer('pointermove',BESIDE[0]+1,BESIDE[1]);s.run(row.ms.in+60);
    expect(last().ring).toBe(true);expect(s.mark()).toBe('');
    // And when they come while the ring is drawn: gone at once, the mark with it.
    s.colours.matches=true;s.run(1000/60+1);
    expect(last().ring).toBe(false);expect(s.mark()).toBeUndefined();expect(s.ring()).toBeNull();
  });
  it('a hidden page, a page off the screen and a lost context put the mark off at once; the measure is taken again after each',()=>{
    for(const gone of ['hidden','off screen','context lost'] as const){
      const s=taken();s.pointer('pointermove',...BESIDE);s.run(row.ms.in+60);expect(s.mark()).toBe('');
      const set=(on:boolean)=>{if(gone==='hidden')s.doc.hidden=on;else if(gone==='off screen')s.seen(!on);else s.canvas.dispatchEvent(new Event(on?'webglcontextlost':'webglcontextrestored'));};
      set(true);s.run(1000/60+1);
      expect(s.mark(),gone).toBeUndefined();expect(s.ring(),gone).toBeNull();
      // Back: the image carries the ring until RING_RATE.pictures gaps have been taken again, then the scene has it.
      set(false);s.run(1000/60*2);expect(s.mark(),gone).toBeUndefined();
      s.run(1000/60*(RING_RATE.pictures+2)+row.ms.in+60);expect(s.mark(),gone).toBe('');expect(last().ring,gone).toBe(true);
      s.dispose();vi.unstubAllGlobals();forget();state.draws.length=0;
    }
  });
  it('under the rate the image carries the ring: no ring from the scene, no mark, and the page draws as it did',()=>{
    // Each picture costs 40 ms: the gaps between pictures are over 1000/perf.minFps.
    const s=setup({costMs:40});s.run(1500);const drawn=state.draws.length;
    s.pointer('pointermove',...BESIDE);s.run(1500);
    expect(s.object()).toBeUndefined();expect(s.mark()).toBeUndefined();expect(s.ring()).toBeNull();expect(state.draws.length).toBeGreaterThan(drawn);
    // The page comes up to the rate: the scene takes the ring. It falls under again: the image has it back, at once.
    state.costMs=0;s.run(1000/60*(RING_RATE.pictures+2)+row.ms.in+60);expect(last().ring).toBe(true);expect(s.mark()).toBe('');
    state.costMs=40;s.run(40*(RING_RATE.pictures+2)*2);expect(last().ring).toBe(false);expect(s.mark()).toBeUndefined();expect(s.ring()).toBeNull();
  });
  it('before the measure is taken the image carries the ring: a page just made has no mark',()=>{
    const s=setup();s.pointer('pointermove',...BESIDE);s.run(1000/60*2);
    expect(s.mark()).toBeUndefined();expect(state.draws.every(d=>!d.ring)).toBe(true);
  });
  it('a page stopped by the time controls has the ring as a playing page: a picture as the pointer moves, and none when it is still',()=>{
    const s=taken();s.send({transport:'pause',positionMs:212,speed:1});s.run(400);
    const drawn=state.draws.length;s.run(400);expect(state.draws.length).toBe(drawn);
    s.pointer('pointermove',...BESIDE);s.run(row.ms.in+60);
    expect(last().ring).toBe(true);expect(last().opacity).toBe(1);expect(s.mark()).toBe('');expect(s.ring()!.on).toBe('canvas');
    // Still: nothing more is drawn. Moved: one picture, with the ring where the pointer is.
    const still=state.draws.length;s.run(400);expect(state.draws.length).toBe(still);
    s.pointer('pointermove',BESIDE[0]+40,BESIDE[1]+10);s.run(1000/60*2);
    expect(state.draws.length).toBe(still+1);expect(s.ring()).toEqual({at:[expect.closeTo(BESIDE[0]+40,6),expect.closeTo(BESIDE[1]+10,6)],on:'canvas'});
    s.pointer('pointermove',...MIDDLE);s.run(row.ms.in+60);expect(s.ring()!.on).toBe('tissue');
  });
  it('a stopped page that has never taken the measure takes it from the move to its picture, a picture as the pointer moves',()=>{
    // Stopped before RING_RATE.pictures pictures were drawn.
    const s=setup();s.run(1000/60*2);s.send({transport:'pause',positionMs:212,speed:1});s.run(400);
    expect(s.mark()).toBeUndefined();
    // Each move draws one picture, without the ring, until the gaps are taken; then the scene has the ring.
    let moves=0;
    while(s.mark()===undefined&&moves<RING_RATE.pictures+2){
      const before=state.draws.length;s.pointer('pointermove',BESIDE[0]+moves,BESIDE[1]);s.run(1000/60*2);moves++;
      if(!last().ring)expect(state.draws.length,String(moves)).toBe(before+1);
    }
    expect(moves).toBeGreaterThan(1);expect(moves).toBeLessThanOrEqual(RING_RATE.pictures+1);
    s.run(row.ms.in+60);expect(last().ring).toBe(true);expect(last().opacity).toBe(1);expect(s.mark()).toBe('');
  });
  it('a stopped page whose pictures take too long keeps the image\'s ring, and stops drawing for the pointer once it knows',()=>{
    const s=setup({costMs:40});s.run(1000/60*2);s.send({transport:'pause',positionMs:212,speed:1});s.run(600);
    const drawn=state.draws.length;
    for(let i=0;i<RING_RATE.pictures*3;i++){s.pointer('pointermove',BESIDE[0]+i,BESIDE[1]);s.run(100);}
    expect(state.draws.length-drawn).toBeLessThanOrEqual(RING_RATE.pictures);
    expect(state.draws.every(d=>!d.ring)).toBe(true);expect(s.mark()).toBeUndefined();expect(s.ring()).toBeNull();
  });
  // Lead, 12:20 PM MT: "a stopped page is measured again from the pictures it draws anyway. No picture is drawn for the measure's sake."
  /** The hand on a stopped page: moves over bare canvas, which the page draws nothing for once the measure is held; then moves on
   * the tissue, each of which the page draws for the tissue's light. True once the scene has the ring. */
  const stoppedHand=(s:ReturnType<typeof setup>)=>{
    const drawn=state.draws.length;
    for(let i=0;i<RING_RATE.pictures*2;i++){s.pointer('pointermove',BESIDE[0]+i,BESIDE[1]);s.run(1000/60*2);}
    expect(state.draws.length,'no picture for the measure\'s sake').toBe(drawn);expect(s.mark()).toBeUndefined();
    for(let i=0;i<RING_RATE.pictures*2&&s.mark()===undefined;i++){s.pointer('pointermove',MIDDLE[0]+i,MIDDLE[1]+(i%2));s.run(1000/60*2);}
    s.run(row.ms.in+60);
    return s.mark()==='';
  };
  it('a stopped page measured under the rate is measured again by the pictures it draws anyway: inside the rate, the ring is allowed again',()=>{
    // Under the rate while it played; stopped; then its pictures cost nothing.
    const s=setup({costMs:40});s.run(1500);s.send({transport:'pause',positionMs:212,speed:1});s.run(600);
    expect(s.mark()).toBeUndefined();state.costMs=0;
    expect(stoppedHand(s)).toBe(true);
    expect(last().ring).toBe(true);expect(last().opacity).toBe(1);expect(s.ring()!.on).toBe('tissue');
    // And over the bare canvas now: the ring, a picture as the pointer moves.
    s.pointer('pointermove',...BESIDE);s.run(row.ms.out+60);expect(last().ring).toBe(true);expect(s.ring()!.on).toBe('canvas');
  });
  it('a page that starts stopped with its first gaps over the rate, then pictures inside it: the same',()=>{
    const s=setup({costMs:40});s.send({transport:'pause',positionMs:212,speed:1});s.run(600);
    // Its first gaps, from the move to its picture, each over the rate.
    for(let i=0;i<RING_RATE.pictures*3;i++){s.pointer('pointermove',BESIDE[0]+i,BESIDE[1]+40);s.run(100);}
    expect(state.draws.every(d=>!d.ring)).toBe(true);expect(s.mark()).toBeUndefined();state.costMs=0;
    expect(stoppedHand(s)).toBe(true);
    expect(last().ring).toBe(true);expect(last().opacity).toBe(1);expect(s.ring()!.on).toBe('tissue');
  });
  it('on a stopped page a picture long after the pointer last moved gives no gap: the ring is not lost to a wait',()=>{
    const s=taken();s.send({transport:'pause',positionMs:212,speed:1});s.run(400);
    s.pointer('pointermove',...MIDDLE);s.run(row.ms.in+60);expect(s.mark()).toBe('');
    // The pointer rests far longer than any gap the rate allows, and then leaves the window: the light goes out, in pictures.
    for(let i=0;i<RING_RATE.pictures+2;i++){
      s.run(5000);const drawn=state.draws.length;
      s.pointer('pointerout',-1,250);s.run(row.ms.out+60);expect(state.draws.length).toBeGreaterThan(drawn);
      s.pointer('pointermove',MIDDLE[0]+i,MIDDLE[1]);s.run(row.ms.in+60);
      expect(last().ring,String(i)).toBe(true);expect(s.mark(),String(i)).toBe('');
    }
  });
  it('during a drag the ring is drawn at each picture, and only inside the picture',()=>{
    const s=taken();s.pointer('pointermove',...MIDDLE);s.run(row.ms.in+60);
    s.pointer('pointerdown',...MIDDLE);
    for(let i=1;i<=6;i++){s.pointer('pointermove',MIDDLE[0]+i*20,MIDDLE[1]);s.run(1000/60+1);expect(last().ring,String(i)).toBe(true);expect(s.mark(),String(i)).toBe('');}
    // The hand holds the heart beyond the canvas's edge: the canvas still has the pointer, the ring goes.
    s.pointer('pointermove',950,250);s.run(row.ms.out+60);
    expect(last().ring).toBe(false);expect(s.mark()).toBeUndefined();
    s.pointer('pointerup',950,250);
  });
  it('takes the ring and the mark away with the scene',()=>{
    const s=taken();s.pointer('pointermove',...BESIDE);s.run(row.ms.in+60);expect(s.object()).toBeDefined();expect(s.mark()).toBe('');
    s.dispose();expect(s.object()).toBeUndefined();expect(s.mark()).toBeUndefined();
  });
});
