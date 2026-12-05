import {describe,expect,it} from 'vitest';
import {demo} from './routes';
import {approvedPlan,exportBlock,prepareHandoff,preset,versions,type Session} from './caseSession';

// The handoff refuses in words (src/app/caseSession.ts, exportBlock). Until 5 December 2026
// only the wall sketch's refusal was held by a test; the others were seen by browser smokes
// alone, and those smokes did not run. The lead's order of 2:29 AM MT: a test of the
// refusals, by their words. Test only; the product is not changed by it.
// Each state below is one a visitor can stand in: the screen's own preset, or that preset
// with the one thing changed that the refusal names.
const ready=()=>preset('HO-3'),right={name:demo.patient,id:demo.id};
const historical=versions.find(v=>v!==approvedPlan)!;
const refusals:[string,()=>Session,string][]=[
  ['another case than the featured one',()=>({...ready(),caseId:'another-case'}),'This handoff is available only for the featured demo case.'],
  ['a twin still being scanned',()=>({...preset('TW-1'),selected:approvedPlan,signature:'record'}),'Review and sign the twin before handoff.'],
  ['a twin under review',()=>({...preset('TW-4'),selected:approvedPlan,signature:'record'}),'Review and sign the twin before handoff.'],
  ['no plan selected',()=>({...preset('PL-1'),signature:'record'}),'Select a plan before handoff.'],
  ['a wall sketch selected',()=>({...ready(),selected:'sketch'}),'A wall sketch cannot be signed or exported. Select the approved recorded plan for handoff.'],
  ['an earlier recorded plan selected',()=>({...ready(),selected:historical}),'This is a historical comparison, not the approved handoff version.'],
  ['the approved plan, not signed',()=>preset('HO-1'),'The plan is not signed. Review it before handoff.'],
];
describe('the handoff refuses by name what is not ready',()=>{
  it('lets the signed, approved, featured case through, so each refusal below is its own',()=>{
    expect(exportBlock(ready())).toBeNull();
    expect(historical).toBeDefined();
    // The presets the list starts from are what the list says they are.
    expect(preset('TW-1').twin).toBe('scan');expect(preset('TW-4').twin).toBe('review');
    expect(preset('PL-1').selected).toBe('none');expect(preset('PL-1').twin).toBe('signed');
    expect(preset('HO-1').selected).toBe(approvedPlan);expect(preset('HO-1').signature).toBeNull();
  });
  it.each(refusals)('refuses %s, in its words',(_,state,words)=>{
    expect(exportBlock(state())).toBe(words);
  });
  it.each(refusals)('prepares no file for %s, even when the name and case ID are right',(_,state,words)=>{
    expect(prepareHandoff(state(),right)).toEqual({ok:false,reason:words});
  });
  it('names the first thing in the way when several are: the twin before the plan, the plan before the signature',()=>{
    // The scanning preset has no plan and no signature either.
    expect(preset('TW-1').selected).toBe('none');expect(preset('TW-1').signature).toBeNull();
    expect(exportBlock(preset('TW-1'))).toBe('Review and sign the twin before handoff.');
    expect(exportBlock({...ready(),selected:'none',signature:null})).toBe('Select a plan before handoff.');
    expect(exportBlock({...ready(),selected:historical,signature:null})).toBe('This is a historical comparison, not the approved handoff version.');
  });
  it('says each refusal once: no two states share words except the two twin states',()=>{
    expect(new Set(refusals.map(r=>r[2])).size).toBe(refusals.length-1);
  });
});
