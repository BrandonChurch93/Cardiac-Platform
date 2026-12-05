import {afterEach,describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,Vector3} from 'three';
import {mountVisitor} from './visitor-runtime';
import {forget,pump} from './between-callbacks.double';
import {boxHold} from './drag-box.double';
import {ARC_LIMIT_DEG} from './heart-drag';
import {PRESS_SLOP_TOUCH_PX} from './spot-press';
import {TURN} from './heart-turn';
import type {ReadoutV2} from './scene-readout';
import {PINCH_WHEEL_PX_PER_DOUBLING,WHEEL_PX_PER_DOUBLING,ZOOM_EDGE_PX,ZOOM_NEAREST} from './heart-zoom';

/** Two fingers and the wheel in the running scene (kit/02-SUBJECT.md lines 62 and 73; lead, 9:06 PM MT, 4 December 2026). A renderer
 * that only remembers the turn and the distance it was asked to draw from, a document that hears events, and animation callbacks on
 * a clock the test owns. The approved view stands 400 mm from the heart's centre here: a heart drawn twice as large is drawn from
 * 200 mm. */
const REST_MM=400;
const state=vi.hoisted(()=>({draws:[] as {azimuth:number;mm:number}[],core:null as null|{azimuth:number;fieldWidthMm:number|null;camera:{fov:number}},preview:null as null|(()=>Promise<unknown>)}));
vi.mock('./SceneCore',async()=>{
  const {PerspectiveCamera,Vector3}=await import('three');
  return {SceneCore:class{
    camera=new PerspectiveCamera(30,2,10,3000);azimuth=0;lastFrame=Number.NaN;lastWithin=0;scene={};fixture:unknown;coverage:unknown;fieldWidthMm:number|null=null;center=new Vector3();
    constructor(_canvas:unknown,factory:(t:unknown,scene:unknown,cfg:unknown,options:{heavy:boolean})=>unknown){this.fixture=factory({},{},{},{heavy:false});state.core=this;}
    setTier(){} setBeat(){} dispose(){}
    size(w:number,h:number){this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
    setView(view:{fieldWidthMm?:number|null}={}){
      if(view.fieldWidthMm===null)this.fieldWidthMm=null;
      else if(view.fieldWidthMm!==undefined){if(!Number.isFinite(view.fieldWidthMm)||view.fieldWidthMm<=0)throw Error('Invalid view width');this.fieldWidthMm=view.fieldWidthMm;}
      return {fieldWidthMm:this.fieldWidthMm,center:this.center.toArray(),azimuth:this.azimuth,elevation:0};
    }
    info(){return {fixture:{id:'CPU'},frame:this.lastFrame,samples:1,visitorTier:'balanced'};}
    draw(frame:number,within=0){
      // As SceneCore.ts line 94: its own distance when no width is asked for, else the distance that shows that width.
      const mm=this.fieldWidthMm===null?400:this.fieldWidthMm/(2*this.camera.aspect*Math.tan(this.camera.fov*Math.PI/360));
      this.camera.position.set(mm*Math.sin(this.azimuth),0,mm*Math.cos(this.azimuth));this.camera.lookAt(0,0,0);this.camera.updateMatrixWorld(true);
      this.lastFrame=frame;this.lastWithin=within;state.draws.push({azimuth:this.azimuth,mm});
    }
  }};
});
vi.mock('./caseAtlasPreview',()=>({installCaseAtlasSource:(source:()=>Promise<unknown>)=>{state.preview=source;return ()=>{};}}));
vi.mock('./between-callbacks',async()=>(await import('./between-callbacks.double')).double);

type Handler=((e:unknown)=>void)|null;
class El extends EventTarget{
  children:El[]=[];style:Record<string,string>={};dataset:Record<string,string>={screen:'FI-4',section:''};tabIndex=-1;width=1600;height=800;captured:number[]=[];
  box={left:100,top:50,width:800,height:400};
  onpointerdown:Handler=null;onpointermove:Handler=null;onpointerup:Handler=null;onpointercancel:Handler=null;onkeydown:Handler=null;
  setAttribute(){} prepend(e:El){this.children.unshift(e);} remove(){} setPointerCapture(id:number){this.captured.push(id);}
  getBoundingClientRect(){return this.box;} toBlob(done:(b:unknown)=>void){done({});}
}
class Doc extends EventTarget{
  hidden=false;reduced=false;documentElement={hasAttribute:()=>this.reduced};canvas!:El;on:'spot'|'page'='page';
  createElement(){return this.canvas=new El();}
  /** Events sent to the document are on a label spot over the heart, or on the page beside it. */
  closest(){return this.on==='spot'?{}:null;}
}
// The heart here is a small box, 20 by 30 by 12 mm, so that it is whole in the 800 by 400 px picture at ZOOM_NEAREST and the tests of
// the fingers' and the wheel's arithmetic reach that cap. `size.box` makes it another size for the tests of the nearest zoom's rule.
const size=vi.hoisted(()=>({box:[20,30,12] as [number,number,number],cuts:2}));
function heart(){
  const organ=new Group(),tissue=new Mesh(new BoxGeometry(...size.box,size.cuts,size.cuts,size.cuts),new MeshBasicMaterial());
  tissue.userData.restSpace='heart-local millimetres';tissue.userData.layer='muscle';organ.add(tissue);organ.updateMatrixWorld(true);
  return {organ,pointAtTime:(p:Vector3,_seconds:number,out:Vector3)=>out.copy(p),describe:()=>({restBpm:72}),dispose(){}};
}
/** The height on the page of every hand here: the middle of the canvas's box (El), so the hand is on the small box. */
const HAND_Y=250;
type Where={screen?:string;section?:string;unshaped?:boolean};
function setup(where:Where={},search=''){
  const raf=new Map<number,FrameRequestCallback>();let seq=0,now=100000;const doc=new Doc();
  vi.stubGlobal('location',{search});vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('matchMedia',()=>({matches:false}));vi.stubGlobal('document',doc);
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf.set(++seq,f);return seq;});vi.stubGlobal('cancelAnimationFrame',(id:number)=>raf.delete(id));
  let resized:()=>void=()=>{};
  vi.stubGlobal('ResizeObserver',class{constructor(f:()=>void){resized=f;}observe(){}disconnect(){}});vi.stubGlobal('IntersectionObserver',class{observe(){}disconnect(){}});
  const host=new El();Object.assign(host.dataset,{screen:'FI-4',section:'',...(where.screen===undefined?{}:{screen:where.screen}),...(where.section===undefined?{}:{section:where.section})});
  /** `atHome` of every drawn event, in the order sent. */
  const homes:unknown[]=[];host.addEventListener('priorbeat:drawn',e=>homes.push((e as CustomEvent<{atHome?:unknown}>).detail.atHome));
  const dispose=mountVisitor(host as unknown as HTMLElement,heart as never);
  const tick=(after=1000/60)=>{now+=after;const [id,f]=[...raf][0];raf.delete(id);f(now);pump();};
  // The heart's shape is worked out between the first callbacks; until it is known nothing zooms. Every test but the one of that
  // starts with it known.
  if(where.unshaped!==true){tick();tick();}
  const stamped=<T extends Event>(e:T,more:Record<string,unknown>={})=>{Object.assign(e,more);Object.defineProperty(e,'timeStamp',{value:now});return e;};
  /** A finger on the canvas. */
  const finger=(type:'down'|'move'|'up'|'cancel',pointerId:number,clientX:number,clientY=HAND_Y)=>
    doc.canvas[`onpointer${type}`]!({type:'pointer'+type,pointerId,pointerType:'touch',isPrimary:pointerId===1,clientX,clientY,timeStamp:now});
  /** A pointer on the page, heard on the document: on a label spot over the heart while `doc.on` is 'spot'. */
  const onPage=(type:'down'|'move'|'up'|'cancel',pointerId:number,clientX:number,more:Record<string,unknown>={})=>
    doc.dispatchEvent(stamped(new Event('pointer'+type,{cancelable:true}),{pointerId,pointerType:'touch',isPrimary:pointerId===1,button:0,clientX,clientY:HAND_Y,...more}));
  /** A mouse on the canvas. */
  const mouse=(type:'down'|'move'|'up',clientX:number)=>doc.canvas[`onpointer${type}`]!({type:'pointer'+type,pointerId:9,pointerType:'mouse',isPrimary:true,button:0,clientX,clientY:HAND_Y,timeStamp:now});
  /** The wheel over the heart's canvas. Returns the event, to ask whether the page was kept from having it. */
  const wheel=(deltaY:number,more:Record<string,unknown>={})=>{const e=stamped(new Event('wheel',{cancelable:true,bubbles:true}),{deltaY,deltaMode:0,ctrlKey:false,metaKey:false,...more});doc.canvas.dispatchEvent(e);return e;};
  const key=(k:string)=>doc.dispatchEvent(stamped(new Event('keydown',{cancelable:true}),{key:k,ctrlKey:false,metaKey:false,altKey:false}));
  const send=(detail:unknown)=>host.dispatchEvent(stamped(new CustomEvent('priorbeat:controls',{bubbles:true,detail})));
  const go=(to:Where)=>{Object.assign(host.dataset,to);host.dispatchEvent(new CustomEvent('priorbeat:scene',{bubbles:true}));};
  const last=()=>state.draws[state.draws.length-1];
  return {doc,host,homes,onPage,tick,ticks:(n:number,after?:number)=>{for(let i=0;i<n;i++)tick(after);},finger,mouse,wheel,key,send,go,dispose,resize:(width:number,height:number)=>{host.box={...host.box,width,height};resized();},
    turn:()=>state.core!.azimuth,draws:()=>state.draws.length,
    /** A hand takes hold now at `fromX` of the page: the eye's turn for that hand at `toX`, as the long drag's rule should have it
     * (drag-box.double.ts), from the distance the last picture was drawn from, the canvas's box and the heart's box. A press on a
     * spot that becomes a turn takes hold where it left the slop. */
    held:(fromX:number)=>{
      const line=doc.canvas.box.left+doc.canvas.box.width/2;
      const hold=boxHold({eyeMm:state.draws.at(-1)!.mm,lensDeg:state.core!.camera.fov,canvasHeightPx:doc.canvas.box.height,halfWidthMm:size.box[0]/2,halfDepthMm:size.box[2]/2},ARC_LIMIT_DEG,state.core!.azimuth,fromX-line);
      return (toX:number)=>hold.eye(toX-line);
    },
    /** How many times larger than the approved view the last picture drew the heart. */
    zoom:()=>REST_MM/last().mm,last};
}
afterEach(()=>{vi.unstubAllGlobals();forget();state.draws.length=0;state.core=null;state.preview=null;size.box=[20,30,12];size.cuts=2;});

