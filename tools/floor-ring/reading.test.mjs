import {describe,expect,it} from 'vitest';
import {judgeRing,paintedArcs,projectedPool} from './reading.mjs';
const wide={width:1920,height:1080,phone:false,ring:[960,796,290,32],arcs:{painted:true},
  pool:{mode:'ring',centre:[960,796],radii:[290,32]}};
describe('the built floor ring verdict',()=>{
  it('requires both observed paint and a submitted receiver',()=>{
    expect(judgeRing(wide).ok).toBe(true);
    expect(judgeRing({...wide,arcs:{painted:false}}).line).toMatch(/^FAIL: FI-4 1920×1080.*painted ring not found; pool \(960.0, 796.0\)/);
    expect(judgeRing({...wide,pool:null}).line).toMatch(/^FAIL:.*pool not observed/);
  });
  it('names the window, the absent ring and the measured tip even when there is a good fallback',()=>{
    expect(judgeRing({...wide,ring:null,pool:{mode:'tip',centre:[1062,819]}}).line)
      .toBe('FAIL: FI-4 1920×1080 — wide application floor has no verified painted ring; painted ring not found; pool (1062.0, 819.0) (tip fit)');
  });
  it('does not pass on a nearby tip, an offset centre or the wrong footprint size',()=>{
    for(const pool of [{mode:'tip',centre:[960,796]},{mode:'ring',centre:[962,796],radii:[290,32]},
      {mode:'ring',centre:[960,796],radii:[290,29]}])expect(judgeRing({...wide,pool}).ok).toBe(false);
  });
  it('exempts only the ringless phone, and still requires its on-screen tip pool',()=>{
    const phone={width:390,height:844,phone:true,ring:null,pool:{mode:'tip',centre:[238,464]}};
    expect(judgeRing(phone).ok).toBe(true);expect(judgeRing({...phone,pool:null}).ok).toBe(false);
    expect(judgeRing({...phone,pool:{mode:'tip',centre:[-2,464]}}).ok).toBe(false);
    expect(judgeRing({...phone,ring:wide.ring}).ok).toBe(false);
  });
  it('requires changed native pixels on both outer arcs, not just computed CSS',()=>{
    const w=100,h=50,ring=[50,25,36,8],zero=Buffer.alloc(w*h*4),one=Buffer.from(zero);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(x<50&&Math.abs(Math.hypot((x+.5-50)/36,(y+.5-25)/8)-1)<.12)one[(y*w+x)*4]=50;
    }
    expect(paintedArcs(one,zero,w,h,ring).painted).toBe(false);
    for(let y=0;y<h;y++)for(let x=50;x<w;x++)one[(y*w+x)*4]=one[(y*w+w-1-x)*4];
    expect(paintedArcs(one,zero,w,h,ring).painted).toBe(true);
  });
  it('projects from the submitted values and does not invent a centre without a draw',()=>{
    expect(projectedPool(null,[0,0,10,10])).toBeNull();
    const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
    const q={poolRing:[0,0,0,0],poolReference:[10,1,1],tipXZ:[.2,0],unit:1,modelMatrix:I,viewMatrix:I,projectionMatrix:I};
    expect(projectedPool(q,[10,20,100,100])).toEqual({mode:'tip',centre:[70,70],radii:null});
  });
});
