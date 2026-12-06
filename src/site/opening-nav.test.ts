import {describe,expect,it} from 'vitest';
import {openingNavAt} from './opening-nav';

describe.each([76,99,145])('opening header, measured height %ipx',height=>{
  it('switches boxes only while invisible and then fades by distance in either direction',()=>{
    const stops=[
      [0,false,1],[height-1,false,1],[height,false,0],[height+5,false,0],
      [height+8,true,0],[height+16,true,0],[height+31,true,.25],
      [height+46,true,.5],[height+61,true,.75],[height+76,true,1],[1800,true,1],
    ] as const;
    for(const [y,compact,opacity] of [...stops,...Array.from(stops).reverse()]){
      expect(openingNavAt(y,height)).toEqual({compact,opacity});
    }
  });
});