describe('the two faults against line 62',()=>{
  it('two fingers do not turn the heart: they zoom it',()=>{
    const s=setup();
    s.finger('down',1,400);s.finger('down',2,500);
    s.tick();s.finger('move',2,560);s.tick();s.finger('move',1,380);
    expect(s.turn()).toBe(0);expect(s.zoom()).toBeCloseTo(1.8,9);
    s.finger('up',2,560);s.finger('up',1,380);s.ticks(30);
    // Nothing was thrown: the heart is where it was, and the zoom stays.
    expect(s.turn()).toBe(0);expect(s.zoom()).toBeCloseTo(1.8,9);
  });
  it('a finger across the heart on the site, outside the live section, does not grab it',()=>{
    for(const section of ['S-1','S-4','S-7']){
      const s=setup({screen:'',section}),before=s.draws();
      s.finger('down',1,400);for(let i=1;i<=6;i++){s.tick();s.finger('move',1,400+20*i);}s.finger('up',1,520);s.ticks(30);
      expect(s.turn(),section).toBe(0);expect(s.doc.canvas.captured,section).toEqual([]);expect(s.doc.canvas.style.cursor??'',section).not.toBe('grabbing');
      // Two fingers there are the browser's own: nothing zooms.
      s.finger('down',1,400);s.finger('down',2,500);s.finger('move',2,700);s.finger('up',1,400);s.finger('up',2,700);s.ticks(5);
      expect(s.turn(),section).toBe(0);expect(s.zoom(),section).toBe(1);expect(s.doc.canvas.captured,section).toEqual([]);
      expect(state.draws.slice(before).every(d=>d.azimuth===0&&d.mm===REST_MM),section).toBe(true);
      s.dispose();
    }
  });
});

