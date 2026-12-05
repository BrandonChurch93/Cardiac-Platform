import {afterEach,describe,expect,it,vi} from 'vitest';
import {BoxGeometry,Group,Mesh,MeshBasicMaterial,Vector3} from 'three';
import {forget,pump} from './between-callbacks.double';
import type {DrawChange} from './first-detail-step';
import type {ReadoutV2} from './scene-readout';

/** THE READY MARK AND THE CARDS' PICTURE (lead, 2:57 AM MT, 5 December 2026): "On a screen that shows the case cards, the page
 * does not call itself ready before the cards' picture is published (\"ready\" or \"unavailable\")."
 *
 * The visitor's runtime with a renderer that only counts its pictures, the REAL store of the cards' picture
 * (caseAtlasPreview.ts) and a canvas whose toBlob answers when the test says. A card is a watcher of the store, as the rail is
 * (src/app/CaseRail.tsx). The scene is told of no screen: it goes by the store asking it for the picture. */
const state=vi.hoisted(()=>({draws:[] as string[],blobs:[] as ((blob:Blob|null)=>void)[],fails:false,box:{width:800,height:400},
  between:null as null|{pump():number;forget():void}}));
vi.mock('./SceneCore',async()=>{
  const {PerspectiveCamera}=await import('three');
  return {SceneCore:class{
    camera=new PerspectiveCamera(30,2,10,3000);azimuth=0;lastFrame=Number.NaN;lastWithin=0;scene={};fixture:unknown;coverage:unknown;kind='visitor';
    constructor(_canvas:unknown,factory:(t:unknown,scene:unknown,cfg:unknown,options:{heavy:boolean})=>unknown){this.fixture=factory({},{},{},{heavy:false});}
    setTier(){} setBeat(){} dispose(){(this.fixture as {dispose():void}).dispose();}
    size(w:number,h:number,kind='visitor'){this.kind=kind;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
    info(){return {fixture:{id:'CPU'},frame:this.lastFrame,samples:1,visitorTier:'balanced'};}
    draw(frame:number,within=0){
      this.camera.position.set(0,0,400);this.camera.lookAt(0,0,0);this.camera.updateMatrixWorld(true);
      if(this.kind==='case-preview'&&state.fails)throw Error('the small picture cannot be drawn');
      this.lastFrame=frame;this.lastWithin=within;state.draws.push(this.kind);
    }
  }};
});
vi.mock('./tissue-layers',()=>({tissueLayers:()=>({ready:()=>false,cannot:()=>'loading',prepare(){},show:()=>'',dispose(){}})}));
// Every page here is made of fresh modules (`vi.resetModules`), but this stand-in is made once and kept: the queue the runtimes ask
// is the one of the module it was made from, which is kept in `state.between` so that a page's callbacks can run its tasks.
vi.mock('./between-callbacks',async()=>{const made=await import('./between-callbacks.double');state.between=made;return made.double;});

class El extends EventTarget{
  children:El[]=[];style:Record<string,string>={};dataset:Record<string,string>={screen:'a screen with cards',section:''};tabIndex=-1;width=1600;height=800;
  setAttribute(){} prepend(e:El){this.children.unshift(e);} remove(){} setPointerCapture(){}
  getBoundingClientRect(){return {left:100,top:50,...state.box};}
  /** The browser's answer comes later, in its own time: here, when the test gives it. */
  toBlob(answer:(blob:Blob|null)=>void){state.blobs.push(answer);}
}
function heart(){
  const organ=new Group(),tissue=new Mesh(new BoxGeometry(60,100,40,2,2,2),new MeshBasicMaterial());
  tissue.userData.restSpace='heart-local millimetres';tissue.userData.layer='muscle';organ.add(tissue);organ.updateMatrixWorld(true);
  return {organ,pointAtTime:(p:Vector3,_s:number,out:Vector3)=>out.copy(p),describe:()=>({restBpm:72}),dispose(){}};
}
/** A fresh store and a fresh runtime for each page; `cards` true: the rail is on the page before the heart is mounted, as it is
 * on a page opened by its address (src/bootstrap.ts: the app first, the heart after it). */
async function page({search='',cards=true,afterDraw=undefined as undefined|((queue:(change:DrawChange)=>void)=>void)}={}){
  vi.resetModules();
  const raf=new Map<number,FrameRequestCallback>();let seq=0,canvas!:El,now=100000;
  vi.stubGlobal('location',{search});vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('matchMedia',()=>({matches:false}));
  vi.stubGlobal('document',{hidden:false,createElement:()=>canvas=new El(),documentElement:{hasAttribute:()=>false}});
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf.set(++seq,f);return seq;});vi.stubGlobal('cancelAnimationFrame',(id:number)=>raf.delete(id));
  vi.stubGlobal('performance',{now:()=>now});
  vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});vi.stubGlobal('IntersectionObserver',class{observe(){}disconnect(){}});
  const store=await import('./caseAtlasPreview'),{mountVisitor}=await import('./visitor-runtime');
  const host=new El();
  // What a card shows, each time the store tells it; and what the heart's mark read at that moment.
  const card:string[]=[],markThen:(string|undefined)[]=[];
  const watch=()=>store.watchCaseAtlas(()=>{card.push(store.readCaseAtlas().state);markThen.push(host.dataset.heartReady);});
  if(cards)watch();
  let resized=()=>{};vi.stubGlobal('ResizeObserver',class{constructor(f:()=>void){resized=f;}observe(){}disconnect(){}});
  const dispose=mountVisitor(host as unknown as HTMLElement,heart as never,afterDraw);
  const tick=()=>{now+=1000/60;const [id,f]=[...raf][0];raf.delete(id);f(now);pump();state.between?.pump();};
  return {host,store,card,markThen,watch,dispose,tick,resized:()=>resized(),waits:()=>host.dataset.heartWaits,detail:()=>host.dataset.surfaceDetail,ticks:(n:number)=>{for(let i=0;i<n;i++)tick();},ready:()=>host.dataset.heartReady,shows:()=>store.readCaseAtlas().state};
}
/** Every microtask and one timer: what a page has done before its next animation callback or the next look from outside. */
const later=()=>new Promise<void>(done=>setTimeout(done));
const picture=()=>new Blob(['picture'],{type:'image/png'});
afterEach(()=>{vi.unstubAllGlobals();forget();state.between?.forget();state.draws.length=0;state.blobs.length=0;state.fails=false;state.box={width:800,height:400};});

