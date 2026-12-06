import {readFileSync,readdirSync} from 'node:fs';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,Vector3,type PerspectiveCamera} from 'three';
import {mountVisitor} from './visitor-runtime';
import {ARC_LIMIT_DEG,dragTurnPerPx} from './heart-drag';
import {boxHold,boxOutlineHalfPx,boxRadiusPx,boxTissuePx,type BoxView} from './drag-box.double';
import {forget,pump} from './between-callbacks.double';
import {TURN} from './heart-turn';
import type {ReadoutV2} from './scene-readout';
import {PRESS_SLOP_PX} from './spot-press';
import config from '../../config/showcase.json';

/** Throw, coast, settle and reset in the running scene: a renderer that only remembers the turn it was asked to draw, a document that
 * hears events, and animation callbacks on a clock the test owns (the same clock the pointer events are stamped on). */
const state=vi.hoisted(()=>({draws:[] as number[],measures:0,core:null as null|{azimuth:number;camera:unknown}}));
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
vi.mock('./caseAtlasPreview',()=>({installCaseAtlasSource:()=>()=>{}}));
// The one measure of the heart's outline, counted: the scene's own function, called through and not replaced.
vi.mock('./scene-readout',async original=>{
  const real=await original<typeof import('./scene-readout')>();
  return {...real,measureHeart:(...given:Parameters<typeof real.measureHeart>)=>{state.measures++;return real.measureHeart(...given);}};
});
// The envelope's tasks between animation callbacks are held in a queue and run by hand, after each callback (between-callbacks.double.ts).
vi.mock('./between-callbacks',async()=>(await import('./between-callbacks.double')).double);

type Handler=((e:unknown)=>void)|null;
class El extends EventTarget{
  children:El[]=[];style:Record<string,string>={};dataset:Record<string,string>={screen:'FI-4',section:''};tabIndex=-1;width=1600;height=800;
  onpointerdown:Handler=null;onpointermove:Handler=null;onpointerup:Handler=null;onpointercancel:Handler=null;onkeydown:Handler=null;
  setAttribute(){} prepend(e:El){this.children.unshift(e);} remove(){} setPointerCapture(){}
  getBoundingClientRect(){return CANVAS;}
}
/** The harness's own measures: the eye's distance from the heart's centre and its lens (the SceneCore above), the canvas's box on
 * the page (El), and the heart, a box (`heart` below), half as wide, as high and as deep as these. The box is deeper than it is wide:
 * from the front its near wall stands farther in front of the turn's line than half its outline is wide, so the tissue's own radius
 * serves there; from the side it does not, and the bound serves. */
const EYE_MM=400,LENS_DEG=30,CANVAS={left:0,top:50,width:800,height:400},HALF_WIDTH_MM=20,HALF_HEIGHT_MM=50,HALF_DEPTH_MM=30;
const VIEW:BoxView={eyeMm:EYE_MM,lensDeg:LENS_DEG,canvasHeightPx:CANVAS.height,halfWidthMm:HALF_WIDTH_MM,halfDepthMm:HALF_DEPTH_MM};
/** The turn's line on the page: the middle of the canvas across. The hands of these tests come down on it, at clientX 400. */
const LINE_X=CANVAS.left+CANVAS.width/2;
/** The radius the rule is given for a grab on the box, at the turn's line, with the eye at `azimuth`. */
const radiusPx=(azimuth=0)=>boxRadiusPx(VIEW,azimuth);
/** A hand that takes hold at the turn's line with the eye at `azimuth`, as the long drag's rule should have it (drag-box.double.ts):
 * on the box, or at a height where no tissue is. */
const hold=(azimuth=0,onBox=true)=>boxHold(VIEW,ARC_LIMIT_DEG,azimuth,0,onBox);
/** The eye's turn for such a hand gone `px` to the right. */
const eye=(px:number,azimuth=0)=>hold(azimuth).eye(px);
/** How far to the right such a hand must go for the eye to have turned `turn` radians, for a turn past the limit, where the rule is
 * straight: read off two places out there. */
const pxFor=(turn:number)=>{const way=turn<0?1:-1,near=way*1000,far=way*2000;return near+(turn-eye(near))*(far-near)/(eye(far)-eye(near));};
/** The way the eye's angle goes for a hand going right. */
const WAY=Math.sign(eye(1));
class Doc extends EventTarget{
  hidden=false;reduced=false;documentElement={hasAttribute:()=>this.reduced};canvas!:El;on:'spot'|'page'|'field'='page';
  createElement(){return this.canvas=new El();}
  closest(selector:string){return this.on==='spot'&&selector.includes('data-hairline-spot')?{}:this.on==='field'&&selector.includes('input')?{}:null;}
}
function heart(){
  const organ=new Group(),tissue=new Mesh(new BoxGeometry(2*HALF_WIDTH_MM,2*HALF_HEIGHT_MM,2*HALF_DEPTH_MM,2,2,2),new MeshBasicMaterial());
  tissue.userData.restSpace='heart-local millimetres';tissue.userData.layer='muscle';organ.add(tissue);organ.updateMatrixWorld(true);
  return {organ,pointAtTime:(p:Vector3,_seconds:number,out:Vector3)=>out.copy(p),describe:()=>({restBpm:72}),dispose(){}};
}
function setup(search=''){
  const raf=new Map<number,FrameRequestCallback>();let seq=0,now=100000;const doc=new Doc();
  vi.stubGlobal('location',{search});vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('matchMedia',()=>({matches:false}));vi.stubGlobal('document',doc);
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf.set(++seq,f);return seq;});vi.stubGlobal('cancelAnimationFrame',(id:number)=>raf.delete(id));
  let seen:(entries:{isIntersecting:boolean}[])=>void=()=>{};
  vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});vi.stubGlobal('IntersectionObserver',class{constructor(f:typeof seen){seen=f;}observe(){}disconnect(){}});
  /** `atHome` of every drawn event, in the order sent. Heard from before the scene is mounted: the first picture is drawn in the mount. */
  const host=new El(),homes:unknown[]=[];host.addEventListener('priorbeat:drawn',e=>homes.push((e as CustomEvent<{atHome?:unknown}>).detail.atHome));
  const dispose=mountVisitor(host as unknown as HTMLElement,heart as never);
  /** One animation callback, a sixtieth of a second later unless another wait is given in ms. */
  const tick=(after=1000/60)=>{now+=after;const [id,f]=[...raf][0];raf.delete(id);f(now);pump();};
  const stamped=<T extends Event>(e:T,more:Record<string,unknown>={})=>{Object.assign(e,more);Object.defineProperty(e,'timeStamp',{value:now});return e;};
  /** A pointer event on the canvas, stamped with the clock's time. */
  const canvas=(type:'down'|'move'|'up'|'cancel',clientX:number,clientY=300)=>doc.canvas[`onpointer${type}`]!({type:'pointer'+type,pointerId:1,clientX,clientY,timeStamp:now});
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
  return {doc,host,homes,tick,ticks:(n:number,after?:number)=>{for(let i=0;i<n;i++)tick(after);},canvas,page,key,send,hurl,dispose,turn:()=>state.core!.azimuth,draws:()=>state.draws.length,
    screen:(on:boolean)=>seen([{isIntersecting:on}])};
}
afterEach(()=>{vi.unstubAllGlobals();forget();state.draws.length=0;state.measures=0;state.core=null;});

