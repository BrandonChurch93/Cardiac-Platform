import {afterEach,expect,it,vi} from 'vitest';
import {linkFirstBeat} from './linked-beat';

afterEach(()=>vi.unstubAllGlobals());
// Short phone: vertically rounded intersection area never crosses the next
// threshold, although the reveal window moves past the actual path apex.
for(const visible of [true,false])it('uses a fresh settled intersection; crest visible: '+visible,()=>{
  const clip=(left:number,right:number)=>({left,right,top:162.72,bottom:196.06,width:right-left,height:33.34});
  const base=clip(48.75,326.25),x=(units:number)=>base.left+base.width*units/640;
  let edge=310,requested=0,time=0;
  const mask={getBoundingClientRect:()=>clip(x(edge)-base.width,x(edge))};
  const ink={getPointAtLength:()=>({x:365,y:19})};
  const stroke={getBoundingClientRect:()=>base,querySelector:()=>ink};
  const events=new Map<string,(e:unknown)=>void>();
  const line={dataset:{phase:''},isConnected:true,remove(){},getBoundingClientRect:()=>base,
    querySelector:(s:string)=>s==='.pb-reveal-window'?mask:stroke,
    addEventListener:(s:string,f:(e:unknown)=>void)=>events.set(s,f),removeEventListener:(s:string)=>events.delete(s)};
  let report!:(entries:{intersectionRect:ReturnType<typeof clip>}[])=>void;
  const tell=(right:number)=>report([{intersectionRect:clip(base.left,right)}]);
  vi.stubGlobal('IntersectionObserver',class{constructor(f:typeof report){report=f}
    observe(){requested++}unobserve(){}disconnect(){}});
  vi.stubGlobal('document',Object.assign(new EventTarget(),{hidden:false,documentElement:{hasAttribute:()=>false}}));
  vi.stubGlobal('matchMedia',()=>({matches:false}));vi.stubGlobal('innerWidth',375);vi.stubGlobal('innerHeight',667);
  vi.stubGlobal('getComputedStyle',()=>({visibility:'visible',display:'inline',opacity:'1',stroke:'gold',strokeWidth:'1.5',strokeOpacity:'1'}));
  let pending:FrameRequestCallback|undefined;
  vi.stubGlobal('requestAnimationFrame',(fn:FrameRequestCallback)=>{pending=fn;return 1});vi.stubGlobal('cancelAnimationFrame',()=>{});
  const frame=(units:number)=>{edge=units;time+=16;const fn=pending;pending=undefined;fn?.(time)};
  const cue=linkFirstBeat(line as unknown as HTMLElement),mount=vi.fn();cue.ready(mount);
  tell(x(310));frame(310);tell(x(332));frame(330);frame(370);
  expect(line.dataset.phase).toBe('crest');expect(mount).not.toHaveBeenCalled();
  events.get('transitionend')?.({target:stroke,propertyName:'opacity'});
  expect(requested).toBe(1);
  events.get('transitionend')?.({target:mask,propertyName:'transform'});
  expect(requested).toBe(2); // a new observation, not permission to mount
  frame(370);expect(mount).not.toHaveBeenCalled();
  tell(visible?x(369):x(342));frame(370);expect(mount).not.toHaveBeenCalled();
  frame(370);expect(mount).toHaveBeenCalledTimes(visible?1:0);cue.dispose();
});
