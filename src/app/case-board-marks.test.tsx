import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {readdirSync,readFileSync} from 'node:fs';
import {beforeEach,describe,expect,it,vi} from 'vitest';
import {addresses,config} from './routes';
import {emptyBook} from './caseSession';
import {wallBookReducer} from './wallPoint';
import {placeId,type Band} from './panelLayout';

// The case board on the two case lists (IN-2 Cases, IN-3 Find a case). The lead's ruling of
// 6:22 PM MT, 5 December 2026, on kit/02B-SITE-AND-MOTION.md line 54 ("A panel that holds a
// list or a document stands square, because it is for reading"):
// 1. From the medium breakpoint up the board is the screen's one main panel in fact: it stands
//    in a place that draws the glass, as the 36 screens' main panel does, and that place carries
//    the mark the arrangement made (role and opening number), once.
// 2. It stands square: no turn, no tilt, at rest and under the pointer.
// 3. Everything of the board is inside that place; the cards stay cards.
// 4. Below the medium breakpoint nothing changes: the list is the sheet's content.
// 6. The figure in the directory stage is the stage and says so at the call; it holds no word
//    and no control.
let band:Band='wide';
vi.mock('./useBand',()=>({useBand:()=>band}));
vi.mock('react',async original=>{
  const react=await original<typeof import('react')>();
  return {...react,useSyncExternalStore:<T,>(subscribe:(cb:()=>void)=>()=>void,read:()=>T,server?:()=>T)=>
    react.useSyncExternalStore(subscribe,read,server??read)};
});
const {Workspace}=await import('./Workspace');
const {CaseContext}=await import('./SessionPanels');
beforeEach(()=>{band='wide'});

const lists=['IN-2','IN-3'] as const;
function screen(code:string){
  const r=[...addresses.values()].find(r=>r.kind==='screen'&&r.screen.code===code&&!r.patient);
  if(!r||r.kind!=='screen')throw Error(code);
  const book=wallBookReducer(emptyBook(),{type:'enter',code});
  return render(<CaseContext.Provider value={{book,dispatch:()=>{}}}><Workspace screen={r.screen} patient={r.patient}
    dockedTools={false} slot={()=>{}} open={()=>{}} play={()=>{}} previousStage=""/></CaseContext.Provider>);
}
const count=(h:string,re:RegExp)=>(h.match(re)??[]).length;
const text=(h:string)=>h.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
// The element that opens at `from` in `h`, whole, by counting its own tag's openings and closings.
function whole(h:string,from:number){
  const tag=/^<(\w+)/.exec(h.slice(from))![1],step=new RegExp('<'+tag+'\\b[^>]*>|</'+tag+'>','g');
  step.lastIndex=from;let depth=0;
  for(let m=step.exec(h);m;m=step.exec(h)){depth+=m[0].startsWith('</')?-1:1;if(depth===0)return h.slice(from,m.index+m[0].length)}
  throw Error('unclosed '+tag);
}