/** The whole way of a coast, from the rule and config: the speed starts at the release speed, its part above the floor a plain
 * half-life would leave at the end halves every half-life, and it is 0 at the end. */
const wholeWay=(release:number)=>{const floor=2**(-TURN.coastMaxMs/TURN.halfLifeMs);return release*(TURN.halfLifeMs/Math.LN2*(1-floor)-floor*TURN.coastMaxMs)/(1-floor);};

describe('a thrown heart, in the running scene',()=>{
  it('keeps its speed when let go, coasts, and has settled 900 ms later',()=>{
    const s=setup();s.ticks(3);
    const at=s.hurl(120),speed=eye(120)/100;
    expect(at).toBeCloseTo(eye(120),9);
    s.tick();
    // The first picture after the release: a sixtieth of a second further at very nearly the hand's speed.
    expect((s.turn()-at)/(speed*1000/60)).toBeGreaterThan(.96);expect((s.turn()-at)/(speed*1000/60)).toBeLessThan(1);
    let before=s.turn();
    for(let i=0;i<52;i++){s.tick();expect((s.turn()-before)*WAY).toBeGreaterThan(0);before=s.turn();}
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
    expect(s.draws()-drawn).toBe(54);expect(s.turn()).toBeCloseTo(at+wholeWay(eye(120)/100),9);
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
    // The hand takes hold where it left the slop, beside the line, and its last 100 ms are the whole of the turn.
    const spot=boxHold(VIEW,ARC_LIMIT_DEG,0,PRESS_SLOP_PX).eye(PRESS_SLOP_PX+120);
    const at=s.turn();expect(at).toBeCloseTo(spot,9);
    s.page('pointerup',400+PRESS_SLOP_PX+120);s.ticks(60);
    expect(s.turn()).toBeCloseTo(at+wholeWay(spot/100),9);
  });
  // kit/02-SUBJECT.md line 50: "A dragged heart follows the hand one to one and keeps its speed when let go, then coasts and
  // settles." The speed kept is the hand's under the radius of the drag it was thrown by, not under some one radius (lead, 8:03 AM
  // MT, 5 December 2026: "a throw made after the quarter turn where the bound serves, the coast's end figured from that grab's
  // radius"). Every other throw here is made from the front, where one radius would do.
  it('keeps the speed of the hand under that drag\'s own radius: a throw made where the bound serves ends where that grab\'s radius puts it',()=>{
    const s=setup();s.ticks(3);
    // A quarter turn by hand, held still before it is let go so that nothing is thrown: the box's wide side now faces the eye.
    const quarter=Math.round(pxFor(0-Math.PI/2));
    s.canvas('down',400);s.tick();s.canvas('move',400+quarter);s.ticks(10);s.canvas('up',400+quarter);s.ticks(3);
    const from=s.turn();expect(from).toBeCloseTo(eye(quarter),9);
    // There the bound serves, and its radius is neither the tissue's own there nor the radius of a grab from the front.
    const here=hold(from);
    expect(boxTissuePx(VIEW,from)).toBeLessThan(boxOutlineHalfPx(VIEW,from));expect(here.tissue).toBe(false);expect(here.radiusPx).toBe(boxOutlineHalfPx(VIEW,from));
    expect(here.eye(120)).not.toBeCloseTo(eye(120),4);
    // The hand's speed is the whole of its last 100 ms: here, the whole throw.
    const at=s.hurl(120),speed=here.eye(120)/100;
    expect(at).toBeCloseTo(from+here.eye(120),9);
    s.tick();
    // The first picture after the release: a sixtieth of a second further at very nearly the hand's speed under this grab's radius.
    expect((s.turn()-at)/(speed*1000/60)).toBeGreaterThan(.96);expect((s.turn()-at)/(speed*1000/60)).toBeLessThan(1);
    s.ticks(55);
    expect(s.turn()).toBeCloseTo(at+wholeWay(speed),9);
    // Not where the front's radius would have put it, nor where the tissue's own radius there would have.
    expect(s.turn()).not.toBeCloseTo(at+wholeWay(eye(120)/100),4);
    expect(s.turn()).not.toBeCloseTo(at+wholeWay(0-120/boxTissuePx(VIEW,from)/100),4);
    s.ticks(30);expect(s.turn()).toBeCloseTo(at+wholeWay(speed),9);
  });
  it('off screen nothing is drawn; seen again, the heart is where the coast ended',()=>{
    const s=setup();s.ticks(3);s.send({transport:'pause',positionMs:300,speed:1});s.ticks(2);
    const at=s.hurl(120);s.screen(false);const drawn=s.draws();s.ticks(120);expect(s.draws()).toBe(drawn);
    s.screen(true);s.tick();
    expect(s.draws()).toBe(drawn+1);expect(s.turn()).toBeCloseTo(at+wholeWay(eye(120)/100),9);
    s.ticks(10);expect(s.draws()).toBe(drawn+1);
  });
});

/** kit/02-SUBJECT.md line 50: "A dragged heart follows the hand one to one and keeps its speed when let go, then coasts and settles."
 * Lead, 6:20 AM MT, 5 December 2026: "turn = hand px over the radius found at the grab, the face going WITH the hand"; "the rule is
 * one exported pure function (radius in px in; radians a px out, signed with the hand), so a test or a smoke takes its figure from the
 * function and the outline, never from a constant"; "wherever the stand-in was used (the ray met no tissue) the reading says so". */
