import {describe,expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {POINTER_IMAGE} from './pointer-image';
import {settingsFrom} from './pointer-light-run';
import {POINTER_RING,RING_RATE,alongArc,blendedNormal,mmPerPx,noRingRate,pointerRingRun,ringNormal,ringRate,shortShare,type RingRate,type Vec} from './pointer-ring';

/** THE RING, its decisions (lead, 8:54, 10:32 and 10:56 AM MT, 5 December 2026). kit/02-SUBJECT.md line 41: "Over tissue the ring
 * lies on the surface and lights it softly." Nothing here has a page, a renderer or a scene. */
const LIMIT=1000/config.perf.minFps;
/** A sequence of numbers from -1 to 1 that is the same at every run. */
const noise=(seed:number)=>{let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/0x80000000-1;};};
const run=(gaps:Iterable<number>,from:RingRate=noRingRate())=>{let state=from,changes=0;const seen:boolean[]=[];
  for(const gap of gaps){const next=ringRate(state,gap,LIMIT);if(next.on!==state.on)changes++;state=next;seen.push(next.on);}
  return {state,changes,seen};};
const times=<T>(n:number,of:(i:number)=>T)=>Array.from({length:n},(_,i)=>of(i));
const len=(v:Vec)=>Math.hypot(v[0],v[1],v[2]);
const unit=(v:Vec):Vec=>{const l=len(v);return [v[0]/l,v[1]/l,v[2]/l];};
const dot=(a:Vec,b:Vec)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

describe('the ring\'s rate: who carries the ring',()=>{
  it('reads its limit from the config\'s own least rate, and names its count and its band',()=>{
    expect(config.perf.minFps).toBeGreaterThan(0);
    expect(Number.isInteger(RING_RATE.pictures)&&RING_RATE.pictures>1).toBe(true);
    expect(RING_RATE.band).toBeGreaterThan(0);expect(RING_RATE.band).toBeLessThan(1);
  });
  it('a page at the config\'s own rate with a millisecond of jitter changes hands at most once',()=>{
    const JITTER_MS=1,PICTURES=3000;
    for(const seed of times(40,i=>i+1)){
      const next=noise(seed);
      expect(run(times(PICTURES,()=>LIMIT+JITTER_MS*next())).changes,'seed '+seed).toBeLessThanOrEqual(1);
      // And the same from a page that already had the ring.
      const again=noise(seed+1000);
      expect(run(times(PICTURES,()=>LIMIT+JITTER_MS*again()),{gaps:times(RING_RATE.pictures,()=>LIMIT/2),on:true}).changes,'seed '+seed+', on').toBeLessThanOrEqual(1);
    }
    // The worst order of that jitter: late, late, ..., early, early, ..., over and over.
    for(const stretch of [1,2,3,RING_RATE.pictures,RING_RATE.pictures*2,50])
      expect(run(times(PICTURES,i=>LIMIT+(Math.floor(i/stretch)%2?JITTER_MS:-JITTER_MS))).changes,'stretch '+stretch).toBeLessThanOrEqual(1);
  });
  it('the image carries the ring until enough pictures are measured; then a page at the screen\'s rate has it',()=>{
    const fast=run(times(RING_RATE.pictures*3,()=>1000/config.perf.targetFps));
    expect(fast.seen.slice(0,RING_RATE.pictures-1).every(on=>!on)).toBe(true);
    expect(fast.seen[RING_RATE.pictures-1]).toBe(true);
    expect(fast.changes).toBe(1);expect(fast.state.gaps.length).toBe(RING_RATE.pictures);
  });
  it('a page under the rate never has it, and one that falls under gives it back within the count',()=>{
    expect(run(times(500,()=>LIMIT*1.5)).seen.some(on=>on)).toBe(false);
    const fell=run(times(RING_RATE.pictures,()=>LIMIT*1.5),run(times(RING_RATE.pictures,()=>LIMIT/2)).state);
    expect(fell.state.on).toBe(false);expect(fell.changes).toBe(1);
    // One slow picture among fast ones takes nothing away.
    const hiccup=run([LIMIT*(1+RING_RATE.band)*RING_RATE.pictures/2],run(times(RING_RATE.pictures,()=>1000/config.perf.targetFps)).state);
    expect(hiccup.state.on).toBe(true);
  });
  it('between the two edges of the band the ring stays where it is',()=>{
    const inside=LIMIT*(1+RING_RATE.band/2);
    expect(run(times(200,()=>inside)).state.on).toBe(false);
    expect(run(times(200,()=>inside),run(times(RING_RATE.pictures,()=>LIMIT/2)).state).state.on).toBe(true);
  });
  it('a gap that is no time starts the measure again, with the image',()=>{
    const on=run(times(RING_RATE.pictures,()=>LIMIT/2)).state;
    for(const bad of [Number.NaN,Infinity,-1]){const next=ringRate(on,bad,LIMIT);expect(next.on).toBe(false);expect(next.gaps).toEqual([]);}
    expect(ringRate(on,LIMIT/2,0).on).toBe(false);
  });
});

