import {expect,it} from 'vitest';
import {Group,Mesh,MeshBasicMaterial} from 'three';
import {caseSurface,handStation,surfaceMs,whole} from './case-surface';
import {withFlowView} from './flow-view';

const route=(screen:string,heartState:string,caseId='c-0417')=>({caseId,screen,heartState});
const flow=route('FI-7','flow'),slice=route('FI-9','slice');
it('keeps the original deadline under a moving peel, including a hand released before landing',()=>{
  const p=caseSurface();p.drewCrest(1,1);p.route(flow,slice,'pointer',false);
  p.picture(0,false,false);const early=p.picture(150,false,false),strength=p.crest()!.mix;
  p.peel(46,true);expect(p.picture(150,false,false)).toBe(early);
  p.peel(80,true);expect(p.picture(150,false,false)).toBeLessThan(early);
  expect(p.crest()!.mix).toBe(strength);expect(p.picture(surfaceMs,false,false)).toBe(handStation(80));
  expect(p.crest()!.mix).toBe(0);expect(p.moving()).toBe(false);
  p.peel(99,true);expect(p.picture(surfaceMs+1,false,false)).toBe(handStation(99));
});
it('withdraws even a partially revealed crest from its actual state and reverses the cut and pigment together',()=>{
  const p=caseSurface();p.drewCrest(1,.38);p.route(flow,slice,'pointer',false);
  expect(p.picture(20,false,false)).toBe(whole);expect(p.crest()).toEqual({mix:1,reveal:.38});
  const cut=p.picture(20+surfaceMs*.36,false,false),half=p.crest()!;
  expect(half.reveal).toBe(.38);expect(half.mix).toBeGreaterThan(0);expect(half.mix).toBeLessThan(1);
  expect((cut-handStation(46))/(whole-handStation(46))).toBeCloseTo(half.mix,9);
  p.drewCrest(half.mix,half.reveal);p.route(slice,flow,'pointer',false);
  expect(p.picture(400,false,false)).toBe(cut);expect(p.crest()).toEqual(half);
  expect(p.picture(400+surfaceMs,false,false)).toBe(whole);expect(p.crest()).toEqual({mix:1,reveal:1});
  p.route(flow,slice,'key',false);expect(p.picture(1000,false,false)).toBe(handStation(46));expect(p.crest()?.mix).toBe(0);
  p.route(slice,route('FI-7','flow','c-0419'),'pointer',false);expect(p.crest()).toBeUndefined();
});
it('the actual Flow material and the worn clipped material receive the switch; card pictures never report a visitor crest',()=>{
  const organ=new Group(),material=new MeshBasicMaterial(),shell=new Mesh(undefined,material);shell.userData.layer='muscle';organ.add(shell);
  let state={mix:.37,reveal:.62};const received:number[][]=[];
  const v=withFlowView(organ,{beforeSample(){},dispose(){}},()=>slice,()=>false,{crest:()=>state,drewCrest:(a,b)=>{received.push([a,b]);}});
  const worn=material.clone();shell.material=worn;const old=worn.version;
  const sample=(format:string)=>v.beforeSample(null!,null!,format),read=()=>{const s={uniforms:{} as Record<string,{value:number}>,fragmentShader:'#include <alphamap_fragment>'};material.onBeforeCompile(s as never,null!);return s;};
  sample('visitor');expect(worn.version).toBeGreaterThan(old);
  expect(read().uniforms).toMatchObject({flowReveal:{value:.62},flowSurfaceMix:{value:.37}});
  expect(read().fragmentShader).toContain('crest*shown*accent*flowSurfaceMix');
  sample('film');expect(read().fragmentShader).toBe('#include <alphamap_fragment>');expect(received).toEqual([[.37,.62]]);
  state={mix:0,reveal:1};sample('visitor');expect(read().fragmentShader).toBe('#include <alphamap_fragment>');
  expect(read().uniforms.flowSurfaceMix.value).toBe(0);expect(received.at(-1)?.[0]).toBe(0);
  v.dispose();worn.dispose();material.dispose();
});