describe('the hand\'s turn, in the running scene',()=>{
  /** Where a point of the scene is drawn across the page, CSS px, by the eye as the last picture left it. */
  const acrossPx=(point:Vector3)=>CANVAS.left+(point.clone().project(state.core!.camera as PerspectiveCamera).x+1)/2*CANVAS.width;
  /** The point of the box's near wall straight in front of the turn's line, at the height of a hand at clientY 300. */
  const middle=()=>new Vector3(0,(1-(300-CANVAS.top)/CANVAS.height*2)*Math.tan(LENS_DEG*Math.PI/360)*(EYE_MM-HALF_DEPTH_MM),HALF_DEPTH_MM);
  it('a drag turns the eye so that the point met stays under the hand: along its arc within the limit, straight past it',()=>{
    // At the turn's line the first px is the old rule's: hand px over the radius found at the grab.
    expect(eye(1)).toBeCloseTo(0-dragTurnPerPx(radiusPx()),5);
    // 37 px is within the limit, where the turn outruns the straight rule; 250 px and 90 px the other way are past it.
    expect(hold().straight(37)).toBe(false);expect(Math.abs(eye(37))).toBeGreaterThan(37*dragTurnPerPx(radiusPx())*1.01);
    expect(hold().straight(250)).toBe(true);expect(hold().straight(-90)).toBe(true);
    for(const px of [1,37,250,-90]){
      const s=setup();s.ticks(3);s.canvas('down',400);s.tick();s.canvas('move',400+px);
      expect(s.turn()).toBeCloseTo(eye(px),12);s.dispose();state.draws.length=0;
    }
  });
  // kit/02-SUBJECT.md line 50: "A dragged heart follows the hand one to one". Lead, 1:44 PM MT, 5 December 2026: "Whole or not at
  // all: the arc, the hand's own place and the eye's depth together."; "At the rim: (b)."
  it('the point met on the near face stays under the hand, a px for a px, as far as the limit; past it the point falls behind and the turn is straight',()=>{
    expect(LINE_X).toBe(400);
    const edge=[1,2,3].map(px=>hold().straight(px*20));expect(edge).toEqual([false,false,true]);
    for(const px of [1,-1,3,20,-28,40,-40]){
      const s=setup();s.ticks(3);const from=acrossPx(middle());expect(from).toBeCloseTo(LINE_X,9);
      s.canvas('down',400);s.tick();s.canvas('move',400+px);
      expect(acrossPx(middle())-from,`${px} px`).toBeCloseTo(px,6);
      s.dispose();state.draws.length=0;
    }
    // Past the limit the same point is behind the hand, and each further px turns the heart by the same angle.
    const s=setup();s.ticks(3);s.canvas('down',400);s.tick();
    s.canvas('move',500);const first=s.turn();expect(acrossPx(middle())-LINE_X).toBeLessThan(100);expect(acrossPx(middle())-LINE_X).toBeGreaterThan(0);
    s.canvas('move',550);const second=s.turn();s.canvas('move',600);
    expect(s.turn()-second).toBeCloseTo(second-first,12);expect((second-first)*WAY).toBeGreaterThan(0);s.canvas('up',600);
  });
  it('the hand\'s own place: a hand that comes down beside the line keeps the point it met there under it',()=>{
    for(const [down,px] of [[415,10],[385,-12],[420,-45],[380,30]]){
      const s=setup();s.ticks(3);
      // The point of the near wall under a hand `down - LINE_X` px from the line, at the hand's height.
      const side=(down-LINE_X)*2*Math.tan(LENS_DEG*Math.PI/360)*(EYE_MM-HALF_DEPTH_MM)/CANVAS.height,met=middle().setX(side);
      expect(acrossPx(met)).toBeCloseTo(down,9);
      s.canvas('down',down);s.tick();s.canvas('move',down+px);
      expect(boxHold(VIEW,ARC_LIMIT_DEG,0,down-LINE_X).straight(down+px-LINE_X)).toBe(false);
      expect(acrossPx(met),`${down} and ${px} px`).toBeCloseTo(down+px,6);
      expect(s.turn()).toBeCloseTo(boxHold(VIEW,ARC_LIMIT_DEG,0,down-LINE_X).eye(down+px-LINE_X),9);
      s.dispose();state.draws.length=0;
    }
  });
  it('the radius is found once, at the grab, and kept for that drag',()=>{
    const s=setup();s.ticks(3);s.canvas('down',400);s.tick();
    // The box shows a nearer corner on the way: a radius read again at each move would turn it otherwise.
    for(const x of [430,520,610,650]){s.canvas('move',x);expect(s.turn()).toBeCloseTo(eye(x-400),12);}
    s.canvas('up',650);
  });
  it('the next grab finds its own radius, with the heart as it then stands',()=>{
    const s=setup();s.send({transport:'pause',positionMs:300,speed:1});s.ticks(3);
    s.canvas('down',400);s.tick();s.canvas('move',430);s.ticks(10);s.canvas('up',430);s.ticks(3);
    const at=s.turn();expect(at).toBeCloseTo(eye(30),12);expect(radiusPx(at)).not.toBeCloseTo(radiusPx(),3);
    s.canvas('down',400);s.tick();s.canvas('move',417);
    expect(s.turn()).toBeCloseTo(at+eye(17,at),9);s.canvas('up',417);
  });
  it('where the hand\'s height meets no tissue the radius is half the width of the heart\'s outline',()=>{
    const s=setup();s.ticks(3);
    // The outline as the eye draws it: the box's eight corners across the page.
    const corners=[-1,1].flatMap(x=>[-1,1].flatMap(y=>[-1,1].map(z=>acrossPx(new Vector3(x*HALF_WIDTH_MM,y*HALF_HEIGHT_MM,z*HALF_DEPTH_MM)))));
    const standIn=(Math.max(...corners)-Math.min(...corners))/2;
    expect(standIn).toBeCloseTo(boxOutlineHalfPx(VIEW),9);expect(standIn).toBeLessThan(radiusPx());
    // Above the box's top: a hand at the canvas's upper edge.
    s.canvas('down',400,CANVAS.top+5);s.tick();s.canvas('move',460,CANVAS.top+5);
    const above=hold(0,false);expect(above.tissue).toBe(false);expect(above.radiusPx).toBeCloseTo(standIn,9);
    expect(s.turn()).toBeCloseTo(above.eye(60),9);s.canvas('up',460,CANVAS.top+5);
  });
  // Lead, 7:41 AM MT, 5 December 2026: "The radius is never less than the stand-in (half the outline's drawn width; with no outline, half
  // the canvas)."
  it('the radius is never less than the stand-in: from the front the tissue\'s own radius serves, from the side the outline\'s half',()=>{
    // From the front the near wall stands farther out than half the outline: the tissue's own.
    expect(boxTissuePx(VIEW)).toBeGreaterThan(boxOutlineHalfPx(VIEW));expect(radiusPx()).toBe(boxTissuePx(VIEW));
    const s=setup();s.send({transport:'pause',positionMs:300,speed:1});s.ticks(3);
    // A quarter turn by hand, held still before it is let go so that nothing is thrown: the box's wide side now faces the eye.
    const quarter=Math.round(pxFor(0-Math.PI/2));
    s.canvas('down',400);s.tick();s.canvas('move',400+quarter);s.ticks(10);s.canvas('up',400+quarter);s.ticks(3);
    const at=s.turn();expect(at).toBeCloseTo(eye(quarter),9);
    // There the wall met stands nearer the line than half the outline is wide: the tissue's own radius would turn the heart faster.
    expect(boxTissuePx(VIEW,at)).toBeLessThan(boxOutlineHalfPx(VIEW,at));
    s.canvas('down',400);s.tick();s.canvas('move',423);
    expect(hold(at).tissue).toBe(false);expect(hold(at).radiusPx).toBe(boxOutlineHalfPx(VIEW,at));
    expect(s.turn()).toBeCloseTo(at+hold(at).eye(23),9);
    expect(Math.abs(s.turn()-at)).toBeLessThan(23/boxTissuePx(VIEW,at));s.canvas('up',423);
  });
});

