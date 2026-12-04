import {afterEach,expect,it,vi} from 'vitest';
import {linkFirstBeat} from '../src/site/linked-beat';
import {startEarlyHero} from '../src/core/early-hero';
// The controller sees real code paths with an injected layout/IO and frame
// delivery schedule. Deliberately separate source samples from test presents.
function rig(opts:{reduced?:boolean,missing?:boolean,flat?:boolean}={}){
  const q=new Map<number,FrameRequestCallback>(),doc=new EventTarget(),marks=new Set<string>(),log:string[]=[],presents:string[]=[];
  let id=0,t=0,x=310,phase='level',onScreen=true,mounts=0,removed=0;
  const rect=(left:number,right:number,top=0,bottom=100)=>({left,right,top,bottom,width:right-left,height:bottom-top});
  const ink={getPointAtLength:()=>opts.flat?{x:365,y:50}:{x:365,y:19}};
  const svg={getBoundingClientRect:()=>rect(0,640),querySelector:()=>opts.missing?null:ink};
  const windowMask={getBoundingClientRect:()=>rect(x-640,x)};
  const line={get isConnected(){return onScreen},dataset:{set phase(p:string){phase=p;log.push(t+':'+p)}},remove(){if(onScreen)removed++;onScreen=false},
    getBoundingClientRect:()=>rect(0,640),querySelector:(s:string)=>s==='.pb-reveal-window'?windowMask:svg};
  let update!:(e:{intersectionRect:ReturnType<typeof rect>}[])=>void,priorBand=-1;
  vi.stubGlobal('IntersectionObserver',class{constructor(f:typeof update){update=f}observe(){}disconnect(){}});
  vi.stubGlobal('document',Object.assign(doc,{hidden:false,documentElement:{hasAttribute:(k:string)=>marks.has(k),setAttribute:(k:string)=>marks.add(k)}}));
  vi.stubGlobal('matchMedia',()=>({matches:!!opts.reduced}));vi.stubGlobal('innerWidth',1280);vi.stubGlobal('innerHeight',800);
  vi.stubGlobal('getComputedStyle',()=>({visibility:'visible',display:'inline',stroke:'rgb(231,188,119)',opacity:'1'}));
  vi.stubGlobal('requestAnimationFrame',(f:FrameRequestCallback)=>{q.set(++id,f);return id});
  vi.stubGlobal('cancelAnimationFrame',(i:number)=>q.delete(i));
  const cue=linkFirstBeat(line as unknown as HTMLElement)!;
  return {cue,log,presents,marks,
    ready(){cue.ready(()=>{mounts++;log.push(t+':mount')})},
    fire(now:number,edge:number,ioEdge=edge){t=now;x=edge;const band=[0,330,366,639.36].filter(b=>ioEdge>=b).length;
      if(band!==priorBand){priorBand=band;update([{intersectionRect:rect(0,ioEdge)}]);}
      const jobs=[...q.values()];q.clear();for(const f of jobs)f(t)},
    present(){presents.push(!onScreen?'absent':x<=310?'level':x>=365?'crest':'drawing')},
    light(){cue.light();log.push(t+':light-notice')},skip(){onScreen=false;marks.add('data-opening-skipped')},
    get mounts(){return mounts},get removed(){return removed},get pending(){return q.size},get phase(){return phase}};
}
afterEach(()=>vi.unstubAllGlobals());
it('actual early host fetches now, mounts only on the registered beat, and publishes only on first sized light draw',async()=>{
  const r=rig(),host={isConnected:true,setAttribute(){},remove(){}};
  Object.assign(document,{createElement:()=>host});vi.stubGlobal('window',new EventTarget());
  const slot={dataset:{firstHeartSlot:'native'},appendChild:vi.fn()};
  let draw:(()=>void)|undefined;
  const dispose=vi.fn(),fail=vi.fn(),mount=vi.fn((_h:HTMLElement,first?:()=>void)=>{draw=first;return dispose});
  const load=vi.fn(async()=>({mountFirstHeart:mount}));
  const owner=startEarlyHero(slot as unknown as HTMLElement,load,fail,r.cue);
  expect(load).toHaveBeenCalledOnce();await Promise.resolve();expect(mount).not.toHaveBeenCalled();
  for(const [t,x] of [[0,310],[3451,330],[3467,341],[3620,370]])r.fire(t!,x!);
  expect(mount).not.toHaveBeenCalled();r.fire(3636,370);expect(mount).toHaveBeenCalledOnce();
  expect(r.marks.has('data-opening-light')).toBe(false);expect(r.phase).toBe('crest');expect(draw).toBeTypeOf('function');
  draw!();expect(r.marks.has('data-opening-light')).toBe(true);expect(r.phase).toBe('tail');
  r.fire(4444,640);expect(r.removed).toBe(1);owner.dispose();expect(dispose).toHaveBeenCalledOnce();expect(fail).not.toHaveBeenCalled();
});
for(const delayed of [false,true])it('one geometry-linked true draw, separate presentation log; long gap='+delayed,()=>{
  const r=rig();r.ready();r.present();r.fire(0,310);expect(r.mounts).toBe(0);
  const tip=delayed?3451:432;
  r.fire(tip,330);expect(r.phase).toBe('crest');expect(r.mounts).toBe(0);
  r.fire(tip+16,341);r.present();expect(r.mounts).toBe(0);
  r.fire(tip+160,369);r.present();expect(r.mounts).toBe(0);
  // Two callbacks bearing one logical frame timestamp are not two opportunities.
  r.fire(tip+160,370);expect(r.mounts).toBe(0);
  r.fire(tip+177,370);expect(r.mounts).toBe(1);expect(r.phase).toBe('crest');
  expect(r.marks.has('data-opening-light')).toBe(false);expect(r.removed).toBe(0);
  r.light();expect(r.phase).toBe('tail');expect(r.marks.has('data-opening-light')).toBe(true);
  r.fire(tip+990,640);r.present();expect(r.mounts).toBe(1);expect(r.removed).toBe(1);
  expect(r.presents).toEqual(['level','drawing','crest','absent']);
  console.log(JSON.stringify({schedule:delayed?'long-stall':'healthy',actions:r.log,simulatedPresentations:r.presents}));
});
it('draws the first slope now and parks without polling while waiting for the real light body; no completed waveform is held for loading',()=>{
  const r=rig();r.fire(0,310);r.fire(420,330);expect(r.pending).toBe(0);r.fire(3200,330);expect(r.phase).toBe('lead');r.ready();r.fire(3216,330);
  expect(r.phase).toBe('crest');expect(r.mounts).toBe(0);r.cue.dispose();
});
for(const issue of ['no-path','flat-path','clip-short','not-intersecting'])it('missing geometric crest cannot mount, finish or label the scene: '+issue,()=>{
  const r=rig({missing:issue==='no-path',flat:issue==='flat-path'});r.ready();r.fire(0,310);r.fire(500,330);
  for(const time of [800,3451,9000])r.fire(time,issue==='clip-short'?340:370,issue==='not-intersecting'?340:370);
  expect(r.mounts).toBe(0);expect(r.removed).toBe(0);expect(r.marks.has('data-opening-light')).toBe(false);r.cue.dispose();
});
it('reduced preference bypasses only the motion; actual light, not readiness, adds the notice and retires the level',()=>{
  const r=rig({reduced:true});r.ready();r.fire(100,310);expect(r.mounts).toBe(1);expect(r.removed).toBe(0);expect(r.phase).toBe('level');
  r.light();expect(r.marks.has('data-opening-light')).toBe(true);expect(r.removed).toBe(1);r.cue.dispose();
});
it('rejects a premature or stale draw notification, including when a whole cue is missing',()=>{
  const r=rig();r.ready();r.cue.light();expect(r.marks.has('data-opening-light')).toBe(false);
  r.cue.dispose();r.cue.light();expect(r.marks.has('data-opening-light')).toBe(false);
  const missing=linkFirstBeat(null);const job=vi.fn();expect(()=>missing.ready(job)).toThrow('waveform unavailable');
  missing.light();expect(r.marks.has('data-opening-light')).toBe(false);expect(job).not.toHaveBeenCalled();
  r.marks.add('data-opening-skipped');missing.ready(job);expect(job).toHaveBeenCalledOnce();
  missing.dispose();missing.light();expect(r.marks.has('data-opening-light')).toBe(false);
});
it('native input during the draw yields; a departing page cannot resurrect the mount',()=>{
  const r=rig();r.fire(0,310);r.skip();r.ready();r.fire(15,310);expect(r.mounts).toBe(1);expect(r.phase).toBe('lead');
  r.cue.dispose();expect(r.pending).toBe(0);
  const left=rig();left.fire(0,310);left.cue.dispose();left.ready();left.fire(4000,370);expect(left.mounts).toBe(0);
});
it('a modeled presenter delivering only level then absent does NOT witness a beat, even if source events succeeded',()=>{
  const r=rig();r.ready();r.present();for(const [t,x] of [[0,310],[450,330],[650,369],[670,370]])r.fire(t!,x!);
  r.light();r.fire(1500,640);r.present();expect(r.mounts).toBe(1);expect(r.presents).toEqual(['level','absent']);expect(r.presents.includes('crest')).toBe(false);
  console.log(JSON.stringify({schedule:'withheld-presentation',actions:r.log,simulatedPresentations:r.presents,visibleBeat:false}));
});