describe('the ready mark on a page that shows the case cards: not before the cards\' picture is published',()=>{
  it('a page opened by its address: no mark while a card shows the word; the mark at the first animation callback after the picture is published',async()=>{
    const p=await page();await later();
    // The first picture is drawn and the cards' picture is asked of the browser, which has not answered.
    expect(state.draws[0]).toBe('visitor');expect(state.draws).toContain('case-preview');expect(state.blobs.length).toBe(1);
    expect(p.shows()).toBe('waiting');expect(p.ready()).toBeUndefined();
    p.ticks(30);await later();expect(p.shows()).toBe('waiting');expect(p.ready()).toBeUndefined();
    state.blobs[0](picture());await later();
    // Published: the card was told, and the mark was not yet there when it was.
    expect(p.shows()).toBe('ready');expect(p.card).toEqual(['ready']);expect(p.markThen).toEqual([undefined]);
    p.tick();expect(p.ready()).toBe('true');
    p.ticks(30);await later();expect(p.ready()).toBe('true');
  });
  it('the picture cannot be made (the browser gives none): the cards say unavailable, and then the mark is written',async()=>{
    const p=await page();await later();expect(p.ready()).toBeUndefined();
    state.blobs[0](null);await later();
    expect(p.shows()).toBe('unavailable');expect(p.card).toEqual(['unavailable']);expect(p.markThen).toEqual([undefined]);
    p.tick();expect(p.ready()).toBe('true');
  });
  it('a held page (?studyFrame=N) with cards: the same',async()=>{
    const p=await page({search:'?studyFrame=19'});await later();p.ticks(10);await later();
    expect(p.shows()).toBe('waiting');expect(p.ready()).toBeUndefined();
    state.blobs[0](picture());await later();expect(p.markThen).toEqual([undefined]);
    p.tick();expect(p.ready()).toBe('true');
  });
  it('a page with no cards: the mark at the first picture, inside the mount, as it was; the cards\' picture is never made',async()=>{
    const p=await page({cards:false});
    expect(p.ready()).toBe('true');
    await later();p.ticks(30);await later();
    expect(p.ready()).toBe('true');expect(state.blobs.length).toBe(0);expect(state.draws).not.toContain('case-preview');expect(p.shows()).toBe('waiting');
  });
  it('a visitor who comes to the cards later, the heart already drawn: the mark is taken off until the picture is published',async()=>{
    const p=await page({cards:false});await later();p.ticks(5);expect(p.ready()).toBe('true');
    p.watch();await later();
    expect(state.blobs.length).toBe(1);expect(p.shows()).toBe('waiting');expect(p.ready()).toBeUndefined();
    p.ticks(5);expect(p.ready()).toBeUndefined();
    state.blobs[0](picture());await later();expect(p.card).toEqual(['ready']);expect(p.markThen).toEqual([undefined]);
    p.tick();expect(p.ready()).toBe('true');
    // The picture is made once for the runtime: nothing later takes the mark off for it again.
    p.watch();await later();p.ticks(5);expect(state.blobs.length).toBe(1);expect(p.ready()).toBe('true');
  });
  it('the making of the picture fails (the small picture cannot be drawn): the cards say unavailable and the mark is written; nothing waits for ever',async()=>{
    state.fails=true;const p=await page();await later();
    expect(state.blobs.length).toBe(0);expect(p.shows()).toBe('unavailable');expect(p.card).toEqual(['unavailable']);expect(p.markThen).toEqual([undefined]);
    p.tick();expect(p.ready()).toBe('true');expect(p.waits()).toBeUndefined();
    // The stage was put back all the same: the picture after the failure is the visitor's.
    expect(state.draws.at(-1)).toBe('visitor');
  });
  it('while the mark is off the element says what it waits for: "cards", and nothing once the mark is written',async()=>{
    const p=await page();await later();expect(p.ready()).toBeUndefined();expect(p.waits()).toBe('cards');
    p.ticks(30);expect(p.waits()).toBe('cards');
    state.blobs[0](picture());await later();expect(p.waits()).toBe('cards');
    p.tick();expect(p.ready()).toBe('true');expect(p.waits()).toBeUndefined();
    p.dispose();expect(p.waits()).toBeUndefined();
  });
  it('before the first picture the element says "picture": a heart whose element has no size yet',async()=>{
    state.box={width:0,height:0};const p=await page({cards:false});
    expect(state.draws.length).toBe(0);expect(p.ready()).toBeUndefined();expect(p.waits()).toBe('picture');
    p.ticks(5);expect(p.waits()).toBe('picture');
    state.box={width:800,height:400};p.resized();
    expect(state.draws[0]).toBe('visitor');expect(p.ready()).toBe('true');expect(p.waits()).toBeUndefined();
  });
  it('the stage is put back after the cards\' picture: the picture after it is the visitor\'s',async()=>{
    await page();await later();
    const at=state.draws.indexOf('case-preview');expect(at).toBeGreaterThan(0);expect(state.draws[at+1]).toBe('visitor');
  });
});