describe('fingers on the heart',()=>{
  it('in the application one finger turns the heart one to one and throws it, as before',()=>{
    const s=setup(),eye=s.held(400);
    s.finger('down',1,400);for(let i=1;i<=6;i++){s.tick();s.finger('move',1,400+20*i);}
    expect(s.turn()).toBeCloseTo(eye(520),9);expect(s.doc.canvas.captured).toEqual([1]);
    const held=s.turn();s.finger('up',1,520);s.ticks(10);expect((s.turn()-held)*Math.sign(eye(520))).toBeGreaterThan(0);expect(s.zoom()).toBe(1);
  });
  it('in the live section of the site one finger turns and two zoom',()=>{
    const s=setup({screen:'PL-2',section:'S-6'}),eye=s.held(400);
    s.finger('down',1,400);s.tick();s.finger('move',1,440);expect(s.turn()).toBeCloseTo(eye(440),9);s.finger('up',1,440);
    const turned=s.turn();
    s.finger('down',1,400);s.finger('down',2,500);s.tick();s.finger('move',2,550);
    expect(s.zoom()).toBeCloseTo(1.5,9);expect((s.turn()-turned)*Math.sign(eye(440))).toBeGreaterThanOrEqual(0);
  });
  it('a second finger stops the turn where it is, with no throw',()=>{
    const s=setup();
    s.finger('down',1,400);for(let i=1;i<=6;i++){s.tick();s.finger('move',1,400+20*i);}
    const turned=s.turn();s.finger('down',2,620);s.tick();s.finger('move',1,560);
    expect(s.turn()).toBe(turned);expect(s.zoom()).toBe(1);s.finger('move',1,470);expect(s.zoom()).toBeCloseTo(1.5,9);expect(s.turn()).toBe(turned);
    s.finger('up',1,470);s.finger('up',2,620);s.ticks(30);expect(s.turn()).toBe(turned);
  });
  it('the zoom follows the two fingers one to one and is held at both ends',()=>{
    const s=setup();s.finger('down',1,400);s.finger('down',2,500);
    s.finger('move',2,600);expect(s.zoom()).toBeCloseTo(2,9);
    s.finger('move',2,900);expect(s.zoom()).toBeCloseTo(ZOOM_NEAREST,9);
    s.finger('move',2,420);expect(s.zoom()).toBe(1);expect(state.core!.fieldWidthMm).toBeNull();
    s.finger('move',2,550);expect(s.zoom()).toBeCloseTo(1.5,9);
  });
  it('when one of the two lifts, the finger left turns nothing; when all have lifted the next finger turns',()=>{
    const s=setup(),far=s.held(400)(430);s.finger('down',1,400);s.finger('down',2,500);s.finger('move',2,550);s.finger('up',2,550);
    s.tick();s.finger('move',1,300);s.tick();s.finger('move',1,200);
    expect(s.turn()).toBe(0);expect(s.zoom()).toBeCloseTo(1.5,9);
    s.finger('up',1,200);s.ticks(20);expect(s.turn()).toBe(0);
    // The heart is drawn half as large again: the same hand turns it less (the radius is longer on the page).
    const near=s.held(400)(430);expect(Math.abs(near)).toBeLessThan(Math.abs(far));
    s.finger('down',1,400);s.tick();s.finger('move',1,430);expect(s.turn()).toBeCloseTo(near,9);expect(s.zoom()).toBeCloseTo(1.5,9);
  });
  it('a gesture the browser takes away leaves the zoom where it is and throws nothing',()=>{
    const s=setup();s.finger('down',1,400);s.finger('down',2,500);s.finger('move',2,560);s.finger('cancel',1,400);s.finger('cancel',2,560);s.ticks(20);
    expect(s.zoom()).toBeCloseTo(1.6,9);expect(s.turn()).toBe(0);
  });
  it('a mouse drags the heart everywhere, as before, and zooms nothing',()=>{
    for(const where of [{},{screen:'',section:'S-2'},{screen:'PL-2',section:'S-6'}]){
      const s=setup(where),eye=s.held(400);s.mouse('down',400);s.tick();s.mouse('move',450);
      expect(s.turn()).toBeCloseTo(eye(450),9);expect(s.zoom()).toBe(1);s.mouse('up',450);s.dispose();
    }
  });
});

