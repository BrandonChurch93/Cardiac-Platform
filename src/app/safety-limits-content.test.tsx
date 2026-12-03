import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {Workspace} from './Workspace';
import {CaseContext} from './SessionPanels';
import {byCode,config,demo,patients,resolveRoute,screenPath,word} from './routes';
import {approvedPlan,emptyBook} from './caseSession';
import {wallBookReducer as reduce,type WallBook} from './wallPoint';
import {display} from '../copy/record';

const safety=config.cases.wren.safety;
const page=(book:WallBook,code:string)=>{
  const html=renderToStaticMarkup(<CaseContext.Provider value={{book,dispatch:()=>{}}}>
    <Workspace screen={byCode(code)} patient={demo} dockedTools={false} slot={()=>{}} open={()=>{}} play={()=>{}} previousStage="Plan"/>
  </CaseContext.Provider>);
  expect(html).toMatch(/<button[^>]*aria-haspopup="dialog"[^>]*><i[^>]*><\/i>Demo data<\/button>/);
  return html.match(/<section[^>]*aria-label="(?:Model limits|Safety distances)"[^>]*>([\s\S]*?)<\/section>/)![1]
    .replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
};
const recorded=reduce(emptyBook(),{type:'enter',code:'PL-5'});
const sketch=reduce(recorded,{type:'editSketch',paths:[[[3,4],[8,7]]]});
const limits=(b:WallBook)=>page(reduce(b,{type:'enter',code:'SY-1'}),'SY-1');
it('explains the record marker without treating it or the recorded distances as a live test',()=>{
  const pl=page(recorded,'PL-5'),sy=limits(recorded);
  for(const field of [safety.nearestArtery,safety.breathingNerve]){
    expect(pl).toContain(display(field));expect(sy).toContain(display(field));
  }
  expect(sy).toContain(safety.arteryRule.label);
  expect(sy).toContain('not a clinical cutoff');
  expect(sy).toContain('not measured on the displayed heart');
  expect(sy).toContain(word('starting-point'));
  expect(sy).toContain('Built from scans taken Friday. The heart may have changed since.');
  expect(sy.indexOf('Built from scans')).toBeLessThan(sy.indexOf(safety.arteryRule.label));
});
it.each([
  ['visitor sketch',sketch],
  ['earlier plan',reduce(recorded,{type:'choose',version:'v1'})],
  ['no selection',reduce(recorded,{type:'choose',version:'none'})],
  ['cold limits address',reduce(emptyBook(),{type:'enter',code:'SY-1'})],
] as const)('does not lend the approved distances to %s',(_,book)=>{
  const sy=limits(book);
  expect(sy).toContain('Recorded plan '+approvedPlan);
  expect(sy).toContain(safety.arteryRule.label);
  expect(sy).toContain('No safety distances are available for this selection.');
  for(const f of [safety.nearestArtery,safety.breathingNerve])expect(sy).not.toContain(display(f));
});
it('restores record distances only on a real switch back to the approved plan',()=>{
  expect(limits(reduce(sketch,{type:'choose',version:approvedPlan}))).toContain(display(safety.nearestArtery));
  expect(page(sketch,'PL-5')).toContain('No safety measurements are available for this selection.');
});
it('does not expose this Wren record under unsupported case addresses',()=>{
  const sy=byCode('SY-1');
  for(const p of patients.filter(p=>!p.screens.includes(sy.code))){
    const url=config.routes.app+sy.pattern.replace('{case}',p.slug);
    expect(resolveRoute(url).kind).toBe('unknown');
    expect(()=>screenPath(sy.code,p)).toThrow();
  }
});
