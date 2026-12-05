import {afterEach,describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,Vector3} from 'three';
import {TURN_RADIANS_PER_PX,mountVisitor} from './visitor-runtime';
import {THROW_MOST_TURNS,TURN,mostThrowSpeed} from './heart-turn';
import {PRESS_SLOP_PX} from './spot-press';

/** Throw, coast, settle and reset in the running scene: a renderer that only remembers the turn it was asked to draw, a document that
 * hears events, and animation callbacks on a clock the test owns (the same clock the pointer events are stamped on). */
const state=vi.hoisted(()=>({draws:[] as number[],core:null as null|{azimuth:number}}));
vi.mock('./SceneCore',async()=>{
  const {PerspectiveCamera}=await import('three');
  return {SceneCore:class{
    camera=new PerspectiveCamera(30,2,10,3000);azimuth=0;lastFrame=Number.NaN;lastWithin=0;scene={};fixture:unknown;coverage:unknown;
    constructor(_canvas:unknown,factory:(t:unknown,scene:unknown,cfg:unknown,options:{heavy:boolean})=>unknown){this.fixture=factory({},{},{},{heavy:false});state.core=this;}
    setTier(){} setBeat(){} dispose(){}
    size(w:number,h:number){this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
    info(){return {fixture:{id:'CPU'},frame:this.lastFrame,samples:1,visitorTier:'balanced'};}
    draw(frame:number,within=0){
      this.camera.position.set(400*Math.sin(this.azimuth),0,400*Math.cos(this.azimuth));this.camera.lookAt(0,0,0);this.camera.updateMatrixWorld(true);
      this.lastFrame=frame;this.lastWithin=within;state.draws.push(this.azimuth);
    }
  }};
});
vi.mock('./caseAtlasPreview',()=>({installCaseAtlasSource:()=>()=>{}}));

type Handler=((e:unknown)=>void)|null;
class El extends EventTarget{
  children:El[]=[];style:Record<string,string>={};dataset:Record<string,string>={screen:'FI-4',section:''};tabIndex=-1;width=1600;height=800;
  onpointerdown:Handler=null;onpointermove:Handler=null;onpointerup:Handler=null;onpointercancel:Handler=null;onkeydown:Handler=null;
  setAttribute(){} prepend(e:El){this.children.unshift(e);} remove(){} setPointerCapture(){}
  getBoundingClientRect(){return {left:100,top:50,width:800,height:400};}
}
class Doc extends EventTarget{
  hidden=false;reduced=false;documentElement={hasAttribute:()=>this.reduced};canvas!:El;on:'spot'|'page'|'field'='page';
  createElement(){return this.canvas=new El();}
  closest(selector:string){return this.on==='spot'&&selector.includes('data-hairline-spot')?{}:this.on==='field'&&selector.includes('input')?{}:null;}
}
function heart(){
  const organ=new Group(),tissue=new Mesh(new BoxGeometry(60,100,40,2,2,2),new MeshBasicMaterial());
  tissue.userData.restSpace='heart-local millimetres';tissue.userData.layer='muscle';organ.add(tissue);organ.updateMatrixWorld(true);
  return {organ,pointAtTime:(p:Vector3,_seconds:number,out:Vector3)=>out.copy(p),describe:()=>({restBpm:72}),dispose(){}};
}
function setup(search=''){
  const raf=new Map<number,FrameRequestCallback>();let seq=0,now=100000;const doc=new Doc();
  vi.stubGlobal('location',{search});vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('matchMedia',()=>({matches:false}));vi.stubGlobal('document',doc);
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf.set(++seq,f);return seq;});vi.stubGlobal('cancelAnimationFrame',(id:number)=>raf.delete(id));
  let seen:(entries:{isIntersecting:boolean}[])=>void=()=>{};
  vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});vi.stubGlobal('IntersectionObserver',class{constructor(f:typeof seen){seen=f;}observe(){}disconnect(){}});
  const host=new El(),dispose=mountVisitor(host as unknown as HTMLElement,heart as never);
  /** One animation callback, a sixtieth of a second later unless another wait is given in ms. */
  const tick=(after=1000/60)=>{now+=after;const [id,f]=[...raf][0];raf.delete(id);f(now);};
  const stamped=<T extends Event>(e:T,more:Record<string,unknown>={})=>{Object.assign(e,more);Object.defineProperty(e,'timeStamp',{value:now});return e;};
  /** A pointer event on the canvas, stamped with the clock's time. */
  const canvas=(type:'down'|'move'|'up'|'cancel',clientX:number)=>doc.canvas[`onpointer${type}`]!({type:'pointer'+type,pointerId:1,clientX,clientY:300,timeStamp:now});
  /** A pointer event that reaches the document (a press on a spot of the label layer). */
  const page=(type:string,clientX:number)=>doc.dispatchEvent(stamped(new Event(type,{cancelable:true}),{pointerId:1,pointerType:'mouse',isPrimary:true,button:0,clientX,clientY:300}));
  const key=(k:string,more:Record<string,unknown>={})=>doc.dispatchEvent(stamped(new Event('keydown',{cancelable:true}),{key:k,ctrlKey:false,metaKey:false,altKey:false,...more}));
  const send=(detail:unknown)=>host.dispatchEvent(stamped(new CustomEvent('priorbeat:controls',{bubbles:true,detail})));
  /** A throw on the canvas: `px` to the right in `ms`, a move every animation callback, then let go. Returns the angle at release. */
  const hurl=(px:number,ms=100,from=400)=>{
    canvas('down',from);const steps=Math.round(ms/(1000/60));
    for(let i=1;i<=steps;i++){tick();canvas('move',from+px*i/steps);}
    const at=state.core!.azimuth;canvas('up',from+px);return at;
  };
  return {doc,host,tick,ticks:(n:number,after?:number)=>{for(let i=0;i<n;i++)tick(after);},canvas,page,key,send,hurl,dispose,turn:()=>state.core!.azimuth,draws:()=>state.draws.length,
    screen:(on:boolean)=>seen([{isIntersecting:on}])};
}
afterEach(()=>{vi.unstubAllGlobals();state.draws.length=0;state.core=null;});

