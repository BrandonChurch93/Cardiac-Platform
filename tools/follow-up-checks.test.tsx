import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {byCode,config,patients,type Case} from '../src/app/routes';
import {Workspace,RecordPane} from '../src/app/Workspace';
import {record} from '../src/copy/record';

const po=byCode('PO-3'),marta=patients.find(p=>p.slug===po.case)!;
const pane=(p?:Case)=>render(<RecordPane screen={po} patient={p}/>);
function withChecks(checks:unknown,run:()=>void){
  const obj=config.cases.ilves,old=Object.getOwnPropertyDescriptor(obj,'checks')!;
  try{Object.defineProperty(obj,'checks',{...old,value:checks});run();}finally{Object.defineProperty(obj,'checks',old);}
}
const interactive=/<(?:button|a|input|select|textarea|summary)\b|\btabindex=|role="(?:button|link)"/i;
it('marks only the recorded months as an ordered noninteractive list, including the 12-month short run without a shock',()=>{
  const h=pane(marta);expect(h).toMatch(/<ol\b[^>]*aria-label="Device checks by month"/);
  expect(h.match(/<li\b/g)).toHaveLength(config.cases.ilves.checks.length);
  const items=h.match(/<li\b[^>]*>[\s\S]*?<\/li>/g)!;
  expect(items.map(x=>x.replace(/<[^>]+>/g,''))).toEqual(['3 months 0 episodes','6 months 0 episodes','12 months 1 short run, no shock']);
  expect(h).not.toMatch(interactive);expect(h).not.toMatch(/<svg|<canvas|<img|<dl\b/);
});
it('derives row count, dates and outcomes from the records instead of painting a fixed three-bead rail',()=>{
  withChecks([{atMonths:7,text:'7 months, second observation'},{atMonths:1,text:'1 month, first observation'}],()=>{
    const h=pane(marta);expect(h.match(/<li\b/g)).toHaveLength(2);expect(h).toMatch(/1 month[\s\S]*first observation[\s\S]*7 months[\s\S]*second observation/);
    expect(h).not.toContain('12 months');
  });
  withChecks([{atMonths:6,text:'6 months, 0 episodes'}],()=>expect(pane(marta).match(/<li\b/g)).toHaveLength(1));
});
it('shows the empty record honestly when checks are missing, empty, or contain no usable observations',()=>{
  for(const checks of [undefined,[],[null,{atMonths:-1,text:'bad'},{atMonths:3,text:''}]]){
    withChecks(checks,()=>{const h=pane(marta);expect(h).toContain('No device checks are recorded for this case.');expect(h).not.toMatch(/<ol\b|<li\b|0 episodes|short run/);});
  }
});
it('preserves both card-only PO-3 listings; other and absent cases cannot borrow Marta’s checks',()=>{
  const cards=patients.filter(p=>p.screens.includes(po.code)&&p.data==='card-only');expect(cards).toHaveLength(2);
  for(const card of cards){const h=pane(card);expect(h).toContain('Case listing');expect(h).toContain(card.procedure);expect(h).toContain(card.status);expect(h).not.toMatch(/<ol\b|short run|0 episodes/);}
  for(const p of [undefined,patients.find(p=>p.data==='wren'),{...marta,slug:'wrong-owner'}]){
    expect(record(po.code,p).rows).toEqual([]);expect(pane(p)).not.toMatch(/<ol\b|short run|0 episodes/);
  }
});
it('confines the list to the record panel and leaves the existing demo chip and stand-in figure intact',()=>{
  const h=render(<Workspace screen={po} patient={marta} dockedTools={false} slot={()=>{}} open={()=>{}} play={()=>{}} previousStage=""/>);
  const section=h.match(/<section\b[^>]*aria-label="Device checks"[\s\S]*?<\/section>/)?.[0]??'';
  expect(section).toContain('data-follow-up-checks="true"');expect(section).not.toMatch(interactive);
  expect(h.replace(section,'')).not.toContain('data-follow-up-checks');expect(h).toMatch(/<button[^>]*aria-haspopup="dialog"[^>]*>[\s\S]*?Demo data<\/button>/);
  const figure=h.match(/<figure\b[\s\S]*?<\/figure>/)?.[0]??'';
  expect(figure).toContain(`aria-label="Heart workspace, ${po.heartState}"`);
  const caption=figure.match(/<figcaption>([\s\S]*?)<\/figcaption>/)?.[1]??'';
  expect(caption.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()).toBe(`Heart model ${po.heartState} / stand-in`);
  expect(figure).not.toContain(po.code);
  expect(render(<RecordPane screen={byCode('PO-2')} patient={marta}/>)).not.toContain('data-follow-up-checks');
});
it('uses only decorative CSS: a dot on each real li and a segment only to its next sibling, with natural wrapping',()=>{
  const css=readFileSync('src/app/FollowUpChecks.module.css','utf8');
  expect(css).toMatch(/\.checks\s*>\s*li::before/);expect(css).toMatch(/\.checks\s*>\s*li:not\(:last-child\)::after/);
  expect(css).toContain('overflow-wrap: anywhere');expect(css).not.toMatch(/(?:^|[;{\s])(?:max-|min-)?height\s*:|white-space:\s*nowrap|overflow:\s*hidden|@import|url\(/);
});
