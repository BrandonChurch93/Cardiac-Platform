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
 * (src/app/CaseRail.tsx). The scene is told of no screen: it goes by the store, which says whether a card on the page is owed
 * its picture, and by the store asking it for the picture.
 *
 * `imgs`: the rail as the page builds it: ONE watcher for all its cards; when the picture is published each card puts in its img,
 * which makes its claim on the store (`shown`) and later gives its word, loaded or failed (`answered`).
 * `history`: every write and every taking off of `data-heart-ready`, recorded in the call that makes it (the element's own
 * dataset is wrapped), not by an observer, which is told later; each entry names the call the test was in. */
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
async function page({search='',cards=true,imgs=0,afterDraw=undefined as undefined|((queue:(change:DrawChange)=>void)=>void)}={}){
  vi.resetModules();
  const raf=new Map<number,FrameRequestCallback>();let seq=0,canvas!:El,now=100000;
  vi.stubGlobal('location',{search});vi.stubGlobal('devicePixelRatio',1);vi.stubGlobal('matchMedia',()=>({matches:false}));
  vi.stubGlobal('document',{hidden:false,createElement:()=>canvas=new El(),documentElement:{hasAttribute:()=>false}});
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf.set(++seq,f);return seq;});vi.stubGlobal('cancelAnimationFrame',(id:number)=>raf.delete(id));
  vi.stubGlobal('performance',{now:()=>now});
  vi.stubGlobal('ResizeObserver',class{observe(){}disconnect(){}});vi.stubGlobal('IntersectionObserver',class{observe(){}disconnect(){}});
  const store=await import('./caseAtlasPreview'),{mountVisitor}=await import('./visitor-runtime');
  const host=new El();
  const history:string[]=[];let call='the mount';
  host.dataset=new Proxy(host.dataset,{
    set(marks,key,value){if(key==='heartReady')history.push('up in '+call);marks[key as string]=value;return true;},
    deleteProperty(marks,key){if(key==='heartReady'&&key in marks)history.push('off in '+call);return delete marks[key as string];}});
  const during=async(name:string,work:()=>unknown)=>{const before=call;call=name;try{await work();}finally{call=before;}};
  // What a card shows, each time the store tells it; and what the heart's mark read at that moment.
  const card:string[]=[],markThen:(string|undefined)[]=[];
  // The plain card of the older tests: told of the picture, it puts its img in and the img has loaded, all in that call.
  const watch=()=>store.watchCaseAtlas(()=>{
    const shown=store.readCaseAtlas();card.push(shown.state);markThen.push(host.dataset.heartReady);
    if(shown.state==='ready'){const img={};shown.shown!(img);shown.answered!({type:'load',currentTarget:img});}
  });
  // `late`: the page has been told of the picture and has not built its imgs yet; `putIn` builds them when the test says.
  const rail=(count:number,late=false)=>{
    const put:object[]=[],leave:(()=>void)[]=[];
    const putIn=()=>{const shown=store.readCaseAtlas();if(shown.state!=='ready'||put.length)return;
      for(let i=0;i<count;i++){const img={};put.push(img);leave.push(shown.shown!(img) as ()=>void);}};
    const unwatch=store.watchCaseAtlas(late?()=>{}:putIn);if(!late)putIn();
    const word=(i:number,type:'load'|'error')=>store.readCaseAtlas().answered!({type,currentTarget:put[i]});
    return {imgs:put,putIn,load:(i:number)=>word(i,'load'),fail:(i:number)=>word(i,'error'),leave:(i:number)=>leave[i](),gone:()=>{leave.forEach(go=>go());unwatch();}};
  };
  const first=imgs?rail(imgs):undefined;
  if(cards&&!imgs)watch();
  let resized=()=>{};vi.stubGlobal('ResizeObserver',class{constructor(f:()=>void){resized=f;}observe(){}disconnect(){}});
  const dispose=mountVisitor(host as unknown as HTMLElement,heart as never,afterDraw);
  const tick=()=>{now+=1000/60;const [id,f]=[...raf][0];raf.delete(id);f(now);pump();state.between?.pump();};
  // One animation frame of a page with more than one loop of callbacks (the scene's and a beat line's): every callback asked for
  // before the frame runs in it, in the order asked, with the frame's one time; one that was cancelled meanwhile does not.
  const frame=()=>{now+=1000/60;for(const [id,f] of [...raf])if(raf.delete(id))f(now);pump();state.between?.pump();};
  const go=()=>host.dispatchEvent(new CustomEvent('priorbeat:scene',{bubbles:true}));
  call='the microtasks after the mount';
  return {host,store,card,markThen,watch,rail,first,history,during,go,frame,fault:()=>host.dataset.cardsFault,dispose,tick,resized:()=>resized(),waits:()=>host.dataset.heartWaits,detail:()=>host.dataset.surfaceDetail,ticks:(n:number)=>{for(let i=0;i<n;i++)tick();},ready:()=>host.dataset.heartReady,shows:()=>store.readCaseAtlas().state};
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

