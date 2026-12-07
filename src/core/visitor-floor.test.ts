import {describe,it,expect,vi} from 'vitest';
import type {PerspectiveCamera,WebGLRenderer} from 'three';
import {isChapterFloorRoute,isFloorRoute,visitorFloorPass} from './visitorFloor';

it('releases the separate chapter receiver through preview, nonvisitor and opening transitions',()=>{
  let chapter='S-3';const painter={enabled:false,resolution:256,sample:vi.fn(),dispose:vi.fn()};
  const queue=visitorFloorPass(()=>painter,()=>isChapterFloorRoute(chapter,true)),r={} as WebGLRenderer,c={} as PerspectiveCamera;
  queue.setResolution(192);for(const [s,f,active] of [['S-3','visitor',true],['S-3','case-preview',false],['S-3','review',false],['S-1','visitor',false],['S-6','visitor',true],['S-8','visitor',false]] as const){
    chapter=s;queue.beforeSample(r,c,f);expect(painter.enabled).toBe(active);
  }expect(painter.sample).toHaveBeenCalledTimes(2);expect(painter.resolution).toBe(192);queue.dispose();expect(painter.dispose).toHaveBeenCalledOnce();
});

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
