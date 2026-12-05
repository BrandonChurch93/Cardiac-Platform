import {afterEach,describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,Vector3} from 'three';
import {mountVisitor} from './visitor-runtime';
import {forget,pump} from './between-callbacks.double';
import {boxHold,type BoxView} from './drag-box.double';
import {ARC_LIMIT_DEG} from './heart-drag';
import {PRESS,PRESS_END,type PressDetail,type PressEndDetail} from './drawn-time';
import {PRESS_SLOP_PX,PRESS_SLOP_TOUCH_PX} from './spot-press';

/** The report of a press on a spot, in the running scene (lead, 8:39 PM and 9:06 PM MT, 4 December 2026): the visitor's runtime with
 * a renderer that only remembers the turn it was asked to draw, and a document that hears events. The event's target is the document
 * itself here (no tree in this test), so the document answers `closest` with the spot the pointer came down on, and
 * `elementFromPoint` with what lies under the pointer when it is let go. */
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
vi.mock('./caseAtlasPreview',()=>({installCaseAtlasSource:()=>()=>{}}));
// The envelope's tasks between animation callbacks are held in a queue and run by hand, after each callback (between-callbacks.double.ts).
vi.mock('./between-callbacks',async()=>(await import('./between-callbacks.double')).double);

class El extends EventTarget{
  children:El[]=[];style:Record<string,string>={};dataset:Record<string,string>={screen:'FI-4',section:''};tabIndex=-1;width=1600;height=800;
  setAttribute(){} prepend(e:El){this.children.unshift(e);} remove(){} setPointerCapture(){}
  /** The element's box on the page. A host with no size is given no picture (`fit`). */
  box={left:100,top:50,width:800,height:400};
  getBoundingClientRect(){return this.box;}
}
/** A dwell spot: a button of the label layer with a part inside it. */
class Spot{
  part={};
  constructor(readonly name:string){}
  getAttribute(attribute:string){return attribute==='data-hairline-spot'?this.name:null;}
  contains(other:unknown){return other===this||other===this.part;}
}
class Doc extends EventTarget{
  hidden=false;documentElement={hasAttribute:()=>false};canvas!:El;
  /** What the pointer comes down on (`closest` of the event's target), and what lies under it when asked. */
  on:Spot|null=null;under:unknown=null;asked:[number,number][]=[];
  createElement(){return this.canvas=new El();}
  closest(){return this.on;}
  elementFromPoint(x:number,y:number){this.asked.push([x,y]);return this.under;}
}
function heart(){
  const organ=new Group(),tissue=new Mesh(new BoxGeometry(60,100,40,2,2,2),new MeshBasicMaterial());
  tissue.userData.restSpace='heart-local millimetres';tissue.userData.layer='muscle';organ.add(tissue);organ.updateMatrixWorld(true);
  return {organ,pointAtTime:(p:Vector3,_seconds:number,out:Vector3)=>out.copy(p),describe:()=>({restBpm:72}),dispose(){}};
}
/** `sized` false: the heart's element has no size when the scene is mounted, so its first picture is not made. */
function setup(search='',sized=true){
  const raf=new Map<number,FrameRequestCallback>();let seq=0,now=100000;const doc=new Doc();
  vi.stubGlobal('performance',{now:()=>now});
  vi.stubGlobal('location',{search});vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('matchMedia',()=>({matches:false}));vi.stubGlobal('document',doc);
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf.set(++seq,f);return seq;});vi.stubGlobal('cancelAnimationFrame',(id:number)=>raf.delete(id));
  vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});vi.stubGlobal('IntersectionObserver',class{observe(){}disconnect(){}});
  const host=new El();if(!sized)host.box={left:100,top:50,width:0,height:0};
  // Everything the page hears, in the order it hears it; with the heart's turn at that instant.
  const heard:string[]=[],reports:(PressDetail|PressEndDetail)[]=[],turnAt:number[]=[];
  const note=(text:string)=>{heard.push(text);turnAt.push(state.core?.azimuth??0);};
  host.addEventListener(PRESS,e=>{const d=(e as CustomEvent<PressDetail>).detail;reports.push(d);note(`press ${d.pointerId} ${d.spot} ${d.pointer}`);});
  host.addEventListener(PRESS_END,e=>{const d=(e as CustomEvent<PressEndDetail>).detail;reports.push(d);note(`end ${d.pointerId} ${d.why}`);});
  host.addEventListener('priorbeat:drawn',()=>note('picture'));
  const dispose=mountVisitor(host as unknown as HTMLElement,heart as never);
  const tick=()=>{now+=1000/60;const [id,f]=[...raf][0];raf.delete(id);f(now);pump();};
  let stamp=5000;const spot=new Spot('sinus-node');doc.on=spot;doc.under=spot;
  /** An event on the document, 10 ms after the one before. Pointer events are the first mouse pointer unless said. */
  const send=(type:string,more:Record<string,unknown>={})=>{
    const e=Object.assign(new Event(type,{cancelable:true}),more);
    Object.defineProperty(e,'timeStamp',{value:stamp+=10});doc.dispatchEvent(e);return stamp;
  };
  const pointer=(type:string,clientX:number,more:Record<string,unknown>={})=>send(type,{pointerId:1,pointerType:'mouse',isPrimary:true,button:0,clientX,clientY:300,...more});
  const click=()=>{note('click');return send('click',{detail:1});};
  // The first pictures are drawn before anything is pressed; what is heard from here on is the press's.
  tick();tick();heard.length=0;turnAt.length=0;
  return {doc,host,spot,tick,send,pointer,click,dispose,heard,reports,turnAt,turn:()=>state.core!.azimuth};
}
afterEach(()=>{vi.unstubAllGlobals();forget();state.draws.length=0;state.core=null;});
const finger={pointerType:'touch'};