describe.each(['wide','medium'] as const)('from the medium breakpoint up (%s)',size=>{
  it.each(lists)('%s: the board stands in one place that draws the glass and carries the arrangement\'s main mark',code=>{
    band=size;const h=screen(code),main=h.match(/<main\b[^>]*>.*<\/main>/s)![0];
    // One main mark on the screen, with its opening number, on the place; no other panel, no fold.
    const marked=[...h.matchAll(/<(\w+)\b[^>]*data-layout-role="main"[^>]*>/g)];
    expect(marked.map(m=>m[1])).toEqual(['div']);
    const tag=marked[0][0];
    expect(tag).toMatch(/\bclass="[^"]*_caseBoard_[^"]*"/);
    expect(tag).toMatch(/\bdata-layout-opened="[1-9]\d*"/);
    expect(tag).toContain('data-panel-place="true"');expect(tag).toContain('data-pointer-glass="true"');
    expect(tag).toMatch(new RegExp('\\bid="'+placeId('[\\w-]+')+'"'));
    expect(count(h,/data-panel-place="true"/g)).toBe(1);
    expect(count(h,/data-layout-role="(?:supporting|sheet)"/g)).toBe(0);
    expect(count(h,/<button\b[^>]*data-layout-role="chip"[^>]*data-layout-opened=/g)).toBe(0);
    // The place stands in the main area itself (in no wing, so in nothing that turns it), after the stage's box.
    const place=whole(main,main.indexOf(tag));
    expect(main).toMatch(/^<main\b[^>]*><div class="[^"]*_directoryStage_[^"]*">/);
    const stageBox=whole(main,main.indexOf('<div',1));
    expect(main.slice(main.indexOf(stageBox)+stageBox.length).startsWith(tag)).toBe(true);
    expect(main).not.toMatch(/_wings_/);
    // What the place holds, in order: the title group, then one bare section, the panel, which carries no mark.
    const inside=place.slice(tag.length,-'</div>'.length);
    expect(inside).toMatch(/^<div class="[^"]*_panelHead_[^"]*"><div class="[^"]*_eyebrow_[^"]*">.*?<\/div>\s*<h1\b[^>]*>[^<]+<\/h1><\/div><section class="[^"]*_boardPane_[^"]*">/s);
    const pane=whole(inside,inside.indexOf('<section'));
    expect(inside.endsWith(pane)).toBe(true);
    expect(pane.match(/^<section\b[^>]*>/)![0]).not.toContain('data-layout-role');
    // Everything of the board is in the panel, and nothing of it stands after the place.
    if(code==='IN-3'){
      // No second heading (the lead's ruling of 7:10 PM MT, 5 December 2026): the place's title is the one heading. No
      // head row, no h2; the panel opens with the search line, and the count is the last thing on that line, in words.
      expect(pane).not.toMatch(/_boardHead_|<h2\b|Case directory/);
      expect(pane).toMatch(/^<section\b[^>]*><div class="[^"]*_filters_[^"]*"><label>Search cases<input/);
      const line=whole(pane,pane.indexOf('<div'));
      expect(count(line,/<label>/g)).toBe(4);
      // The search field's words (the lead's, 7:33 PM MT, 5 December 2026): short enough to show whole at the smallest
      // medium screen. The label stays. One field, so the sheet below the medium breakpoint draws the same words.
      expect(line).toMatch(/^<div class="[^"]*"><label>Search cases<input\b[^>]*\bplaceholder="Name or case"[^>]*><\/label>/);
      expect(count(readFileSync('src/app/Workspace.tsx','utf8'),/placeholder="/g)).toBe(1);
      expect(line.endsWith('</label><span role="status" data-case-count="true">'+config.cases.list.length+' cases</span></div>')).toBe(true);
      expect(count(h,/data-case-count="true"/g)).toBe(1);
      expect(count(pane,/<div class="[^"]*_caseList_[^"]*">/g)).toBe(1);
      expect(count(pane,/<a\b[^>]*class="[^"]*_caseCard_/g)).toBe(config.cases.list.length);
    }else{
      // IN-2 keeps its head row: the day, the group with its count, and Play the case.
      expect(pane).toMatch(/^<section\b[^>]*><div class="[^"]*_boardHead_[^"]*"><div><div class="[^"]*_eyebrow_[^"]*">Case directory/);
      expect(count(pane,/<h2\b/g)).toBe(1);
      expect(pane).toMatch(/<h2>Upcoming <sup>\d\d<\/sup><\/h2>/);
      expect(count(h,/data-case-count="true"/g)).toBe(0);
      expect(count(pane,/<div class="[^"]*_tabrow_[^"]*">/g)).toBe(1);
      expect(count(pane,/<div\b[^>]*role="region"[^>]*aria-label="Case gallery"/g)).toBe(1);
      expect(count(pane,/<div class="[^"]*_railControls_[^"]*">/g)).toBe(1);
      expect(count(pane,/<a\b[^>]*class="[^"]*_caseCard_/g)).toBeGreaterThan(0);
    }
    const after=main.slice(main.indexOf(place)+place.length);
    expect(after).toMatch(/^<div class="[^"]*_beatRow_[^"]*">/);
    for(const name of ['_boardHead_','_tabrow_','_filters_','_caseList_','_caseRail_','_railControls_','_caseCard_','_atlasKey_','<h1','<h2'])
      expect(main.replace(place,'').includes(name),name).toBe(false);
    // The cards stay cards: every card in the panel carries the card mark, and no card stands elsewhere.
    const cards=[...h.matchAll(/<a\b[^>]*class="[^"]*_caseCard_[^"]*"[^>]*>/g)].map(m=>m[0]);
    for(const card of cards)expect(card).toContain('data-layout-role="card"');
    expect(count(h,/data-layout-role="card"/g)).toBe(cards.length);
  });
  // What the pattern for the list's arguments once pinned by the word `head` (the lead's ruling of 6:42:46 PM MT,
  // 5 December 2026): the title is the place's to draw, not the list's.
  it.each(lists)('%s: the place\'s heading is drawn once, inside the marked panel, before the section, and the list\'s section draws no heading of the place',code=>{
    band=size;const h=screen(code);
    // Once on the screen.
    expect(count(h,/<div class="[^"]*_panelHead_[^"]*">/g)).toBe(1);expect(count(h,/<h1\b/g)).toBe(1);
    // The section the list's component returns draws none of it.
    const sections=[...h.matchAll(/<section class="[^"]*(?:_boardPane_|_caseBoard_)[^"]*">/g)];
    expect(sections).toHaveLength(1);
    const section=whole(h,sections[0].index);
    expect(section).not.toMatch(/_panelHead_|<h1\b/);
    // It is the first thing inside the marked panel, and the section follows it.
    const marked=[...h.matchAll(/<div\b[^>]*data-layout-role="main"[^>]*>/g)];
    expect(marked).toHaveLength(1);
    const place=whole(h,marked[0].index),inside=place.slice(marked[0][0].length);
    expect(inside).toMatch(/^<div class="[^"]*_panelHead_[^"]*">/);
    const head=whole(inside,0);
    expect(count(head,/<h1\b/g)).toBe(1);
    expect(inside.slice(head.length).startsWith(sections[0][0])).toBe(true);
  });
  it.each(lists)('%s: the figure in the directory stage claims the stage and holds no word and no control',code=>{
    band=size;const h=screen(code);
    const at=h.search(/<div class="[^"]*_directoryStage_[^"]*"><figure\b/);
    expect(at).toBeGreaterThan(-1);
    const figure=whole(h,h.indexOf('<figure',at));
    expect(figure).toMatch(/^<figure\b[^>]*\baria-label="Heart workspace, rest"[^>]*\bdata-layout-role="stage"/);
    expect(count(h,/data-layout-role="stage"/g)).toBe(1);
    expect(text(figure)).toBe('');
    expect(figure).not.toMatch(/<(?:button|a|input|select|textarea|summary)\b/);
  });
});