/** The whole way of a coast, from the rule and config: the speed starts at the release speed, its part above the floor a plain
 * half-life would leave at the end halves every half-life, and it is 0 at the end. */
const wholeWay=(release:number)=>{const floor=2**(-TURN.coastMaxMs/TURN.halfLifeMs);return release*(TURN.halfLifeMs/Math.LN2*(1-floor)-floor*TURN.coastMaxMs)/(1-floor);};

describe('a thrown heart, in the running scene',()=>{
  it('keeps its speed when let go, coasts, and has settled 900 ms later',()=>{
    const s=setup();s.ticks(3);
    const at=s.hurl(120),speed=120*.008/100;
    expect(at).toBeCloseTo(.96,9);
    s.tick();
    // The first picture after the release: a sixtieth of a second further at very nearly the hand's speed.
    expect((s.turn()-at)/(speed*1000/60)).toBeGreaterThan(.96);expect((s.turn()-at)/(speed*1000/60)).toBeLessThan(1);
    let before=s.turn();
    for(let i=0;i<52;i++){s.tick();expect(s.turn()).toBeGreaterThan(before);before=s.turn();}
    s.ticks(3);
    const end=at+wholeWay(speed);
    expect(s.turn()).toBeCloseTo(end,9);
    s.ticks(30);expect(s.turn()).toBeCloseTo(end,9);
  });
  it('coasts on a paused page too, one picture a callback, and draws no more once settled',()=>{
    const s=setup();s.ticks(3);s.send({transport:'pause',positionMs:300,speed:1});s.ticks(3);
    const held=s.draws();s.ticks(10);expect(s.draws()).toBe(held);
    const at=s.hurl(120);const drawn=s.draws();
    s.ticks(54);
    expect(s.draws()-drawn).toBe(54);expect(s.turn()).toBeGreaterThan(at+.5);
    const settled=s.draws(),end=s.turn();s.ticks(30);expect(s.draws()).toBe(settled);expect(s.turn()).toBe(end);
  });
  it('never draws more than sixty pictures a second while coasting: every second callback of a 120 Hz screen, held page or moving',()=>{
    for(const held of [true,false]){
      const s=setup();s.ticks(3);if(held)s.send({transport:'pause',positionMs:300,speed:1});s.ticks(2);
      s.hurl(120);s.tick(1000/120);const drawn=s.draws();
      s.ticks(60,1000/120);expect(s.draws()-drawn,held?'held':'moving').toBe(30);
      s.dispose();state.draws.length=0;
    }
  });
  it('a press stops a coast where it is; so does an arrow key',()=>{
    const s=setup();s.ticks(3);s.hurl(120);s.ticks(6);
    s.canvas('down',400);const there=s.turn();s.ticks(20);expect(s.turn()).toBe(there);
    // Let go without a move: nothing is thrown.
    s.canvas('up',400);s.ticks(20);expect(s.turn()).toBe(there);
    s.hurl(120);s.ticks(6);s.doc.canvas.onkeydown!({key:'ArrowRight',preventDefault(){}});const stepped=s.turn();s.ticks(20);expect(s.turn()).toBe(stepped);
  });
  it('a hand that stops before letting go throws nothing',()=>{
    const s=setup();s.ticks(3);
    s.canvas('down',400);s.tick();s.canvas('move',460);s.tick();s.canvas('move',520);s.ticks(8);
    const at=s.turn();s.canvas('up',520);s.ticks(30);expect(s.turn()).toBe(at);
  });
  it('under reduced motion the heart stops where it was let go',()=>{
    const s=setup();s.doc.reduced=true;s.ticks(3);
    const at=s.hurl(120);s.ticks(30);expect(s.turn()).toBe(at);
  });
  it('a gesture the browser takes away throws nothing',()=>{
    const s=setup();s.ticks(3);
    s.canvas('down',400);s.tick();s.canvas('move',460);s.tick();s.canvas('move',520);const at=s.turn();s.canvas('cancel',520);s.ticks(30);expect(s.turn()).toBe(at);
  });
  it('a throw that began on a dwell spot coasts as well',()=>{
    const s=setup();s.ticks(3);s.doc.on='spot';
    s.page('pointerdown',400);s.tick();s.page('pointermove',400+PRESS_SLOP_PX);
    for(let i=1;i<=6;i++){s.tick();s.page('pointermove',400+PRESS_SLOP_PX+i*20);}
    const at=s.turn();expect(at).toBeCloseTo(120*.008,9);
    s.page('pointerup',400+PRESS_SLOP_PX+120);s.ticks(60);
    expect(s.turn()).toBeCloseTo(at+wholeWay(120*.008/100),9);
  });
  it('off screen nothing is drawn; seen again, the heart is where the coast ended',()=>{
    const s=setup();s.ticks(3);s.send({transport:'pause',positionMs:300,speed:1});s.ticks(2);
    const at=s.hurl(120);s.screen(false);const drawn=s.draws();s.ticks(120);expect(s.draws()).toBe(drawn);
    s.screen(true);s.tick();
    expect(s.draws()).toBe(drawn+1);expect(s.turn()).toBeCloseTo(at+wholeWay(120*.008/100),9);
    s.ticks(10);expect(s.draws()).toBe(drawn+1);
  });
});