describe('a finger on a label spot over the heart',()=>{
  it('turns the heart from the spot in the application; with a second finger on the canvas the two zoom, the turn stops and nothing is thrown',()=>{
    const s=setup(),eye=s.held(400+PRESS_SLOP_TOUCH_PX);s.doc.on='spot';
    s.onPage('down',1,400);s.tick();s.onPage('move',1,440);s.tick();s.onPage('move',1,460);
    const turned=s.turn();expect(turned).toBeCloseTo(eye(460),9);
    s.finger('down',2,560);s.tick();s.onPage('move',1,410);
    expect(s.zoom()).toBeCloseTo(1.5,9);expect(s.turn()).toBe(turned);
    s.onPage('up',1,410);s.finger('up',2,560);s.ticks(30);expect(s.turn()).toBe(turned);expect(s.zoom()).toBeCloseTo(1.5,9);
  });
  it('with one finger turning on the canvas, a second on a spot zooms with it',()=>{
    const s=setup();s.finger('down',1,400);s.tick();s.finger('move',1,420);const turned=s.turn();
    s.doc.on='spot';s.onPage('down',2,520);s.onPage('move',2,620);
    expect(s.zoom()).toBeCloseTo(2,9);expect(s.turn()).toBe(turned);
    s.onPage('cancel',2,620);s.finger('up',1,420);s.ticks(20);expect(s.turn()).toBe(turned);
  });
  it('on the site outside the live section never turns the heart, though a mouse there still does',()=>{
    const s=setup({screen:'',section:'S-4'});s.doc.on='spot';
    s.onPage('down',1,400);s.tick();s.onPage('move',1,460);s.tick();s.onPage('move',1,520);s.onPage('up',1,520);s.ticks(20);
    expect(s.turn()).toBe(0);expect(s.doc.canvas.captured).toEqual([]);
    s.onPage('down',1,400);s.onPage('down',2,500);s.onPage('move',2,700);s.onPage('up',2,700);s.onPage('up',1,400);expect(s.zoom()).toBe(1);
    s.onPage('down',5,400,{pointerType:'mouse',isPrimary:true});s.tick();s.onPage('move',5,460,{pointerType:'mouse'});
    expect(s.turn()).not.toBe(0);
  });
  it('a finger whose lift the page never heard is forgotten when the next first finger comes down',()=>{
    const s=setup();s.finger('down',1,400);s.finger('down',2,500);s.finger('move',2,550);
    // Neither lift is heard. The next touch begins with a first finger: it turns, it does not zoom.
    const eye=s.held(400);s.finger('down',1,400);s.tick();s.finger('move',1,430);
    expect(s.turn()).toBeCloseTo(eye(430),9);expect(s.zoom()).toBeCloseTo(1.5,9);
  });
});

