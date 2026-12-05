import {describe,expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {isFloorRoute} from './visitorFloor';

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
