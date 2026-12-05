import {describe,it,expect,vi} from 'vitest';
import type {PerspectiveCamera,WebGLRenderer} from 'three';
import {isFloorRoute,visitorFloorPass} from './visitorFloor';

describe('the private wide Findings floor',()=>{
  it('distinguishes wide FI-4 from the site, other routes and smaller rooms',()=>{
    expect(isFloorRoute('FI-4','',true)).toBe(true);
    for (const [screen,section,wide] of [['FI-3','',true],['FI-4','',false]] as const) expect(isFloorRoute(screen,section,wide)).toBe(true);
    for (const [screen,section,wide] of [
      ['FI-4','S-6',true],['FI-4',undefined,true],[undefined,undefined,true]
    ] as const) expect(isFloorRoute(screen,section,wide)).toBe(false);
  });
  it('uses the exact view each sample, turns off for the case-thumbnail sandwich, and disposes once',()=>{
    const p={enabled:false,sample:vi.fn(),dispose:vi.fn()},create=vi.fn(()=>p);
    const r={} as WebGLRenderer, c={} as PerspectiveCamera;
    let active=false;
    const pass=visitorFloorPass(create,()=>active);
    pass.beforeSample(r,c,'visitor');expect(create).not.toHaveBeenCalled();
    active=true;pass.beforeSample(r,c,'case-preview');expect(create).not.toHaveBeenCalled();
    pass.beforeSample(r,c,'visitor');expect(p.sample).toHaveBeenCalledWith(r,c);
    expect(p.enabled).toBe(true);
    pass.beforeSample(r,c,'case-preview');expect(p.enabled).toBe(false);
    pass.beforeSample(r,c,'visitor');expect(p.enabled).toBe(true);
    active=false;pass.beforeSample(r,c,'visitor');expect(p.enabled).toBe(false);
    expect(create).toHaveBeenCalledTimes(1);expect(p.sample).toHaveBeenCalledTimes(2);
    pass.dispose();pass.dispose();expect(p.dispose).toHaveBeenCalledTimes(1);
  });
});