describe('the browser\'s part of a finger on the canvas',()=>{
  it('is nothing in the application, the page\'s up and down in the live section, that and the browser\'s own pinch on the rest of the site, and follows the scene',()=>{
    const s=setup();expect(s.doc.canvas.style.touchAction).toBe('none');
    s.go({screen:'',section:'S-2'});expect(s.doc.canvas.style.touchAction).toBe('pan-y pinch-zoom');
    s.go({screen:'PL-2',section:'S-6'});expect(s.doc.canvas.style.touchAction).toBe('pan-y');
    s.go({screen:'IN-1',section:''});expect(s.doc.canvas.style.touchAction).toBe('none');
  });
});

describe('the wheel over the heart',()=>{
  it('in the application zooms the heart about its centre, one picture for each, and the page does not have it',()=>{
    const s=setup(),pictures=s.draws();
    const e=s.wheel(-WHEEL_PX_PER_DOUBLING/2);
    expect(e.defaultPrevented).toBe(true);expect(s.zoom()).toBeCloseTo(Math.SQRT2,9);expect(s.draws()).toBe(pictures+1);expect(s.turn()).toBe(0);
    s.wheel(-WHEEL_PX_PER_DOUBLING);expect(s.zoom()).toBeCloseTo(ZOOM_NEAREST,9);
    s.wheel(4*WHEEL_PX_PER_DOUBLING);expect(s.zoom()).toBe(1);expect(state.core!.fieldWidthMm).toBeNull();
    // At a limit the wheel changes nothing and draws nothing, and still is not the page's.
    const before=s.draws(),again=s.wheel(100);expect(s.draws()).toBe(before);expect(again.defaultPrevented).toBe(true);
  });
  it('on the site a plain wheel is the page\'s, in every section, the live one too: nothing zooms and nothing is kept from the page',()=>{
    for(const section of ['S-1','S-4','S-6','S-7']){
      const s=setup({screen:section==='S-6'?'PL-2':'',section}),pictures=s.draws();
      const e=s.wheel(-300);expect(e.defaultPrevented,section).toBe(false);expect(s.zoom(),section).toBe(1);expect(s.draws(),section).toBe(pictures);s.dispose();
    }
  });
  it('in the live section the wheel with Ctrl or Command, a trackpad\'s pinch, zooms the heart and the page does not scale',()=>{
    const s=setup({screen:'PL-2',section:'S-6'});
    const ctrl=s.wheel(-PINCH_WHEEL_PX_PER_DOUBLING/2,{ctrlKey:true});expect(ctrl.defaultPrevented).toBe(true);expect(s.zoom()).toBeCloseTo(Math.SQRT2,9);
    const cmd=s.wheel(PINCH_WHEEL_PX_PER_DOUBLING/2,{metaKey:true});expect(cmd.defaultPrevented).toBe(true);expect(s.zoom()).toBeCloseTo(1,9);
  });
  it('outside the live section the wheel with Ctrl or Command is still the browser\'s',()=>{
    const s=setup({screen:'',section:'S-4'});const e=s.wheel(-50,{ctrlKey:true});expect(e.defaultPrevented).toBe(false);expect(s.zoom()).toBe(1);
  });
});

