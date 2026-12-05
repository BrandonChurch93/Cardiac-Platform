import {afterEach,describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,Vector3} from 'three';
import {mountVisitor} from './visitor-runtime';
import {forget,pump} from './between-callbacks.double';
import {boxHold,type BoxView} from './drag-box.double';
import {ARC_LIMIT_DEG} from './heart-drag';
import {PRESS_SLOP_PX,SPOT_SELECTOR} from './spot-press';

/** The visitor's runtime with a renderer that only remembers the turn it was asked to draw, and a document that hears events. The event's
 * target is the document itself here (no tree in this test), so the document answers `closest` as the pressed element would. */
const state=vi.hoisted(()=>({draws:[] as number[],core:null as null|{azimuth:number}}));
vi.mock('./SceneCore',async()=>{
  const {PerspectiveCamera}=await import('three');
  return {SceneCore:class{
    camera=new PerspectiveCamera(30,2,10,3000);azimuth=0;lastFrame=Number.NaN;lastWithin=0;scene={};fixture:unknown;coverage:unknown;
    constructor(_canvas:unknown,factory:(t:unknown,scene:unknown,cfg:unknown,options:{heavy:boolean})=>unknown){this.fixture=factory({},{},{},{heavy:false});state.core=this;}
    setTier(){} setBeat(){} dispose(){}
    setView(){return {center:[0,0,0]};}
    size(w:number,h:number){this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
    info(){return {fixture:{id:'CPU'},frame:this.lastFrame,samples:1,visitorTier:'balanced'};}
    draw(frame:number,within=0){
      this.camera.position.set(400*Math.sin(this.azimuth),0,400*Math.cos(this.azimuth));this.camera.lookAt(0,0,0);this.camera.updateMatrixWorld(true);
      this.lastFrame=frame;this.lastWithin=within;state.draws.push(this.azimuth);
    }
  }};
});
/** The harness's own measures (the SceneCore above, the canvas's box, the heart's box below): what the drag's rule is given here. */
const VIEW:BoxView={eyeMm:400,lensDeg:30,canvasHeightPx:400,halfWidthMm:30,halfDepthMm:20};
/** The turn's line on the page: the middle of the canvas across (its box is the element's below). */
const LINE_X=100+800/2;
/** The eye's turn for a hand that took hold at `fromX` of the page and now stands at `toX`, as the long drag's rule should have it
 * (drag-box.double.ts). A press that becomes a turn takes hold where it left the slop. */
const turned=(fromX:number,toX:number)=>boxHold(VIEW,ARC_LIMIT_DEG,0,fromX-LINE_X).eye(toX-LINE_X);
/** The way the eye's angle goes for a hand going right. */
const WAY=Math.sign(turned(400,401));
vi.mock('./caseAtlasPreview',()=>({installCaseAtlasSource:()=>()=>{}}));
// The envelope's tasks between animation callbacks are held in a queue and run by hand, after each callback (between-callbacks.double.ts).
vi.mock('./between-callbacks',async()=>(await import('./between-callbacks.double')).double);

class El extends EventTarget{
  children:El[]=[];style:Record<string,string>={};dataset:Record<string,string>={screen:'FI-4',section:''};tabIndex=-1;width=1600;height=800;captured:number[]=[];
  setAttribute(){} prepend(e:El){this.children.unshift(e);} remove(){} setPointerCapture(id:number){this.captured.push(id);}
  getBoundingClientRect(){return {left:100,top:50,width:800,height:400};}
}
class Doc extends EventTarget{
  hidden=false;documentElement={hasAttribute:()=>false};canvas!:El;on:'spot'|'page'='spot';asked:string[]=[];
  createElement(){return this.canvas=new El();}
  closest(selector:string){this.asked.push(selector);return this.on==='spot'?{}:null;}
}
function heart(){
  const organ=new Group(),tissue=new Mesh(new BoxGeometry(60,100,40,2,2,2),new MeshBasicMaterial());
  tissue.userData.restSpace='heart-local millimetres';tissue.userData.layer='muscle';organ.add(tissue);organ.updateMatrixWorld(true);
  return {organ,pointAtTime:(p:Vector3,_seconds:number,out:Vector3)=>out.copy(p),describe:()=>({restBpm:72}),dispose(){}};
}
function setup(){
  const raf=new Map<number,FrameRequestCallback>();let seq=0,now=100000;const doc=new Doc();
  vi.stubGlobal('location',{search:''});vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('matchMedia',()=>({matches:false}));vi.stubGlobal('document',doc);
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf.set(++seq,f);return seq;});vi.stubGlobal('cancelAnimationFrame',(id:number)=>raf.delete(id));
  vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});vi.stubGlobal('IntersectionObserver',class{observe(){}disconnect(){}});
  const host=new El(),dispose=mountVisitor(host as unknown as HTMLElement,heart as never);
  const tick=()=>{now+=1000/60;const [id,f]=[...raf][0];raf.delete(id);f(now);pump();};
  let stamp=5000;
  /** A pointer event on the document. Each is 10 ms after the one before, or `stampAfterMs`. */
  const pointer=(type:string,clientX:number,clientY=300,more:Record<string,unknown>={})=>{
    const {stampAfterMs=10,...rest}=more as {stampAfterMs?:number};
    const e=Object.assign(new Event(type,{cancelable:true}),{pointerId:1,pointerType:'mouse',isPrimary:true,button:0,clientX,clientY,...rest});
    Object.defineProperty(e,'timeStamp',{value:stamp+=stampAfterMs});doc.dispatchEvent(e);return e;
  };
  /** The click the browser sends on release (detail 1), or one from the keyboard (detail 0). What the page would do with it. */
  const click=(detail=1)=>{
    const e=Object.assign(new Event('click',{cancelable:true}),{detail}),stopped=vi.spyOn(e,'stopPropagation');
    Object.defineProperty(e,'timeStamp',{value:stamp+=3});doc.dispatchEvent(e);
    return e.defaultPrevented&&stopped.mock.calls.length===1?'cancelled':!e.defaultPrevented&&stopped.mock.calls.length===0?'selects':'half';
  };
  return {doc,host,tick,pointer,click,dispose,turn:()=>state.core!.azimuth,now:()=>now,stampTo:(value:number)=>{stamp=value;}};
}
afterEach(()=>{vi.unstubAllGlobals();forget();state.draws.length=0;state.core=null;});

