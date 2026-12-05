import {describe,expect,it} from 'vitest';
import pin from '../engine/registration/pin.json';
import {chartFrame,chartPlace,cellOf,inBox} from './tissue-chart';
import {muscle} from './tissue-mesh.fixture';
import {registerExterior} from '../engine/registration/surface.mjs';

describe('the wall\'s chart on the heart',()=>{
  it('is the registration\'s own frame, from the same pin',async()=>{
    const {positions,indices}=muscle(),reg=await registerExterior({positions,indices}),mine=chartFrame();
    for(const k of ['origin','u','v','norm'] as const)for(let i=0;i<3;i++)expect(mine[k][i],k+i).toBeCloseTo(reg.frame[k][i],12);
    expect(mine.chartOrigin).toEqual(pin.chartOrigin);expect(mine.boxMm).toEqual(pin.xyzBoundsMm);
  });
  it('puts every place the registration puts on the chart where the registration puts it',async()=>{
    const {positions,indices}=muscle(),reg=await registerExterior({positions,indices}),frame=chartFrame();
    let asked=0,placed=0;
    // Every chart cell, to the heart by the registration and back by this frame.
    const [x0,y0,x1,y1]=pin.boundsUV;
    for(let v=y0;v<=y1;v++)for(let u=x0;u<=x1;u++){
      asked++;const hit=reg.toSurface([u,v]);if(!hit.ok)continue;placed++;
      const back=chartPlace(frame,hit.rest as [number,number,number]);
      expect(back[0]).toBeCloseTo(u,9);expect(back[1]).toBeCloseTo(v,9);expect(cellOf(back)).toEqual([u,v]);expect(inBox(frame,hit.rest as [number,number,number])).toBe(true);
    }
    expect(placed).toBeGreaterThan(0);expect(placed).toBeLessThanOrEqual(asked);
  });
  it('gives a place to the cell whose whole numbers are nearest',()=>{
    expect(cellOf([3.49,7.5])).toEqual([3,8]);expect(cellOf([3.5,7.49])).toEqual([4,7]);expect(cellOf([-.2,0])).toEqual([0,0]);expect(cellOf([-.6,0])).toEqual([-1,0]);
  });
  it('follows another pin: a roll of a quarter turn swaps the axes',()=>{
    const flat=chartFrame({originMm:[0,0,0],normalDirection:[0,0,1],rollDeg:0,chartOrigin:[10,20],xyzBoundsMm:[[-1,1],[-1,1],[-1,1]]});
    const rolled=chartFrame({originMm:[0,0,0],normalDirection:[0,0,1],rollDeg:90,chartOrigin:[10,20],xyzBoundsMm:[[-1,1],[-1,1],[-1,1]]});
    const at=chartPlace(flat,[1,0,0]),turned=chartPlace(rolled,[1,0,0]);
    expect(at[0]-10).toBeCloseTo(turned[1]-20>0?turned[1]-20:-(turned[1]-20),12);expect(Math.abs(at[1]-20)).toBeCloseTo(Math.abs(turned[0]-10),12);
    expect(inBox(flat,[0,0,2])).toBe(false);expect(inBox(flat,[0,0,1])).toBe(true);
  });
});