describe('a press on a spot is reported as it begins',()=>{
  it('inside the pointerdown, before it returns, with the pointer, the spot, the kind of pointer and the down\'s time',()=>{
    const s=setup();const at=s.pointer('pointerdown',400);
    expect(s.heard).toEqual(['press 1 sinus-node mouse']);
    expect(s.reports[0]).toEqual({version:1,pointerId:1,spot:'sinus-node',pointer:'mouse',pageMs:at});
  });
  it('for a finger and for a pen, each with its own pointer id',()=>{
    const s=setup();
    s.pointer('pointerdown',400,{pointerId:14,pointerType:'touch'});s.pointer('pointerup',400,{pointerId:14,pointerType:'touch'});
    s.pointer('pointerdown',400,{pointerId:15,pointerType:'pen'});
    expect(s.heard).toEqual(['press 14 sinus-node touch','end 14 lifted','press 15 sinus-node pen']);
  });
  it('draws nothing for it and turns nothing: the pictures that follow are the beat\'s own, with the heart where it was',()=>{
    const s=setup(),drawn=state.draws.length;
    s.pointer('pointerdown',400);expect(state.draws.length).toBe(drawn);
    for(let i=0;i<30;i++)s.tick();
    expect(s.heard.filter(h=>h!=='picture')).toEqual(['press 1 sinus-node mouse']);expect(s.turn()).toBe(0);
    expect(state.draws.slice(drawn).every(a=>a===0)).toBe(true);
    // The same half second with no press draws the same number of pictures.
    const withPress=state.draws.length-drawn,quiet=setup(),before=state.draws.length;for(let i=0;i<30;i++)quiet.tick();
    expect(state.draws.length-before).toBe(withPress);
  });
  it('sends nothing for a down the scene refuses: off a spot, another button, a second finger, a heart not yet drawn',()=>{
    const s=setup();
    s.doc.on=null;s.pointer('pointerdown',400);s.pointer('pointerup',400);
    s.doc.on=s.spot;
    s.pointer('pointerdown',400,{button:2});s.pointer('pointerup',400,{button:2});
    s.pointer('pointerdown',400,{pointerId:3,pointerType:'touch',isPrimary:false});s.pointer('pointerup',400,{pointerId:3,pointerType:'touch',isPrimary:false});
    expect(s.heard).toEqual([]);expect(s.reports).toEqual([]);
    // A heart not yet drawn: its element had no size at the mount, so its picture was never sized and its first picture is not
    // made. The scene knows that of itself, not from the page's mark, which is written only after that picture.
    const undrawn=setup('',false);expect(undrawn.host.dataset.heartReady).toBeUndefined();
    undrawn.pointer('pointerdown',400);undrawn.pointer('pointermove',500);undrawn.pointer('pointerup',500);
    expect(undrawn.heard).toEqual([]);expect(undrawn.reports).toEqual([]);
    // And the mark is not what the scene goes by: a drawn heart whose mark another hand has changed still reports its press.
    const marked=setup();marked.host.dataset.heartReady='false';marked.pointer('pointerdown',400);
    expect(marked.heard).toEqual(['press 1 sinus-node mouse']);
  });
});

