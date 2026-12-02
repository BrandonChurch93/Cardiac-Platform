import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {newRegister,checkRegister} from './parts.mjs';
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8'));
const fake='a'.repeat(64),revision='1'.repeat(40);
const make=()=>newRegister(revision,()=>fake);
const check=(r:ReturnType<typeof make>,phase=1)=>checkRegister(r,{phase,readHash:()=>fake});
describe('honest stand-in register',()=>{
  it('covers exactly the configured parts and units, including unimplemented declarations',()=>{
    const result=check(make());
    expect(result.count).toBe(cfg.parts.length);expect(result.units).toBe(cfg.units.length);
    expect(result.declared).toContain('film-mix');expect(result.held).toEqual([]);
  });
  it('never promotes a part by changing its state or a shared file',()=>{
    const r=make();expect(checkRegister(r,{phase:1,readHash:()=>'b'.repeat(64)}).drift.length).toBeGreaterThan(0);
    for(const state of ['built','fallback']){r.parts[0].state=state;expect(()=>check(r)).toThrow(/Unverified promotion/);}
  });
  it('rejects missing and duplicate ids, wrong units and invented source assignments',()=>{
    const r=make();r.parts.pop();expect(()=>check(r)).toThrow(/exactly once/);
    const dupe=make();dupe.parts[1].id=dupe.parts[0].id;expect(()=>check(dupe)).toThrow(/exactly once/);
    const wrong=make();wrong.parts[0].unit='film';expect(()=>check(wrong)).toThrow(/Wrong unit/);
    const declared=make();declared.parts.find(p=>p.basis==='declaration')!.files=['index.html'];expect(()=>check(declared)).toThrow(/fabricated/);
  });
  it('will not accept missing baselines, original hash edits or unsafe paths',()=>{
    const r=make();delete r.baseline.files[r.parts[0].files[0]];expect(()=>check(r)).toThrow(/paths differ/);
    const edit=make();expect(()=>checkRegister(edit,{phase:1,readHash:()=>fake,checkOriginal:()=>''.padEnd(64,'b')})).toThrow(/original/);
    const bad=make();bad.parts[0].files=['src/../parts/PARTS.json'];expect(()=>check(bad)).toThrow(/Invalid source path/);
  });
  it('defers only the four named film parts at Phase 5, and none at Phase 6',()=>{
    const ids=cfg.parts.map((p:{id:string})=>p.id);
    expect(ids.filter((id:string)=>!check(make(),5).held.includes(id)).sort()).toEqual(['film-cut','film-mix','prompt-opening','review-page']);
    expect(check(make(),6).held).toEqual(ids);
  });
});
