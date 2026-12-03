import {afterEach,expect,it,vi} from 'vitest';
import {startEarlyHero} from '../src/core/early-hero';
afterEach(()=>vi.unstubAllGlobals());
for(const leave of [false,true])it('prepares the genuine light source without an early mount and owns cancellation; leave='+leave,async()=>{
  const host={isConnected:true,setAttribute(){},remove(){}};
  vi.stubGlobal('document',{createElement:()=>host});vi.stubGlobal('window',new EventTarget());
  const slot={dataset:{firstHeartSlot:'native'},appendChild(){}};
  let release!:()=>void;
  const cue={ready:(job:()=>void)=>{release=job},light:vi.fn(),dispose:vi.fn()};
  const stop=vi.fn(),cold=vi.fn(()=>stop),prepared=vi.fn(()=>stop),dispose=vi.fn(),fail=vi.fn();
  const prep=vi.fn(()=>({mountFirstHeart:prepared,dispose}));
  const own=startEarlyHero(slot as unknown as HTMLElement,async()=>({mountFirstHeart:cold,prepareFirstHeart:prep}),fail,cue);
  await Promise.resolve();expect(prep).toHaveBeenCalledOnce();expect(prepared).not.toHaveBeenCalled();expect(cold).not.toHaveBeenCalled();
  if(leave){own.dispose();release();expect(prepared).not.toHaveBeenCalled();expect(stop).not.toHaveBeenCalled();}
  else{release();expect(prepared).toHaveBeenCalledExactlyOnceWith(host,cue.light);expect(cold).not.toHaveBeenCalled();own.dispose();expect(stop).toHaveBeenCalledOnce();}
  expect(dispose).toHaveBeenCalledOnce();expect(fail).not.toHaveBeenCalled();
});