describe('the way back',()=>{
  const zoomedAndTurned=()=>{const s=setup();s.wheel(-WHEEL_PX_PER_DOUBLING/2);s.mouse('down',400);s.tick();s.mouse('move',500);s.tick(200);s.mouse('up',500);return s;};
  it('the key R brings the turn and the zoom back at once, in one picture',()=>{
    const s=zoomedAndTurned(),pictures=s.draws();expect(s.zoom()).toBeCloseTo(Math.SQRT2,9);expect(s.turn()).not.toBe(0);
    s.key('r');expect(s.draws()).toBe(pictures+1);expect(s.turn()).toBe(0);expect(s.zoom()).toBe(1);expect(state.core!.fieldWidthMm).toBeNull();
  });
  it('the reset control brings both back together in TURN.resetMs, never past the approved view, ending exactly on it',()=>{
    const s=zoomedAndTurned();s.send({view:'reset'});
    let zoom=s.zoom(),turn=Math.abs(s.turn());
    for(let ms=0;ms<TURN.resetMs-20;ms+=1000/60){s.tick();expect(s.zoom()).toBeLessThanOrEqual(zoom+1e-9);expect(s.zoom()).toBeGreaterThanOrEqual(1);expect(Math.abs(s.turn())).toBeLessThanOrEqual(turn+1e-9);zoom=s.zoom();turn=Math.abs(s.turn());}
    expect(zoom).toBeGreaterThan(1);
    s.ticks(4);expect(s.zoom()).toBe(1);expect(s.turn()).toBe(0);expect(state.core!.fieldWidthMm).toBeNull();
    s.ticks(10);expect(s.zoom()).toBe(1);expect(s.turn()).toBe(0);
  });
  it('the reset message with atOnce true brings the turn and the zoom back at once, in one picture that says home; a word not exactly true keeps the row\'s time',()=>{
    const s=zoomedAndTurned(),pictures=s.draws(),from=s.homes.length;
    s.send({view:'reset',atOnce:true});
    expect(s.draws()).toBe(pictures+1);expect(s.turn()).toBe(0);expect(s.zoom()).toBe(1);expect(state.core!.fieldWidthMm).toBeNull();expect(s.homes.slice(from)).toEqual([true]);
    const t=zoomedAndTurned(),drawn=t.draws();t.send({view:'reset',atOnce:'true'});
    expect(t.draws()).toBe(drawn);expect(t.zoom()).toBeGreaterThan(1);expect(t.turn()).not.toBe(0);t.ticks(6);expect(t.zoom()).toBeGreaterThan(1);
  });
  it('a zoom alone comes back by the control too, and under reduced motion at once',()=>{
    const s=setup();s.send({transport:'pause',positionMs:0});s.wheel(-WHEEL_PX_PER_DOUBLING/2);s.send({view:'reset'});s.ticks(40);expect(s.zoom()).toBe(1);
    const r=setup();r.doc.reduced=true;r.wheel(-WHEEL_PX_PER_DOUBLING/2);const pictures=r.draws();r.send({view:'reset'});expect(r.zoom()).toBe(1);expect(r.draws()).toBe(pictures+1);
  });
  it('the drawn event\'s atHome: false while the heart is larger than the resting view, whatever its turn; true when turn and size are both back',()=>{
    const s=setup();expect(s.homes.at(-1)).toBe(true);
    // Larger, and not turned: not home.
    s.wheel(-WHEEL_PX_PER_DOUBLING/2);expect(s.turn()).toBe(0);expect(s.zoom()).toBeGreaterThan(1);expect(s.homes.at(-1)).toBe(false);
    // The control: not home on any picture of the way back, home on the one that arrives.
    s.send({view:'reset'});const from=s.homes.length;
    while(s.zoom()!==1){s.tick();expect(s.homes.at(-1)).toBe(s.zoom()===1);}
    expect(s.homes.length-from).toBeGreaterThan(20);expect(s.homes.at(-1)).toBe(true);
    // Larger and turned; the key brings both back in one picture, and that picture says home.
    const t=zoomedAndTurned();expect(t.homes.at(-1)).toBe(false);const before=t.homes.length;
    t.key('r');expect(t.homes.length).toBe(before+1);expect(t.homes.at(-1)).toBe(true);
    // The wheel back out to the resting size by hand, the heart never turned: home again.
    const w=setup();w.wheel(-WHEEL_PX_PER_DOUBLING/2);expect(w.homes.at(-1)).toBe(false);w.wheel(WHEEL_PX_PER_DOUBLING*4);expect(w.zoom()).toBe(1);expect(w.homes.at(-1)).toBe(true);
  });
  it('fingers or the wheel stop a way back where it is',()=>{
    const s=setup();s.wheel(-WHEEL_PX_PER_DOUBLING);s.send({view:'reset'});s.ticks(6);const mid=s.zoom();expect(mid).toBeGreaterThan(1);expect(mid).toBeLessThan(2);
    s.wheel(0);s.ticks(40);expect(s.zoom()).toBeCloseTo(mid,9);
  });
});