describe('the ring\'s lie',()=>{
  const eye:Vec=[0,0,1],least=POINTER_RING.leastShortShare;
  it('names its sizes from the page\'s own pointer image, and a least share between none and all',()=>{
    expect(POINTER_RING.radiusPx).toBe(POINTER_IMAGE.ringRadiusPx);expect(POINTER_RING.linePx).toBe(POINTER_IMAGE.ringPx);
    expect(POINTER_RING.bright).toBe(POINTER_IMAGE.bright);
    expect(least).toBeGreaterThan(0);expect(least).toBeLessThan(1);expect(POINTER_RING.towardEyeMm).toBeGreaterThan(0);
  });
  it('off the tissue it faces the eye: round',()=>{
    for(const toEye of [[0,0,1],[3,-2,5],[0,-7,0]] as Vec[]){
      const n=ringNormal(null,toEye,1);
      expect(len(n)).toBeCloseTo(1,12);expect(shortShare(n,unit(toEye))).toBeCloseTo(1,12);
      expect(shortShare(ringNormal([1,0,0],toEye,0),unit(toEye))).toBeCloseTo(1,12);
    }
  });
  it('on the tissue it lies in the surface\'s plane, on the eye\'s side, whichever way the normal was written',()=>{
    const surface=unit([.3,.2,.9]);
    for(const written of [surface,[-surface[0],-surface[1],-surface[2]],[surface[0]*40,surface[1]*40,surface[2]*40]] as Vec[]){
      const n=ringNormal(written,eye,1);
      for(const k of [0,1,2])expect(n[k]).toBeCloseTo(surface[k]!,12);
    }
  });
  it('its short axis never falls under the least share, at any slope of the surface',()=>{
    for(let i=0;i<=360;i++)for(const turn of [.25,.5,1]){
      const slope=i*Math.PI/360,around=i*2.399963,surface:Vec=[Math.sin(slope)*Math.cos(around),Math.sin(slope)*Math.sin(around),Math.cos(slope)];
      const n=ringNormal(surface,eye,turn),share=shortShare(n,eye);
      expect(len(n)).toBeCloseTo(1,10);
      expect(share,'slope '+i/2).toBeGreaterThanOrEqual(least-1e-9);
      // A surface that is not too steep is not touched; a steeper one is brought back to the least share, and leans the same way.
      if(turn===1&&Math.abs(Math.cos(slope))>=least)expect(share).toBeCloseTo(Math.abs(Math.cos(slope)),10);
      if(turn===1&&Math.abs(Math.cos(slope))<least-1e-9){
        expect(share).toBeCloseTo(least,10);
        if(Math.sin(slope)>1e-6){const side=Math.cos(slope)<0?-1:1;expect(Math.atan2(n[1]*side,n[0]*side)).toBeCloseTo(Math.atan2(surface[1],surface[0]),6);}
      }
    }
  });
  it('it turns from the one to the other steadily, with no jump',()=>{
    const surface=unit([.8,.1,.45]);let before=1;
    for(let i=0;i<=100;i++){
      const share=shortShare(ringNormal(surface,eye,i/100),eye);
      expect(share).toBeLessThanOrEqual(before+1e-12);
      expect(before-share).toBeLessThan(.03);
      before=share;
    }
    expect(before).toBeCloseTo(Math.max(least,dot(surface,eye)),10);
  });
  it('goes along the arc between two lies: the first itself at 0, the second itself at 1, equal steps of angle between',()=>{
    const a:Vec=[0,0,1],b:Vec=[Math.SQRT1_2,0,Math.SQRT1_2];
    expect(alongArc(a,b,0)).toEqual([0,0,1]);expect(alongArc(a,b,1)).toEqual([Math.SQRT1_2,0,Math.SQRT1_2]);expect(alongArc(a,b,-1)).toEqual([0,0,1]);expect(alongArc(a,b,2)).toEqual([...b]);
    for(let i=1;i<10;i++){
      const n=alongArc(a,b,i/10);
      expect(Math.hypot(...n)).toBeCloseTo(1,12);expect(Math.acos(n[2])).toBeCloseTo(i/10*Math.PI/4,12);expect(n[1]).toBe(0);
    }
    // The same lie twice: itself.
    expect(alongArc(a,a,.5)).toEqual([0,0,1]);
  });
  it('is sized in CSS px: a radius laid in the scene at any depth comes back as that many px',()=>{
    for(const [depth,fov,height] of [[400,30,800],[1200,35,1194],[250,22,844]] as const){
      const mm=POINTER_RING.radiusPx*mmPerPx(depth,fov,height);
      // A length across the eye's line at that depth, as a share of the picture's height, times its height in px.
      expect(mm/(2*depth*Math.tan(fov*Math.PI/360))*height).toBeCloseTo(POINTER_RING.radiusPx,10);
    }
    expect(mmPerPx(400,30,0)).toBe(0);
  });
});