describe('bringing the heart back to the front view',()=>{
  it('the R key: at once, in one picture, upper or lower case',()=>{
    for(const k of ['r','R']){
      const s=setup();s.ticks(3);s.send({transport:'pause',positionMs:300,speed:1});s.ticks(2);
      s.canvas('down',400);s.tick();s.canvas('move',500);s.ticks(10);s.canvas('up',500);expect(s.turn()).toBeCloseTo(eye(100),9);
      const drawn=s.draws();s.key(k);
      expect(s.turn()).toBe(0);expect(s.draws()).toBe(drawn+1);s.ticks(10);expect(s.draws()).toBe(drawn+1);
      // Already at the front: nothing is drawn.
      s.key(k);expect(s.draws()).toBe(drawn+1);
      s.dispose();state.draws.length=0;
    }
  });
  it('the key is the one config names (motion.interactions row 11, values.resetKey), in either case, and no other letter',()=>{
    const named=config.motion.interactions.find(row=>row.n===11)!.values!.resetKey as string,letters='abcdefghijklmnopqrstuvwxyz'.split('');
    expect(letters).toContain(named.toLowerCase());
    for(const k of [named.toLowerCase(),named.toUpperCase()]){
      const s=setup();s.ticks(3);s.canvas('down',400);s.tick();s.canvas('move',500);s.ticks(10);s.canvas('up',500);const at=s.turn();expect(at).not.toBe(0);
      for(const other of letters)if(other!==named.toLowerCase()){s.key(other);s.key(other.toUpperCase());}
      expect(s.turn()).toBe(at);s.key(k);expect(s.turn()).toBe(0);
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
    s.canvas('down',400);s.tick();s.canvas('move',400+Math.round(pxFor(2*Math.PI+1)));s.ticks(10);s.canvas('up',0);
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
    const at=s.hurl(120);s.ticks(60);expect(s.turn()).toBeCloseTo(at+wholeWay(eye(120)/100),9);
    s.send({view:'reset'});s.ticks(32);expect(s.turn()).toBe(0);
    const settled=s.draws();s.ticks(20);expect(s.draws()).toBe(settled);
  });
  it('after the scene is taken down the key does nothing',()=>{
    const s=setup();s.ticks(3);s.canvas('down',400);s.tick();s.canvas('move',500);s.canvas('up',500);const at=s.turn();
    s.dispose();s.key('r');expect(s.turn()).toBe(at);
  });
});

/** The readout's `grab` (lead, 8:36 AM MT, 5 December 2026: "Top level `grab`, last key, as you propose: null until a hand has taken
 * hold, then the pair `grabRadius` returned for that grab, unaltered. ONE ADDITION: a count beside the pair (which grab of this page
 * it was, counted from 1), so a script can see that ITS gesture made the grab it reads and that it is not reading the one before."). */
describe('the readout\'s grab, in the running scene',()=>{
  const grab=(s:{host:unknown})=>(s.host as {priorbeatReadout():ReadoutV2}).priorbeatReadout().grab;
  /** The grab read is this one: the word, the count and whether the turn is straight exactly, the radius and the angle the hand took
   * hold at to the harness's own arithmetic. A hand that comes down on the turn's line takes hold face-on. */
  const states=(read:ReadoutV2['grab'],radiusPx:number,by:string,count:number,fromDeg=0,straight=false)=>{
    expect(read).not.toBe(null);expect(Object.keys(read!)).toEqual(['radiusPx','by','count','fromDeg','straight','pointPx']);
    expect(read!.by).toBe(by);expect(read!.count).toBe(count);expect(read!.radiusPx).toBeCloseTo(radiusPx,9);
    expect(read!.fromDeg).toBeCloseTo(fromDeg,9);expect(read!.straight).toBe(straight);
  };
  // What `pointPx` is held against (lead, 9:08 PM MT, 5 December 2026: "worked by the scene's own camera and not by the turn
  // rule's arithmetic").
  /** The harness's own arithmetic, with none of the scene's and no matrix. The tangent of half the lens, and the eye's distance
   * from the box's near wall when it stands face-on. */
  const HALF=Math.tan(LENS_DEG*Math.PI/360),NEAR_MM=EYE_MM-HALF_DEPTH_MM,MIDDLE_Y=CANVAS.top+CANVAS.height/2;
  /** The place on the box's near wall under a hand `px` right of the turn's line at `clientY`, the eye face-on; mm of the room. */
  const wall=(px:number,clientY=300)=>[px/(CANVAS.height/2)*HALF*NEAR_MM,(MIDDLE_Y-clientY)/(CANVAS.height/2)*HALF*NEAR_MM,HALF_DEPTH_MM];
  /** Where a point of the room is drawn with the eye `azimuth` round, level with the centre: px of the page. */
  const drawnAt=(point:readonly number[],azimuth:number)=>{
    const depth=EYE_MM-(point[0]*Math.sin(azimuth)+point[2]*Math.cos(azimuth)),across=point[0]*Math.cos(azimuth)-point[2]*Math.sin(azimuth),perMm=CANVAS.height/2/(depth*HALF);
    return [LINE_X+across*perMm,MIDDLE_Y-point[1]*perMm];
  };
  const key=(s:{host:unknown})=>grab(s)!.pointPx;
  const stands=(read:NonNullable<ReadoutV2['grab']>['pointPx']|undefined,want:readonly number[])=>{
    expect(read).not.toBe(null);expect(read).toHaveLength(2);read!.forEach((v,i)=>expect(v,i?'y':'x').toBeCloseTo(want[i],6));
  };
  it('is null until a hand takes hold; then it states the radius that served, its word and the count, from the taking of hold on',()=>{
    const s=setup();s.ticks(3);expect(grab(s)).toBe(null);
    // From the front, on the box: the tissue's own radius serves. Stated as the hand comes down, before it has moved.
    s.canvas('down',400);states(grab(s),boxTissuePx(VIEW),'tissue',1);
    s.tick();s.canvas('move',460);
    // 60 px on, the hand stands past the limit: the turn is the rule's, and the reading says it is straight there.
    expect(s.turn()).toBeCloseTo(eye(60),9);states(grab(s),boxTissuePx(VIEW),'tissue',1,0,true);
    // It stays the last grab's after the let-go, through the coast and at rest.
    s.canvas('up',460);s.ticks(80);states(grab(s),boxTissuePx(VIEW),'tissue',1,0,true);
  });
  it('where the hand\'s height meets no tissue it states the stand-in and its word, and the count goes up by one a grab',()=>{
    const s=setup();s.ticks(3);
    s.canvas('down',400);s.canvas('up',400);expect(grab(s)!.count).toBe(1);
    // Above the box's top: a hand at the canvas's upper edge. The scene holds this view's box by now, and the box heart does not
    // beat: its envelope is its outline, and the word is the envelope's.
    s.canvas('down',400,CANVAS.top+5);states(grab(s),boxOutlineHalfPx(VIEW),'envelope',2);
    s.tick();s.canvas('move',460,CANVAS.top+5);expect(s.turn()).toBeCloseTo(hold(0,false).eye(60),9);s.canvas('up',460,CANVAS.top+5);
    // A press that never moves is a grab too: the hand took hold.
    s.ticks(3);s.canvas('down',300);s.canvas('up',300);expect(grab(s)!.count).toBe(3);
  });
  it('where the tissue is met but the bound serves it states the stand-in, with the stand-in\'s word',()=>{
    const s=setup();s.send({transport:'pause',positionMs:300,speed:1});s.ticks(3);
    // A quarter turn by hand, held still before it is let go so that nothing is thrown: the box's wide side now faces the eye.
    const quarter=Math.round(pxFor(0-Math.PI/2));
    s.canvas('down',400);s.tick();s.canvas('move',400+quarter);s.ticks(10);s.canvas('up',400+quarter);s.ticks(3);
    const at=s.turn();expect(boxTissuePx(VIEW,at)).toBeLessThan(boxOutlineHalfPx(VIEW,at));
    s.canvas('down',400);const read=grab(s)!;states(read,boxOutlineHalfPx(VIEW,at),'envelope',2);
    s.tick();s.canvas('move',420);expect(s.turn()-at).toBeCloseTo(hold(at).eye(20),9);s.canvas('up',420);
  });
  it('a pressed spot\'s drag is a grab from where it begins to turn; a press on a spot that never turns is none',()=>{
    const s=setup();s.ticks(3);s.doc.on='spot';
    s.page('pointerdown',400);s.tick();expect(grab(s)).toBe(null);s.page('pointerup',400);s.ticks(3);expect(grab(s)).toBe(null);
    // The hand takes hold where it left the slop: beside the line, on the near wall, a little to the eye's right of face-on.
    const spot=boxHold(VIEW,ARC_LIMIT_DEG,0,PRESS_SLOP_PX);expect(spot.tissue).toBe(true);expect(spot.fromDeg).toBeGreaterThan(0);
    s.page('pointerdown',400);s.tick();s.page('pointermove',400+PRESS_SLOP_PX);states(grab(s),spot.radiusPx,'tissue',1,spot.fromDeg);
    s.page('pointermove',400+PRESS_SLOP_PX+30);expect(s.turn()).toBeCloseTo(spot.eye(PRESS_SLOP_PX+30),9);s.page('pointerup',400+PRESS_SLOP_PX+30);
  });
  // Lead, 1:44 PM and 2:38 PM MT, 5 December 2026: "two new `grab` keys allowed"; "`fromDeg` and `straight` stand".
  it('fromDeg is the angle the hand took hold at; straight follows the drag\'s last move, out past the limit and back within it',()=>{
    const s=setup();s.ticks(3);
    // On the near wall, 20 px to the left of the line: the tissue's own angle, to the eye's left.
    const left=boxHold(VIEW,ARC_LIMIT_DEG,0,-20);expect(left.tissue).toBe(true);expect(left.fromDeg).toBeLessThan(0);expect(left.fromDeg).toBeGreaterThan(0-ARC_LIMIT_DEG);
    s.canvas('down',380);states(grab(s),left.radiusPx,'tissue',1,left.fromDeg,false);
    const out=[390,430,440,520,440,430,300,380].map(x=>{s.tick();s.canvas('move',x);expect(s.turn(),`at ${x}`).toBeCloseTo(left.eye(x-LINE_X),9);return grab(s)!.straight;});
    expect(out).toEqual([390,430,440,520,440,430,300,380].map(x=>left.straight(x-LINE_X)));expect(out).toEqual([false,false,false,true,false,false,true,false]);
    // The angle is the taking of hold's, and does not move with the hand.
    // Held still before it is let go, so that nothing is thrown: the heart is back where the hand took hold.
    expect(grab(s)!.fromDeg).toBeCloseTo(left.fromDeg,9);s.ticks(10);s.canvas('up',380);s.ticks(3);const at=s.turn();expect(at).toBeCloseTo(0,12);
    // A hand that comes down wide of the heart, past the limit of the stand-in's circle, turns straight from the start.
    const wide=boxHold(VIEW,ARC_LIMIT_DEG,at,-100,false);expect(wide.fromDeg).toBeLessThan(0-ARC_LIMIT_DEG);
    s.canvas('down',300);states(grab(s),wide.radiusPx,'envelope',2,wide.fromDeg,true);
    s.tick();s.canvas('move',280);expect(s.turn()-at).toBeCloseTo(wide.eye(-120),9);expect(grab(s)!.straight).toBe(true);s.canvas('up',280);
  });
  it('the arrow keys, the reset key and the reset message write nothing to it',()=>{
    const s=setup();s.ticks(3);
    s.doc.canvas.onkeydown!({key:'ArrowRight',preventDefault(){}});s.key(TURN.resetKey);s.send({view:'reset'});s.ticks(3);expect(grab(s)).toBe(null);
    s.canvas('down',400);s.tick();s.canvas('move',430);s.canvas('up',430);s.ticks(80);const before=grab(s),turned=s.turn();expect(before!.count).toBe(1);
    s.doc.canvas.onkeydown!({key:'ArrowRight',preventDefault(){}});s.key(TURN.resetKey);s.send({view:'reset'});s.ticks(Math.ceil(TURN.resetMs/(1000/60))+3);
    // Lead, 9:16 PM MT, 5 December 2026: "That line holds the five older keys equal to `before` as now, and holds `pointPx` to an
    // independent projection of the same point under the eye as it then stands." Nothing was written to the grab; the eye has
    // moved, and the live key with it.
    const {pointPx:then,...older}=before!,{pointPx:now,...same}=grab(s)!;
    expect(Object.keys(older)).toEqual(['radiusPx','by','count','fromDeg','straight']);expect(same).toEqual(older);
    expect(s.turn()).not.toBeCloseTo(turned,3);stands(then,drawnAt(wall(0),turned));stands(now,drawnAt(wall(0),s.turn()));expect(now).not.toEqual(then);
  });
  // Lead, 8:54 AM MT, 5 December 2026: "What serves at the press: the present view's box; else the last box the scene held, if the
  // layers are the same; else one measure, as today."; "`envelope` where the present view's box served, `envelope-kept` where the last
  // held one did, `outline` only for the one measure."
  describe('the stand-in, from what the scene holds',()=>{
    /** Half the width of the box the scene holds for the present view, as the readout states that box in CSS px; null where it holds none. */
    const heldHalf=(s:{host:unknown})=>{const box=(s.host as {priorbeatReadout():ReadoutV2}).priorbeatReadout().heart.envelope;return box?(box[2]-box[0])/2:null;};
    it('before the scene holds a box the press makes the one measure and says outline',()=>{
      const s=setup();expect(heldHalf(s)).toBe(null);
      s.canvas('down',400,CANVAS.top+5);states(grab(s),boxOutlineHalfPx(VIEW),'outline',1);expect(state.measures).toBe(1);
    });
    for(const search of ['','?studyFrame=7'])
      it((search?'held':'moving')+': once the scene holds the present view\'s box the press makes no measure, and says envelope',()=>{
        const s=setup(search);s.ticks(3);const held=heldHalf(s);expect(held).not.toBe(null);state.measures=0;
        // Above the box's top: the stand-in is the answer. Half the held box's width, as the readout states that box.
        s.canvas('down',400,CANVAS.top+5);states(grab(s),held!,'envelope',1);expect(state.measures).toBe(0);s.canvas('up',400,CANVAS.top+5);
        // On the box, from the front: the tissue's own radius, and still no measure for the bound.
        s.canvas('down',400);states(grab(s),boxTissuePx(VIEW),'tissue',2);expect(state.measures).toBe(0);
      });
    it('the bound is the held box\'s half: from the side it serves, with its word, and no measure is made',()=>{
      const s=setup();s.send({transport:'pause',positionMs:300,speed:1});s.ticks(3);
      const quarter=Math.round(pxFor(0-Math.PI/2));
      s.canvas('down',400);s.tick();s.canvas('move',400+quarter);s.ticks(10);s.canvas('up',400+quarter);s.ticks(3);
      const at=s.turn(),held=heldHalf(s);expect(held).not.toBe(null);expect(boxTissuePx(VIEW,at)).toBeLessThan(held!);state.measures=0;
      s.canvas('down',400);states(grab(s),held!,'envelope',2);expect(state.measures).toBe(0);
    });
  });
  for(const search of ['','?studyFrame=7'])
    it((search?'held':'moving')+': the grab changes neither frame.settled nor frame.atRest, and is read the same twice',()=>{
      const s=setup(search);s.ticks(3);const frame=()=>(s.host as {priorbeatReadout():ReadoutV2}).priorbeatReadout().frame;
      const settled=frame().settled;expect(frame().atRest).toBe(true);
      s.canvas('down',400);expect(frame().settled).toBe(settled);expect(frame().atRest).toBe(true);
      expect(grab(s)).toEqual(grab(s));expect(grab(s)!.count).toBe(1);s.canvas('up',400);
    });
  // Lead, 9:08 PM MT, 5 December 2026: "The key is the point as it stood when the hand took hold, put through the live camera's own
  // matrices and the canvas's box"; "Null where no tissue was met (`by` is not `tissue`)"; "KEEP IT LIVE and write it. After the
  // let-go and after a reset the key goes on stating where the last grab's point stands under the live camera"; "No freeze, no
  // null. One test for each: after the let-go, and after a reset, the key still follows the camera."
  describe('pointPx, the point the hand met, under the eye as the last picture left it',()=>{
    /** Within the limit the rule keeps the met point under the hand, across: how near, in px. */
    const UNDER_HAND_PX=.001;
    for(const search of ['','?studyFrame=7'])
      it((search?'held':'moving')+': at the hold it stands under the hand; within the limit it keeps under the hand across, in the picture each move draws; past the limit it does not',()=>{
        const s=setup(search);s.ticks(3);const point=wall(-20);
        expect(Math.abs(point[0])).toBeLessThan(HALF_WIDTH_MM);expect(Math.abs(point[1])).toBeLessThan(HALF_HEIGHT_MM);
        s.canvas('down',380);states(grab(s),boxHold(VIEW,ARC_LIMIT_DEG,0,-20).radiusPx,'tissue',1,boxHold(VIEW,ARC_LIMIT_DEG,0,-20).fromDeg);
        stands(key(s),[380,300]);stands(key(s),drawnAt(point,0));
        for(const x of [390,430,440]){
          s.tick();const pictures=s.draws();s.canvas('move',x);
          // The scene draws a picture at each move of the holding hand (visitor-runtime.ts, `canvas.onpointermove`): the key is
          // that picture's camera's, with no callback between, and the same after the next callback.
          expect(s.turn(),`at ${x}`).not.toBe(0);expect(s.draws(),`at ${x}`).toBe(pictures+1);
          expect(grab(s)!.straight,`at ${x}`).toBe(false);stands(key(s),drawnAt(point,s.turn()));
          expect(Math.abs(key(s)![0]-x),`at ${x}`).toBeLessThan(UNDER_HAND_PX);
          s.tick();stands(key(s),drawnAt(point,s.turn()));expect(Math.abs(key(s)![0]-x),`at ${x}`).toBeLessThan(UNDER_HAND_PX);
        }
        // Past the limit the turn is straight and the point no longer keeps under the hand: it stands nearer the turn's line than
        // the hand does.
        s.tick();s.canvas('move',520);expect(grab(s)!.straight).toBe(true);stands(key(s),drawnAt(point,s.turn()));
        expect(Math.abs(key(s)![0]-LINE_X)).toBeLessThan(520-LINE_X);expect(Math.abs(key(s)![0]-520)).toBeGreaterThan(1);
        s.ticks(10);s.canvas('up',520);
      });
    it('is null where the stand-in served: no tissue under the hand, or the tissue met and the bound the larger',()=>{
      const s=setup();
      // Before the scene holds a box: the one measure.
      s.canvas('down',400,CANVAS.top+5);expect(grab(s)!.by).toBe('outline');expect(key(s)).toBe(null);s.canvas('up',400,CANVAS.top+5);
      // Above the box's top, the scene holding this view's box.
      // The hand does not move here: the eye stays face-on for the next hold.
      s.ticks(3);s.canvas('down',400,CANVAS.top+5);expect(grab(s)!.by).toBe('envelope');expect(key(s)).toBe(null);s.canvas('up',400,CANVAS.top+5);
      // On the box, from the front: the tissue's own radius, and its point.
      s.send({transport:'pause',positionMs:300,speed:1});s.ticks(3);
      const from=s.turn();expect(from).toBe(0);s.canvas('down',400);expect(grab(s)!.by).toBe('tissue');stands(key(s),[400,300]);
      // A quarter turn by hand, held still before it is let go: the wide side faces the eye, the tissue is met there, the bound serves.
      const quarter=Math.round(pxFor(0-Math.PI/2));
      s.tick();s.canvas('move',400+quarter);s.ticks(10);s.canvas('up',400+quarter);s.ticks(3);
      const at=s.turn();expect(at).not.toBeCloseTo(from,3);expect(boxTissuePx(VIEW,at)).toBeLessThan(boxOutlineHalfPx(VIEW,at));
      s.canvas('down',400);expect(grab(s)!.by).toBe('envelope');expect(grab(s)!.count).toBe(4);expect(key(s)).toBe(null);
      // It stays null as that hand turns the heart.
      s.tick();s.canvas('move',420);expect(s.turn()).not.toBeCloseTo(at,3);expect(key(s)).toBe(null);s.ticks(10);s.canvas('up',420);
    });
    it('after the let-go it goes on stating where that point stands, picture by picture as the thrown heart coasts, and at rest',()=>{
      const s=setup();s.ticks(3);const point=wall(0);
      const released=s.hurl(120);let last=key(s);
      for(let i=0;i<10;i++){s.tick();stands(key(s),drawnAt(point,s.turn()));expect(key(s),`picture ${i}`).not.toEqual(last);last=key(s);}
      s.ticks(70);expect(s.turn()).not.toBeCloseTo(released,3);stands(key(s),drawnAt(point,s.turn()));expect(grab(s)!.count).toBe(1);
      // At rest nothing turns, and the key is read the same again.
      const rest=grab(s);s.ticks(5);expect(grab(s)).toEqual(rest);
    });
    it('after a reset it follows the eye back, by the control and by the key: the point stands again where the hand took hold of it',()=>{
      for(const how of ['control','key'] as const){
        const s=setup();s.ticks(3);const point=wall(-20);
        // Held still before it is let go, so that nothing is thrown.
        s.canvas('down',380);s.tick();s.canvas('move',430);s.ticks(10);s.canvas('up',430);s.ticks(3);
        const turned=s.turn();expect(Math.abs(turned),how).toBeGreaterThan(.1);stands(key(s),drawnAt(point,turned));
        expect(Math.abs(key(s)![0]-380),how).toBeGreaterThan(1);
        if(how==='control'){
          // On the way back the key is the eye's as each picture leaves it.
          s.send({view:'reset'});s.ticks(5);expect(Math.abs(s.turn())).toBeLessThan(Math.abs(turned));expect(s.turn()).not.toBe(0);
          stands(key(s),drawnAt(point,s.turn()));
          s.ticks(Math.ceil(TURN.resetMs/(1000/60))+3);
        }else{s.key(TURN.resetKey);s.ticks(3);}
        expect(s.turn(),how).toBe(0);stands(key(s),[380,300]);expect(grab(s)!.count,how).toBe(1);
        s.dispose();state.draws.length=0;
      }
    });
  });
});

/** The readout, version 2 (lead, 3:37 AM MT, 5 December 2026): "frame.atRest, false while a throw coasts, while the heart travels
 * back after R or Home, or while a zoom eases; true otherwise. settled does not wait on it." And scene.drawn: "A whole number,
 * never reset while the scene lives. Test: a settled held page reads the same number twice, two seconds apart; a turn raises it." */
describe('the readout\'s frame.atRest and scene.drawn, in the running scene',()=>{
  const read=(s:{host:unknown})=>(s.host as {priorbeatReadout():ReadoutV2}).priorbeatReadout();
  const TWO_SECONDS=120;
  for(const search of ['','?studyFrame=7'])
    it((search?'held':'moving')+': atRest is false while a throw coasts, and true when the heart has come to rest',()=>{
      const s=setup(search);s.ticks(3);expect(read(s).frame.atRest).toBe(true);
      s.hurl(120);expect(read(s).frame.atRest).toBe(false);s.ticks(10);expect(read(s).frame.atRest).toBe(false);
      s.ticks(Math.ceil(TURN.coastMaxMs/(1000/60))+2);expect(read(s).frame.atRest).toBe(true);
    });
  it('atRest is false while the heart travels back to the front after the reset control, and true when it is there',()=>{
    const s=setup();s.ticks(3);for(let i=0;i<8;i++)s.doc.canvas.onkeydown!({key:'ArrowRight',preventDefault(){}});
    expect(s.turn()).toBeGreaterThan(.5);expect(read(s).frame.atRest).toBe(true);
    s.send({view:'reset'});expect(read(s).frame.atRest).toBe(false);s.ticks(10);expect(read(s).frame.atRest).toBe(false);
    s.ticks(Math.ceil(TURN.resetMs/(1000/60)));expect(s.turn()).toBe(0);expect(read(s).frame.atRest).toBe(true);
  });
  it('a heart held in the hand, a heart turned by the keys, and the reset key (at once) are at rest: nothing coasts or travels',()=>{
    const s=setup();s.ticks(3);s.canvas('down',400);s.tick();s.canvas('move',460);expect(read(s).frame.atRest).toBe(true);s.canvas('up',460);
    s.doc.canvas.onkeydown!({key:'ArrowRight',preventDefault(){}});expect(read(s).frame.atRest).toBe(true);
    s.key(TURN.resetKey);expect(s.turn()).toBe(0);expect(read(s).frame.atRest).toBe(true);
  });
  it('settled does not wait on the hand: a settled page whose heart is on its way back says settled and not at rest',()=>{
    const s=setup('?studyFrame=7');s.ticks(3);for(let i=0;i<8;i++)s.doc.canvas.onkeydown!({key:'ArrowRight',preventDefault(){}});s.ticks(3);
    expect(read(s).frame).toMatchObject({settled:true,atRest:true});
    // The control is taken; no picture of the way back has been drawn yet.
    s.send({view:'reset'});expect(read(s).frame).toMatchObject({settled:true,atRest:false});
  });
  it('scene.drawn: a settled held page reads the same whole number twice, two seconds apart; a turn raises it',()=>{
    const s=setup('?studyFrame=7');s.ticks(3);
    const first=read(s);expect(first.frame.settled).toBe(true);expect(Number.isInteger(first.scene.drawn)).toBe(true);expect(first.scene.drawn).toBe(s.draws());
    s.ticks(TWO_SECONDS);expect(read(s).scene.drawn).toBe(first.scene.drawn);
    s.doc.canvas.onkeydown!({key:'ArrowRight',preventDefault(){}});expect(read(s).scene.drawn).toBe(first.scene.drawn+1);
    s.canvas('down',400);s.tick();s.canvas('move',460);s.canvas('up',460);expect(read(s).scene.drawn).toBeGreaterThan(first.scene.drawn+1);
  });
  it('scene.drawn is never set back: it only rises through a moving page, a pause, a scene event and a control',()=>{
    const s=setup();let before=read(s).scene.drawn;expect(before).toBe(1);
    const rises=()=>{const now=read(s).scene.drawn;expect(now).toBeGreaterThanOrEqual(before);before=now;};
    s.ticks(30);rises();expect(before).toBeGreaterThan(1);
    s.send({transport:'pause',positionMs:100,speed:1});rises();s.ticks(30);rises();
    s.host.dispatchEvent(new CustomEvent('priorbeat:scene'));rises();s.send({view:'reset'});rises();s.send({transport:'play',positionMs:100,speed:1});s.ticks(5);rises();
    expect(before).toBe(s.draws());
  });
});

/** The reset message's `atOnce` (lead, 6:20 AM MT, 5 December 2026: "{view:'reset',atOnce:true} from a key-made press,
 * {view:'reset'} from a pointer's"; "with the word true the first drawn event after the message carries turn 0 and atHome true;
 * without it the way back keeps the row's time; a word that is not exactly true counts as absent").
 * kit/02B-SITE-AND-MOTION.md line 84: "Keyboard actions and things done hundreds of times a day do not animate. Rows 2, 11 and 28 say
 * so: by key, instant. The pointer or the drag keeps the row's times." */
describe('the reset message\'s atOnce, in the running scene',()=>{
  /** A heart turned by hand, and the turn and `atHome` of every drawn event from here on, in the order sent. */
  const turned=(search='')=>{
    const s=setup(search);s.ticks(3);s.canvas('down',400);s.tick();s.canvas('move',500);s.ticks(10);s.canvas('up',500);s.ticks(3);
    const said:{turn:number;atHome:unknown}[]=[];
    s.host.addEventListener('priorbeat:drawn',e=>said.push({turn:s.turn(),atHome:(e as CustomEvent<{atHome?:unknown}>).detail.atHome}));
    expect(s.turn()).toBeCloseTo(eye(100),9);expect(s.homes.at(-1)).toBe(false);
    return {...s,said};
  };
  for(const search of ['','?studyFrame=7'])
    it((search?'held':'moving')+': with the word true the first drawn event after the message carries turn 0 and atHome true, and it is drawn in the message\'s own call',()=>{
      const s=turned(search),pictures=s.draws();
      s.send({view:'reset',atOnce:true});
      expect(s.draws()).toBe(pictures+1);expect(s.said).toEqual([{turn:0,atHome:true}]);
      s.ticks(5);expect(s.turn()).toBe(0);expect(s.said.every(one=>one.turn===0&&one.atHome===true)).toBe(true);
    });
  it('without the word the way back keeps the row\'s time: not home before TURN.resetMs, home on the picture that arrives',()=>{
    const s=turned();s.send({view:'reset'});
    expect(s.said).toEqual([]);expect(s.turn()).toBeCloseTo(eye(100),9);
    for(let ms=1000/60;ms<TURN.resetMs-1000/60;ms+=1000/60){s.tick();expect(s.turn()*WAY).toBeGreaterThan(0);expect(s.said.at(-1)).toMatchObject({atHome:false});}
    s.ticks(3);expect(s.turn()).toBe(0);expect(s.said.at(-1)).toEqual({turn:0,atHome:true});
  });
  for(const word of [1,'true',false,null,{},[true]] as unknown[])
    it('a word that is not exactly true counts as absent: '+JSON.stringify(word),()=>{
      const s=turned();s.send({view:'reset',atOnce:word});
      expect(s.said).toEqual([]);expect(s.turn()).toBeCloseTo(eye(100),9);
      s.tick();s.tick();expect(s.turn()*WAY).toBeGreaterThan(0);expect(s.said.at(-1)).toMatchObject({atHome:false});
      s.ticks(Math.ceil(TURN.resetMs/(1000/60))+2);expect(s.turn()).toBe(0);expect(s.said.at(-1)).toEqual({turn:0,atHome:true});
    });
});

/** The drawn event's `atHome` (lead, 4:09 AM MT, 5 December 2026: "atHome: YES ... its own commit"; "home is the screen's own resting
 * view and ... the key speaks only of the visitor's turn and size"). True when the heart is turned as the screen's resting view has
 * it (the front, by the short way) and is as large as that view draws it; said with every picture, of that picture. */
describe('the drawn event\'s atHome, in the running scene',()=>{
  const arrow=(s:{doc:Doc},key:string)=>s.doc.canvas.onkeydown!({key,preventDefault(){}});
  for(const search of ['','?studyFrame=7'])
    it((search?'held':'moving')+': true from the first picture; false with the first picture of a turn; true again in the one picture of the R key',()=>{
      const s=setup(search);expect(s.homes).toEqual([true]);s.ticks(3);expect(s.homes.every(home=>home===true)).toBe(true);
      s.canvas('down',400);s.tick();const before=s.homes.length;s.canvas('move',500);
      expect(s.homes.length).toBe(before+1);expect(s.homes.at(-1)).toBe(false);
      s.ticks(10);s.canvas('up',500);s.ticks(3);expect(s.homes.slice(before).every(home=>home===false)).toBe(true);
      const turned=s.homes.length;s.key(TURN.resetKey);
      expect(s.turn()).toBe(0);expect(s.homes.length).toBe(turned+1);expect(s.homes.at(-1)).toBe(true);
    });
  it('every event carries it as true or false, never left out',()=>{
    const s=setup();s.ticks(5);s.hurl(120);s.ticks(70);s.send({view:'reset'});s.ticks(40);
    expect(s.homes.length).toBeGreaterThan(100);expect(s.homes.every(home=>home===true||home===false)).toBe(true);
  });
  it('the reset control: false on every picture of the way back, true on the picture that arrives and on those after',()=>{
    const s=setup();s.ticks(3);for(let i=0;i<8;i++)arrow(s,'ArrowRight');
    expect(s.turn()).toBeGreaterThan(.5);expect(s.homes.at(-1)).toBe(false);
    s.send({view:'reset'});const from=s.homes.length;
    while(s.turn()!==0){s.tick();expect(s.homes.at(-1)).toBe(s.turn()===0);}
    // The way back took its pictures, and the one that arrived said home.
    expect(s.homes.length-from).toBeGreaterThan(20);expect(s.homes.at(-1)).toBe(true);
    s.ticks(10);expect(s.homes.slice(-10).every(home=>home===true)).toBe(true);
  });
  it('a coast is not home, and where it ends is not home',()=>{
    const s=setup();s.ticks(3);s.hurl(120);s.ticks(Math.ceil(TURN.coastMaxMs/(1000/60))+4);
    expect(s.turn()).not.toBe(0);expect(s.homes.at(-1)).toBe(false);
  });
  it('the arrow keys leave home; the Home key on the heart comes back to it',()=>{
    const s=setup();s.ticks(3);arrow(s,'ArrowLeft');expect(s.homes.at(-1)).toBe(false);arrow(s,'Home');expect(s.turn()).toBe(0);expect(s.homes.at(-1)).toBe(true);
  });
  it('a whole round by hand is the same view, and is home: the angle is taken the short way',()=>{
    const s=setup();s.ticks(3);s.canvas('down',400);s.tick();s.canvas('move',400+pxFor(2*Math.PI));
    expect(s.turn()).toBeCloseTo(2*Math.PI,9);expect(s.homes.at(-1)).toBe(true);
    s.canvas('move',400+pxFor(2*Math.PI+.3));expect(s.homes.at(-1)).toBe(false);s.canvas('up',0);
  });
  /** The guide's aim (src/app/guideAim.ts; lead, 4:09 AM MT: "state, with a test, what the key reads while a guide's aim ... holds
   * the heart turned, and where a reset returns to then"). By the source the guide's aim turns nothing: it is a word said on a frame of
   * the interface before a scroll, and the scene does not listen for it. So the key reads what the visitor's own turn and size
   * make it, and a reset goes where it always goes: the front, at the size of the screen's resting view. */
  describe('and the guide\'s aim',()=>{
    const word=/export const guideAim='([^']+)'/.exec(readFileSync('src/app/guideAim.ts','utf8'))?.[1]??'';
    const said=(s:{host:El;doc:Doc})=>{for(const on of [s.host,s.doc])on.dispatchEvent(new CustomEvent(word,{bubbles:true}));};
    it('is a word the scene does not listen for: no file of the scene names it',()=>{
      expect(word).not.toBe('');
      const files=readdirSync('src/core').filter(name=>/\.(ts|tsx|css)$/.test(name)&&!/\.test\./.test(name));
      expect(files.length).toBeGreaterThan(20);
      expect(files.filter(name=>readFileSync('src/core/'+name,'utf8').includes(word))).toEqual([]);
    });
    it('said at home, it draws nothing and the heart stays home',()=>{
      const s=setup('?studyFrame=7');s.ticks(3);const pictures=s.draws(),events=s.homes.length;
      said(s);s.ticks(5);expect(s.draws()).toBe(pictures);expect(s.homes.length).toBe(events);expect(s.turn()).toBe(0);expect(s.homes.at(-1)).toBe(true);
    });
    it('said over a heart the visitor has turned, it turns nothing: the key stays false, and a reset returns to the front',()=>{
      const s=setup('?studyFrame=7');s.ticks(3);s.canvas('down',400);s.tick();s.canvas('move',500);s.ticks(10);s.canvas('up',500);s.ticks(3);
      const at=s.turn(),pictures=s.draws();expect(at).toBeCloseTo(eye(100),9);expect(s.homes.at(-1)).toBe(false);
      said(s);s.ticks(5);expect(s.turn()).toBe(at);expect(s.draws()).toBe(pictures);expect(s.homes.at(-1)).toBe(false);
      s.send({view:'reset'});s.ticks(Math.ceil(TURN.resetMs/(1000/60))+2);expect(s.turn()).toBe(0);expect(s.homes.at(-1)).toBe(true);
    });
  });
});