/** Lead, 10:00 PM MT, 4 December 2026: "TURN_RADIANS_PER_PX exported by name: yes" and "A top speed for a throw: yes ... Stand-in:
 * no throw carries the heart more than one whole turn." */
describe('the hand\'s turn and the throw\'s limit, in the running scene',()=>{
  it('a drag turns the heart by TURN_RADIANS_PER_PX for each px across, read by name by whoever needs it',()=>{
    expect(TURN_RADIANS_PER_PX).toBe(.008);
    for(const px of [1,37,250,-90]){
      const s=setup();s.ticks(3);s.canvas('down',400);s.tick();s.canvas('move',400+px);
      expect(s.turn()).toBeCloseTo(px*TURN_RADIANS_PER_PX,12);s.dispose();state.draws.length=0;
    }
  });
  it('a hard flick on the canvas ends one whole turn on, not more, either way round',()=>{
    for(const px of [900,4000,-900]){
      const s=setup();s.ticks(3);
      const at=s.hurl(px,50);expect(Math.abs(px)*TURN_RADIANS_PER_PX/50).toBeGreaterThan(mostThrowSpeed());
      s.ticks(60);
      expect(s.turn()-at,String(px)).toBeCloseTo(Math.sign(px)*THROW_MOST_TURNS*2*Math.PI,9);
      const ended=s.turn();s.ticks(10);expect(s.turn()).toBe(ended);
      s.dispose();state.draws.length=0;
    }
  });
  it('a hard flick that began on a dwell spot is held to the same limit',()=>{
    const s=setup();s.ticks(3);s.doc.on='spot';
    s.page('pointerdown',400);s.tick();s.page('pointermove',1300);s.tick();s.page('pointermove',2200);
    const at=s.turn();s.page('pointerup',2200);s.ticks(60);
    expect(s.turn()-at).toBeCloseTo(THROW_MOST_TURNS*2*Math.PI,9);
  });
  it('while the hand holds it the heart is never held back: seven radians by hand is seven radians',()=>{
    const s=setup();s.ticks(3);s.canvas('down',400);s.tick();s.canvas('move',400+875);expect(s.turn()).toBeCloseTo(7,9);
  });
});