describe('the surface\'s smoothed normal at the point met',()=>{
  // Four corners of a bent sheet, each with its own normal; two triangles that share the edge from corner 0 to corner 2.
  const P:Vec[]=[[0,0,0],[10,0,1],[10,10,0],[0,10,2]],N:Vec[]=[unit([0,0,1]),unit([.4,0,1]),unit([.2,.3,1]),unit([-.3,.1,1])];
  const tri=(a:number,b:number,c:number)=>({corners:[...P[a]!,...P[b]!,...P[c]!],normals:[...N[a]!,...N[b]!,...N[c]!]});
  const one=tri(0,1,2),two=tri(0,2,3);
  const at=(t:{corners:number[];normals:number[]},p:Vec)=>blendedNormal(t.corners,t.normals,p)!;
  const mixed=(a:Vec,b:Vec,k:number):Vec=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
  it('has length 1 and is the corner\'s own normal at each corner',()=>{
    for(const [t,ids] of [[one,[0,1,2]],[two,[0,2,3]]] as const)for(const id of ids){
      const n=at(t,P[id]!);
      expect(len(n)).toBeCloseTo(1,12);
      for(const k of [0,1,2])expect(n[k]).toBeCloseTo(N[id]![k]!,12);
    }
  });
  it('does not jump across an edge: the two triangles say one normal all along the edge they share',()=>{
    for(let i=0;i<=50;i++){
      const p=mixed(P[0]!,P[2]!,i/50),a=at(one,p),b=at(two,p);
      for(const k of [0,1,2])expect(a[k]).toBeCloseTo(b[k]!,10);
    }
  });
  it('does not jump at a vertex or near an edge: a small step is a small change',()=>{
    const STEP=1e-4,centre=(t:typeof one):Vec=>[0,1,2].map(k=>(t.corners[k]!+t.corners[3+k]!+t.corners[6+k]!)/3) as unknown as Vec;
    for(const [t,other] of [[one,two],[two,one]] as const){
      // From just inside one triangle, across the shared edge, to just inside the other.
      for(let i=0;i<=20;i++){
        const on=mixed(P[0]!,P[2]!,i/20),inside=mixed(on,centre(t),STEP),beyond=mixed(on,centre(other),STEP);
        const a=at(t,inside),b=at(other,beyond);
        expect(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])).toBeLessThan(STEP*10);
      }
    }
    // About the shared corner 0, a small circle: every normal is near the corner's own.
    for(let i=0;i<24;i++){
      const t=i%2?one:two,p=mixed(P[0]!,centre(t),STEP),n=at(t,p);
      expect(Math.hypot(n[0]-N[0]![0],n[1]-N[0]![1],n[2]-N[0]![2])).toBeLessThan(STEP*10);
    }
  });
  it('a point a hair off the triangle takes the edge\'s blend; a triangle with no area has no normal',()=>{
    const off=at(one,[5,-1e-7,.5]),on=at(one,[5,0,.5]);
    for(const k of [0,1,2])expect(off[k]).toBeCloseTo(on[k]!,6);
    expect(blendedNormal([0,0,0,1,1,1,2,2,2],one.normals,[1,1,1])).toBeNull();
    expect(blendedNormal(one.corners,[0,0,0,0,0,0,0,0,0],[5,2,.5])).toBeNull();
  });
});

