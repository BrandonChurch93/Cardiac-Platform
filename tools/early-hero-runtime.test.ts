import {afterEach,expect,it,vi} from 'vitest';
import {addresses,sections} from '../src/app/routes';
import {startEarlyHero,placeProductHeart} from '../src/core/early-hero';
import {mountVisitor} from '../src/core/visitor-runtime';
const state=vi.hoisted(()=>({cores:0,ends:0,throwDraw:false,frames:[] as number[],sizes:[] as number[][]}));
vi.mock('../src/core/SceneCore',()=>({SceneCore:class{
  constructor(){state.cores++} setTier(){} setBeat(){}
  size(w:number,h:number){state.sizes.push([w,h])}info(){return {fixture:{id:'CPU'},frame:0}}
  draw(f:number){if(state.throwDraw)throw Error('first sized draw failed');state.frames.push(f)}dispose(){state.ends++}
}}));
vi.mock('../src/core/caseAtlasPreview',()=>({installCaseAtlasSource:()=>()=>{}}));
class El extends EventTarget{
  children:El[]=[];parentNode:El|null=null;style={};dataset:Record<string,string>={};
  textContent='';className='';id='';root=false;box=[0,0];writes=0;
  get isConnected():boolean{return this.root||!!this.parentNode?.isConnected}
  setAttribute(){}appendChild(e:El){e.remove();e.parentNode=this;this.children.push(e);this.writes++;return e}
  prepend(e:El){this.appendChild(e)} remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(c=>c!==this);this.parentNode=null}
  getBoundingClientRect(){const [width,height]=this.parentNode?.box??this.box;return {width,height}}
}
const asDOM=(e:El)=>e as unknown as HTMLElement;
function setup(reduced=false){
  const win=new EventTarget(),resize=new Set<()=>void>(),seen=new Set<()=>void>(),raf=new Map<number,FrameRequestCallback>();let seq=0,canvases=0;
  const slot=(w:number,h:number)=>{const s=new El();s.root=true;s.box=[w,h];s.dataset.firstHeartSlot='production-heart';return s;};
  vi.stubGlobal('window',win);vi.stubGlobal('location',{search:''});vi.stubGlobal('devicePixelRatio',2);
  vi.stubGlobal('document',{hidden:false,createElement:(tag:string)=>{if(tag==='canvas')canvases++;return new El()}});
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{raf.set(++seq,f);return seq});vi.stubGlobal('cancelAnimationFrame',(id:number)=>raf.delete(id));
  vi.stubGlobal('matchMedia',(q:string)=>Object.assign(new EventTarget(),{matches:q.includes('reduced-motion')&&reduced}));
  vi.stubGlobal('ResizeObserver',class{constructor(private f:()=>void){}observe(){resize.add(this.f)}disconnect(){resize.delete(this.f)}});
  vi.stubGlobal('IntersectionObserver',class{constructor(private f:()=>void){}observe(){seen.add(this.f)}disconnect(){seen.delete(this.f)}});
  const tick=(t:number)=>{const [id,f]=[...raf][0];raf.delete(id);f(t)};
  const module={mountFirstHeart:(host:HTMLElement)=>mountVisitor(host,()=>{throw Error('renderer forbidden')})};
  let resolve!:(m:typeof module)=>void,reject!:(e:Error)=>void;
  const promise=new Promise<typeof module>((r,j)=>{resolve=r;reject=j;});const late={promise,resolve,reject};
  const failed=vi.fn((host:HTMLElement)=>{host.textContent='Study unavailable'});
  const original=slot(384,243),load=vi.fn(()=>late.promise);
  const earlyHero=startEarlyHero(asDOM(original),load,failed),ordinary=vi.fn();
  const hooks={earlyHero,onHeartMount:ordinary};
  const hide=(persisted:boolean)=>win.dispatchEvent(Object.assign(new Event('pagehide'),{persisted}));
  return {original,slot,tick,raf,resize,seen,module,late,load,failed,earlyHero,hooks,hide,ordinary,canvases:()=>canvases};
}
afterEach(()=>{vi.unstubAllGlobals();Object.assign(state,{cores:0,ends:0,throwDraw:false,frames:[],sizes:[]});});
for(const reduced of [false,true])it('starts before adoption; preserves one scene, canvas, clock and real responsive box through every route; reduced='+reduced,async()=>{
  const a=setup(reduced);expect(a.load).toHaveBeenCalledOnce();
  a.late.resolve(a.module);await a.late.promise;await Promise.resolve();
  const old=a.original.children[0],canvas=old.children[0];expect(canvas).toBeDefined();
  expect(state.sizes).toEqual([[576,365]]);expect(state.frames).toEqual([0]);a.tick(1000);a.tick(1100);
  expect(state.frames.at(-1)).toBe(reduced?0:3);
  let host=placeProductHeart(asDOM(a.original),null,a.hooks,'unused','unused');
  expect(host).toBe(old);expect(a.original.writes).toBe(1);
  for(const _path of [...sections.map(s=>s.code),...addresses.keys()]){
    const next=a.slot(917,655);host=placeProductHeart(asDOM(next),host,a.hooks,'unused','unused');
    a.resize.forEach(f=>f());expect(state.sizes.at(-1)).toEqual([1376,983]);expect(next.children).toEqual([old]);expect(old.children[0]).toBe(canvas);
  }
  a.tick(1200);expect(state.frames.at(-1)).toBe(reduced?0:6);
  expect(a.canvases()).toBe(1);expect(state.cores).toBe(1);expect(a.ordinary).not.toHaveBeenCalled();
  a.hide(true);expect(state.ends).toBe(0);a.hide(false);a.earlyHero.dispose();
  expect(state.ends).toBe(1);expect(a.raf.size+a.resize.size+a.seen.size).toBe(0);expect(old.parentNode).toBeNull();
});
it('adoption and a route change before load use the current route box, not the original box',async()=>{
  const a=setup();const host=placeProductHeart(asDOM(a.original),null,a.hooks,'',''),next=a.slot(162,100);
  placeProductHeart(asDOM(next),host,a.hooks,'','');a.late.resolve(a.module);await a.late.promise;
  expect(state.sizes).toEqual([[243,150]]);expect(a.original.children).toHaveLength(0);expect(next.children[0].children).toHaveLength(1);
  expect(a.ordinary).not.toHaveBeenCalled();a.earlyHero.dispose();
});
it('departure before import cannot resurrect the host, start a scene, or eat navigation',async()=>{
  const a=setup();expect(a.hide(false)).toBe(true);
  placeProductHeart(asDOM(a.original),null,a.hooks,'','');a.late.resolve(a.module);await a.late.promise;
  expect(a.original.children).toHaveLength(0);expect(a.canvases()+state.cores).toBe(0);expect(a.failed).not.toHaveBeenCalled();
});
for(const failure of ['module','draw'])it('cleans up '+failure+' failure; app adopts status without retry',async()=>{
  const a=setup();state.throwDraw=true;
  if(failure==='module')a.late.reject(Error('missing'));else a.late.resolve(a.module);
  await a.late.promise.catch(()=>{});await Promise.resolve();
  expect(a.failed).toHaveBeenCalledOnce();expect(state.ends).toBe(failure==='module'?0:1);expect(a.raf.size+a.resize.size+a.seen.size).toBe(0);
  expect(a.original.children[0].children).toHaveLength(0);
  const host=placeProductHeart(asDOM(a.original),null,a.hooks,'','');expect(host.textContent).toBe('Study unavailable');
  expect(a.ordinary).not.toHaveBeenCalled();a.earlyHero.dispose();
});