/** THE MARK GOES UP ONCE (lead, 4:32 AM MT, 5 December 2026: "on a first load the mark goes up once. It may not stand while the
 * page owes a thing it can know it will owe ... A mark withdrawn with no act of the visitor's is a fault. And the mark waits for
 * the imgs' load, not only for their being put in." "The mark speaks for what is asked. It comes down only when what is asked
 * changes (the screen, the state, a switch, the case), by whoever's hand ... While what is asked stands, it goes up once." "The
 * store takes each watching card's word that its img has loaded or failed, and the scene waits for as many words as cards are
 * watching; a card that leaves takes its claim with it." "An img that fails counts as its card's word, and the failure is said
 * where an instrument can read it"). */
describe('the mark goes up once, and not before every watching card\'s word',()=>{
  const CARDS=3,UP='up in the animation callback after the last word';
  /** The picture is published and the cards have put their imgs in; nothing has answered. */
  const published=async(p:Awaited<ReturnType<typeof page>>,blob=0)=>{
    await p.during('the publication of the picture',async()=>{state.blobs[blob](picture());await later();});
    expect(p.shows()).toBe('ready');
  };
  for(const search of ['','?studyFrame=19'])
    it((search?'held':'plain')+': a first load of a page with cards: up exactly once, at the animation callback after the last card\'s word',async()=>{
      const p=await page({search,imgs:CARDS});
      await p.during('the microtasks after the mount',later);
      expect(state.draws[0]).toBe('visitor');expect(p.history).toEqual([]);expect(p.waits()).toBe('cards');
      await p.during('animation callbacks before the picture is published',()=>p.ticks(30));
      await published(p);expect(p.first!.imgs.length).toBe(CARDS);
      await p.during('animation callbacks with the imgs put in and none answered',()=>p.ticks(30));
      await p.during('the first two words',async()=>{p.first!.load(0);p.first!.load(1);await later();p.ticks(30);});
      expect(p.history).toEqual([]);expect(p.waits()).toBe('cards');
      await p.during('the last word',async()=>{p.first!.load(2);await later();});
      expect(p.history).toEqual([]);
      await p.during('the animation callback after the last word',()=>p.tick());
      expect(p.history).toEqual([UP]);expect(p.ready()).toBe('true');expect(p.waits()).toBeUndefined();expect(p.fault()).toBeUndefined();
      await p.during('later',async()=>{p.ticks(60);await later();});
      expect(p.history).toEqual([UP]);
    });
  it('an img that fails is its card\'s word: the mark goes up, and the element says the failure while that card stands',async()=>{
    const p=await page({imgs:2});await later();await published(p);
    p.first!.load(0);p.tick();expect(p.ready()).toBeUndefined();expect(p.fault()).toBeUndefined();
    p.first!.fail(1);await p.during('the animation callback after the last word',()=>p.tick());
    expect(p.history).toEqual([UP]);expect(p.fault()).toBe('image-failed');
    p.ticks(30);expect(p.fault()).toBe('image-failed');
    // The card whose img failed leaves: the failure is no longer said, and the mark is not touched.
    p.first!.leave(1);p.tick();expect(p.fault()).toBeUndefined();expect(p.history).toEqual([UP]);
    p.dispose();expect(p.fault()).toBeUndefined();
  });
  it('a card that leaves takes its claim with it: the mark does not wait for an img that is gone',async()=>{
    const p=await page({imgs:CARDS});await later();await published(p);
    p.first!.load(0);p.first!.load(1);p.ticks(5);expect(p.ready()).toBeUndefined();
    p.first!.leave(2);await p.during('the animation callback after the last word',()=>p.tick());
    expect(p.history).toEqual([UP]);
  });
  it('every card leaves before the picture is published: nothing is owed to a card that is not there',async()=>{
    const p=await page({imgs:CARDS});await later();p.ticks(5);expect(p.ready()).toBeUndefined();
    p.first!.gone();await p.during('the animation callback after the last word',()=>p.tick());
    expect(p.history).toEqual([UP]);
    await published(p);p.ticks(30);expect(p.history).toEqual([UP]);
  });
  it('the picture cannot be made: no img is put in, so no word is owed; up once',async()=>{
    const p=await page({imgs:CARDS});await later();
    state.blobs[0](null);await later();expect(p.shows()).toBe('unavailable');expect(p.first!.imgs.length).toBe(0);
    await p.during('the animation callback after the last word',()=>p.tick());
    expect(p.history).toEqual([UP]);expect(p.fault()).toBeUndefined();
  });
  it('d. the picture is handed out and the cards have not built their imgs yet: the mark does not go up in that gap',async()=>{
    const p=await page({cards:false});const late=p.rail(CARDS,true);
    // The heart is mounted after the rail, as on a page opened by its address; here the rail was made after the mount's first
    // picture, so this is the limit's order. The gap is the same: told of the picture, no img yet.
    await later();await published(p);
    await p.during('animation callbacks after the handing out, with no img built',()=>p.ticks(30));
    expect(p.ready()).toBeUndefined();expect(p.waits()).toBe('cards');
    late.putIn();p.ticks(5);expect(p.ready()).toBeUndefined();
    late.load(0);late.load(1);late.load(2);await p.during('the animation callback after the last word',()=>p.tick());
    expect(p.history.at(-1)).toBe(UP);expect(p.history.filter(entry=>entry===UP).length).toBe(1);
  });
  it('d. a watcher that is told of the picture and never builds an img: the mark waits and says "cards"; it goes up when that watcher leaves',async()=>{
    const p=await page({cards:false});const never=p.rail(CARDS,true);await later();await published(p);
    p.ticks(120);expect(p.ready()).toBeUndefined();expect(p.waits()).toBe('cards');
    never.gone();await p.during('the animation callback after the last word',()=>p.tick());
    expect(p.history.at(-1)).toBe(UP);
  });
  it('what is asked changes: a visitor comes back to the cards, the picture already made: off in the call that puts the imgs in, before the ask is heard; up after every word',async()=>{
    const p=await page({imgs:1});await later();await published(p);p.first!.load(0);
    await p.during('the animation callback after the last word',()=>p.tick());
    p.first!.gone();await p.during('the ask of a screen with no cards',()=>p.go());p.ticks(5);
    expect(p.history).toEqual([UP]);
    // The page builds the rail and its imgs, then says the screen (src/app/entry.tsx: the root's layout effect, after the imgs' refs).
    // Both are in one commit of the page, with no picture between them: the mark is off from the first claim.
    let back!:ReturnType<typeof p.rail>;
    await p.during('the page putting the imgs in',()=>{back=p.rail(2);});expect(back.imgs.length).toBe(2);
    expect(p.history).toEqual([UP,'off in the page putting the imgs in']);expect(p.waits()).toBe('cards');
    await p.during('the ask of the screen with cards',()=>p.go());
    expect(p.history).toEqual([UP,'off in the page putting the imgs in']);expect(p.waits()).toBe('cards');
    back.load(0);p.ticks(5);expect(p.ready()).toBeUndefined();
    back.load(1);await p.during('the animation callback after the last word',()=>p.tick());
    expect(p.history).toEqual([UP,'off in the page putting the imgs in',UP]);
  });
  /** A CARD THAT COMES AFTER THE MARK, WITH NOTHING ASKED ANEW (lead, 4:32 AM MT: "What 1b does not mend, a card that begins to
   * watch after the mark with nothing asked anew, is named in the README as a limit and held by a test that states what
   * happens."; and 5:53 AM MT, the mend of the half where the picture is already made: "the mark then comes down with no press
   * and goes up when the imgs are complete: ruled so, that is the truth of the mark."). */
  describe('a card that comes after the mark, with nothing asked anew',()=>{
    it('KNOWN LIMIT, the picture not yet made: the mark is withdrawn in the store\'s call for the picture, and comes back after every word',async()=>{
      const p=await page({cards:false});expect(p.history).toEqual(['up in the mount']);
      await later();p.ticks(5);
      let late!:ReturnType<typeof p.rail>;
      await p.during('the late card\'s coming',async()=>{late=p.rail(2);await later();});
      expect(p.history).toEqual(['up in the mount','off in the late card\'s coming']);
      await published(p);late.load(0);late.load(1);
      await p.during('the animation callback after the last word',()=>p.tick());
      expect(p.history).toEqual(['up in the mount','off in the late card\'s coming',UP]);
    });
    for(const search of ['','?studyFrame=19'])
      it((search?'held':'plain')+': the picture already made: the mark comes down in the call that puts the late img in, and goes up at the animation callback after every word',async()=>{
        const p=await page({search,imgs:1});await later();await published(p);p.first!.load(0);
        await p.during('the animation callback after the last word',()=>p.tick());
        p.first!.gone();p.ticks(5);expect(p.history).toEqual([UP]);
        const OFF='off in the late imgs\' being put in';let late!:ReturnType<typeof p.rail>;
        await p.during('the late imgs\' being put in',()=>{late=p.rail(2);});
        // No ask is said and the store asks the scene for nothing: the claim itself tells the scene.
        expect(late.imgs.length).toBe(2);expect(p.history).toEqual([UP,OFF]);expect(p.ready()).toBeUndefined();expect(p.waits()).toBe('cards');
        await p.during('animation callbacks with neither img answered',async()=>{await later();p.ticks(30);});
        late.load(0);await p.during('animation callbacks after the first word',()=>p.ticks(5));
        expect(p.history).toEqual([UP,OFF]);expect(p.waits()).toBe('cards');
        await p.during('the last word',async()=>{late.fail(1);await later();});expect(p.history).toEqual([UP,OFF]);
        await p.during('the animation callback after the last word',()=>p.tick());
        expect(p.history).toEqual([UP,OFF,UP]);expect(p.ready()).toBe('true');expect(p.waits()).toBeUndefined();expect(p.fault()).toBe('image-failed');
        await p.during('later',async()=>{p.ticks(60);await later();});expect(p.history).toEqual([UP,OFF,UP]);
      });
    it('the picture already made, and the late imgs complete when they are put in: nothing is owed, and the mark is not touched',async()=>{
      const p=await page({imgs:1});await later();await published(p);p.first!.load(0);
      await p.during('the animation callback after the last word',()=>p.tick());
      p.first!.gone();
      await p.during('the late imgs\' being put in',async()=>{
        const shown=p.store.readCaseAtlas(),unwatch=p.store.watchCaseAtlas(()=>{});
        shown.shown!({complete:true,naturalWidth:192});shown.shown!({complete:true,naturalWidth:192});
        await later();p.ticks(30);unwatch();
      });
      expect(p.history).toEqual([UP]);expect(p.ready()).toBe('true');
    });
    it('the readout\'s frame.settled is false from the late img\'s claim until the animation callback after its word',async()=>{
      const read=()=>(p.host as unknown as {priorbeatReadout():ReadoutV2}).priorbeatReadout();
      const p=await page({imgs:1});await later();p.ticks(120);await published(p);p.first!.load(0);p.ticks(120);
      expect(read().frame.settled).toBe(true);
      p.first!.gone();const late=p.rail(1);expect(read().frame.settled).toBe(false);
      p.ticks(5);expect(read().frame.settled).toBe(false);
      late.load(0);expect(read().frame.settled).toBe(false);p.tick();expect(read().frame.settled).toBe(true);
    });
    /** THE RESIDUE (lead, 6:20 AM MT, 5 December 2026: "the residue stands in a test of its own: a line that mounts while the mark
     * is down by the mend is told its place once (not twice), and the place sent equals the place held."). The page's beat line
     * (src/app/beat.ts, the real one) says its place when it mounts; where the mark is not up then, it says it once more at the
     * first picture after. The scene's clock starts at the animation callback after a place is said, so the beat stands at that
     * place for one callback more than it does for a line that mounts with the mark up. */
    const lineMounts=async(markDown:boolean)=>{
      const p=await page({imgs:1});await later();await published(p);p.first!.load(0);p.tick();expect(p.ready()).toBe('true');
      p.first!.gone();const late=markDown?p.rail(1):null;expect(p.ready()).toBe(markDown?undefined:'true');
      (document as unknown as {getElementById(id:string):unknown}).getElementById=()=>p.host;
      const {createBeat}=await import('../app/beat'),{BEAT_LENGTH_MS}=await import('./beat-length');
      const START_MS=215,beat=createBeat({duration:BEAT_LENGTH_MS,start:START_MS,speed:1,speeds:[1]},false);
      // Every message to the scene's controls with the place the line held when it sent it; every picture's wave time by its frame.
      const told:{sent:unknown,held:number}[]=[],pictures:{frame:number,timeMs:number}[]=[];let frames=0;
      p.host.addEventListener('priorbeat:controls',event=>told.push({sent:(event as CustomEvent<{positionMs?:unknown}>).detail.positionMs,held:Math.round(beat.read().position)}));
      p.host.addEventListener('priorbeat:drawn',event=>pictures.push({frame:frames,timeMs:(event as CustomEvent<{frame:{timeMs:number}}>).detail.frame.timeMs}));
      beat.start();
      const run=(n:number)=>{for(let i=0;i<n;i++){frames++;p.frame();}};
      run(12);late?.load(0);run(60);beat.stop();
      // The wave's time in the last picture of each animation frame.
      const byFrame=Array.from({length:frames},(_,i)=>pictures.filter(picture=>picture.frame===i+1).at(-1)?.timeMs);
      return {p,told,byFrame,START_MS};
    };
    it('THE RESIDUE: a beat line that mounts while the mark is down by a late claim says its place once more, once; the place sent is the place held, and the beat stands there one callback more',async()=>{
      const {p,told,byFrame,START_MS}=await lineMounts(true);
      // The mount's own word, and one more at the first picture after it: not a third, through the mark's going up and after.
      expect(told.length).toBe(2);expect(p.ready()).toBe('true');
      for(const word of told){expect(word.sent).toBe(START_MS);expect(word.sent).toBe(word.held);}
      // The beat's place: the same on the callback of the second word and on the one after it; moving from the next, and never back.
      expect(byFrame[0]).toBe(byFrame[1]);expect(byFrame[2]).toBeGreaterThan(byFrame[1]!);
      for(let i=3;i<byFrame.length;i++)expect(byFrame[i]).toBeGreaterThan(byFrame[i-1]!);
    });
    it('a beat line that mounts with the mark up says its place once: the beat stands at it for the one callback that starts the clock',async()=>{
      const {told,byFrame,START_MS}=await lineMounts(false);
      expect(told.length).toBe(1);expect(told[0].sent).toBe(START_MS);expect(told[0].sent).toBe(told[0].held);
      expect(byFrame[1]).toBeGreaterThan(byFrame[0]!);
      for(let i=2;i<byFrame.length;i++)expect(byFrame[i]).toBeGreaterThan(byFrame[i-1]!);
    });
    it('a scene that has ended is told of no claim: its mark is not written again',async()=>{
      const p=await page({imgs:1});await later();await published(p);p.first!.load(0);p.tick();expect(p.ready()).toBe('true');
      p.first!.gone();p.dispose();const after=[...p.history];
      p.rail(2);expect(p.history).toEqual(after);expect(p.waits()).toBeUndefined();
    });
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
  it('false while a card\'s img has not answered, true at the animation callback after its word',async()=>{
    const p=await page({imgs:1});await later();p.ticks(ENVELOPE);
    state.blobs.at(-1)!(picture());await later();p.ticks(ENVELOPE);expect(read(p).frame.settled).toBe(false);
    p.first!.load(0);expect(read(p).frame.settled).toBe(false);
    p.tick();expect(read(p).frame.settled).toBe(true);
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
