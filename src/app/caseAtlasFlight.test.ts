import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import * as flight from './caseAtlasFlight';
import {config} from './routes';

// The flight from a Cases card to the heart's place (config motion, interaction 22). In the wide room the live heart itself
// flies; the phone room keeps the flown picture (lead, 5:59 AM and 6:10 AM MT, 6 December 2026).
type Row={n:number,ms:Record<string,number>,tokens:Record<string,string>};
const row=(config.motion.interactions as unknown as Row[]).find(r=>r.n===22)!;
const tokens=config.motion.tokens as unknown as Record<string,{values?:number[]}>;
const source=readFileSync(new URL('./caseAtlasFlight.ts',import.meta.url),'utf8');
const MARK='data-case-atlas-transit';

type Box={x:number,y:number,width:number,height:number};
type Frame=Record<string,string|number>;
type Held={frames:Frame[],options:{duration:number,easing?:string},cancelled:boolean,onfinish:null|(()=>void),cancel():void};
const rect=(b:Box)=>({...b,left:b.x,top:b.y,right:b.x+b.width,bottom:b.y+b.height});
const part=(box:Box,z='auto')=>{
  const held:Held[]=[],marks=new Set<string>();
  return{held,marks,z,getBoundingClientRect:()=>rect(box),
    animate(frames:Frame[],options:Held['options']){const a:Held={frames,options,cancelled:false,onfinish:null,cancel(){a.cancelled=true;}};held.push(a);return a;},
    setAttribute:(n:string)=>void marks.add(n),removeAttribute:(n:string)=>void marks.delete(n),hasAttribute:(n:string)=>marks.has(n)};
};
// The heart's place on a wide findings screen, and the fifth card's picture, both as measured at 1920x1080 on night-9.
const REST={x:490,y:-93,width:940,height:1058},CARD={x:724,y:473,width:128,height:128},HREF='https://x.test/app/case/c-0419/findings/flow/map/';
const page={reduced:false,listeners:new Map<string,Set<unknown>>(),media:new Set<unknown>(),watchers:[] as {run():void,target:unknown,off:boolean}[],made:[] as {tag:string,dataset:Record<string,string>,style:Record<string,string>,held:Held[],gone:boolean}[],appended:[] as unknown[]};
function room(o:{phone?:boolean,rest?:Box,canvas?:boolean}={}){
  const canvas=part(o.rest??REST),figure=part({x:490,y:58,width:940,height:860}),host=part(o.rest??REST);
  const wings={children:[part(REST,'1'),figure,part(REST,'0'),part(REST,'1'),part(REST,'2')]};
  Object.assign(figure,{parentElement:wings});
  Object.assign(host,{querySelector:(s:string)=>s==='canvas'&&o.canvas!==false?canvas:null,
    closest:(s:string)=>s==='figure'?figure:s==='[data-phone-room]'&&o.phone?{}:null});
  return{host:host as unknown as HTMLElement,canvas,figure,heart:host};
}
const from=(box:Box=CARD,href=HREF)=>({url:'blob:card',box:rect(box) as unknown as DOMRect,href});
const fits=()=>page.watchers.forEach(w=>w.off||w.run());
const fire=(type:string)=>[...page.listeners.get(type)??[]].forEach(f=>(f as ()=>void)());
const numbers=(t:string)=>{const m=/^translate\((-?[\d.e-]+)px, ?(-?[\d.e-]+)px\) scale\(([\d.e-]+)\)$/.exec(t)!;return{x:+m[1],y:+m[2],scale:+m[3]};};
const everyFrame=(r:ReturnType<typeof room>)=>[r.canvas,r.heart,r.figure].flatMap(p=>p.held).flatMap(a=>a.frames);

beforeEach(()=>{
  page.reduced=false;page.listeners.clear();page.media.clear();page.watchers=[];page.made=[];page.appended=[];
  const on=(t:string,f:unknown)=>void(page.listeners.get(t)??page.listeners.set(t,new Set()).get(t)!).add(f),off=(t:string,f:unknown)=>void page.listeners.get(t)?.delete(f);
  vi.stubGlobal('window',{addEventListener:on,removeEventListener:off});
  vi.stubGlobal('location',{href:HREF});vi.stubGlobal('innerWidth',1920);vi.stubGlobal('innerHeight',1080);
  vi.stubGlobal('matchMedia',()=>({get matches(){return page.reduced;},addEventListener:(_:string,f:unknown)=>void page.media.add(f),removeEventListener:(_:string,f:unknown)=>void page.media.delete(f)}));
  vi.stubGlobal('getComputedStyle',(e:{z?:string})=>({zIndex:e.z??'auto'}));
  vi.stubGlobal('ResizeObserver',class{w={run:()=>{},target:null as unknown,off:false};constructor(run:()=>void){this.w.run=run;page.watchers.push(this.w);}observe(t:unknown){this.w.target=t;}disconnect(){this.w.off=true;}});
  vi.stubGlobal('document',{body:{append:(e:unknown)=>void page.appended.push(e)},createElement:(tag:string)=>{
    const e={tag,dataset:{} as Record<string,string>,style:{} as Record<string,string>,held:[] as Held[],gone:false,setAttribute(){},remove(){e.gone=true;},
      animate(frames:Frame[],options:Held['options']){const a:Held={frames,options,cancelled:false,onfinish:null,cancel(){a.cancelled=true;}};e.held.push(a);return a;}};
    page.made.push(e);return e;}});
});
afterEach(()=>vi.unstubAllGlobals());