describe('its letting go is reported once, before what follows from it',()=>{
  it('lifted on the spot: the end is heard inside the lift, before the browser\'s click',()=>{
    const s=setup();s.pointer('pointerdown',400);s.pointer('pointermove',400+PRESS_SLOP_PX-1);const at=s.pointer('pointerup',400+PRESS_SLOP_PX-1);s.click();
    expect(s.heard).toEqual(['press 1 sinus-node mouse','end 1 lifted','click']);
    expect(s.reports[1]).toEqual({version:1,pointerId:1,spot:'sinus-node',pointer:'mouse',pageMs:at,why:'lifted'});
  });
  it('turned past the slop: the end is heard before the first turned picture, with the heart not yet turned',()=>{
    const s=setup();s.pointer('pointerdown',400);s.pointer('pointermove',402);const at=s.pointer('pointermove',400+PRESS_SLOP_PX+20);
    expect(s.heard).toEqual(['press 1 sinus-node mouse','end 1 turned','picture']);
    // When the end is heard the heart is where it was; the picture after it is the first of the turn.
    expect(s.turnAt[1]).toBe(0);expect(s.turnAt[2]).toBeCloseTo(turned(400+PRESS_SLOP_PX,400+PRESS_SLOP_PX+20),9);
    expect(s.reports[1]).toMatchObject({pointerId:1,why:'turned',pageMs:at});
    // The turn goes on and is let go: nothing more is reported for this press.
    s.pointer('pointermove',480);s.pointer('pointerup',480);s.click();
    expect(s.heard.filter(h=>h.startsWith('end')||h.startsWith('press'))).toEqual(['press 1 sinus-node mouse','end 1 turned']);
  });
  it('a finger turns past its own slop, 10 px, not the mouse\'s 6',()=>{
    const s=setup();s.pointer('pointerdown',400,finger);s.pointer('pointermove',400+PRESS_SLOP_PX+1,finger);
    expect(s.heard).toEqual(['press 1 sinus-node touch']);
    s.pointer('pointermove',400+PRESS_SLOP_TOUCH_PX,finger);
    expect(s.heard.slice(0,2)).toEqual(['press 1 sinus-node touch','end 1 turned']);
  });
  it('lifted off the spot, for a finger worked out from the point: the lift is sent to the spot wherever the finger is',()=>{
    const s=setup();s.pointer('pointerdown',400,finger);
    // The finger slid 8 px, under its slop, and is over the canvas now; the event's target is still the spot.
    s.doc.under=s.doc.canvas;s.pointer('pointermove',408,finger);const at=s.pointer('pointerup',408,finger);
    expect(s.heard).toEqual(['press 1 sinus-node touch','end 1 left']);expect(s.reports[1]).toMatchObject({why:'left',pageMs:at,pointer:'touch'});
    expect(s.doc.asked.at(-1)).toEqual([408,300]);
  });
  it('lifted over a part inside the spot is lifted on the spot; over nothing at all, or over another spot, it is left',()=>{
    const a=setup();a.pointer('pointerdown',400,finger);a.doc.under=a.spot.part;a.pointer('pointerup',402,finger);expect(a.heard.at(-1)).toBe('end 1 lifted');
    const b=setup();b.pointer('pointerdown',400,finger);b.doc.under=null;b.pointer('pointerup',402,finger);expect(b.heard.at(-1)).toBe('end 1 left');
    const c=setup();c.pointer('pointerdown',400);c.doc.under=new Spot('left-atrium');c.pointer('pointerup',402);expect(c.heard.at(-1)).toBe('end 1 left');
  });
  it('a gesture the browser takes away ends the press as cancelled',()=>{
    const s=setup();s.pointer('pointerdown',400,finger);s.pointer('pointercancel',400,finger);
    expect(s.heard).toEqual(['press 1 sinus-node touch','end 1 cancelled']);
  });
  // Lead, 10:00 PM MT, 4 December 2026: "'turned' must be true ... an upward slide that the browser takes ends 'cancelled'."
  it('a finger sliding straight up from a spot, which the browser then takes to scroll: cancelled, never turned, and the heart stays',()=>{
    const s=setup(),before=s.turn();s.pointer('pointerdown',400,finger);
    for(const clientY of [290,270,240,200])s.pointer('pointermove',400,{...finger,clientY});
    expect(s.heard).toEqual(['press 1 sinus-node touch']);
    s.pointer('pointercancel',400,{...finger,clientY:200});
    expect(s.heard).toEqual(['press 1 sinus-node touch','end 1 cancelled']);expect(s.turn()).toBe(before);
    // Nothing turns afterwards either, and the next press is a press.
    s.pointer('pointermove',460,{...finger,clientY:200});s.tick();expect(s.turn()).toBe(before);
  });
  it('a mouse sliding straight up from a spot and let go off it: left, never turned',()=>{
    const s=setup(),before=s.turn();s.pointer('pointerdown',400);
    for(const clientY of [280,240,200])s.pointer('pointermove',400,{clientY});
    s.doc.under=null;s.pointer('pointerup',400,{clientY:200});
    expect(s.heard).toEqual(['press 1 sinus-node mouse','end 1 left']);expect(s.turn()).toBe(before);
  });
});

