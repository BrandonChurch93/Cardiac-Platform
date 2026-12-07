import {describe,expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {isChapterFloorRoute,isFloorRoute} from './visitorFloor';

it('admits only the five measured wide chapter ellipses, never the app, opening, ringless slots or phones',()=>{
  for(const s of ['S-2','S-3','S-4','S-5','S-6']){expect(isChapterFloorRoute(s,true)).toBe(true);expect(isChapterFloorRoute(s,false)).toBe(false);}
  for(const s of [undefined,'','FI-4','S-1','S-7','S-8','S-22'])expect(isChapterFloorRoute(s,true)).toBe(false);
});

/** config/showcase.json, limit `stage`: "The heart stands in the middle of the
 * screen on the focal plane, above a floor that reflects the heart only." */
describe('where the floor reflects the heart',()=>{
  it('is every application screen in the config, at any window size',()=>{
    expect(config.screens.length).toBe(38);
    for(const screen of config.screens){
      expect(isFloorRoute(screen.code,'')).toBe(true);
      expect(isFloorRoute(screen.code,'',false)).toBe(true);expect(isFloorRoute(screen.code,'',true)).toBe(true);
    }
  });
  it('is not the site, whichever application screen a section opens on, and not a scene with no screen',()=>{
    for(const section of config.site.sections)for(const screen of ['FI-4','CA-1',undefined,''])expect(isFloorRoute(screen,section.code,true)).toBe(false);
    expect(isFloorRoute(undefined,'')).toBe(false);expect(isFloorRoute('','')).toBe(false);expect(isFloorRoute('FI-4',undefined)).toBe(false);
  });
});