describe('the way of the live heart from a card to its place',()=>{
  it('takes its times and its curve from config motion, interaction 22, and types none',()=>{
    const way=flight.heartFlight(CARD,REST)!;
    expect(way.duration).toBe(row.ms.lift+row.ms.flight);
    expect(way.frames.map(f=>f.offset)).toEqual([0,row.ms.lift/(row.ms.lift+row.ms.flight),1]);
    expect(way.frames[1].easing).toBe('cubic-bezier('+tokens[row.tokens.flight].values!.join(',')+')');
    expect(source).not.toMatch(/duration:\s*\d|delay:\s*\d|cubic-bezier\(\s*[\d.]/);
    expect(source).not.toMatch(/setTimeout|setInterval/);
  });
  it('starts on the card: the square the heart is drawn in lies on the card picture, middle on middle',()=>{
    const way=flight.heartFlight(CARD,REST)!,at=numbers(String(way.frames[0].transform)),side=Math.min(REST.height,REST.width/.79);
    expect(side*at.scale).toBeCloseTo(CARD.width,9);
    expect(REST.x+REST.width/2+at.x).toBeCloseTo(CARD.x+CARD.width/2,9);
    expect(REST.y+REST.height/2+at.y).toBeCloseTo(CARD.y+CARD.height/2,9);
  });
  it('stays on the card for the lift and ends exactly where the heart stands',()=>{
    const way=flight.heartFlight(CARD,REST)!;
    expect(way.frames[1].transform).toBe(way.frames[0].transform);
    expect(numbers(String(way.frames[2].transform))).toEqual({x:0,y:0,scale:1});
  });
  it('assumes no size of the card picture: the box read at the press is the size it starts at',()=>{
    for(const width of [76,105.6,128,132,141.7]){
      const way=flight.heartFlight({...CARD,width,height:width},REST)!;
      expect(numbers(String(way.frames[0].transform)).scale).toBeCloseTo(width/1058,9);
    }
    // A place wider than 0.79 of its height: the heart is drawn to the height. Narrower: to the width.
    expect(flight.heartFlight(CARD,{x:432,y:270,width:987,height:605})!.scale).toBeCloseTo(128/605,9);
    expect(flight.heartFlight(CARD,{x:0,y:0,width:395,height:1000})!.scale).toBeCloseTo(128/500,9);
  });
  it('never shows the heart larger than it stands at rest, so never from a backing smaller than its size',()=>{
    for(const rest of [REST,{x:432,y:270,width:987,height:605},{x:438,y:158,width:404,height:404}])for(const width of [60,76,128,142]){
      const way=flight.heartFlight({...CARD,width,height:width},rest)!;
      for(const f of way.frames){const s=numbers(String(f.transform)).scale;expect(s).toBeGreaterThan(0);expect(s).toBeLessThanOrEqual(1);}
      expect(numbers(String(way.frames[2].transform)).scale).toBe(Math.max(...way.frames.map(f=>numbers(String(f.transform)).scale)));
    }
  });
  it('gives no flight where the card picture is not smaller than the heart, or has no size',()=>{
    expect(flight.heartFlight({...CARD,width:1058,height:1058},REST)).toBeNull();
    expect(flight.heartFlight({...CARD,width:1400,height:1400},REST)).toBeNull();
    expect(flight.heartFlight({...CARD,width:0,height:0},REST)).toBeNull();
  });
});

describe('the wide room: one heart from the press to rest',()=>{
  it('flies the live heart: no picture is made, and nothing ever lowers or hides the heart',()=>{
    const r=room();flight.flyCaseAtlas(from(),r.host);fits();
    expect(page.made).toEqual([]);expect(page.appended).toEqual([]);
    expect(r.canvas.held).toHaveLength(1);
    expect(r.canvas.held[0].frames).toEqual(flight.heartFlight(CARD,REST)!.frames);
    expect(r.canvas.held[0].options).toEqual({duration:row.ms.lift+row.ms.flight});
    for(const f of everyFrame(r))for(const key of ['opacity','visibility','display','filter','clipPath'])expect(f,key).not.toHaveProperty(key);
  });
  it('moves the canvas and not the heart element, whose box the scene sizes its backing from',()=>{
    const r=room();flight.flyCaseAtlas(from(),r.host);fits();
    for(const f of [...r.heart.held,...r.figure.held].flatMap(a=>a.frames))for(const key of ['transform','translate','scale','zoom','width','height'])expect(f,key).not.toHaveProperty(key);
  });
  it('begins only after the scene has fitted the heart to its new place',()=>{
    const r=room();flight.flyCaseAtlas(from(),r.host);
    expect(page.watchers).toHaveLength(1);expect(page.watchers[0].target).toBe(r.host);
    expect(everyFrame(r)).toEqual([]);
    fits();
    expect(r.canvas.held).toHaveLength(1);
  });
  it('begins at once where the browser has no size watcher',()=>{
    vi.stubGlobal('ResizeObserver',undefined);
    const r=room();flight.flyCaseAtlas(from(),r.host);
    expect(r.canvas.held).toHaveLength(1);
  });
  it('lifts the clip of the heart element and of its figure for the flight, and stands the figure above every panel',()=>{
    const r=room();flight.flyCaseAtlas(from(),r.host);fits();
    expect(r.heart.held).toHaveLength(1);expect(r.figure.held).toHaveLength(1);
    for(const f of r.heart.held[0].frames)expect(f.overflow).toBe('visible');
    for(const f of r.figure.held[0].frames){expect(f.overflow).toBe('visible');expect(f.zIndex).toBe(3);}
    for(const a of [...r.heart.held,...r.figure.held])expect(a.options).toEqual({duration:row.ms.lift+row.ms.flight});
  });
  it('lets a press through to what lies under the flying heart',()=>{
    const r=room();flight.flyCaseAtlas(from(),r.host);fits();
    for(const f of r.canvas.held[0].frames)expect(f.pointerEvents).toBe('none');
  });
});

describe('the mark on the heart element',()=>{
  const flying=()=>{const r=room(),stop=flight.flyCaseAtlas(from(),r.host);return{r,stop};};
  it('is on from the moment a flight is decided, in the turn the element is placed',()=>{
    const {r}=flying();
    expect(r.heart.hasAttribute(MARK)).toBe(true);
    fits();expect(r.heart.hasAttribute(MARK)).toBe(true);
  });
  it('comes off when the flight ends',()=>{
    const {r}=flying();fits();r.canvas.held[0].onfinish!();
    expect(r.heart.hasAttribute(MARK)).toBe(false);
  });
  it('comes off at clean-up, before the flight has begun or after',()=>{
    const a=flying();a.stop!();expect(a.r.heart.hasAttribute(MARK)).toBe(false);
    const b=flying();fits();b.stop!();expect(b.r.heart.hasAttribute(MARK)).toBe(false);
  });
  for(const [what,type] of [['a second press','pointerdown'],['browser Back','popstate'],['a key','keydown'],['the wheel','wheel'],['a change of the window','resize']])
    it('comes off at '+what,()=>{
      const {r}=flying();fits();fire(type);
      expect(r.heart.hasAttribute(MARK)).toBe(false);
      expect(r.canvas.held[0].cancelled).toBe(true);
    });
  it('comes off when the visitor asks for reduced motion in mid flight',()=>{
    const {r}=flying();fits();[...page.media].forEach(f=>(f as ()=>void)());
    expect(r.heart.hasAttribute(MARK)).toBe(false);
  });
  it('is never set where no flight runs',()=>{
    const never=(r:ReturnType<typeof room>,source=from())=>{
      expect(flight.flyCaseAtlas(source,r.host)).toBeUndefined();fits();
      expect(r.heart.hasAttribute(MARK)).toBe(false);expect(everyFrame(r)).toEqual([]);expect([...page.listeners.values()].every(s=>s.size===0)).toBe(true);
    };
    page.reduced=true;never(room());page.reduced=false;
    never(room(),from(CARD,'https://x.test/app/cases/'));
    never(room({canvas:false}));
    never(room({rest:{...REST,y:1200}}));
    never(room({rest:{...REST,width:0}}));
    never(room(),from({...CARD,width:1058,height:1058}));
  });
  it('is never set in the phone room, which keeps the flown picture as it was',()=>{
    const r=room({phone:true,rest:{x:0,y:133,width:390,height:383}}),card={x:31,y:635,width:72,height:72};
    const stop=flight.flyCaseAtlas(from(card),r.host);fits();
    expect(r.heart.hasAttribute(MARK)).toBe(false);expect(page.watchers).toEqual([]);
    expect(page.made).toHaveLength(1);expect(page.appended).toEqual(page.made);
    expect(page.made[0].tag).toBe('img');expect(page.made[0].dataset.caseAtlasTransit).toBe('');
    const total=row.ms.lift+row.ms.flight+row.ms.settle;
    expect(page.made[0].held[0].options.duration).toBe(total);
    expect(page.made[0].held[0].frames[1]).toEqual({transform:'translate(-27.5px,-502px) scale('+383/72+')',opacity:1,offset:(row.ms.lift+row.ms.flight)/total});
    expect(r.canvas.held[0].frames.map(f=>f.opacity)).toEqual([0,0,1]);
    stop!();expect(page.made[0].gone).toBe(true);
  });
});

describe('nothing is left behind',()=>{
  it('ends every held animation, every listener and the size watcher, once, however often it is ended',()=>{
    const r=room(),stop=flight.flyCaseAtlas(from(),r.host)!;fits();
    expect([...page.listeners.values()].reduce((n,s)=>n+s.size,0)).toBe(5);expect(page.media.size).toBe(1);
    r.canvas.held[0].onfinish!();stop();stop();
    for(const a of [...r.canvas.held,...r.heart.held,...r.figure.held])expect(a.cancelled).toBe(true);
    expect([...page.listeners.values()].every(s=>s.size===0)).toBe(true);expect(page.media.size).toBe(0);
    expect(page.watchers[0].off).toBe(true);expect(r.heart.marks.size).toBe(0);
  });
  it('ends the flight, and does not begin a second, where the heart\'s box changes under it',()=>{
    const r=room();flight.flyCaseAtlas(from(),r.host);fits();page.watchers[0].run();
    expect(r.canvas.held).toHaveLength(1);expect(r.canvas.held[0].cancelled).toBe(true);
    expect(r.heart.hasAttribute(MARK)).toBe(false);
  });
  it('does not begin a flight that was ended before the scene had fitted the heart',()=>{
    const r=room(),stop=flight.flyCaseAtlas(from(),r.host)!;stop();page.watchers[0].run();
    expect(everyFrame(r)).toEqual([]);expect(r.heart.hasAttribute(MARK)).toBe(false);
  });
});

const RAIL={x:104,y:439.5,width:1215.3,height:377};
const link=(o:{reduced?:boolean,img?:Box,phone?:boolean,rail?:Box}={})=>{
  page.reduced=!!o.reduced;
  const img={complete:true,naturalWidth:192,currentSrc:'blob:card',getBoundingClientRect:()=>rect(o.img??CARD)},rail={getBoundingClientRect:()=>rect(o.rail??RAIL)};
  return{href:HREF,querySelector:()=>img,closest:(s:string)=>s==='[role="region"]'?rail:s==='[data-phone-room]'&&o.phone?{}:null} as unknown as HTMLAnchorElement;
};
describe('which card starts a flight',()=>{
  it('the first card under the pointer, whose picture has grown a px over the strip\'s top (measured: top 438.9 on a strip from 439.5)',()=>{
    const hovered={x:112,y:438.9,width:134.2,height:137.2};
    expect(flight.caseAtlasSource(link({img:hovered}))).toMatchObject({url:'blob:card',href:HREF,box:rect(hovered)});
  });
  it('a card partly off the strip while the middle of its picture is in view, and not once the middle is hidden',()=>{
    const rail={x:70,y:314,width:761,height:254};
    expect(flight.caseAtlasSource(link({rail,img:{x:787,y:367,width:76,height:76}}))).not.toBeNull();
    expect(flight.caseAtlasSource(link({rail,img:{x:800,y:367,width:76,height:76}}))).toBeNull();
    expect(flight.caseAtlasSource(link({rail,img:{x:20,y:367,width:76,height:76}}))).toBeNull();
    expect(flight.caseAtlasSource(link({rail,img:{x:34,y:367,width:76,height:76}}))).not.toBeNull();
  });
  it('a card whose strip runs past the window: the window\'s edge is the strip\'s edge',()=>{
    const rail={x:70,y:314,width:3000,height:2000};
    expect(flight.caseAtlasSource(link({rail,img:{x:1900,y:367,width:76,height:76}}))).toBeNull();
    expect(flight.caseAtlasSource(link({rail,img:{x:1800,y:1060,width:76,height:76}}))).toBeNull();
    expect(flight.caseAtlasSource(link({rail,img:{x:1800,y:900,width:76,height:76}}))).not.toBeNull();
  });
  it('the phone room as it was: only a picture wholly inside the strip',()=>{
    const rail={x:16,y:618,width:358,height:139};
    expect(flight.caseAtlasSource(link({phone:true,rail,img:{x:31,y:635,width:72,height:72}}))).not.toBeNull();
    expect(flight.caseAtlasSource(link({phone:true,rail,img:{x:310,y:635,width:72,height:72}}))).toBeNull();
    expect(flight.caseAtlasSource(link({phone:true,rail,img:{x:31,y:617.5,width:72,height:72}}))).toBeNull();
  });
  it('no card whose picture has not come, and no card outside a strip',()=>{
    const bare=link();(bare as unknown as {querySelector():unknown}).querySelector=()=>({complete:false,naturalWidth:0});
    expect(flight.caseAtlasSource(bare)).toBeNull();
    const loose=link();(loose as unknown as {closest():unknown}).closest=()=>null;
    expect(flight.caseAtlasSource(loose)).toBeNull();
  });
});

describe('reduced motion: no flight, a plain change',()=>{
  it('takes no card as the start of a flight',()=>{
    expect(flight.caseAtlasSource(link())).toMatchObject({url:'blob:card',href:HREF});
    expect(flight.caseAtlasSource(link({reduced:true}))).toBeNull();
  });
  it('moves nothing where the visitor asked for it between the press and the new screen',()=>{
    const r=room();page.reduced=true;
    expect(flight.flyCaseAtlas(from(),r.host)).toBeUndefined();fits();
    expect(everyFrame(r)).toEqual([]);expect(page.made).toEqual([]);expect(page.watchers).toEqual([]);
  });
});

// The lead's order (6 December 2026, 7:34 AM MT). The live flight needs the clip of the heart's element and of its figure
// lifted, and lifts it by held animations of overflow: measured in Chromium only. An engine that does not apply such an
// animation would cut the flying heart at an edge. So once the held animations are made, what the browser holds for the
// overflow of the two is read; where either is not visible the live flight ends, and that visitor gets the picture flight
// the phone room has.
describe('an engine that does not lift the clip: the picture flight in the live one\'s place',()=>{
  // What a browser holds for an element's overflow: the sheet's value (the heart's element and its figure are clipped at
  // rest), or visible while a held animation of overflow stands on the element, in an engine that applies one there.
  type Clipped={held?:Held[],z?:string};
  const reads:{of:unknown,made:number}[]=[];
  let live:ReturnType<typeof room>|null=null;
  const engine=(lifts:(e:Clipped)=>boolean,axes:('X'|'Y')[]=['X','Y'])=>vi.stubGlobal('getComputedStyle',(e:Clipped)=>{
    const open=lifts(e)&&!!e.held?.some(a=>!a.cancelled&&a.frames.length>0&&a.frames.every(f=>f.overflow==='visible'));
    const value=(axis:'X'|'Y')=>{reads.push({of:e,made:live?[live.canvas,live.heart,live.figure].filter(p=>p.held.length>0).length:-1});return open||!axes.includes(axis)?'visible':'hidden';};
    return{zIndex:e.z??'auto',get overflowX(){return value('X');},get overflowY(){return value('Y');}};
  });
  beforeEach(()=>{reads.length=0;live=null;});
  const fly=(o:Parameters<typeof room>[0]={})=>{const r=room(o);live=r;const stop=flight.flyCaseAtlas(from(),r.host);fits();return{r,stop};};
  // The picture flight as the phone room has it, from the same card to the same place.
  const pictureFlies=(r:ReturnType<typeof room>)=>{
    expect(page.made).toHaveLength(1);expect(page.appended).toEqual(page.made);
    const image=page.made[0],total=row.ms.lift+row.ms.flight+row.ms.settle,side=Math.min(REST.height,REST.width/.79);
    expect(image.tag).toBe('img');expect(image.dataset.caseAtlasTransit).toBe('');
    expect(image.style).toMatchObject({position:'fixed',left:CARD.x+'px',top:CARD.y+'px',width:CARD.width+'px',height:CARD.height+'px'});
    expect(image.held).toHaveLength(1);expect(image.held[0].options.duration).toBe(total);
    expect(image.held[0].frames[1]).toEqual({transform:'translate('+(REST.x+(REST.width-side)/2-CARD.x)+'px,'+(REST.y+(REST.height-side)/2-CARD.y)+'px) scale('+side/CARD.width+')',opacity:1,offset:(row.ms.lift+row.ms.flight)/total});
    // The canvas waits unseen under the picture and comes in at the end, as in the phone room.
    const stage=r.canvas.held[r.canvas.held.length-1];
    expect(stage.frames.map(f=>f.opacity)).toEqual([0,0,1]);expect(stage.options.duration).toBe(total);
    return{image,stage};
  };
  // Nothing of the live flight is left: its three held animations are ended, the mark is off, the size watcher is off.
  const liveEnded=(r:ReturnType<typeof room>)=>{
    expect(r.canvas.held[0].frames).toEqual(flight.heartFlight(CARD,REST)!.frames);
    for(const a of [r.canvas.held[0],...r.heart.held,...r.figure.held])expect(a.cancelled).toBe(true);
    expect(r.heart.hasAttribute(MARK)).toBe(false);expect(page.watchers[0].off).toBe(true);
  };

  it('flies the live heart as before where the engine holds the clip open',()=>{
    engine(()=>true);const {r}=fly();
    expect(page.made).toEqual([]);expect(r.canvas.held).toHaveLength(1);expect(r.canvas.held[0].cancelled).toBe(false);
    expect(r.heart.held[0].cancelled).toBe(false);expect(r.figure.held[0].cancelled).toBe(false);
    expect(r.heart.hasAttribute(MARK)).toBe(true);expect(r.canvas.held[0].onfinish).not.toBeNull();
  });
  it('reads the overflow of the heart\'s element and of its figure, and only once all the held animations are made',()=>{
    engine(()=>true);const {r}=fly();
    expect(new Set(reads.map(x=>x.of))).toEqual(new Set([r.heart,r.figure]));
    for(const x of reads)expect(x.made).toBe(3);
  });
  for(const [what,lifts] of [['on the heart\'s element',(r:ReturnType<typeof room>)=>(e:unknown)=>e!==r.heart],['on its figure',(r:ReturnType<typeof room>)=>(e:unknown)=>e!==r.figure],['on either',()=>()=>false]] as const)
    it('ends the live flight and flies the picture where the clip is not lifted '+what,()=>{
      const r=room();live=r;engine(lifts(r));
      flight.flyCaseAtlas(from(),r.host);fits();
      liveEnded(r);pictureFlies(r);
    });
  for(const axis of ['X','Y'] as const)
    it('does the same where one way only is still clipped: overflow-'+axis.toLowerCase(),()=>{
      engine(()=>false,[axis]);const {r}=fly();
      liveEnded(r);pictureFlies(r);
    });
  it('does the same where the browser has no size watcher and the flight begins at once',()=>{
    vi.stubGlobal('ResizeObserver',undefined);engine(()=>false);
    const r=room();live=r;const stop=flight.flyCaseAtlas(from(),r.host);
    expect(r.heart.hasAttribute(MARK)).toBe(false);for(const a of [r.canvas.held[0],...r.heart.held,...r.figure.held])expect(a.cancelled).toBe(true);
    const {image}=pictureFlies(r);stop!();expect(image.gone).toBe(true);
  });
  it('reads the heart\'s element alone where it stands in no figure',()=>{
    engine(()=>true);const a=room();live=a;(a.host as unknown as {closest(s:string):unknown}).closest=()=>null;
    flight.flyCaseAtlas(from(),a.host);fits();
    expect(new Set(reads.map(x=>x.of))).toEqual(new Set([a.heart]));expect(page.made).toEqual([]);expect(a.canvas.held[0].cancelled).toBe(false);
    engine(()=>false);const b=room();live=b;(b.host as unknown as {closest(s:string):unknown}).closest=()=>null;
    flight.flyCaseAtlas(from(),b.host);fits();
    expect(b.canvas.held[0].cancelled).toBe(true);expect(page.made).toHaveLength(1);
  });
  it('ends the picture flight by the clean-up the caller holds, once, however often it is called',()=>{
    engine(()=>false);const {r,stop}=fly();const {image,stage}=pictureFlies(r);
    stop!();
    expect(image.gone).toBe(true);expect(image.held[0].cancelled).toBe(true);expect(stage.cancelled).toBe(true);
    expect([...page.listeners.values()].every(s=>s.size===0)).toBe(true);expect(page.media.size).toBe(0);
    stop!();stop!();expect(page.made).toHaveLength(1);
  });
  it('lets the picture flight end itself, and end at a press, as in the phone room',()=>{
    engine(()=>false);const a=fly(),first=pictureFlies(a.r);
    first.image.held[0].onfinish!();
    expect(first.image.gone).toBe(true);expect([...page.listeners.values()].every(s=>s.size===0)).toBe(true);expect(page.media.size).toBe(0);
    a.stop!();
    page.made=[];page.appended=[];
    const b=fly(),second=pictureFlies(b.r);
    fire('pointerdown');expect(second.image.gone).toBe(true);expect(second.stage.cancelled).toBe(true);
  });
  it('takes a reading the browser does not give as no reason to end the flight',()=>{
    // An element out of the document gives an empty reading. Only a value that says the clip stands ends the live flight.
    vi.stubGlobal('getComputedStyle',(e:Clipped)=>({zIndex:e.z??'auto',overflowX:'',overflowY:''}));
    const {r}=fly();
    expect(page.made).toEqual([]);expect(r.canvas.held[0].cancelled).toBe(false);expect(r.heart.hasAttribute(MARK)).toBe(true);
  });
  it('reads no overflow in the phone room, and where no flight runs',()=>{
    engine(()=>false);
    const phone=room({phone:true,rest:{x:0,y:133,width:390,height:383}});live=phone;
    flight.flyCaseAtlas(from({x:31,y:635,width:72,height:72}),phone.host);fits();
    expect(reads).toEqual([]);expect(page.made).toHaveLength(1);
    page.reduced=true;const still=room();live=still;
    expect(flight.flyCaseAtlas(from(),still.host)).toBeUndefined();fits();
    expect(reads).toEqual([]);expect(page.made).toHaveLength(1);
  });
  it('keeps to the browser\'s own word: no engine is named, and no timer is set',()=>{
    expect(source).toMatch(/overflowX/);expect(source).toMatch(/overflowY/);
    expect(source).not.toMatch(/userAgent|navigator\.|CSS\.supports|webkit|firefox|gecko/i);
    expect(source).not.toMatch(/setTimeout|setInterval|requestAnimationFrame/);
  });
});

// The lead's order (6 December 2026, 8:29 AM MT), Way 1. Where the held animation has not opened the clip, the flight opens it
// by the element's own style, reads again, and the live heart flies on; the picture flies only where the clip is still shut
// after that. At every end of the flight the style is put back as it stood. Whether any engine other than Chromium needs this
// is not known: none could be put on the builder's machine.
describe('an engine that opens the clip by the element\'s own style and not by the held animation',()=>{
  type Styled=ReturnType<typeof part>&{getAttribute(n:string):string|null,style:{props:Map<string,[string,string]>,wrote:string[],length:number,getPropertyValue(n:string):string,getPropertyPriority(n:string):string,setProperty(n:string,v:string,p?:string):void,removeProperty(n:string):void}};
  // An element's own style: its two overflows, and whether it carries a style attribute at all (a write makes one).
  const withStyle=(p:ReturnType<typeof part>,stood:Record<string,[string,string]>={})=>{
    const props=new Map<string,[string,string]>(Object.entries(stood));if(props.size)p.setAttribute('style');
    const style={props,wrote:[] as string[],get length(){return props.size;},getPropertyValue:(n:string)=>props.get(n)?.[0]??'',getPropertyPriority:(n:string)=>props.get(n)?.[1]??'',
      setProperty:(n:string,v:string,pr='')=>{style.wrote.push(n+':'+v+(pr?' !'+pr:''));props.set(n,[v,pr]);p.setAttribute('style');},removeProperty:(n:string)=>{style.wrote.push('-'+n);props.delete(n);}};
    // A browser writes the attribute late: until it is read, taking it off leaves an empty one behind (measured in Chromium,
    // 8:39 AM MT). `late` is that state; reading the attribute settles it.
    let late=false;const has=p.hasAttribute,off=p.removeAttribute,write=style.setProperty;
    style.setProperty=(n:string,v:string,pr='')=>{if(!has('style'))late=true;write(n,v,pr);};
    return Object.assign(p,{style,getAttribute:(n:string)=>{if(n!=='style'||!has('style'))return null;late=false;return[...props].map(([k,[v,pr]])=>k+': '+v+(pr?' !'+pr:'')+';').join(' ');},
      removeAttribute:(n:string)=>{if(n==='style'&&late){props.clear();late=false;return;}off(n);}}) as Styled;
  };
  // What a browser holds: visible where the engine applies the held animation of overflow, or where the element's own style
  // says visible and nothing stronger stands against it (`heeds`); else the sheet's hidden.
  const engine=(o:{animation?:(e:unknown)=>boolean,heeds?:(e:unknown)=>boolean}={})=>vi.stubGlobal('getComputedStyle',(e:Partial<Styled>&{z?:string})=>{
    const byAnimation=!!o.animation?.(e)&&!!e.held?.some(a=>!a.cancelled&&a.frames.length>0&&a.frames.every(f=>f.overflow==='visible'));
    const value=(way:string)=>byAnimation||((o.heeds?.(e)??true)&&e.style?.getPropertyValue(way)==='visible')?'visible':'hidden';
    return{zIndex:e.z??'auto',get overflowX(){return value('overflow-x');},get overflowY(){return value('overflow-y');}};
  });
  const styledRoom=(stood:{heart?:Record<string,[string,string]>,figure?:Record<string,[string,string]>}={})=>{
    const r=room();return{...r,heart:withStyle(r.heart,stood.heart),figure:withStyle(r.figure,stood.figure)};
  };
  const fly=(r:ReturnType<typeof styledRoom>)=>{const stop=flight.flyCaseAtlas(from(),r.host);fits();return stop;};
  const WAYS=['overflow-x','overflow-y'];
  const open=(e:Styled)=>WAYS.every(w=>e.style.getPropertyValue(w)==='visible');
  const bare=(e:Styled)=>e.style.props.size===0&&!e.hasAttribute('style');
  const liveFlies=(r:ReturnType<typeof styledRoom>)=>{
    expect(page.made).toEqual([]);expect(page.appended).toEqual([]);
    expect(r.canvas.held).toHaveLength(1);expect(r.canvas.held[0].frames).toEqual(flight.heartFlight(CARD,REST)!.frames);
    for(const a of [r.canvas.held[0],...r.heart.held,...r.figure.held])expect(a.cancelled).toBe(false);
    expect(r.heart.hasAttribute(MARK)).toBe(true);expect(r.canvas.held[0].onfinish).not.toBeNull();
  };

  it('opens both by their own style and flies the live heart: no picture is made',()=>{
    engine();const r=styledRoom();fly(r);
    expect(open(r.heart)).toBe(true);expect(open(r.figure)).toBe(true);
    liveFlies(r);
  });
  it('writes the two overflows and nothing else, with no priority of its own',()=>{
    engine();const r=styledRoom();fly(r);
    for(const e of [r.heart,r.figure])expect(e.style.wrote).toEqual(['overflow-x:visible','overflow-y:visible']);
  });
  it('opens by style only the one the animation left shut',()=>{
    const a=styledRoom();engine({animation:e=>e===a.figure});fly(a);
    expect(open(a.heart)).toBe(true);expect(a.figure.style.wrote).toEqual([]);expect(bare(a.figure)).toBe(true);liveFlies(a);
    const b=styledRoom();engine({animation:e=>e===b.heart});fly(b);
    expect(open(b.figure)).toBe(true);expect(b.heart.style.wrote).toEqual([]);expect(bare(b.heart)).toBe(true);liveFlies(b);
  });
  it('touches no style where the engine opens the clip by the held animation',()=>{
    engine({animation:()=>true});const r=styledRoom();fly(r);
    expect(r.heart.style.wrote).toEqual([]);expect(r.figure.style.wrote).toEqual([]);liveFlies(r);
  });
  // Every end of the flight: its own finish; a resize, a wheel, a press, a key, a step in the history; the visitor asking
  // for less motion; the clean-up the caller holds (the view changing, the page going); the heart's box changing under it.
  const ENDS:[string,(r:ReturnType<typeof styledRoom>,stop:(()=>void)|undefined)=>void][]=[
    ['its own finish',r=>r.canvas.held[0].onfinish!()],
    ...(['resize','wheel','pointerdown','keydown','popstate'] as const).map(t=>['a '+t,()=>fire(t)] as [string,()=>void]),
    ['the visitor asking for less motion',()=>[...page.media].forEach(f=>(f as ()=>void)())],
    ['the clean-up the caller holds',(_,stop)=>stop!()],
    ['the heart\'s box changing under the flight',()=>fits()],
  ];
  for(const [what,end] of ENDS)
    it('puts the style back at '+what+': no overflow left in it, and no style attribute where none stood',()=>{
      engine();const r=styledRoom(),stop=fly(r);
      expect(open(r.heart)&&open(r.figure)).toBe(true);
      end(r,stop);
      expect(bare(r.heart)).toBe(true);expect(bare(r.figure)).toBe(true);
      for(const a of [r.canvas.held[0],...r.heart.held,...r.figure.held])expect(a.cancelled).toBe(true);
      expect(r.heart.hasAttribute(MARK)).toBe(false);
      expect([...page.listeners.values()].every(s=>s.size===0)).toBe(true);expect(page.media.size).toBe(0);
      // Ending twice writes nothing more.
      const wrote=[r.heart.style.wrote.length,r.figure.style.wrote.length];stop!();stop!();
      expect([r.heart.style.wrote.length,r.figure.style.wrote.length]).toEqual(wrote);
    });
  it('puts back what stood in the style before, value and priority, and keeps the attribute that was there',()=>{
    engine();const r=styledRoom({heart:{'overflow-x':['clip','important'],'cursor':['grab','']},figure:{'overflow-y':['scroll','']}}),stop=fly(r);
    expect(open(r.heart)&&open(r.figure)).toBe(true);liveFlies(r);
    stop!();
    expect([...r.heart.style.props]).toEqual(expect.arrayContaining([['overflow-x',['clip','important']],['cursor',['grab','']]]));expect(r.heart.style.props.size).toBe(2);
    expect([...r.figure.style.props]).toEqual([['overflow-y',['scroll','']]]);
    expect(r.heart.hasAttribute('style')).toBe(true);expect(r.figure.hasAttribute('style')).toBe(true);
  });
  it('flies the picture where the style does not open the clip either, with the style put back first',()=>{
    for(const stuck of ['heart','figure'] as const){
      page.made=[];page.appended=[];
      const r=styledRoom();engine({heeds:e=>e!==r[stuck]});fly(r);
      expect(bare(r.heart)).toBe(true);expect(bare(r.figure)).toBe(true);
      for(const a of [r.canvas.held[0],...r.heart.held,...r.figure.held])expect(a.cancelled).toBe(true);
      expect(r.heart.hasAttribute(MARK)).toBe(false);
      expect(page.made).toHaveLength(1);expect(page.made[0].tag).toBe('img');expect(page.appended).toEqual(page.made);
    }
  });
  it('does the same where the browser has no size watcher and the flight begins at once',()=>{
    vi.stubGlobal('ResizeObserver',undefined);engine();
    const r=styledRoom(),stop=flight.flyCaseAtlas(from(),r.host);
    expect(open(r.heart)&&open(r.figure)).toBe(true);liveFlies(r);
    stop!();expect(bare(r.heart)).toBe(true);expect(bare(r.figure)).toBe(true);
  });
  it('does not force the clip open: the style it writes carries no priority, so a stronger rule of the page still stands',()=>{
    expect(source).not.toMatch(/important/i);
    expect(source).toMatch(/overflow-x/);expect(source).toMatch(/overflow-y/);
  });
});
