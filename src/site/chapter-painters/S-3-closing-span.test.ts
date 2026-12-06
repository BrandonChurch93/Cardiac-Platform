import {expect,it} from 'vitest';
import cutaway,{station} from './S-3.painter';

it('spends the last 30% of wheel travel closing the section in either direction, before the next chapter',()=>{
  const steps=[0,.25,.5,.75,1].map(t=>.685+.30*t);
  const sample=(p:number)=>station(p),forward=steps.map(sample);
  // Station 106 is the deepest registered cut; 161 lies outside the atlas.
  expect(forward).toEqual([106,115,134,152,161]);
  expect([...steps].reverse().map(sample)).toEqual([...forward].reverse());
  expect(station(1)).toBe(161);
});

it('keeps the registered still poster and holds the deepest section before the closing begins',()=>{
  expect(station(cutaway.poster)).toBe(125);
  expect(station(.675)).toBe(106);expect(station(.685)).toBe(106);
});
