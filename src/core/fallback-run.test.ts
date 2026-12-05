import {describe,expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {fallbackRun} from './fallback-run';
import {ladderFrom,type FallbackStep} from './rate-fallback';

const cfg={minFps:config.perf.minFps,probeFrames:config.perf.probeFrames,ladder:ladderFrom(config.perf)};
function scene(reflection:number|null=384,pixelRatio=1.5){
  const state={pixelRatio,reflection,frame:0,applied:[] as FallbackStep[]};
  const run=fallbackRun(cfg,{level:()=>({pixelRatio:state.pixelRatio,reflectionPx:state.reflection}),
    apply(step){state.applied.push(step);if(step.kind==='pixel-ratio')state.pixelRatio=step.to;else state.reflection=step.to;return ++state.frame*100;}});
  let now=1000;
  const feed=(ms:number,n:number)=>{for(let i=0;i<n;i++){now+=ms;run.frame(now,true);}};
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
  it('starts a new window after every step: no interval from before a step is used again',()=>{
    const s=scene();s.run.frame(1000,true);s.feed(500,6);
    expect(s.run.log).toHaveLength(1);
    // Fast from here on. Had the six slow intervals been kept, their sum alone would end the next window as slow.
    s.feed(1000/60,300);expect(s.run.log).toHaveLength(1);
    // The window after a step needs its own full length: five more slow intervals are not enough, the sixth is.
    const again=scene();again.run.frame(1000,true);again.feed(500,6);again.feed(500,6);expect(again.run.log).toHaveLength(1);
    again.feed(500,1);expect(again.run.log).toHaveLength(2);
  });
  it('forgets the window whenever the animated run is broken, so a hidden page is never read as a slow one',()=>{
    const s=scene();s.run.frame(1000,true);s.feed(1000/60,40);
    s.skip(600000);s.run.frame(601000,false);s.skip(16);s.feed(1000/60,200);
    expect(s.run.log).toEqual([]);
    const t=scene();t.run.frame(1000,true);t.feed(500,5);t.run.restart();t.feed(500,6);expect(t.run.log).toEqual([]);
    t.feed(500,1);expect(t.run.log).toHaveLength(1);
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
