import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {lastAct,withCause,type NavigationCause} from './changeCause';

// The ask as entry.tsx sends it: an event on the heart's element, heard by whoever listens there.
const scene={screen:'FI-10',case:'c-0417',state:'measure',section:''};
function room(){
  const page=new EventTarget(),host=new EventTarget(),cause=lastAct(page),heard:unknown[]=[];
  host.addEventListener('priorbeat:scene',e=>heard.push((e as CustomEvent).detail));
  const act=(name:string)=>page.dispatchEvent(new Event(name));
  const ask=(guided=false)=>{host.dispatchEvent(new CustomEvent('priorbeat:scene',{detail:withCause(scene,guided?undefined:cause()),bubbles:true}));return heard[heard.length-1] as typeof scene&{navigationCause?:NavigationCause}};
  return {act,ask,cause};
}

describe('the cause of a change, on the ask the scene hears',()=>{
  it('a pointer press arrives as pointer',()=>{
    const r=room();r.act('pointerdown');
    expect(r.ask()).toEqual({...scene,navigationCause:'pointer'});
  });
  it('a key arrives as key',()=>{
    const r=room();r.act('keydown');
    expect(r.ask()).toEqual({...scene,navigationCause:'key'});
  });
  it('the last act is the one that counts, each way round',()=>{
    const r=room();
    r.act('pointerdown');r.act('keydown');expect(r.ask().navigationCause).toBe('key');
    r.act('pointerdown');expect(r.ask().navigationCause).toBe('pointer');
  });
  it('carries no cause before the visitor has done anything: the field is absent, not empty',()=>{
    const got=room().ask();
    expect(got).toEqual(scene);expect('navigationCause' in got).toBe(false);
  });
  it('carries no cause where none is given, whatever was done last (the guided replay)',()=>{
    const r=room();r.act('pointerdown');
    const got=r.ask(true);
    expect(got).toEqual(scene);expect('navigationCause' in got).toBe(false);
  });
  it('is not moved by anything but a press of the pointer or a key going down',()=>{
    const r=room();r.act('keydown');
    for(const name of ['pointermove','pointerup','keyup','click','wheel','scroll','popstate','focus'])r.act(name);
    expect(r.cause()).toBe('key');
  });
  it('leaves the ask\'s own four fields as they were and does not write on the scene it was given',()=>{
    const mine={...scene},got=withCause(mine,'pointer');
    expect(mine).toEqual(scene);expect(got).not.toBe(mine);
    expect(Object.keys(got)).toEqual(['screen','case','state','section','navigationCause']);
  });
  it('hears the page in the capture phase and without holding a scroll back',()=>{
    const how:Record<string,unknown>={};
    lastAct({addEventListener:(name:string,_:()=>void,options:AddEventListenerOptions)=>{how[name]=options}});
    expect(how).toEqual({keydown:{capture:true,passive:true},pointerdown:{capture:true,passive:true}});
  });
  it('is what entry.tsx sends: one watch on the window, and the ask built with the cause, none in the guided replay',()=>{
    const entry=readFileSync(new URL('./entry.tsx',import.meta.url),'utf8');
    expect(entry).toContain("const actOf=typeof window==='undefined'?()=>undefined:lastAct(window);");
    expect(entry).toContain("new CustomEvent('priorbeat:scene',{detail:withCause(scene,guideIndex>=0?undefined:actOf()),bubbles:true})");
    expect(entry.match(/new CustomEvent\('priorbeat:scene'/g)).toHaveLength(1);
    expect(entry).toContain('navigationCause?:NavigationCause');
  });
});
