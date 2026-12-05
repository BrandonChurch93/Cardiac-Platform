import {readFileSync} from 'node:fs';
import {parse,type Rule} from 'postcss';
import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {expect,it} from 'vitest';
import {firstBlock,paneBlocks,resultFirst} from './paneOrder';
import {CaseContext,SessionPanel} from './SessionPanels';
import {byCode,demo} from './routes';
import {approvedPlan,emptyBook} from './caseSession';
import {wallBookReducer as reduce,type WallBook} from './wallPoint';

// The lead's order of 12:13 AM MT, 5 December 2026: in PL-4's pane the answer stands first.
// The first block is the result (the "After" card when a calculation is complete, the line
// "No calculation saved for this selection." when none); everything else follows in its
// present order. Order in the document, not a visual order laid over it; PL-4 alone.
// The lead's addition of 12:36 AM MT: the line "Before · ... loops" travels with the answer,
// directly above it inside the first block, so the comparison the screen is named for is
// not split. And his words for the note under the recorded rows, now that the result stands
// above them too: "The plan details directly above are recorded values."
const rest=['state','versions','facts','note','study'];
it('puts the result first in PL-4\'s pane and nowhere else',()=>{
  expect(paneBlocks('PL-4')).toEqual(['result',...rest]);
  expect(resultFirst('PL-4')).toBe(true);
  expect(firstBlock('PL-4')).toEqual(['before','result']);
  for(const code of ['PL-1','PL-2','PL-3','PL-5','HO-1','HO-2','HO-3','PO-1','TW-4','SY-2','IN-4']){
    expect(paneBlocks(code),code).toEqual(rest);
    expect(resultFirst(code),code).toBe(false);
    expect(firstBlock(code),code).toEqual([]);
  }
});

const entered=(code:string)=>reduce(emptyBook(),{type:'enter',code});
const computed=(code:string):WallBook=>{const b=entered(code),s=b.current!;
  return reduce(b,{type:'engineResult',from:s,version:s.selected,result:{caseId:demo.slug,version:String(s.selected),siteId:null,space:'wall',lineCount:2,lengthMm:46,pointCount:14,tested:26,loops:[]}})};
const pane=(code:string,book:WallBook,headed=true)=>render(<CaseContext.Provider value={{book,dispatch:()=>{throw Error('Static read dispatched an action')}}}>
  <SessionPanel screen={byCode(code)} headed={headed}/></CaseContext.Provider>);
