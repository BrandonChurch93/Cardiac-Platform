import {describe,it,expect} from 'vitest';
import {beatSetup,createBeat,hearPlanStart} from './beat';
import {bindReplay,type RunReceipt} from '../core/run-receipt';
const r:RunReceipt={id:9,key:{caseId:'c',selection:'v1',revision:0,siteId:0},mapSiteId:0,tested:1,
  field:{caseId:'c',width:1,height:1,tickMs:.001,data:new Uint8Array(4)}};
describe('the existing beat store starts only its host’s own plan receipt',()=>{
  for(const reduce of [false,true])it('uses the real seek/play state, reduce='+reduce,()=>{
    const h=Object.assign(new EventTarget(),{dataset:{screen:'PL-3',case:'c'}}) as HTMLElement,b=createBeat(beatSetup(),true);
    const off=hearPlanStart(h,b,()=>reduce),fire=()=>h.dispatchEvent(Object.assign(new Event('priorbeat:plan-start'),{detail:r.id}));
    bindReplay(h,'PL-3',r);b.seek(31);h.dataset.screen='FI-4';fire();expect(b.read().position).toBe(31);
    h.dataset.screen='PL-3';fire();expect(b.read()).toMatchObject({position:reduce?212:0,playing:!reduce});
    off();b.seek(38);fire();expect(b.read().position).toBe(38);b.stop();
  });
});
