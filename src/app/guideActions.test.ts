import {describe,it,expect} from 'vitest';
import {config,demo,guide} from './routes';
import {approvedPlan,emptyBook,prepareHandoff,recordSig,sessionReducer as reduce,type ResultSummary,type PlanSelection} from './caseSession';
import {cuesFor,tape} from './guideActions';
import {flags} from './intake';
const w=config.cases.wren;
describe('guided case choreography and provenance',()=>{
  it('only enables visible case controls; each cue has a unique in-screen time and no form submission',()=>{
    expect(Object.keys(tape)).toEqual(config.guidedCase.steps.flatMap(s=>s.screens));
    for(let i=0;i<guide.length;i++){
      const cues=cuesFor(i),times=cues.map(c=>c.at);expect(times).toEqual([...new Set(times)].sort((a,b)=>a-b));expect(times.every(t=>t>0&&t<guide[i].ms)).toBe(true);
      for(const c of cues)expect(c.selector).not.toMatch(/download|submit|confirm.*name|confirm.*case|form|input/i);
    }
    expect(tape['TW-4'].filter(c=>c.selector.includes('review-item')).length).toBe(w.twinReview.toReview.value);
    expect(Object.keys(tape).filter(code=>tape[code].some(c=>c.selector.includes('run-study')))).toEqual(['PL-1','PL-3']);
  });
  it('uses the original signers, retains a calculated baseline and restores an entire pre-playback book without creating a receipt',()=>{
    const earlier=reduce(reduce(emptyBook(),{type:'enter',code:'PL-2'}),{type:'choose',version:'v1'});
    let b=reduce(earlier,{type:'replay',code:'TW-3'});
    expect(reduce(b,{type:'loadTwinRecord'})).toBe(b);b=reduce(b,{type:'openReview'});
    for(const f of flags){b=reduce(b,{type:'seen',e:{id:f.id,slice:f.slice,mesh:f.mesh,segments:1,hash:'12345678',proposalHash:'87654321'}});b=reduce(b,{type:'decide',id:f.id,decision:'correct'})}
    b=reduce(b,{type:'loadTwinRecord'});expect(b.current!.twinSign).toBe('record');expect(reduce(b,{type:'loadPlanRecord'})).toBe(b);
    const completed=(version:PlanSelection,loops:string[])=>{const from=b.current!;
      const result:ResultSummary={caseId:demo.slug,version:'test',space:'test only',lineCount:0,lengthMm:0,pointCount:0,tested:1,siteId:null,loops:loops.map(name=>({name,ms:1}))};
      b=reduce(b,{type:'engineResult',from,version,result});return result;
    };
    const before=completed('none',['test']);b=reduce(b,{type:'choose',version:approvedPlan});expect(b.current!.result).toBe(null);expect(b.current!.baseline).toBe(before);
    const after=completed(approvedPlan,[]);b=reduce(b,{type:'loadPlanRecord'});expect(b.current!.result).toBe(after);expect(b.current!.received).toBe(false);expect(b.current!.lastReceipt).toBe(null);
    const payload=prepareHandoff(b.current!,{name:demo.patient,id:demo.id});expect(payload.ok&&payload.payload.twin.signoff).toMatchObject(recordSig('twin-signed'));expect(payload.ok&&payload.payload.approval).toMatchObject(recordSig('plan-signed'));
    expect(reduce(b,{type:'restoreBook',book:earlier})).toBe(earlier);
  });
});