describe('the ring between pictures: it comes, goes and turns in the config\'s Heart hover times',()=>{
  const settings=settingsFrom(config.motion,0),hover=config.motion.interactions.find(i=>i.n===9)!;
  const make=()=>pointerRingRun({inMs:settings.inMs,outMs:settings.outMs,ease:settings.ease});
  const ask=(now:number,more:Partial<{allowed:boolean;overCanvas:boolean;onTissue:boolean;reduced:boolean}>={})=>({now,allowed:true,overCanvas:true,onTissue:false,reduced:false,...more});
  it('reads the two times from the config\'s row',()=>{
    expect(settings.inMs).toBe((hover.ms as {in:number}).in);expect(settings.outMs).toBe((hover.ms as {out:number}).out);
    expect(settings.inMs).toBeGreaterThan(0);expect(settings.outMs).toBeGreaterThan(0);
  });
  it('comes at the canvas\'s edge in ms.in and goes in ms.out',()=>{
    const ring=make();
    expect(ring.frame(ask(0,{overCanvas:false})).level).toBe(0);
    expect(ring.frame(ask(1000)).level).toBe(0);
    const half=ring.frame(ask(1000+settings.inMs/2)).level;expect(half).toBeGreaterThan(0);expect(half).toBeLessThan(1);
    expect(ring.moving(1000+settings.inMs/2)).toBe(true);
    expect(ring.frame(ask(1000+settings.inMs)).level).toBe(1);expect(ring.moving(1000+settings.inMs)).toBe(false);
    expect(ring.frame(ask(5000,{overCanvas:false})).level).toBe(1);
    const going=ring.frame(ask(5000+settings.outMs/2,{overCanvas:false})).level;expect(going).toBeGreaterThan(0);expect(going).toBeLessThan(1);
    expect(ring.frame(ask(5000+settings.outMs,{overCanvas:false})).level).toBe(0);
  });
  it('turns to the surface in ms.in and back to the eye in ms.out',()=>{
    const ring=make();ring.frame(ask(0));expect(ring.frame(ask(1000)).turn).toBe(0);
    expect(ring.frame(ask(2000,{onTissue:true})).turn).toBe(0);
    const mid=ring.frame(ask(2000+settings.inMs/2,{onTissue:true})).turn;expect(mid).toBeGreaterThan(0);expect(mid).toBeLessThan(1);
    expect(ring.frame(ask(2000+settings.inMs,{onTissue:true})).turn).toBe(1);
    expect(ring.frame(ask(4000)).turn).toBe(1);
    const back=ring.frame(ask(4000+settings.outMs/2)).turn;expect(back).toBeGreaterThan(0);expect(back).toBeLessThan(1);
    expect(ring.frame(ask(4000+settings.outMs)).turn).toBe(0);
  });
  it('under reduced motion it takes its new lie at once, and the fades stay',()=>{
    const ring=make();ring.frame(ask(0,{reduced:true}));
    const coming=ring.frame(ask(settings.inMs/2,{reduced:true})).level;expect(coming).toBeGreaterThan(0);expect(coming).toBeLessThan(1);
    ring.frame(ask(1000,{reduced:true}));
    expect(ring.frame(ask(2000,{onTissue:true,reduced:true})).turn).toBe(1);
    expect(ring.frame(ask(2001,{reduced:true})).turn).toBe(0);
    ring.frame(ask(3000,{overCanvas:false,reduced:true}));
    const going=ring.frame(ask(3000+settings.outMs/2,{overCanvas:false,reduced:true})).level;expect(going).toBeGreaterThan(0);expect(going).toBeLessThan(1);
  });
  it('a ring that was gone comes in the lie it is asked for, not turning from an old one',()=>{
    const ring=make();
    const first=ring.frame(ask(0,{onTissue:true}));expect(first.level).toBe(0);
    expect(ring.frame(ask(settings.inMs/2,{onTissue:true})).turn).toBe(1);
  });
  it('where the scene may not draw it, it goes, in ms.out; dropped, it is gone at once',()=>{
    const ring=make();ring.frame(ask(0));ring.frame(ask(1000));
    ring.frame(ask(2000,{allowed:false}));
    const going=ring.frame(ask(2000+settings.outMs/2,{allowed:false})).level;expect(going).toBeGreaterThan(0);expect(going).toBeLessThan(1);
    expect(ring.frame(ask(2000+settings.outMs,{allowed:false})).level).toBe(0);
    ring.frame(ask(3000));ring.frame(ask(4000));expect(ring.shown().level).toBe(1);
    ring.drop();expect(ring.shown()).toEqual({level:0,turn:0});expect(ring.moving(4001)).toBe(false);
  });
});
