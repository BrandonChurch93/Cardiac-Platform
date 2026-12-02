import {describe,it,expect} from 'vitest';
import cfg from '../../config/showcase.json';
import {namedStream,samples,radicalInverse} from './sampling';
describe('frame-exact inputs',()=>{
 it('restarts each named random stream without consuming a neighbour',()=>{
  const seq=(key:string)=>{const r=namedStream(cfg.seed,key);return [r(),r(),r()]};
  expect(seq('tissue')).toEqual(seq('tissue'));expect(seq('tissue')).not.toEqual(seq('room'));
 });
 it('samples absolute frame time independent of render order',()=>{
  const s=(f:number)=>samples(f,cfg.capture.tiers.final.samples,cfg.film.fps,cfg.capture.shutterDeg);
  const b=s(83); s(211); s(19); expect(s(83)).toEqual(b);
  expect(b.reduce((a,x)=>a+x.t,0)/b.length).toBeCloseTo(83/cfg.film.fps,10);
  expect(samples(0,1,30,180)).toEqual([{x:0,y:0,t:0}]);expect(radicalInverse(1,2)).toBe(.5);
  expect(s(0).every(x=>x.t>=0)).toBe(true);
 });
});
