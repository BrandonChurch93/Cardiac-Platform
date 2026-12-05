import {describe,expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {applyStep,decide,ladderFrom,meanFps,stepBelowFps,proposedLadder,remainingSteps,windowMs,type FallbackConfig,type FallbackLevel,type FallbackStep} from './rate-fallback';

const cfg:FallbackConfig={minFps:config.perf.minFps,probeFrames:config.perf.probeFrames,ladder:ladderFrom(config.perf)};
const start:FallbackLevel={pixelRatio:1.5,reflectionPx:384};
const run=(ms:number,n:number)=>Array.from({length:n},()=>ms);

describe('the frame-rate fallback decision',()=>{
  it('reads its rate limits from the config and never names text',()=>{
    expect(cfg.minFps).toBe(30);expect(cfg.probeFrames).toBe(90);expect(windowMs(cfg)).toBe(3000);
    const kinds=new Set(remainingSteps(cfg,start).map(s=>s.kind));
    expect([...kinds]).toEqual(['pixel-ratio','reflection-size']);
  });
  it('orders every pixel-ratio step before every reflection step, each strictly lower, numbered from one',()=>{
    const steps=remainingSteps(cfg,start);
    expect(steps).toEqual([
      {step:1,kind:'pixel-ratio',from:1.5,to:1},{step:2,kind:'pixel-ratio',from:1,to:.75},{step:3,kind:'pixel-ratio',from:.75,to:.5},
      {step:4,kind:'reflection-size',from:384,to:256},{step:5,kind:'reflection-size',from:256,to:192},{step:6,kind:'reflection-size',from:192,to:128}]);
    const lastRatio=steps.map(s=>s.kind).lastIndexOf('pixel-ratio'),firstFloor=steps.findIndex(s=>s.kind==='reflection-size');
    expect(lastRatio).toBeLessThan(firstFloor);
    for(const s of steps)expect(s.to).toBeLessThan(s.from);
  });
  it('skips ratios the device never had, and sorts and de-duplicates an untidy ladder',()=>{
    expect(remainingSteps(cfg,{pixelRatio:1,reflectionPx:384}).map(s=>s.to)).toEqual([.75,.5,256,192,128]);
    const untidy={...cfg,ladder:{pixelRatios:[.5,1,1,Number.NaN,-1,.75],reflectionPx:[128,512,256,256],minIntervals:5,toleranceMs:1,confirmWindows:2}};
    expect(remainingSteps(untidy,start).map(s=>[s.kind,s.to])).toEqual([
      ['pixel-ratio',1],['pixel-ratio',.75],['pixel-ratio',.5],['reflection-size',256],['reflection-size',128]]);
  });
  it('waits for a whole window: probeFrames intervals, or the time those take at the minimum rate with enough intervals',()=>{
    expect(decide(run(500,4),cfg,start).ready).toBe(false);
    expect(decide(run(500,5),cfg,start).ready).toBe(false); // 2.5 s
    // A whole slow window. It is the first one under the rate, so no step yet; as the second in a row it takes the step.
    expect(decide(run(500,6),cfg,start)).toMatchObject({ready:true,fps:2,under:true,exhausted:false,next:null});
    expect(decide(run(500,6),cfg,start,0,1)).toMatchObject({ready:true,fps:2,under:true,exhausted:false,next:{step:1,kind:'pixel-ratio',from:1.5,to:1}});
    expect(decide(run(1000/60,89),cfg,start).ready).toBe(false);
    expect(decide(run(1000/60,90),cfg,start)).toMatchObject({ready:true,under:false,next:null,exhausted:false});
    expect(decide([4000],cfg,start).ready).toBe(false);
    expect(decide([],cfg,start)).toEqual({ready:false,fps:null,under:false,next:null,exhausted:false});
  });
  it('holds at the minimum rate and above, at any refresh rate, and steps under it beyond the timer slack',()=>{
    for(const hz of [29.97,30,59.94,60,90,120,144,240])expect(decide(run(1000/hz,90),cfg,start).under).toBe(false);
    // A 30 Hz screen: intervals a hair either side of 33.33 ms are not a drop.
    expect(decide(Array.from({length:90},(_,i)=>1000/30+(i%2?.1:-.05)),cfg,start).under).toBe(false);
    expect(decide(run(1000/29,90),cfg,start).under).toBe(true);
    expect(decide(run(1000/30+1.01,90),cfg,start).under).toBe(true);
    expect(decide(run(1000/29.9,90),{...cfg,ladder:{...cfg.ladder,toleranceMs:0}},start).under).toBe(true);
  });
  it('takes each ladder value from perf.fallback when the config gives it, the proposed value when it does not',()=>{
    expect(ladderFrom({})).toEqual(proposedLadder);expect(ladderFrom(undefined)).toEqual(proposedLadder);
    expect(ladderFrom({fallback:{pixelRatios:[1.25,1],reflectionPx:'no',minIntervals:8,toleranceMs:0}}))
      .toEqual({pixelRatios:[1.25,1],reflectionPx:proposedLadder.reflectionPx,minIntervals:8,toleranceMs:0,confirmWindows:proposedLadder.confirmWindows});
    expect(ladderFrom({fallback:{confirmWindows:3}}).confirmWindows).toBe(3);
    for(const bad of [0,-1,1.5,'2',null,Number.NaN])expect(ladderFrom({fallback:{confirmWindows:bad}}).confirmWindows).toBe(proposedLadder.confirmWindows);
    // The config in use gives every value.
    expect(config.perf.fallback.confirmWindows).toBe(2);expect(cfg.ladder).toEqual({pixelRatios:[1,.75,.5],reflectionPx:[256,192,128],minIntervals:5,toleranceMs:1,confirmWindows:2});
  });
  it('takes a step only when perf.fallback.confirmWindows windows in a row were under the rate',()=>{
    const slow=run(500,6),first={step:1,kind:'pixel-ratio',from:1.5,to:1};
    // The config's 2: the first under window waits, the second steps, and so does any later one in the same row.
    expect(decide(slow,cfg,start,0,0)).toMatchObject({ready:true,under:true,next:null,exhausted:false});
    expect(decide(slow,cfg,start,0,1).next).toEqual(first);expect(decide(slow,cfg,start,0,5).next).toEqual(first);
    const three={...cfg,ladder:{...cfg.ladder,confirmWindows:3}},one={...cfg,ladder:{...cfg.ladder,confirmWindows:1}};
    expect(decide(slow,three,start,0,1).next).toBeNull();expect(decide(slow,three,start,0,2).next).toEqual(first);
    expect(decide(slow,one,start).next).toEqual(first);
    // A window that holds the rate never steps, whatever came before it. A window that is not whole decides nothing.
    expect(decide(run(1000/60,90),cfg,start,0,7)).toMatchObject({ready:true,under:false,next:null});
    expect(decide(run(500,5),cfg,start,0,7)).toMatchObject({ready:false,under:false,next:null});
    // Nothing left to give up is said at once, confirmed or not.
    expect(decide(slow,cfg,{pixelRatio:.5,reflectionPx:128},6,0)).toMatchObject({under:true,next:null,exhausted:true});
  });
  it('uses the mean interval of the window, which is its frames over its time',()=>{
    expect(meanFps([10,30])).toBe(50);expect(meanFps([Number.NaN,0,-4,Infinity])).toBeNull();
    expect(decide([...run(200,20),...run(10,5)],cfg,start)).toMatchObject({ready:true,under:true});
    expect(decide(run(20,90),cfg,start).fps).toBeCloseTo(50,9);
    // Stated, not hidden: a mean counts a stall in full. In a 90-interval window at 60 Hz, one stall of
    // about 1.6 s or more reads as under the minimum; shorter ones do not.
    expect(decide([...run(1000/60,89),1500],cfg,start).under).toBe(false);
    expect(decide([...run(1000/60,89),1700],cfg,start).under).toBe(true);
  });
  it('reports the rate under which it steps: the minimum less the timer slack',()=>{
    expect(stepBelowFps(cfg)).toBeCloseTo(1000/(1000/30+1),12);expect(stepBelowFps(cfg)).toBeGreaterThan(29.1);expect(stepBelowFps(cfg)).toBeLessThan(cfg.minFps);
    expect(stepBelowFps({...cfg,ladder:{...cfg.ladder,toleranceMs:0}})).toBe(30);
    const edge=1000/stepBelowFps(cfg);
    expect(decide(run(edge-.001,90),cfg,start).under).toBe(false);expect(decide(run(edge+.001,90),cfg,start).under).toBe(true);
  });
  it('walks the whole ladder in order under a rate that never recovers, then reports it has nothing left',()=>{
    let level=start;const log:FallbackStep[]=[];
    for(let i=0;i<10;i++){
      const d=decide(run(400,8),cfg,level,log.length,1);expect(d.ready&&d.under).toBe(true);
      if(!d.next){expect(d.exhausted).toBe(true);break;}
      log.push(d.next);level=applyStep(level,d.next);
    }
    expect(log.map(s=>s.step)).toEqual([1,2,3,4,5,6]);
    expect(log.map(s=>s.kind)).toEqual(['pixel-ratio','pixel-ratio','pixel-ratio','reflection-size','reflection-size','reflection-size']);
    for(let i=1;i<log.length;i++)if(log[i].kind===log[i-1].kind)expect(log[i].from).toBe(log[i-1].to);
    expect(level).toEqual({pixelRatio:.5,reflectionPx:128});
    expect(decide(run(400,8),cfg,level,log.length)).toMatchObject({next:null,exhausted:true});
  });
  it('stops stepping as soon as the rate holds, and never steps back up',()=>{
    const after=applyStep(start,decide(run(100,30),cfg,start,0,1).next!);
    expect(after).toEqual({pixelRatio:1,reflectionPx:384});
    expect(decide(run(1000/60,90),cfg,after,1)).toMatchObject({ready:true,under:false,next:null});
    expect(remainingSteps(cfg,after,1).every(s=>s.to<s.from)).toBe(true);
  });
  it('is pure: same input, same output, input untouched',()=>{
    const intervals=Object.freeze(run(500,6)),level=Object.freeze({...start}),frozen={...cfg,ladder:Object.freeze({...proposedLadder,pixelRatios:Object.freeze([...proposedLadder.pixelRatios]),reflectionPx:Object.freeze([...proposedLadder.reflectionPx])})};
    expect(decide(intervals,frozen,level)).toEqual(decide(intervals,frozen,level));
  });
  it('refuses settings it cannot decide with',()=>{
    expect(()=>decide([],{...cfg,minFps:0},start)).toThrow(RangeError);
    expect(()=>decide([],{...cfg,probeFrames:1.5},start)).toThrow(RangeError);
    expect(()=>remainingSteps(cfg,{pixelRatio:0,reflectionPx:384})).toThrow(RangeError);
    expect(()=>remainingSteps({...cfg,ladder:{...proposedLadder,minIntervals:0}},start)).toThrow(RangeError);
    expect(()=>decide([],{...cfg,ladder:{...proposedLadder,toleranceMs:-1}},start)).toThrow(RangeError);
    for(const bad of [0,1.5,Number.NaN])expect(()=>decide([],{...cfg,ladder:{...proposedLadder,confirmWindows:bad}},start)).toThrow(RangeError);
  });
});
