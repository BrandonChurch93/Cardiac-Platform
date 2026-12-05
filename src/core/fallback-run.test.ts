import {describe,expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {LEAST_INTERVAL_MS,fallbackRun} from './fallback-run';
import {ladderFrom,type FallbackStep} from './rate-fallback';

const cfg={minFps:config.perf.minFps,probeFrames:config.perf.probeFrames,ladder:ladderFrom(config.perf)};
function scene(reflection:number|null=384,pixelRatio=1.5){
  const state={pixelRatio,reflection,frame:0,applied:[] as FallbackStep[]};
  const run=fallbackRun(cfg,{level:()=>({pixelRatio:state.pixelRatio,reflectionPx:state.reflection}),
    apply(step){state.applied.push(step);if(step.kind==='pixel-ratio')state.pixelRatio=step.to;else state.reflection=step.to;return ++state.frame*100;}});
  let now=1000;
  /** `n` animated callbacks `ms` apart; `workMs` of work that is not the scene's load ran in each of them. */
  const feed=(ms:number,n:number,workMs=0)=>{for(let i=0;i<n;i++){now+=ms;run.frame(now,true,pending);pending=workMs;}};let pending=0;
  return {state,run,feed,skip:(ms:number)=>{now+=ms;}};
}

describe('the frame-rate fallback in the scene loop',()=>{
  it('logs nothing while the rate holds',()=>{
    const s=scene();s.run.frame(1000,true);s.feed(1000/60,600);
    expect(s.run.log).toEqual([]);expect(s.state.applied).toEqual([]);
  });
  it('lowers the pixel ratio to the end before it touches the reflection, and logs each step once, in order',()=>{
    const s=scene();s.run.frame(1000,true);s.feed(250,400);
    expect(s.run.log.map(e=>[e.step,e.kind,e.from,e.to])).toEqual([
      [1,'pixel-ratio',1.5,1],[2,'pixel-ratio',1,.75],[3,'pixel-ratio',.75,.5],
      [4,'reflection-size',384,256],[5,'reflection-size',256,192],[6,'reflection-size',192,128]]);
    expect(s.run.log.map(e=>e.atFrame)).toEqual([100,200,300,400,500,600]);
    expect(s.state.applied).toHaveLength(6);expect(s.state).toMatchObject({pixelRatio:.5,reflection:128});
  });
  it('takes a step only after two windows in a row under the rate (perf.fallback.confirmWindows)',()=>{
    expect(cfg.ladder.confirmWindows).toBe(2);
    // The first window: six intervals of 500 ms. Under, and no step. The second: the callback that begins it, then six more.
    const s=scene();s.run.frame(1000,true);s.feed(500,6);expect(s.run.log).toEqual([]);
    s.feed(500,6);expect(s.run.log).toEqual([]);s.feed(500,1);
    expect(s.run.log.map(e=>[e.step,e.kind,e.from,e.to])).toEqual([[1,'pixel-ratio',1.5,1]]);
    // One slow window and then a window that holds the rate: nothing, and the count starts again, so one more slow window is not enough.
    const t=scene();t.run.frame(1000,true);t.feed(500,6);t.feed(1000/60,91);t.feed(500,7);expect(t.run.log).toEqual([]);
    t.feed(500,7);expect(t.run.log).toHaveLength(1);
  });
  it('starts a new window after every step: no interval from before a step is used again, and the count of slow windows starts again',()=>{
    const s=scene();s.run.frame(1000,true);s.feed(500,13);
    expect(s.run.log).toHaveLength(1);
    // Fast from here on. Had the slow intervals been kept, their sum alone would end the next window as slow.
    s.feed(1000/60,300);expect(s.run.log).toHaveLength(1);
    // After a step the next step needs two whole windows of its own: one is not enough.
    const again=scene();again.run.frame(1000,true);again.feed(500,13);again.feed(500,7);expect(again.run.log).toHaveLength(1);
    again.feed(500,6);expect(again.run.log).toHaveLength(1);
    again.feed(500,1);expect(again.run.log).toHaveLength(2);
  });
  it('forgets the window whenever the animated run is broken, so a hidden page is never read as a slow one',()=>{
    const s=scene();s.run.frame(1000,true);s.feed(1000/60,40);
    s.skip(600000);s.run.frame(601000,false);s.skip(16);s.feed(1000/60,200);
    expect(s.run.log).toEqual([]);
    const t=scene();t.run.frame(1000,true);t.feed(500,5);t.run.restart();t.feed(500,6);t.feed(500,7);expect(t.run.log).toEqual([]);
    t.feed(500,1);expect(t.run.log).toHaveLength(1);
  });
  it('a break between two slow windows starts the count again: they are not in a row',()=>{
    const s=scene();s.run.frame(1000,true);s.feed(500,6);s.run.restart();s.feed(500,7);expect(s.run.log).toEqual([]);
    s.feed(500,7);expect(s.run.log).toHaveLength(1);
    const hidden=scene();hidden.run.frame(1000,true);hidden.feed(500,6);hidden.skip(500);hidden.run.frame(4500,false);hidden.feed(500,7);expect(hidden.run.log).toEqual([]);
  });
  it('takes the ms of work that is not the scene\'s load off the interval it fell in, and keeps those callbacks in the window',()=>{
    // 40 ms apart, 25 a second: under the rate, and it steps.
    const plain=scene();plain.run.frame(1000,true);plain.feed(40,200);expect(plain.run.log.length).toBeGreaterThan(0);
    // The same 40 ms with 10 ms of envelope work in every callback: 30 ms of the scene's own, 33 a second. No step.
    const worked=scene();worked.run.frame(1000,true);worked.feed(40,2000,10);expect(worked.run.log).toEqual([]);
    // A slow machine: 250 ms apart with 8 ms of envelope work in every callback is still slow, and steps after two windows. With the
    // work's callbacks kept out of the window, as before, it never had a whole window and never stepped.
    // 242 ms of the scene's own a callback: a window is 13 intervals, and the callback after it begins the next. Two windows: 27 callbacks.
    const slow=scene();slow.run.frame(1000,true);slow.feed(250,26,8);expect(slow.run.log).toEqual([]);
    slow.feed(250,1,8);expect(slow.run.log.map(e=>[e.step,e.kind,e.to])).toEqual([[1,'pixel-ratio',1]]);
    // And two more windows for the next step: 28 callbacks.
    slow.feed(250,27,8);expect(slow.run.log).toHaveLength(1);slow.feed(250,1,8);expect(slow.run.log).toHaveLength(2);
  });
  it('counts an interval the work was longer than as next to nothing, never as less than nothing, and never drops it',()=>{
    expect(LEAST_INTERVAL_MS).toBeGreaterThan(0);expect(LEAST_INTERVAL_MS).toBeLessThan(.01);
    const s=scene();s.run.frame(1000,true);s.feed(20,89,50);
    // 89 intervals so far, all counted: the ninetieth makes the window, and it is not under the rate.
    // Had they been dropped, the slow callbacks that follow would have made two slow windows by their thirteenth. They make one.
    s.feed(500,1,0);s.feed(500,13);expect(s.run.log).toEqual([]);s.feed(500,1);expect(s.run.log).toHaveLength(1);
    // Work given as nonsense takes nothing off: the same steps at the same callbacks as with no work at all.
    const odd=scene(),plain=scene();odd.run.frame(1000,true);plain.run.frame(1000,true);
    for(const w of [Number.NaN,-5,Infinity]){odd.feed(500,5,w);plain.feed(500,5);}
    expect(odd.run.log).toHaveLength(1);expect(odd.run.log).toEqual(plain.run.log);
  });
  it('takes and logs no reflection step while no reflection is drawn, and takes them once one is',()=>{
    const s=scene(null);s.run.frame(1000,true);s.feed(250,400);
    expect(s.run.log.map(e=>e.kind)).toEqual(['pixel-ratio','pixel-ratio','pixel-ratio']);
    s.state.reflection=384;s.feed(250,13);
    expect(s.run.log.map(e=>[e.step,e.kind,e.to]).slice(3)).toEqual([[4,'reflection-size',256]]);
  });
  it('never raises anything and never names text',()=>{
    const s=scene();s.run.frame(1000,true);s.feed(250,400);s.feed(1000/120,2000);
    expect(s.run.log).toHaveLength(6);
    for(const e of s.run.log){expect(e.to).toBeLessThan(e.from);expect(['pixel-ratio','reflection-size']).toContain(e.kind);
      expect(Object.keys(e)).toEqual(['step','kind','from','to','atFrame']);}
  });
});
