import {describe,expect,it} from 'vitest';
import {chooseOutlineDock,type DockInput} from './outlineDock';
const band=(top:number,bottom:number)=>({top,bottom});
const short=(scroll:number):DockInput=>({safe:band(65,633),upper:band(67,201.6875),lower:band(498.3125,633),
  protected:[band(814.21875-scroll,1064.21875-scroll),band(1071.21875-scroll,1127.75-scroll),band(1130.75-scroll,1187.28125-scroll)],
  trigger:band(1191.28125-scroll,1235.28125-scroll),scroll,maxScroll:1500});
describe('phone outline modal docks against the visible atlas and both full notes',()=>{
  it('retains the matched short-phone scroll and clear trigger',()=>expect(chooseOutlineDock(short(606))).toMatchObject({side:'upper',delta:0,loss:0,triggerOverlap:0}));
  it('protects the full atlas and text at the real intermediate swipe, before inert controls',()=>{
    const r=chooseOutlineDock(short(717));expect(r).toMatchObject({side:'lower',delta:0,loss:0});expect(r.triggerOverlap).toBeCloseTo(19.96875);
  });
  it('makes the smallest whole-pixel correction if neither unchanged dock fits',()=>{
    const r=chooseOutlineDock(short(650));expect(r).toMatchObject({side:'upper',delta:-39,loss:0});
  });
  it('does not pull an already offscreen part of the atlas back into view',()=>expect(chooseOutlineDock(short(931))).toMatchObject({side:'lower',delta:0,loss:0}));
  it('keeps the normal-phone centered and ordinary poses unchanged',()=>{
    for(const scroll of [498,584]){
      const dy=584-scroll,v={...short(scroll),safe:band(65,810),upper:band(67,201.6875),lower:band(675.3125,810),
        protected:[band(297.484375+dy,547.484375+dy),band(554.484375+dy,611.015625+dy),band(614.015625+dy,670.546875+dy)],trigger:band(674.546875+dy,718.546875+dy)};
      expect(chooseOutlineDock(v)).toMatchObject({side:'upper',delta:0,loss:0});
    }
  });
  it('stays inside available page scroll when an oversized band cannot fit',()=>{
    const v={...short(0),protected:[band(10,800)],maxScroll:0};const r=chooseOutlineDock(v);
    expect(r.delta).toBe(0);expect(r.loss).toBeGreaterThan(0);expect(chooseOutlineDock(v)).toEqual(r);
  });
});