/** `data-surface-detail` (lead, 3:06 AM MT, 5 December 2026: "YES, failing test first; one source for the value"). A page opened
 * by its address is given the whole heart at once and nobody comes after with more: its surface is full at its first picture,
 * and the element must say so. Before, only the site's opening wrote the attribute (first-heart.ts), so such a page never did. */
describe('data-surface-detail on a heart that is made whole (a page opened by its address)',()=>{
  it('says "full" from the first picture, moving and held, and not before it',async()=>{
    const moving=await page({cards:false});expect(moving.ready()).toBe('true');expect(moving.detail()).toBe('full');
    const held=await page({search:'?studyFrame=19',cards:false});expect(held.detail()).toBe('full');
    const before=state.draws.length;state.box={width:0,height:0};const unsized=await page({cards:false});
    expect(state.draws.length).toBe(before);expect(unsized.detail()).toBeUndefined();
    state.box={width:800,height:400};unsized.resized();expect(unsized.detail()).toBe('full');
    unsized.dispose();expect(unsized.detail()).toBeUndefined();
  });
  it('a heart that is made light, with a caller that brings the detail after the first picture, is not called full by the scene',async()=>{
    let told=0;const p=await page({cards:false,afterDraw:()=>{told++;}});
    expect(told).toBe(1);expect(p.ready()).toBe('true');expect(p.detail()).toBeUndefined();
    // The caller's word stands through a later picture of a new size and through the scene's end: the scene does not touch it.
    p.host.dataset.surfaceDetail='light';state.box={width:640,height:400};p.resized();expect(p.detail()).toBe('light');
    p.dispose();expect(p.detail()).toBe('light');
  });
});

