import React from 'react';
import {readFileSync} from 'node:fs';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {expect,it,vi} from 'vitest';
import {byCode,demo} from './routes';
import {emptyBook} from './caseSession';
import {wallBookReducer} from './wallPoint';

// The handoff's working copy strip on a phone. The lead's rulings of 10:20 PM and 11:36 PM MT,
// 4 December 2026: the strip is the sheet's last row, handed to the phone room's sheet; the
// entry no longer docks it under the room, where it kept the sheet's bottom 45 px above the
// window's bottom edge. A browser measures the boxes; this holds the markup and the source.
vi.mock('./useBand',()=>({useBand:()=>'sheet'}));
vi.mock('react',async original=>{
  const react=await original<typeof import('react')>();
  return {...react,useSyncExternalStore:<T,>(subscribe:(cb:()=>void)=>()=>void,read:()=>T,server?:()=>T)=>react.useSyncExternalStore(subscribe,read,server??read)};
});
const {Workspace}=await import('./Workspace');
const {CaseContext}=await import('./SessionPanels');
const draw=(code:string,dockedTools:boolean)=>{
  const book=wallBookReducer(emptyBook(),{type:'enter',code});
  return render(<CaseContext.Provider value={{book,dispatch:()=>{}}}><Workspace screen={byCode(code)} patient={demo}
    dockedTools={dockedTools} slot={()=>{}} open={()=>{}} play={()=>{}} previousStage=""/></CaseContext.Provider>);
};
const count=(h:string,r:RegExp)=>[...h.matchAll(r)].length;
const strip=/<\/footer><\/div><div class="[^"]*_sheetStrip_[^"]*" data-sheet-strip="true">(<details\b[\s\S]*?<\/details>)<\/div><\/section>/;

it('hands the working copy to the sheet as its last row where the entry asks for it out of the foot',()=>{
  const h=draw('HO-3',true),row=strip.exec(h);
  expect(row,'the strip is the sheet\'s last child, after the box that scrolls').toBeTruthy();
  // The one working copy of the page, with its three controls, and it is the strip's.
  expect(count(h,/<summary>Working copy\b/g)).toBe(1);
  expect(row![1]).toMatch(/^<details\b[^>]*><summary>Working copy\b/);
  expect(count(row![1],/<button\b/g)).toBeGreaterThanOrEqual(3);
  // It stands inside the sheet, which carries the surface's one mark: no role of its own.
  expect(row![1]).not.toContain('data-layout-role');
  expect(count(h,/data-layout-role="sheet"/g)).toBe(1);
  // The sheet is the section it closes.
  expect(h).toMatch(/<section\b[^>]*data-phone-sheet="true"[^>]*data-layout-role="sheet"/);
});

it('draws no strip where the working copy stays in the sheet\'s foot',()=>{
  for(const code of ['HO-3','HO-2','PL-4']){
    const h=draw(code,false);
    expect(h,code).not.toContain('data-sheet-strip');
    expect(count(h,/<summary>Working copy\b/g),code).toBe(1);
  }
});

it('docks nothing under the room in the entry',()=>{
  const entry=readFileSync('src/app/entry.tsx','utf8');
  // The entry still decides where the strip is wanted and tells the room.
  expect(entry).toMatch(/dockedTools=\{!!handoffTools\}/);
  // It draws no working copy of its own and writes no attribute for a docked strip.
  expect(entry).not.toContain('Handoff working copy');
  expect(entry).not.toContain('data-handoff-tools');
  expect(entry).not.toContain('css.handoffTools');
  expect(entry).not.toMatch(/<SessionTools\b/);
});