describe('bringing the heart back to the front view',()=>{
  it('the R key: at once, in one picture, upper or lower case',()=>{
    for(const k of ['r','R']){
      const s=setup();s.ticks(3);s.send({transport:'pause',positionMs:300,speed:1});s.ticks(2);
      s.canvas('down',400);s.tick();s.canvas('move',500);s.ticks(10);s.canvas('up',500);expect(s.turn()).toBeCloseTo(.8,9);
      const drawn=s.draws();s.key(k);
      expect(s.turn()).toBe(0);expect(s.draws()).toBe(drawn+1);s.ticks(10);expect(s.draws()).toBe(drawn+1);
      // Already at the front: nothing is drawn.
      s.key(k);expect(s.draws()).toBe(drawn+1);
      s.dispose();state.draws.length=0;
    }
  });
  it('the R key stops a coast, and is left alone while typing, with a modifier, or when another control has taken it',()=>{
    const s=setup();s.ticks(3);s.hurl(120);s.ticks(5);s.key('r');expect(s.turn()).toBe(0);s.ticks(30);expect(s.turn()).toBe(0);
    s.canvas('down',400);s.tick();s.canvas('move',500);s.ticks(10);s.canvas('up',500);const at=s.turn();
    s.doc.on='field';s.key('r');expect(s.turn()).toBe(at);s.doc.on='page';
    for(const modifier of ['ctrlKey','metaKey','altKey'])s.key('r',{[modifier]:true});
    expect(s.turn()).toBe(at);
    const taken=Object.assign(new Event('keydown',{cancelable:true}),{key:'r'});taken.preventDefault();s.doc.dispatchEvent(taken);expect(s.turn()).toBe(at);
    s.key('x');expect(s.turn()).toBe(at);
  });
  it('the reset control, {view:\'reset\'}: back in 500 ms, never past the front, the short way round',()=>{
    const s=setup();s.ticks(3);
    s.canvas('down',400);s.tick();s.canvas('move',400+Math.round((2*Math.PI+1)/.008));s.ticks(10);s.canvas('up',0);
    expect(s.turn()).toBeGreaterThan(2*Math.PI);
    s.send({view:'reset'});
    // The same view, the short way: about one radian to go, not seven.
    expect(s.turn()).toBeGreaterThan(.9);expect(s.turn()).toBeLessThan(1.1);
    let before=s.turn();s.tick();
    for(let i=0;i<28;i++){s.tick();expect(s.turn()).toBeLessThanOrEqual(before);expect(s.turn()).toBeGreaterThanOrEqual(0);before=s.turn();}
    expect(s.turn()).toBeGreaterThan(0);s.ticks(3);expect(s.turn()).toBe(0);
    // It does not make the heart follow the time controls, and it is no time control: the clock ran on.
    expect(s.host.dataset.layersOff).toBeUndefined();
  });
  it('the reset control under reduced motion: at once',()=>{
    const s=setup();s.doc.reduced=true;s.ticks(3);
    s.canvas('down',400);s.tick();s.canvas('move',500);s.canvas('up',500);const drawn=s.draws();
    s.send({view:'reset'});expect(s.turn()).toBe(0);expect(s.draws()).toBe(drawn+1);
  });
  it('on a held study frame the heart can be thrown and brought back like anywhere else',()=>{
    const s=setup('?studyFrame=7');s.ticks(3);
    const at=s.hurl(120);s.ticks(60);expect(s.turn()).toBeGreaterThan(at+.5);
    s.send({view:'reset'});s.ticks(32);expect(s.turn()).toBe(0);
    const settled=s.draws();s.ticks(20);expect(s.draws()).toBe(settled);
  });
  it('after the scene is taken down the key does nothing',()=>{
    const s=setup();s.ticks(3);s.canvas('down',400);s.tick();s.canvas('move',500);s.canvas('up',500);const at=s.turn();
    s.dispose();s.key('r');expect(s.turn()).toBe(at);
  });
});
