import {describe,expect,it} from 'vitest';
import {LAYERS,beatControls} from './beat-controls';
import {BEAT_LENGTH_MS} from './beat-length';

/** The beat's length in these tests is the heart's one number, never a rounded copy. */
const BEAT=BEAT_LENGTH_MS;

const none={transport:false,layers:false,time:false};
describe('the time controls of the heart\'s clock',()=>{
  it('starts running at full speed unless told otherwise, with every layer on',()=>{
    expect(beatControls(BEAT).state()).toEqual({playing:true,speed:1,layersOff:[]});
    expect(beatControls(BEAT,{playing:false,speed:.25}).state()).toEqual({playing:false,speed:.25,layersOff:[]});
  });
  it('pause stops scene time and play starts it again',()=>{
    const c=beatControls(BEAT);
    expect(c.apply({transport:'pause',positionMs:212,speed:1})).toEqual({transport:true,layers:false,time:true,seekSeconds:.212});
    expect(c.playing()).toBe(false);c.frame(1000);c.frame(1100);expect(c.seconds(1100)).toBeCloseTo(.212,12);
    expect(c.apply({transport:'pause',positionMs:212,speed:1})).toEqual({transport:false,layers:false,time:true,seekSeconds:.212});
    expect(c.apply({transport:'play',positionMs:212,speed:1})).toEqual({transport:true,layers:false,time:true,seekSeconds:.212});
    // The clock starts at the first animation callback after the event, as the page's beat line does.
    expect(c.seconds(1150)).toBeCloseTo(.212,12);c.frame(1200);expect(c.seconds(1200)).toBeCloseTo(.212,12);expect(c.seconds(1300)).toBeCloseTo(.312,12);
  });
  it('speed multiplies scene time: a quarter, a half, one',()=>{
    const c=beatControls(BEAT);c.frame(0);
    expect(c.apply({speed:.25},2)).toEqual({transport:true,layers:false,time:true});
    // The first event gave no position: the clock goes on from the heart's own time, 2 s here, at the next callback.
    c.frame(100);c.frame(300);expect(c.seconds()).toBeCloseTo(2+.05,12);
    // A new speed counts from the last callback before it.
    c.apply({speed:.5});expect(c.seconds(500)).toBeCloseTo(2.05+.1,12);c.frame(500);
    c.apply({speed:1});expect(c.seconds(700)).toBeCloseTo(2.15+.2,12);expect(c.apply({speed:1})).toEqual({transport:false,layers:false,time:true});
  });
  it('is worked from real time, not from a sum of steps: one long step and many short ones end at the same time',()=>{
    const long=beatControls(BEAT),short=beatControls(BEAT);
    for(const c of [long,short]){c.apply({transport:'play',positionMs:212,speed:.25});c.frame(5000);}
    for(let i=1;i<=180;i++)short.frame(5000+i*1000/60);
    long.frame(8000);
    expect(long.seconds()).toBeCloseTo(.212+.75,12);expect(short.seconds()).toBeCloseTo(long.seconds(),9);
    // 212 ms and three seconds at a quarter speed: 129 ms into the next beat, in whole ms.
    expect(Math.round(long.seconds()*1000%BEAT)).toBe(129);
  });
  it('a pause that gives no position holds the time reached at the last callback, and play goes on from there',()=>{
    const c=beatControls(BEAT);c.apply({transport:'play',positionMs:100,speed:.5});c.frame(0);c.frame(400);
    c.apply({transport:'pause'});c.frame(900);expect(c.seconds()).toBeCloseTo(.3,12);
    c.apply({transport:'play'});c.frame(1000);c.frame(1200);expect(c.seconds()).toBeCloseTo(.4,12);
  });
  it('stays with a beat line that wraps on the same number for ten minutes at full speed with no event',()=>{
    // The beat line's own rule, as src/app/beat.ts steps it: position = (position + (now - last) x speed) % duration, on every
    // animation callback after the first, which only sets `last`. Here on a 60 Hz screen for ten minutes: 36,000 callbacks.
    const line=(duration:number)=>{let position=0,last=0;return {tick(now:number){if(last)position=(position+(now-last)*1)%duration;last=now;},at:()=>position};};
    const same=line(BEAT),rounded=line(Math.round(BEAT)),c=beatControls(BEAT);
    c.apply({transport:'play',positionMs:0,speed:1});
    let now=7000;
    for(let i=0;i<=36000;i++){now=7000+i*1000/60;same.tick(now);rounded.tick(now);c.frame(now);}
    const apart=(a:number,b:number,beat:number)=>{const d=Math.abs(a-b)%beat;return Math.min(d,beat-d);};
    const heart=c.seconds()*1000%BEAT;
    // Less than one drawn frame apart is the requirement (33.3 ms); with one number they are together to a millionth of a ms.
    expect(apart(heart,same.at(),BEAT)).toBeLessThan(1e-6);
    // What the requirement guards against: a beat line that wraps on the rounded 833 is 240 ms away by then (0.33 ms a beat, 720 beats).
    expect(apart(heart,rounded.at(),BEAT)).toBeGreaterThan(200);
  });
  it('stays with the page\'s beat line through any order of play, pause, scrub, speed change, slow frames and a hidden tab',()=>{
    // The beat line as src/app/beat.ts runs it, sending the events it sends. It steps only while playing; a pause and a play report
    // the position in whole ms; a scrub pauses first.
    const c=beatControls(BEAT);let position=212,speed=.25,playing=false,last=0,now=1000,worst=0,callbacks=0;
    const line={
      tick(t:number){if(!playing)return;if(last)position=(position+(t-last)*speed)%BEAT;last=t;},
      play(on:boolean){last=0;playing=on;c.apply({transport:on?'play':'pause',positionMs:Math.round(position),speed});},
      seek(ms:number){line.play(false);position=Math.min(BEAT,Math.max(0,ms));c.apply({positionMs:position});},
      setSpeed(v:number){speed=v;c.apply({speed:v});}};
    const callback=(after:number)=>{
      now+=after;line.tick(now);c.frame(now);callbacks++;
      const d=Math.abs(c.seconds()*1000%BEAT-position)%BEAT,apart=Math.min(d,BEAT-d);worst=Math.max(worst,apart);
      // The requirement: within one drawn frame at the current speed.
      expect(apart,`callback ${callbacks}`).toBeLessThan(1000/30*speed);
    };
    let seed=20261204;const next=(n:number)=>{seed=(seed*1103515245+12345)%2147483648;return seed%n;};
    line.play(true);
    for(let step=0;step<3000;step++){
      const what=next(12);
      if(what<6)for(let i=next(5)+1;i>0;i--)callback(1000/60);
      else if(what===6)callback(200+next(1500));               // a slow frame
      else if(what===7)callback(5000+next(60000));             // a hidden tab: no callback for up to a minute
      else if(what===8)line.play(!playing);
      else if(what===9)line.seek(next(900)-30);                // a scrub, past either end too
      else line.setSpeed([.25,.5,1][next(3)]);
    }
    expect(callbacks).toBeGreaterThan(4000);
    // In fact they are never further apart than the page's own rounding of a pause or a play to whole ms.
    expect(worst).toBeLessThanOrEqual(.5+1e-6);
  });
  it('a scrub sets the time in the beat and neither starts nor stops the clock',()=>{
    const c=beatControls(BEAT);
    expect(c.apply({positionMs:400})).toEqual({transport:false,layers:false,time:true,seekSeconds:.4});expect(c.playing()).toBe(true);
    c.apply({transport:'pause'});expect(c.apply({positionMs:0})).toEqual({transport:false,layers:false,time:true,seekSeconds:0});expect(c.playing()).toBe(false);
  });
  it('holds a scrub inside the beat: under 0 is 0, past the end is the end',()=>{
    const c=beatControls(BEAT);
    expect(c.apply({positionMs:-5}).seekSeconds).toBe(0);expect(c.apply({positionMs:5000}).seekSeconds).toBe(BEAT/1000);expect(c.apply({positionMs:833}).seekSeconds).toBe(.833);
  });
  it('ignores what is not a control: no detail, wrong types, speeds of 0, below 0, above 1 or not a number',()=>{
    const c=beatControls(BEAT);
    for(const detail of [undefined,null,7,'play',{},{transport:'stop'},{speed:0},{speed:-1},{speed:2},{speed:NaN},{speed:'0.5'},{positionMs:'12'},{positionMs:Infinity},
      {layer:'Fat'},{layer:'Fat',enabled:'no'},{layer:'muscle',enabled:false},{layer:'fat',enabled:false}])
      expect(c.apply(detail),JSON.stringify(detail)).toEqual(none);
    expect(c.state()).toEqual({playing:true,speed:1,layersOff:[]});
  });
  it('keeps which of the five layers are switched off, in the kit\'s order, and nothing else about them',()=>{
    const c=beatControls(BEAT);expect(LAYERS).toEqual(['Wave','Scar','Channels','Vessels','Fat']);
    expect(c.apply({layer:'Fat',enabled:false})).toEqual({transport:false,layers:true,time:false});
    expect(c.apply({layer:'Wave',enabled:false})).toEqual({transport:false,layers:true,time:false});
    expect(c.apply({layer:'Wave',enabled:false})).toEqual(none);
    expect(c.state().layersOff).toEqual(['Wave','Fat']);
    expect(c.apply({layer:'Fat',enabled:true})).toEqual({transport:false,layers:true,time:false});expect(c.apply({layer:'Scar',enabled:true})).toEqual(none);
    expect(c.state()).toEqual({playing:true,speed:1,layersOff:['Wave']});
  });
  it('takes the layer switch alone of an event, and leaves the clock as it is',()=>{
    const c=beatControls(BEAT);c.frame(1000);c.frame(1016);
    expect(c.layer({layer:'Scar',enabled:false,transport:'pause',positionMs:300,speed:.25})).toBe(true);
    expect(c.state()).toEqual({playing:true,speed:1,layersOff:['Scar']});expect(c.following()).toBe(false);
    expect(c.layer({layer:'Scar',enabled:false})).toBe(false);
    for(const detail of [undefined,null,7,'Scar',{},{layer:'Scar'},{layer:'Scar',enabled:'no'},{layer:'muscle',enabled:false},{transport:'pause',positionMs:300,speed:.25}])
      expect(c.layer(detail),JSON.stringify(detail)).toBe(false);
    expect(c.state()).toEqual({playing:true,speed:1,layersOff:['Scar']});expect(c.following()).toBe(false);
    expect(c.layer({layer:'Scar',enabled:true})).toBe(true);expect(c.state().layersOff).toEqual([]);
  });
  it('gives out a copy of its state, not the state',()=>{
    const c=beatControls(BEAT),s=c.state();s.playing=false;s.layersOff.push('Fat');expect(c.state()).toEqual({playing:true,speed:1,layersOff:[]});
  });
});
