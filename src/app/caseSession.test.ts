import {describe,it,expect} from 'vitest';
import {config,demo} from './routes';
import {flags} from './intake';
import {approvedPlan,attending,emptyBook,preset,prepareHandoff,recordSig,sessionReducer as reduce} from './caseSession';
const w=config.cases.wren,right={name:demo.patient,id:demo.id};
describe('one browser document, one working copy',()=>{
  it('starts on the address preset, does not reset on next or Back, can restore and undo',()=>{
    let b=reduce(emptyBook(),{type:'enter',code:'PL-2'});expect(b.current!.selected).toBe(approvedPlan);
    b=reduce(b,{type:'choose',version:'v1'});const edited=b.current;
    for(const code of ['PL-3','HO-3','PL-3','PL-2'])b=reduce(b,{type:'enter',code});
    expect(b.current).toBe(edited);b=reduce(b,{type:'restore',code:'PL-2'});expect(b.current?.selected).toBe(approvedPlan);
    b=reduce(b,{type:'undo'});expect(b.current).toBe(edited);expect(reduce(b,{type:'redo'}).current).toEqual(preset('PL-2'));
    expect(reduce(emptyBook(),{type:'enter',code:'HO-3'}).current?.signature).toBe('record');
  });
  it('enforces explicit review, refuses an unsigned or historical plan, preserves recorded signers',()=>{
    let b=reduce(emptyBook(),{type:'enter',code:'TW-1'});expect(b.current?.twin).toBe('scan');
    b=reduce(b,{type:'useMRI'});b=reduce(b,{type:'openReview'});expect(reduce(b,{type:'signTwin'})).toBe(b);
    for(const f of flags){b=reduce(b,{type:'seen',e:{id:f.id,slice:f.slice,mesh:f.mesh,segments:1,hash:'12345678',proposalHash:'87654321'}});b=reduce(b,{type:'decide',id:f.id,decision:'correct'})}
    b=reduce(b,{type:'signTwin'});expect(b.current?.twin).toBe('signed');
    b=reduce(b,{type:'choose',version:'v1'});expect(reduce(b,{type:'signPlan'})).toBe(b);
    b=reduce(b,{type:'choose',version:approvedPlan});expect(prepareHandoff(b.current!,right).ok).toBe(false);
    b=reduce(b,{type:'signPlan'});const r=prepareHandoff(b.current!,right);expect(r.ok&&r.payload.approval).toMatchObject({source:'this sitting',who:attending.name,when:null});expect(r.ok&&r.payload.twin.signoff).toMatchObject({source:'this sitting',who:attending.name,when:null});
  });
  it('rejects both kinds of mismatch; serializes the exact approved demo record only',()=>{
    const s=preset('HO-3');
    for(const identity of [{name:'wrong',id:right.id},{name:right.name,id:'wrong'},{name:'',id:''}])expect(prepareHandoff(s,identity).ok).toBe(false);
    const r=prepareHandoff(s,right);expect(r.ok).toBe(true);if(!r.ok)return;
    const p=JSON.parse(r.body);
    expect(p.identity).toEqual({name:demo.patient,caseId:demo.id});expect(p.disclaimer).toBe(config.brand.footLine);
    expect(p.destination).toEqual({facility:config.cases.hospital,room:w.handoff.room.value});
    expect(p.plan).toMatchObject({version:approvedPlan,lines:w.plans.v2.lines.value,lengthMm:w.plans.v2.length.value,points:w.plans.v2.points.value,recordedResult:w.plans.v2.result.value});
    expect(p.plan.targets.map((l:{lengthMm:number})=>l.lengthMm)).toEqual(w.plans.v2.lineList.map(l=>l.length.value));
    expect(p.approval).toMatchObject(recordSig('plan-signed'));expect(p.transfer.recordedTime).toBe(w.handoff.sent.value);
    expect(prepareHandoff(s,right)).toEqual(r);
  });
  it('never promotes stale engine results, transfers, or a previous signature after switching versions',()=>{
    let b=reduce(emptyBook(),{type:'enter',code:'HO-3'});expect(reduce(b,{type:'receive',identity:{...right,id:'wrong'}})).toBe(b);b=reduce(b,{type:'receive',identity:right});expect(b.current?.received).toBe(true);
    const from=b.current!;b=reduce(b,{type:'choose',version:'v1'});expect(b.current).toMatchObject({received:false,signature:null,result:null,lastReceipt:{plan:'v2',signature:'record'}});
    const result={caseId:demo.slug,version:'test',space:'demo',siteId:null,lineCount:0,lengthMm:0,pointCount:0,tested:0,loops:[]};
    expect(reduce(b,{type:'engineResult',from,version:'v2',result})).toBe(b);
    b=reduce(b,{type:'choose',version:'v2'});expect(reduce(b,{type:'engineResult',from,version:'v2',result})).toBe(b);
    b=reduce(b,{type:'engineResult',from:b.current!,version:'v2',result});expect(b.current!.result).toBe(result);
  });
  it('keeps inspected twin history separate from the signed working twin, and guided records are reversible',()=>{
    let b=reduce(emptyBook(),{type:'enter',code:'SY-2'});
    b=reduce(b,{type:'inspectTwin',version:w.versions.twin[0].v});const before=b.current!;
    expect(before.inspectedTwinVersion).toBe(w.versions.twin[0].v);
    const file=prepareHandoff(before,right);expect(file.ok&&file.payload.twin.version).toBe(w.versions.current.twin);
    expect(reduce(b,{type:'enter',code:'HO-3'}).current).toBe(before);
    expect(reduce(reduce(b,{type:'replay',code:'TW-3'}),{type:'undo'}).current).toBe(before);
  });
  it('keeps the sketch separate and unexportable, even when it started from an approved copy',()=>{
    let b=reduce(emptyBook(),{type:'enter',code:'HO-3'});const approved=b.current!;
    b=reduce(b,{type:'editSketch',paths:[[[42,42],[42,47]]]});const draft=b.current!;
    expect(draft.signature).toBe(null);expect(reduce(b,{type:'signPlan'})).toBe(b);expect(prepareHandoff(draft,right).ok).toBe(false);
    b=reduce(b,{type:'editSketch',paths:[]});expect(reduce(b,{type:'undo'}).current).toBe(draft);
    b=reduce(b,{type:'choose',version:'v2'});expect(b.current!.signature).toBe(null);expect(reduce(b,{type:'choose',version:'sketch'}).current!.sketch).toEqual([]);
    expect(prepareHandoff(approved,right).ok).toBe(true);
  });
});