it.each(lists)('%s below the medium breakpoint: the sheet\'s own element carries the bare role and the list in it carries none',code=>{
  band='sheet';const h=screen(code);
  const sheets=[...h.matchAll(/<(\w+)\b[^>]*data-layout-role="sheet"[^>]*>/g)].map(m=>m[0]);
  expect(sheets.length).toBe(1);
  expect(sheets[0]).toMatch(/^<section\b[^>]*data-phone-sheet="true"/);
  expect(sheets[0]).not.toContain('data-layout-opened');
  expect(count(h,/data-layout-role="(?:main|supporting)"/g)).toBe(0);
  expect(count(h,/data-panel-place=/g)).toBe(0);
  expect(h).not.toMatch(/_directoryStage_/);expect(h).not.toMatch(/_boardPane_/);
  const board=[...h.matchAll(/<div data-case-board="[^"]*"><section\b[^>]*>/g)].map(m=>m[0]);
  expect(board).toEqual(['<div data-case-board="'+code+'"><section class="'+/class="([^"]*_caseBoard_[^"]*)"/.exec(h)![1]+'">']);
});

it('stands square: no rule that names the board or its panel turns, tilts or sets a depth',()=>{
  const sheet=readFileSync('src/ui/room.module.css','utf8').replace(/\/\*[\s\S]*?\*\//g,'');
  let seen=0;
  for(const [,selectors,body] of sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)){
    if(!/\.(?:caseBoard|boardPane)(?![\w-])/.test(selectors))continue;
    seen++;
    expect(body,selectors.trim()).not.toMatch(/(?:^|;)\s*(?:transform|rotate|perspective|translate|scale)\s*:/);
  }
  expect(seen).toBeGreaterThan(0);
});

// The lead's ruling A of 6:30 PM MT, 5 December 2026: one new rule on the board's panel, its three declarations
// word for word those of the place's own rule, so that on IN-3 the list alone scrolls and the search line stays;
// the rows' rule and the list's rule reach the panel by selector only, their declarations unchanged.
const rules=(()=>{
  const sheet=readFileSync('src/ui/room.module.css','utf8').replace(/\/\*[\s\S]*?\*\//g,'');
  return [...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>({selector:m[1].trim(),body:m[2].trim()}));
})();
const bodies=(selector:string)=>rules.filter(r=>r.selector===selector).map(r=>r.body);
it('pins the panel\'s one rule and the rows\' and the list\'s declarations from the sheet\'s text',()=>{
  // The place, as before the panel stood in it.
  expect(bodies('.workmain[data-room]>.caseBoard')).toEqual(['flex:1 1 0;min-height:0;display:flex;flex-direction:column;margin-block:clamp(12px,2vh,32px) 0','position:relative;z-index:1']);
  expect(bodies('.workmain[data-room]>.caseBoard>*')).toEqual(['flex:none']);
  // The new rule: exactly these three declarations, each one the place's own.
  expect(bodies('.workmain[data-room]>.caseBoard[data-panel-place]>.boardPane')).toEqual(['flex:1 1 0;display:flex;flex-direction:column']);
  // The rows and the list, by selector only.
  expect(bodies('.workmain[data-room]>.caseBoard>.boardPane>*')).toEqual(['flex:none']);
  expect(bodies('.workmain[data-room]>.caseBoard>.boardPane>.caseList')).toEqual(['flex:1 1 0;min-height:0;grid-auto-rows:max-content;overflow:hidden auto;overscroll-behavior:contain;scrollbar-width:thin']);
  expect(bodies('.workmain[data-room]>.caseBoard>.caseList')).toEqual([]);
  // The count on IN-3's search line from the medium breakpoint up (the lead's ruling of 7:10 PM MT, 5 December 2026):
  // in the line's own flow, its last item, as tall as a field is at least, in the sheet's count's size and tone.
  expect(bodies('.workmain[data-room]>.caseBoard>.boardPane>.filters>span[data-case-count]')).toEqual(['flex:none;display:flex;align-items:center;min-height:var(--touch);font-size:var(--text-min);font-variant-numeric:tabular-nums;color:var(--muted);white-space:nowrap']);
  // The fields' widths from the medium breakpoint up (the lead's ruling of 7:33 PM MT, 5 December 2026): each filter
  // takes its own width, which holds its widest option, and the search field takes the rest. The line's own rules stand.
  expect(bodies('.workmain[data-room]>.caseBoard>.boardPane>.filters>label:has(>select)')).toEqual(['flex:none']);
  expect(bodies('.workmain[data-room]>.caseBoard>.boardPane>.filters>label>select')).toEqual(['display:block']);
  expect(bodies('.filters label')).toEqual(['flex:1;min-width:110px;font-size:max(13px,var(--text-min));color:var(--muted)','flex-basis:40%']);
  expect(bodies('.filters input,.filters select')).toEqual(['margin-top:4px;width:100%']);
  // The four fields are one height: each label is as tall as the tallest, and its field takes what its words leave.
  expect(bodies('.workmain[data-room]>.caseBoard>.boardPane>.filters>label')).toEqual(['align-self:stretch;display:grid;grid-template-rows:auto 1fr']);
  const phone=readFileSync('src/ui/phone.module.css','utf8');
  expect(phone).toContain('.sheetPanel>[data-case-board] [data-case-count]{font-size:var(--text-min);font-weight:var(--weight-glass);font-variant-numeric:tabular-nums;color:var(--muted)}');
});
it('reaches the board\'s panel on the two lists and nothing else: the class is named in seven rules and drawn once',()=>{
  // In the sheets: every rule that names the class hangs it under the board's place in the room.
  const named=rules.filter(r=>/\.boardPane(?![\w-])/.test(r.selector)).map(r=>r.selector);
  expect(named).toEqual(['.workmain[data-room]>.caseBoard[data-panel-place]>.boardPane','.workmain[data-room]>.caseBoard>.boardPane>*','.workmain[data-room]>.caseBoard>.boardPane>.caseList','.workmain[data-room]>.caseBoard>.boardPane>.filters>span[data-case-count]',
    '.workmain[data-room]>.caseBoard>.boardPane>.filters>label:has(>select)','.workmain[data-room]>.caseBoard>.boardPane>.filters>label>select',
    '.workmain[data-room]>.caseBoard>.boardPane>.filters>label']);
  for(const dir of ['src/ui','src/app','src/site'])for(const f of readdirSync(dir).filter(f=>f.endsWith('.css')&&f!=='room.module.css'))
    expect(readFileSync(dir+'/'+f,'utf8'),dir+'/'+f).not.toMatch(/boardPane/);
  // In the product: one element is drawn with it, the section the case lists' own component returns where it is not the sheet's.
  const uses:string[]=[];
  for(const dir of ['src/ui','src/app','src/site','src/core'])for(const f of readdirSync(dir).filter(f=>/\.tsx?$/.test(f)&&!/\.test\./.test(f)))
    for(const _ of readFileSync(dir+'/'+f,'utf8').matchAll(/boardPane/g))uses.push(dir+'/'+f);
  expect(uses).toEqual(['src/app/Workspace.tsx']);
  expect(readFileSync('src/app/Workspace.tsx','utf8')).toContain('return <section className={sheet?css.caseBoard:css.boardPane}>');
  // And on the 36 screens no element carries it, at wide and at medium.
  let seen=0;
  for(const size of ['wide','medium'] as const)for(const r of addresses.values()){
    if(r.kind!=='screen'||(lists as readonly string[]).includes(r.screen.code))continue;
    band=size;const book=wallBookReducer(emptyBook(),{type:'enter',code:r.screen.code});
    const h=render(<CaseContext.Provider value={{book,dispatch:()=>{}}}><Workspace screen={r.screen} patient={r.patient}
      dockedTools={false} slot={()=>{}} open={()=>{}} play={()=>{}} previousStage=""/></CaseContext.Provider>);
    expect(h,size+' '+r.screen.code).not.toMatch(/_boardPane_|_caseBoard_/);seen++;
  }
  expect(seen).toBeGreaterThan(60);
});
