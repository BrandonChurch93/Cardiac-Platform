import {afterEach,describe,expect,it,vi} from 'vitest';
import {REDUCED_MOTION_ATTRIBUTE,REDUCED_MOTION_EVENT,reducedMotion,reducedMotionSwitch,setReducedMotionSwitch,watchReducedMotion} from './reduced-motion';

/** A page with a system setting that can be changed, and an html element that holds attributes. */
function page(systemOn=false){
  const media=Object.assign(new EventTarget(),{matches:systemOn}),asked:string[]=[];
  const attributes=new Map<string,string>();
  const html={hasAttribute:(n:string)=>attributes.has(n),setAttribute:(n:string,v:string)=>{attributes.set(n,v);},removeAttribute:(n:string)=>{attributes.delete(n);}};
  const document=Object.assign(new EventTarget(),{documentElement:html});
  vi.stubGlobal('matchMedia',(q:string)=>{asked.push(q);return media;});vi.stubGlobal('document',document);
  const events:boolean[]=[];document.addEventListener(REDUCED_MOTION_EVENT,e=>events.push((e as CustomEvent<{reduced:boolean}>).detail.reduced));
  return {media,asked,attributes,events,system(on:boolean){media.matches=on;media.dispatchEvent(new Event('change'));}};
}
afterEach(()=>{vi.unstubAllGlobals();});

describe('the shared reduced-motion read',()=>{
  it('is off with neither the system setting nor the switch',()=>{
    const p=page();expect(reducedMotion()).toBe(false);expect(reducedMotionSwitch()).toBe(false);
    expect(p.asked).toEqual(['(prefers-reduced-motion: reduce)']);
  });
  it('is on with the system setting alone',()=>{page(true);expect(reducedMotion()).toBe(true);expect(reducedMotionSwitch()).toBe(false);});
  it('is on with the switch alone: the attribute on the html element, whatever its value',()=>{
    const p=page();p.attributes.set(REDUCED_MOTION_ATTRIBUTE,'false');
    expect(REDUCED_MOTION_ATTRIBUTE).toBe('data-reduced-motion');expect(reducedMotion()).toBe(true);expect(reducedMotionSwitch()).toBe(true);
  });
  it('sets and clears the attribute from the switch, and sends one event each time the answer changes',()=>{
    const p=page();
    setReducedMotionSwitch(true);expect(p.attributes.has('data-reduced-motion')).toBe(true);expect(reducedMotion()).toBe(true);
    setReducedMotionSwitch(true);
    setReducedMotionSwitch(false);expect(p.attributes.has('data-reduced-motion')).toBe(false);expect(reducedMotion()).toBe(false);
    expect(REDUCED_MOTION_EVENT).toBe('priorbeat:reduced-motion');expect(p.events).toEqual([true,false]);
  });
  it('sends no event from the switch while the system setting is on, because the answer does not change',()=>{
    const p=page(true);setReducedMotionSwitch(true);setReducedMotionSwitch(false);
    expect(p.events).toEqual([]);expect(reducedMotion()).toBe(true);
  });
  it('tells a watcher of every change, from the switch or the system, once each, and stops when asked',()=>{
    const p=page(),heard:boolean[]=[],stop=watchReducedMotion(r=>heard.push(r));
    expect(heard).toEqual([]);
    setReducedMotionSwitch(true);p.system(true);p.system(false);setReducedMotionSwitch(false);p.system(true);
    expect(heard).toEqual([true,false,true]);
    stop();p.system(false);setReducedMotionSwitch(true);expect(heard).toEqual([true,false,true]);
  });
  it('answers no, and does nothing, where there is no page at all',()=>{
    vi.stubGlobal('matchMedia',undefined);vi.stubGlobal('document',undefined);
    expect(reducedMotion()).toBe(false);expect(()=>setReducedMotionSwitch(true)).not.toThrow();expect(()=>watchReducedMotion(()=>{})()).not.toThrow();
  });
  it('still answers from the system setting on a page whose html element cannot be asked',()=>{
    vi.stubGlobal('matchMedia',()=>({matches:true}));vi.stubGlobal('document',{});expect(reducedMotion()).toBe(true);
    vi.stubGlobal('matchMedia',()=>({matches:false}));expect(reducedMotion()).toBe(false);
  });
});
