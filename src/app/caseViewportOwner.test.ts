import {afterEach,expect,it,vi} from 'vitest';
import {resolveRoute,screenPath,demo} from './routes';
import {observeCaseViewportOwner} from './caseViewportOwner';
// Event/identity controls, independent of the metric fixtures in caseCanvasClip.test.
// The app's route resolver is real. Only the DOM event transport and geometry are stubbed.
const g=vi.hoisted(()=>({measure:vi.fn()}));vi.mock('./caseCanvasClip',()=>({caseCanvasClip:g.measure}));
afterEach(()=>g.measure.mockReset());
function setup(){
  const handlers=new Map<string,(e:any)=>void>(),target=()=>new EventTarget(),w:any=target();
  const d:any=Object.assign(target(),{defaultView:w,documentElement:{},querySelectorAll:(s:string)=>s==='#product'?[root]:[heart],getElementById:(id:string)=>id==='product'?root:heart});
  let resize=()=>{},records:any[]=[];w.ResizeObserver=class{constructor(cb:()=>void){resize=cb}observe(){}disconnect(){}};
  w.MutationObserver=class{observe(){}disconnect(){}takeRecords(){const r=records;records=[];return r}};
  w.location=new URL('https://example.invalid/');w.visualViewport=target();let main:any,fig:any,canvas:any,count=1;
  const root:any={ownerDocument:d,isConnected:true,addEventListener:(k:string,f:any)=>handlers.set(k,f),removeEventListener:(k:string)=>handlers.delete(k),contains:(e:any)=>e===heart,
    querySelectorAll:(s:string)=>s==='main'?[main]:[heart],querySelector:(s:string)=>s==='main'?main:heart};
  const heart:any={id:'priorbeat-heart',dataset:{},closest:(s:string)=>s.startsWith('main')?main:fig,querySelectorAll:()=>Array(count).fill(canvas)};
  canvas={parentElement:heart};const owner=observeCaseViewportOwner(root);
  function commit(code:string,overrides:Record<string,string>={}){
    w.location=new URL(screenPath(code,demo),w.location);const route=resolveRoute(w.location.pathname);
    if(route.kind!=='screen')throw Error('wrong fixture route');
    main={dataset:{screen:code},isConnected:true,contains:(e:any)=>e===fig,querySelectorAll:()=>[fig]};fig={getAttribute:()=>('Heart workspace, '+route.screen.heartState)};
    heart.parentElement={parentElement:fig};
    const detail={screen:code,case:demo.slug,state:route.screen.heartState,section:'',...overrides};
    Object.assign(heart.dataset,{screen:code,case:demo.slug,heartState:route.screen.heartState,section:''});
    handlers.get('priorbeat:scene')?.({target:heart,detail});
  }
  g.measure.mockImplementation(()=>({chain:[canvas,heart,main,root],metrics:[10,20],clip:{left:1,top:2,width:10,height:20}}));
  return {owner,canvas,commit,heart,handlers,w,d,resize:()=>resize(),setCount:(n:number)=>count=n,setRecords:(r:any[])=>records=r};
}
it('retires the original layout across ordinary route leave and same-URL re-entry',()=>{
  const f=setup();expect(f.owner.read(f.canvas)).toBeNull();f.commit('FI-4');const a=f.owner.read(f.canvas)!;
  expect(a.caseId).toBe(demo.slug);expect(f.owner.read(f.canvas)?.layoutEpoch).toBe(a.layoutEpoch);
  f.commit('FI-1');expect(f.owner.read(f.canvas)).toBeNull();f.commit('PL-2');const b=f.owner.read(f.canvas)!;
  f.commit('FI-4');const c=f.owner.read(f.canvas)!;expect(c.route).toBe(a.route);
  expect(c.layoutEpoch).toBeGreaterThan(b.layoutEpoch);expect(b.layoutEpoch).toBeGreaterThan(a.layoutEpoch);f.owner.dispose();
});
it('retires before a batched ordinary link intent even when the final URL is unchanged',()=>{
  const f=setup();f.commit('FI-4');const a=f.owner.read(f.canvas)!;
  const anchor={href:new URL(screenPath('PL-2',demo),f.w.location).href,target:'',hasAttribute:()=>false};
  f.handlers.get('click')!({target:{closest:()=>anchor},button:0});expect(f.owner.read(f.canvas)).toBeNull();
  f.commit('FI-4');expect(f.owner.read(f.canvas)!.layoutEpoch).toBeGreaterThan(a.layoutEpoch);f.owner.dispose();
});
it('rejects mismatched scene case, ambiguous canvas, foreign canvas, detached and disposed ownership',()=>{
  const f=setup();f.commit('FI-4',{case:'c-0419'});expect(f.owner.canvas()).toBeNull();
  f.commit('PL-2');expect(f.owner.canvas()).toBe(f.canvas);expect(f.owner.read({} as HTMLCanvasElement)).toBeNull();
  f.setCount(2);expect(f.owner.canvas()).toBeNull();f.setCount(1);f.heart.closest=(s:string)=>null;
  expect(f.owner.read(f.canvas)).toBeNull();f.owner.dispose();expect(f.owner.canvas()).toBeNull();
});
it('increments for capture scroll, viewport resize, ancestor resize and pending reparent prior to delivery',()=>{
  const f=setup();f.commit('PL-2');let prev=f.owner.read(f.canvas)!.layoutEpoch;
  for(const change of [()=>f.d.dispatchEvent(new Event('scroll')),()=>f.w.visualViewport.dispatchEvent(new Event('resize')),f.resize,
    ()=>f.setRecords([{target:f.heart,addedNodes:[],removedNodes:[]}])]){
    change();const n=f.owner.read(f.canvas)!.layoutEpoch;expect(n).toBeGreaterThan(prev);prev=n;
  }f.owner.dispose();
});
it('rejects reentrant leave while reading metrics',()=>{
  const f=setup();f.commit('FI-4');g.measure.mockImplementationOnce(()=>{f.commit('FI-1');return {chain:[],metrics:[],clip:{left:0,top:0,width:1,height:1}}});
  expect(f.owner.read(f.canvas)).toBeNull();f.owner.dispose();
});
