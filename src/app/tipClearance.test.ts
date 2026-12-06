import {expect,it} from 'vitest';
import {freeTip} from './tipClearance';
const rect=(left:number,top:number,right:number,bottom:number)=>({left,top,right,bottom});
const view=rect(9,12,309,212);
it('holds the whole four-pixel trip eight pixels inside a nonzero inset, on every side',()=>{
  for(const a of [rect(9,12,44,55),rect(267,12,309,55),rect(9,164,50,207),rect(270,164,309,212)]){
    const p=freeTip(a,80,24,view,[],4)!;expect(p).not.toBeNull();expect(p.left).toBeGreaterThanOrEqual(17);
    expect(p.left+80).toBeLessThanOrEqual(301);expect(p.top).toBeGreaterThanOrEqual(20);expect(p.top+24+4).toBeLessThanOrEqual(204);
  }
});
it('counts travel over the figures, tries above, and can move beside a control',()=>{
  const a=rect(120,74,164,118),under=rect(10,151,308,194),above=rect(10,24,308,58);
  expect(freeTip(a,60,24,view,[under],4)?.top).toBe(46);
  expect(freeTip(a,60,24,view,[above,under],4)?.left).toBe(164);
});
it('withholds the visual tip when the viewport or all attached positions are obstructed',()=>{
  const a=rect(122,70,165,114);
  expect(freeTip(a,60,24,view,[view],4)).toBeNull();
  expect(freeTip(a,310,24,view,[],4)).toBeNull();
});
it('can keep a nearby tip when a neighbouring figure touches the owner edge',()=>{
  const a=rect(265,15,309,59),adjacent=rect(210,15,265,59);
  expect(freeTip(a,86,25,view,[adjacent],4)).toEqual({left:215,top:67});
});