// Where each named block starts in the pane's markup.
// The recorded rows are the first list after the state line; the result's own list stands in its card.
const starts=(h:string)=>{const state=h.search(/<div class="_state_/);return {
  result:Math.max(h.indexOf('<div data-computed-study'),h.indexOf('<p>No calculation saved for this selection.')),
  state,versions:h.search(/<label class="_field_/),facts:h.indexOf('<dl',state),
  note:h.indexOf('<p>The plan details directly above are recorded values.</p>'),study:h.indexOf('aria-label="Local wall study"')}};
const once=(h:string)=>(h.match(/<div data-computed-study|<p>No calculation saved for this selection\./g)??[]).length;

it('draws the result as the first block of PL-4\'s pane, with a calculation and without',()=>{
  for(const [state,book] of [['none saved',entered('PL-4')],['complete',computed('PL-4')]] as const){
    const h=pane('PL-4',book),at=starts(h);
    expect(once(h),state).toBe(1);
    // The first block is the result, in the holder that carries the study's own rules.
    expect(h,state).toMatch(state==='complete'
      ?/^<section\b[^>]*><div class="_study_[^"]*"><div data-computed-study="true"><h3>After · Calculated for plan [^<]+<\/h3><dl>/
      :/^<section\b[^>]*><div class="_study_[^"]*"><p>No calculation saved for this selection\. <a href="[^"]+">Open the run screen →<\/a><\/p><\/div><div class="_state_/);
    // Everything else follows in the order it had.
    for(const name of rest)expect(at[name as keyof typeof at],state+' '+name).toBeGreaterThan(at.result);
    expect([at.state,at.versions,at.facts,at.note,at.study],state).toEqual([at.state,at.versions,at.facts,at.note,at.study].slice().sort((a,b)=>a-b));
    // The study section keeps its heading and its sentence, and no longer holds the result.
    const study=h.slice(at.study);
    expect(study,state).toMatch(/^aria-label="Local wall study"><h3>Local wall study<\/h3><p>[^<]+ · invented wall coordinates, not a patient simulation\.<\/p>/);
    expect(study,state).not.toMatch(/data-computed-study|No calculation saved/);
  }
  // Where the sheet draws the pane without a panel head, the eyebrow and heading stand over it and the result is the first block after them.
  expect(pane('PL-4',computed('PL-4'),false)).toMatch(/^<section\b[^>]*><div class="_instrument_[^"]*">[\s\S]*?<\/div><h2>[^<]+<\/h2><div class="_study_[^"]*"><div data-computed-study="true">/);
});

it('leaves PL-1 and PL-3 as they were: the result is the last part of the study section',()=>{
  for(const code of ['PL-1','PL-3'])for(const [state,book] of [['none saved',entered(code)],['complete',computed(code)]] as const){
    const h=pane(code,book),at=starts(h),where=code+' '+state;
    expect(once(h),where).toBe(1);
    expect(h,where).toMatch(/^<section\b[^>]*><div class="_instrument_[^"]*">[\s\S]*?<\/div><h2>[^<]+<\/h2><div class="_state_/);
    expect(at.result,where).toBeGreaterThan(at.study);
    expect(h,where).toMatch(state==='complete'?/<\/p><\/div><\/section><\/section>$/:/<p>No calculation saved for this selection\.<\/p><\/section><\/section>$/);
    expect((h.match(/class="_study_/g)??[]).length,where).toBe(1);
  }
});

// A sitting that holds the no-treatment baseline (all sites, no plan selected) and then
// works on the approved plan: without a calculation for it, and with one.
const result=(version:string)=>({caseId:demo.slug,version,siteId:null,space:'wall',lineCount:version==='none'?0:2,lengthMm:version==='none'?0:46,pointCount:version==='none'?0:14,tested:26,loops:version==='none'?[{name:'Loop A',ms:212.5},{name:'Loop B',ms:240}]:[]});
const withBaseline=(code:string,complete:boolean):WallBook=>{
  let b=reduce(entered(code),{type:'choose',version:'none'});
  b=reduce(b,{type:'engineResult',from:b.current!,version:'none',result:result('none')});
  b=reduce(b,{type:'choose',version:approvedPlan});
  return complete?reduce(b,{type:'engineResult',from:b.current!,version:approvedPlan,result:result(String(approvedPlan))}):b;
};
const before='<p data-guide-target="computed-before">Before · 2 loops from 26 sites with no treatment lines.</p>';

it('keeps the Before line with the answer on PL-4: directly above it, inside the first block',()=>{
  for(const complete of [false,true]){
    const h=pane('PL-4',withBaseline('PL-4',complete)),where=complete?'complete':'none saved';
    expect(h.split(before).length-1,where).toBe(1);
    // The holder opens with the Before line; the result follows it with nothing between.
    expect(h,where).toMatch(/^<section\b[^>]*><div class="_study_[^"]*"><p data-guide-target="computed-before">Before · /);
    expect(h,where).toContain(before+(complete?'<div data-computed-study="true"><h3>After · Calculated for plan ':'<p>No calculation saved for this selection. <a href='));
    // The block closes before the state line, and the study section below holds neither.
    const at=starts(h);
    expect(h.indexOf(before),where).toBeLessThan(at.result);expect(at.result,where).toBeLessThan(at.state);
    expect(h.slice(at.study),where).not.toMatch(/computed-before|Before · /);
    expect(once(h),where).toBe(1);
  }
  // No baseline, or no plan selected: no Before line, as before.
  expect(pane('PL-4',computed('PL-4'))).not.toContain('computed-before');
  const none=reduce(withBaseline('PL-4',false),{type:'choose',version:'none'});
  expect(pane('PL-4',none)).not.toContain('computed-before');
  // PL-1 and PL-3 never drew it and do not now.
  for(const code of ['PL-1','PL-3'])for(const complete of [false,true])expect(pane(code,withBaseline(code,complete)),code).not.toContain('Before · ');
});

it('says where the recorded values stand, on the three screens that carry the note',()=>{
  for(const code of ['PL-1','PL-3','PL-4']){
    const h=pane(code,entered(code));
    if(code==='PL-1'&&!h.includes('recorded values'))continue; // PL-1 opens with no plan selected: no note to read
    expect(h,code).toContain('<p>The plan details directly above are recorded values.</p>');
    expect(h,code).not.toContain('The plan details above are');
  }
  expect(pane('PL-4',entered('PL-4'))).toContain('<p>The plan details directly above are recorded values.</p>');
});

// The line that divided the record from the calculation still divides them, in the new
// order (the lead, 12:36 AM MT): nothing stands above PL-4's first block but the pane's own
// padding, and the same line, with its same space over and under, stands between the first
// block and the state line. Two rules, and no number of their own: the test reads the
// line's three declarations from the study holder's rule and holds the new rules to them.
it('moves the dividing line from the head of PL-4\'s first block to its foot, with the numbers it had',()=>{
  const rules:Rule[]=[];parse(readFileSync('src/ui/session.module.css','utf8')).walkRules(r=>{rules.push(r)});
  const decls=(r:Rule)=>Object.fromEntries(r.nodes.flatMap(n=>n.type==='decl'?[[n.prop,n.value]]:[]));
  const own=(selector:string)=>rules.filter(r=>r.parent?.type==='root'&&r.selector.replace(/\s+/g,'')===selector);
  const [holder]=own('.study');
  expect(decls(holder!)).toEqual({'border-top':'1px solid var(--line)','margin-top':'16px','padding-top':'4px'});
  const first=own('[data-screen="PL-4"].panel>.study.study:has(+.state)'),next=own('[data-screen="PL-4"].panel>.study+.state');
  expect(first.length).toBe(1);expect(next.length).toBe(1);
  // The head of the first block: no line, and none of the line's space.
  expect(decls(first[0]!)).toEqual({'border-top':'0','margin-top':'0','padding-top':'0'});
  // Its foot: the holder's own three declarations, word for word.
  expect(decls(next[0]!)).toEqual(decls(holder!));
  // Both stand after the holder's rule, and the first outweighs every other rule in the file
  // that sets the holder's upper margin (one class more than the widest of them).
  const classes=(selector:string)=>(selector.match(/\.[\w-]+|\[[^\]]+\]|:has\(/g)??[]).length;
  const others=rules.filter(r=>r!==first[0]&&/\.study$/.test(r.selector.trim())&&r.nodes.some(n=>n.type==='decl'&&/^margin(-top|-block(-start)?)?$/.test(n.prop)));
  expect(others.length).toBeGreaterThanOrEqual(2);
  for(const r of others)expect(classes(first[0]!.selector),r.selector).toBeGreaterThan(classes(r.selector));
  expect(rules.indexOf(first[0]!)).toBeGreaterThan(rules.indexOf(holder!));
});