describe('the zoom and the rest of the scene',()=>{
  it('a new size of the page keeps the heart as many times larger',()=>{
    const s=setup();s.wheel(-WHEEL_PX_PER_DOUBLING/2);s.resize(400,600);
    expect(s.zoom()).toBeCloseTo(Math.SQRT2,9);
  });
  it('a held page draws a zoom at once, and keeps it',()=>{
    const s=setup();s.send({transport:'pause',positionMs:0});s.ticks(3);const pictures=s.draws();
    s.finger('down',1,400);s.finger('down',2,500);s.finger('move',2,550);expect(s.draws()).toBe(pictures+1);
    s.finger('up',1,400);s.finger('up',2,550);s.ticks(5);expect(s.zoom()).toBeCloseTo(1.5,9);
  });
  it('the case list\'s small picture of the heart is drawn at the approved view, and the visitor\'s zoom is put back after it',async()=>{
    const s=setup();s.wheel(-2*WHEEL_PX_PER_DOUBLING);const before=s.draws();
    await state.preview!();
    const during=state.draws.slice(before);
    expect(during[0]).toEqual({azimuth:0,mm:REST_MM});expect(during[during.length-1].mm).toBeCloseTo(REST_MM/ZOOM_NEAREST,9);expect(s.zoom()).toBeCloseTo(ZOOM_NEAREST,9);
  });
});

/** Lead, 12:02 AM MT, 5 December 2026: "no hard cut edge may ever be shown. ... the heart stays whole inside the canvas box at the
 * nearest zoom, at every layout, through the whole beat and at any turn." Here the heart is a box 90 by 150 by 60 mm of many small
 * faces, which is whole in the 800 by 400 px picture at the approved view and is not at ZOOM_NEAREST. */