describe('a press on a dwell spot, in the running scene',()=>{
  it('a drag that starts on a spot turns the heart and does not select the spot',()=>{
    const s=setup();s.tick();s.tick();
    const drawn=state.draws.length;
    s.pointer('pointerdown',400);
    expect(s.doc.asked).toContain(SPOT_SELECTOR);
    s.pointer('pointermove',400+PRESS_SLOP_PX);
    // The hand has the heart from here: the canvas takes the pointer and shows it.
    expect(s.doc.canvas.captured).toEqual([1]);expect(s.doc.canvas.style.cursor).toBe('grabbing');
    // That move went no further than the slop: the heart is drawn where it was, with no jump.
    expect(s.turn()).toBeCloseTo(0,12);expect(state.draws.length).toBe(drawn+1);
    s.pointer('pointermove',400+PRESS_SLOP_PX+100);
    expect(s.turn()).toBeCloseTo(turned(400+PRESS_SLOP_PX,400+PRESS_SLOP_PX+100),9);
    // Each move of the hand is drawn at once, not at the next picture of the beat.
    expect(state.draws.length).toBe(drawn+2);expect(state.draws.at(-1)).toBeCloseTo(turned(400+PRESS_SLOP_PX,400+PRESS_SLOP_PX+100),9);
    s.pointer('pointerup',400+PRESS_SLOP_PX+100);
    expect(s.doc.canvas.style.cursor).toBe('grab');
    expect(s.click()).toBe('cancelled');
    // Only that one click. The next press on the spot selects it.
    s.pointer('pointerdown',400);s.pointer('pointerup',400);expect(s.click()).toBe('selects');
    expect(s.turn()).toBeCloseTo(turned(400+PRESS_SLOP_PX,400+PRESS_SLOP_PX+100),9);
  });
  it('a press on a spot that does not move selects the spot and turns nothing',()=>{
    const s=setup();s.tick();s.tick();const drawn=state.draws.length;
    s.pointer('pointerdown',400);s.pointer('pointermove',400+PRESS_SLOP_PX-1);s.pointer('pointerup',400+PRESS_SLOP_PX-1);
    expect(s.click()).toBe('selects');expect(s.turn()).toBe(0);expect(state.draws.length).toBe(drawn);expect(s.doc.canvas.captured).toEqual([]);
  });
  it('leaves alone a press anywhere else on the page, a second finger, a right button and a click from the keyboard',()=>{
    const s=setup();s.tick();s.tick();
    s.doc.on='page';s.pointer('pointerdown',400);s.pointer('pointermove',500);s.pointer('pointerup',500);
    expect(s.turn()).toBe(0);expect(s.click()).toBe('selects');
    s.doc.on='spot';
    s.pointer('pointerdown',400,300,{isPrimary:false,pointerType:'touch'});s.pointer('pointermove',500,300,{pointerType:'touch'});expect(s.turn()).toBe(0);
    s.pointer('pointerdown',400,300,{button:2});s.pointer('pointermove',500);expect(s.turn()).toBe(0);
    s.pointer('pointerdown',400);s.pointer('pointermove',420);s.pointer('pointerup',420);expect(s.click(0)).toBe('selects');
  });
  it('a gesture the browser takes away turns no further and cancels no click',()=>{
    const s=setup();s.tick();s.tick();
    s.pointer('pointerdown',400,300,{pointerType:'touch'});s.pointer('pointermove',420,300,{pointerType:'touch'});s.pointer('pointermove',470,300,{pointerType:'touch'});
    // 70 px from the press; the hand took hold where it left a finger's 10 px of slop.
    const byHand=s.turn();expect(byHand).toBeCloseTo(turned(410,470),9);
    s.pointer('pointercancel',470,300,{pointerType:'touch'});s.pointer('pointermove',600,300,{pointerType:'touch'});
    expect(s.turn()).toBe(byHand);expect(s.click()).toBe('selects');expect(s.doc.canvas.style.cursor).toBe('grab');
  });
  it('after a finger\'s turn from a spot, a tap on another control 100 ms later is heard',()=>{
    const s=setup();s.tick();s.tick();
    s.pointer('pointerdown',400,300,{pointerType:'touch'});s.pointer('pointermove',430,300,{pointerType:'touch'});s.pointer('pointermove',480,300,{pointerType:'touch'});
    s.pointer('pointerup',480,300,{pointerType:'touch',stampAfterMs:10});
    expect(s.turn()).toBeCloseTo(turned(410,480),9);
    // A finger's turn sends no click. The finger taps another control: press 100 ms after the release, release, click.
    s.doc.on='page';
    s.pointer('pointerdown',900,700,{pointerType:'touch',stampAfterMs:100});s.pointer('pointerup',900,700,{pointerType:'touch'});
    expect(s.click()).toBe('selects');
  });
  it('after a mouse turn from a spot the release\'s click is cancelled, and a click on the same spot 200 ms later selects',()=>{
    const s=setup();s.tick();s.tick();
    s.pointer('pointerdown',400);s.pointer('pointermove',460);s.pointer('pointerup',460);
    expect(s.click()).toBe('cancelled');
    s.pointer('pointerdown',400,300,{stampAfterMs:200});s.pointer('pointerup',400);
    expect(s.click()).toBe('selects');
  });
  it('a finger\'s flick heard as one move turns the heart, throws it, and the scene goes on drawing after the release',()=>{
    const s=setup();s.tick();s.tick();
    // The events are stamped on the clock the animation callbacks run on, as in a browser. Down, one move of 120 px, up: 20 ms in all.
    s.stampTo(s.now());
    s.pointer('pointerdown',400,300,{pointerType:'touch'});s.pointer('pointermove',520,300,{pointerType:'touch'});
    const byHand=s.turn();expect(byHand).toBeCloseTo(turned(410,520),9);
    s.pointer('pointerup',520,300,{pointerType:'touch'});
    const drawn=state.draws.length;let last=byHand;
    for(let i=0;i<8;i++){s.tick();expect((s.turn()-last)*WAY).toBeGreaterThanOrEqual(0);last=s.turn();}
    // The coast: further round than the hand left it, and drawn at every callback.
    expect((last-byHand)*WAY).toBeGreaterThan(.5);expect(state.draws.length).toBe(drawn+8);
    // And the spot is not selected by it: a finger sends no click after a turn, and one that came would be cancelled.
    expect(s.click()).toBe('cancelled');
  });
  it('after the scene is taken down nothing listens: no turn, and no click is cancelled',()=>{
    const s=setup();s.tick();s.tick();s.dispose();
    s.pointer('pointerdown',400);s.pointer('pointermove',420);s.pointer('pointermove',500);s.pointer('pointerup',500);
    expect(s.turn()).toBe(0);expect(s.click()).toBe('selects');expect(s.doc.canvas.captured).toEqual([]);
  });
});
