import {afterEach,expect,it,vi} from 'vitest';
import * as T from 'three';
import {create} from './opening-set';
const parts=vi.hoisted(()=>({plates:{visible:true,sample:vi.fn(),hide:vi.fn(),dispose:vi.fn()},cast:{visible:false,sample:vi.fn(),hide:vi.fn(),dispose:vi.fn()}}));
vi.mock('./opening-plates',()=>({createPlates:()=>parts.plates}));
vi.mock('./opening-artery',()=>({createArtery:()=>parts.cast}));
vi.mock('../../world/room/heart-floor',()=>({createHeartFloor:(s:T.Scene)=>{const r=new T.Group();r.name='FI-4 rough floor · heart only';s.add(r);return {sample:vi.fn(),dispose:vi.fn()}}}));
afterEach(()=>vi.unstubAllGlobals());
it('retains the still cast when motion is reduced and withholds ready until both specimens are present',()=>{
  vi.stubGlobal('matchMedia',()=>({matches:true}));
  const scene=new T.Scene(),organ=new T.Group(),skin=new T.Mesh(),rig=new T.Group(),camera=new T.PerspectiveCamera(35,2);
  scene.add(organ,rig);organ.add(skin);skin.name='Fused epicardium and outflow walls';rig.name='R4-F study rig';
  const set=create(T,organ),renderer={} as T.WebGLRenderer;
  expect(set.sample(renderer,camera)).toBe(false);expect(parts.cast.sample).toHaveBeenCalledOnce();
  parts.cast.visible=true;expect(set.sample(renderer,camera)).toBe(true);
  expect(parts.cast.dispose).not.toHaveBeenCalled();set.dispose();expect(parts.cast.dispose).toHaveBeenCalledOnce();
});
