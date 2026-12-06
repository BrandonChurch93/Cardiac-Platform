import {describe,it,expect} from 'vitest';
import {receiptStore,runKey,replayHeading,replaySite,visibleReplay,bindReplay} from './run-receipt';
const paths=[[[2,2],[8,8]]],key=runKey({caseId:'c',selected:'sketch',sketch:paths},null);
const f={caseId:'c',width:1,height:1,tickMs:.001,data:new Uint8Array(4)};
describe('a replay belongs to one accepted study only',()=>{
  it('refuses late/cancelled, wrong case, selection, applied revision, field site and pacing choice',()=>{
    expect(runKey({caseId:'c',selected:'sketch',sketch:paths},null)).toEqual(key);
    expect(runKey({caseId:'c',selected:'sketch',sketch:structuredClone(paths)},null).revision).not.toBe(key.revision);
    const m=receiptStore(),old=m.begin(key),id=m.begin(key);
    expect(m.finish(old,key,11,26,f)).toBeNull();
    for(const k of [{...key,caseId:'x'},{...key,selection:'v1' as const},{...key,revision:8},{...key,siteId:11}])
      expect(m.finish(id,k,11,26,f)).toBeNull();
    expect(m.finish(id,key,0,26,f)).toBeNull();expect(m.finish(id,key,11,26,{...f,caseId:'x'})).toBeNull();
    const r=m.finish(id,key,11,26,f);expect(r).not.toBeNull();expect(m.get(id,key)).toBe(r);
    expect(m.get(id,{...key,revision:8})).toBeNull();expect(m.get(id,{...key,siteId:11})).toBeNull();
    m.cancel();expect(m.get(id,key)).toBeNull();expect(m.finish(id,key,11,26,f)).toBeNull();
  });
  it('allows comparison only with a real, saved no-cut baseline of the same pacing choice and replay site',()=>{
    const m=receiptStore(),b={...key,selection:'none' as const,revision:0},i=m.begin(b);m.finish(i,b,11,26,f);
    const j=m.begin(key),r=m.finish(j,key,11,26,f)!;expect(m.baseline(i,r)?.key.selection).toBe('none');expect(m.baseline(999,r)).toBeNull();
    const single={...key,siteId:3},k=m.begin(single),q=m.finish(k,single,3,1,f)!;
    expect(m.baseline(i,q)).toBeNull();expect(m.baseline(i,r)).toBeNull();
  });
  it('holds a receipt on its own host and plan screen only, and clears it on a change',()=>{
    const host=new EventTarget(),m=receiptStore(),id=m.begin(key),r=m.finish(id,key,11,26,f)!;
    bindReplay(host,'PL-3',r);expect(visibleReplay(host,'PL-3','c')).toBe(r);
    expect(visibleReplay(host,'FI-4','c')).toBeNull();expect(visibleReplay(host,'PL-3','x')).toBeNull();
    expect(visibleReplay({},'PL-3','c')).toBeNull();bindReplay(host,'PL-4',null);expect(visibleReplay(host,'PL-3','c')).toBeNull();
  });
  it('names the one replay site explicitly for all and single runs',()=>{
    expect(replaySite(null)).toBe(11);expect(replaySite(0)).toBe(0);
    expect(replayHeading({mapSiteId:11,tested:26})).toBe('Replay: Site 12; 26 sites tested');
    expect(replayHeading({mapSiteId:0,tested:1})).toBe('Replay: Site 1; 1 site tested');
  });
});