/** The readout, version 2 (lead, 3:37 AM MT, 5 December 2026). frame.settled: "True once the full detail has been drawn by the
 * scene's own step. If the detail fails it stays false ... Not null."; and it is false while the cards' picture is owed. */
describe('the readout\'s frame.settled: the cards\' picture and the surface\'s full detail',()=>{
  const read=(p:{host:unknown})=>(p.host as {priorbeatReadout():ReadoutV2}).priorbeatReadout();
  /** Animation callbacks enough for a moving page to have worked out the envelope of its view. */
  const ENVELOPE=120;
  for(const search of ['','?studyFrame=19'])
    it((search?'held':'moving')+': false while the cards\' picture is owed, true at the animation callback after it is published',async()=>{
      const p=await page({search});await later();p.ticks(ENVELOPE);expect(read(p).frame.settled).toBe(false);
      state.blobs.at(-1)!(picture());await later();expect(read(p).frame.settled).toBe(false);
      p.tick();expect(p.ready()).toBe('true');expect(read(p).frame.settled).toBe(true);
      // A page with no cards owes none.
      const bare=await page({search,cards:false});bare.ticks(ENVELOPE);expect(read(bare).frame.settled).toBe(true);
    });
  it('scene.drawn counts the page\'s pictures: not the cards\' picture, nor the draw that puts the stage back after it',async()=>{
    const p=await page({search:'?studyFrame=19'});await later();
    expect(state.draws).toEqual(['visitor','case-preview','visitor']);expect(read(p).scene.drawn).toBe(1);
  });
  for(const search of ['','?studyFrame=19'])
    it((search?'held':'moving')+': a heart made light is not settled until the caller\'s detail has been drawn by the scene\'s own step',async()=>{
      let queue!:(change:DrawChange)=>void;const calls:string[]=[];
      const p=await page({search,cards:false,afterDraw:q=>{queue=q;}});
      p.ticks(ENVELOPE);expect(p.ready()).toBe('true');expect(read(p).frame.settled).toBe(false);
      queue({apply:()=>{calls.push('apply');},presented:()=>{calls.push('presented');},failed:()=>{calls.push('failed');}});
      // Asked of the step, not drawn yet.
      expect(read(p).frame.settled).toBe(false);
      p.tick();expect(calls).toEqual(['apply','presented']);p.ticks(ENVELOPE);expect(read(p).frame.settled).toBe(true);
    });
  it('detail that cannot be put on, or that never comes, leaves it false for good: false, not null',async()=>{
    let queue!:(change:DrawChange)=>void;const calls:string[]=[];
    const failed=await page({cards:false,afterDraw:q=>{queue=q;}});
    queue({apply:()=>{throw Error('no maps');},presented:()=>{calls.push('presented');},failed:()=>{calls.push('failed');}});
    failed.ticks(600);expect(calls).toEqual(['failed']);expect(read(failed).frame.settled).toBe(false);
    const never=await page({cards:false,afterDraw:()=>{}});never.ticks(600);expect(read(never).frame.settled).toBe(false);
  });
});