describe('the pairing, in the running scene',()=>{
  it('a second pointer coming down anywhere ends the open press as cancelled, and the first pointer then turns nothing',()=>{
    const s=setup();s.pointer('pointerdown',400,{pointerId:1,...finger});
    s.doc.on=null;const at=s.pointer('pointerdown',600,{pointerId:2,pointerType:'touch',isPrimary:false});
    expect(s.heard).toEqual(['press 1 sinus-node touch','end 1 cancelled']);expect(s.reports[1].pageMs).toBe(at);
    s.doc.on=s.spot;s.pointer('pointermove',520,{pointerId:1,...finger});s.pointer('pointerup',520,{pointerId:1,...finger});
    expect(s.turn()).toBe(0);expect(s.heard).toEqual(['press 1 sinus-node touch','end 1 cancelled']);
  });
  it('another first pointer coming down on a spot: the open press ends as cancelled, then the new one begins',()=>{
    const s=setup();s.pointer('pointerdown',400,{pointerId:1,...finger});
    s.doc.on=new Spot('left-atrium');s.pointer('pointerdown',600,{pointerId:8,pointerType:'mouse'});
    expect(s.heard).toEqual(['press 1 sinus-node touch','end 1 cancelled','press 8 left-atrium mouse']);
  });
  it('the same pointer down again, its lift never heard: never two open for one pointer',()=>{
    const s=setup();s.pointer('pointerdown',400);s.pointer('pointerdown',400);s.pointer('pointerup',400);
    expect(s.heard).toEqual(['press 1 sinus-node mouse','end 1 cancelled','press 1 sinus-node mouse','end 1 lifted']);
  });
  it('a pointer whose capture is lost while its press is open ends it as cancelled; another pointer\'s loss does nothing',()=>{
    const s=setup();s.pointer('pointerdown',400);
    s.send('lostpointercapture',{pointerId:5});expect(s.heard).toEqual(['press 1 sinus-node mouse']);
    const at=s.send('lostpointercapture',{pointerId:1});
    expect(s.heard).toEqual(['press 1 sinus-node mouse','end 1 cancelled']);expect(s.reports[1].pageMs).toBe(at);
    s.pointer('pointermove',520);expect(s.turn()).toBe(0);s.pointer('pointerup',520);expect(s.heard.length).toBe(2);
  });
  it('a turn already begun is not stopped by the capture the spot loses when the canvas takes the pointer',()=>{
    const s=setup();s.pointer('pointerdown',400);s.pointer('pointermove',430);s.send('lostpointercapture',{pointerId:1});
    const before=s.turn();expect(before).toBeCloseTo(turned(400+PRESS_SLOP_PX,430),9);s.pointer('pointermove',470);expect(s.turn()).toBeCloseTo(turned(400+PRESS_SLOP_PX,470),9);
    expect(s.heard.filter(h=>h.startsWith('end'))).toEqual(['end 1 turned']);
  });
  it('a page that is hidden ends the open press as cancelled; one that is only told it is seen does not',()=>{
    const s=setup();s.pointer('pointerdown',400);
    s.send('visibilitychange');expect(s.heard).toEqual(['press 1 sinus-node mouse']);
    s.doc.hidden=true;const at=s.send('visibilitychange');
    expect(s.heard).toEqual(['press 1 sinus-node mouse','end 1 cancelled']);expect(s.reports[1].pageMs).toBe(at);
    s.doc.hidden=false;s.send('visibilitychange');s.pointer('pointermove',520);s.pointer('pointerup',520);
    expect(s.turn()).toBe(0);expect(s.heard.length).toBe(2);
  });
  it('taking the scene down ends an open press as cancelled, and nothing is reported after it',()=>{
    const s=setup();s.pointer('pointerdown',400);s.dispose();
    expect(s.heard).toEqual(['press 1 sinus-node mouse','end 1 cancelled']);
    s.pointer('pointerdown',400);s.pointer('pointerup',400);expect(s.heard.length).toBe(2);
  });
  it('over 600 seeded pointer events every press has exactly one end, none ends without a press, and never two are open',()=>{
    let seed=4122026;const next=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/2**32;};
    const s=setup(),spots=[s.spot,new Spot('left-atrium'),null];
    for(let i=0;i<600;i++){
      const id=1+Math.floor(next()*3),kind=(['mouse','touch','pen'] as const)[id-1],what=next(),x=380+Math.floor(next()*60);
      const more={pointerId:id,pointerType:kind,isPrimary:next()>.15,button:next()>.1?0:2};
      if(what<.3){s.doc.on=spots[Math.floor(next()*3)];s.pointer('pointerdown',x,more);}
      else if(what<.6)s.pointer('pointermove',x,more);
      else if(what<.8){s.doc.under=next()>.3?s.doc.on:null;s.pointer('pointerup',x,more);}
      else if(what<.88)s.pointer('pointercancel',x,more);
      else if(what<.94)s.send('lostpointercapture',{pointerId:id});
      else{s.doc.hidden=true;s.send('visibilitychange');s.doc.hidden=false;}
      if(next()>.7)s.tick();
    }
    s.dispose();
    let open:number|null=null,presses=0,ends=0;const whys=new Set<string>();
    for(const r of s.reports){
      if('why' in r){expect(open).toBe(r.pointerId);open=null;ends++;whys.add(r.why);}
      else{expect(open).toBeNull();open=r.pointerId;presses++;}
    }
    expect(open).toBeNull();expect(presses).toBeGreaterThan(40);expect(ends).toBe(presses);
    expect([...whys].sort()).toEqual(['cancelled','left','lifted','turned']);
  });
});

describe('on a held study frame',()=>{
  it('nothing is reported while no pointer acts, and a real press is reported and changes no picture',()=>{
    const s=setup('?studyFrame=7'),drawn=state.draws.length;
    for(let i=0;i<60;i++)s.tick();expect(s.heard).toEqual([]);expect(s.reports).toEqual([]);
    s.pointer('pointerdown',400);s.pointer('pointerup',400);
    expect(s.heard).toEqual(['press 1 sinus-node mouse','end 1 lifted']);expect(state.draws.length).toBe(drawn);
  });
});
