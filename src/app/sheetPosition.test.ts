import {expect,it} from 'vitest';
import {coast,dragged,heightAt,keyed,offsetAt,other,pressed,released,sheetBox} from './sheetPosition';
import {config} from './routes';
import {phoneKeys} from './phoneKeys';

it('rests at the rest share and rises to the heart\'s line, never above it, at both sizes',()=>{
  const k=phoneKeys();
  for(const size of [config.layout.sizes.phone,config.layout.sizes.tablet]){
    const box=sheetBox(size.height,k.heartTopShare,k.sheetRestTopShare);
    expect(box.raisedTop).toBeCloseTo(size.height*config.layout.phone.heartTopShare,6);
    expect(box.restTop).toBeCloseTo(size.height*config.layout.phone.sheetRestTopShare,6);
    expect(offsetAt('raised',box)).toBe(0);expect(offsetAt('rest',box)).toBe(box.travel);
    // The sheet's bottom is the screen's bottom in both positions: only its height changes.
    expect(heightAt(offsetAt('rest',box),size.height,box)).toBeCloseTo(size.height-box.restTop,6);
    expect(heightAt(offsetAt('raised',box),size.height,box)).toBeCloseTo(size.height-box.raisedTop,6);
    // No drag takes it above the heart's line or below its rest.
    for(const by of [-9999,-box.travel,-1,0,1,box.travel,9999])for(const from of [0,box.travel]){
      const at=dragged(from,by,box);expect(at).toBeGreaterThanOrEqual(0);expect(at).toBeLessThanOrEqual(box.travel);
    }
  }
  expect(()=>sheetBox(844,0.6,0.5)).toThrow();
});
it('follows the hand one to one',()=>{
  const box=sheetBox(1000,0.5,0.75);
  expect(dragged(250,-100,box)).toBe(150);expect(dragged(0,40,box)).toBe(40);
});
it('settles on the position nearer to where its speed would carry it',()=>{
  const box=sheetBox(1000,0.5,0.75),half=config.motion.tokens['F-coast'].halfLifeMs;
  expect(released(100,0,half,box)).toBe('raised');expect(released(150,0,half,box)).toBe('rest');
  // A flick upward from near rest carries it up; a flick down from near the top carries it down.
  expect(coast(-1,half)).toBeCloseTo(-half/Math.LN2,6);
  expect(released(240,-1,half,box)).toBe('raised');expect(released(10,1,half,box)).toBe('rest');
});
it('tells a press from a drag by the slop',()=>{
  expect(pressed(3,11)).toBe(true);expect(pressed(-3,11)).toBe(true);expect(pressed(11,11)).toBe(false);
});
it('names a position for each key, and leaves every other key alone',()=>{
  for(const at of ['rest','raised'] as const){
    for(const k of ['ArrowUp','Home','PageUp'])expect(keyed(k,at)).toBe('raised');
    for(const k of ['ArrowDown','End','PageDown','Escape'])expect(keyed(k,at)).toBe('rest');
    for(const k of ['Enter',' ','Tab','a','ArrowLeft'])expect(keyed(k,at)).toBeNull();
  }
  expect(other('rest')).toBe('raised');expect(other('raised')).toBe('rest');
});