describe('the nearest zoom keeps the heart whole in the picture',()=>{
  const big=()=>{size.box=[90,150,60];size.cuts=24;};
  /** How far past the picture's edge, in px, any corner of the box is at the eye's distance `mm`, over every turn: under 0, inside. */
  const pastEdgePx=(mm:number,width:number,height:number)=>{
    const [w,h,d]=size.box,t=Math.tan(15*Math.PI/180);let past=-Infinity;
    for(let k=0;k<360;k++){const a=2*Math.PI*k/360;
      for(const x of [-w/2,w/2])for(const y of [-h/2,h/2])for(const z of [-d/2,d/2]){
        const across=x*Math.cos(a)-z*Math.sin(a),toward=x*Math.sin(a)+z*Math.cos(a),depth=mm-toward;
        past=Math.max(past,(Math.abs(across)/(depth*t*width/height)-1)*width/2,(Math.abs(y)/(depth*t)-1)*height/2);
      }}
    return past;
  };
  it('the test\'s own heart: whole at the approved view, cut at ZOOM_NEAREST',()=>{
    big();expect(pastEdgePx(REST_MM,800,400)).toBeLessThan(0);expect(pastEdgePx(REST_MM/ZOOM_NEAREST,800,400)).toBeGreaterThan(0);
  });
  it('the wheel and the fingers stop where the heart is still whole at every turn, with ZOOM_EDGE_PX to spare, and not far short of it',()=>{
    big();const s=setup();
    s.wheel(-4*WHEEL_PX_PER_DOUBLING);const nearest=s.zoom();
    expect(nearest).toBeGreaterThan(1);expect(nearest).toBeLessThan(ZOOM_NEAREST);
    expect(pastEdgePx(REST_MM/nearest,800,400)).toBeLessThanOrEqual(-ZOOM_EDGE_PX);
    // The rule is careful, not timid: a third nearer, the box is cut at some turn.
    expect(pastEdgePx(REST_MM/(nearest*4/3),800,400)).toBeGreaterThan(0);
    s.key('r');expect(s.zoom()).toBe(1);
    s.finger('down',1,400);s.finger('down',2,500);s.finger('move',2,900);expect(s.zoom()).toBeCloseTo(nearest,9);
    // Fingers that went past the limit come back the same distance before the size changes.
    s.finger('move',2,500+100*(nearest-1));expect(s.zoom()).toBeCloseTo(nearest,9);s.finger('move',2,500);expect(s.zoom()).toBe(1);
  });
  it('a picture that changes shape under a zoomed heart: the zoom comes back to what is whole there, and no picture is drawn nearer',()=>{
    big();const s=setup();
    s.wheel(-4*WHEEL_PX_PER_DOUBLING);const wide=s.zoom(),from=s.draws();
    s.resize(240,400);
    const narrow=s.zoom();expect(narrow).toBeLessThan(wide);expect(narrow).toBeGreaterThan(1);
    for(const d of state.draws.slice(from))expect(pastEdgePx(d.mm,240,400)).toBeLessThanOrEqual(-ZOOM_EDGE_PX);
    // And wider again does not put it back by itself: the zoom is the visitor's.
    s.resize(800,400);expect(s.zoom()).toBeCloseTo(narrow,9);
  });
  it('until the heart\'s shape is known nothing zooms, and the wheel is still kept from the page',()=>{
    big();const s=setup({unshaped:true});
    const e=s.wheel(-WHEEL_PX_PER_DOUBLING);expect(s.zoom()).toBe(1);expect(state.core!.fieldWidthMm).toBeNull();expect(e.defaultPrevented).toBe(true);
    s.finger('down',1,400);s.finger('down',2,500);s.finger('move',2,700);expect(s.zoom()).toBe(1);s.finger('up',2,700);s.finger('up',1,400);
    s.ticks(3);s.wheel(-WHEEL_PX_PER_DOUBLING/4);expect(s.zoom()).toBeGreaterThan(1);
  });
  it('the readout\'s frame.atRest is false while the zoom eases back to the approved view, and true when it is there',()=>{
    const read=(s:{host:unknown})=>(s.host as {priorbeatReadout():ReadoutV2}).priorbeatReadout();
    const s=setup();s.wheel(-WHEEL_PX_PER_DOUBLING);expect(s.zoom()).toBeGreaterThan(1);
    // The wheel itself zooms at once: nothing eases.
    expect(read(s).frame.atRest).toBe(true);
    s.send({view:'reset'});expect(read(s).frame.atRest).toBe(false);s.ticks(6);expect(s.zoom()).toBeGreaterThan(1);expect(read(s).frame.atRest).toBe(false);
    s.ticks(Math.ceil(TURN.resetMs/(1000/60)));expect(s.zoom()).toBe(1);expect(read(s).frame.atRest).toBe(true);
  });
});
