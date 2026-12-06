import {describe,expect,it} from 'vitest';
import * as reading from './reading.mjs';
const w=120,h=60,ring=[60,30,40,12],on=Buffer.alloc(4*w*h,34);
const changed=(x,y,c=0)=>{const a=Buffer.from(on);a[4*(y*w+x)+c]++;return a;};
describe('stillness of two border-on captures before any paint verdict',()=>{
  it('accepts equal pixels; movement in the interior or beyond the band is irrelevant',()=>{
    for(const a of [Buffer.from(on),changed(60,30),changed(1,1)])expect(reading.firstBandChange(on,a,w,h,ring)).toBeNull();
  });
  it('rejects a one-level change on either arc or at the crown, including the alpha channel',()=>{
    for(const [x,y,c] of [[20,30,0],[99,30,1],[60,18,2],[60,41,3]])expect(reading.firstBandChange(on,changed(x,y,c),w,h,ring)).toEqual([x,y]);
  });
  it('cannot certify incomplete captures as still',()=>{
    expect(()=>reading.firstBandChange(on,on.subarray(4),w,h,ring)).toThrow(/dimensions/);
  });
});
