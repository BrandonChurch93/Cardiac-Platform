import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {beforeEach,expect,it,vi} from 'vitest';
import {addresses,config} from './routes';
import {emptyBook} from './caseSession';
import {wallBookReducer} from './wallPoint';
import {arrange,bandOf,chipRoom,focusOpened,placeId,raise,settle,type Band,type Open} from './panelLayout';

let band:Band='wide';
// Set to draw a screen as it stands after its folded left panel's chip is pressed: the
// two panels a screen starts with (supporting, then main) are handed to it the other
// way round, which is what raise() makes of them. Nothing else's state is touched.
let leftRaised=false;
const startsWithBoth=(v:unknown):v is [Open,Open]=>Array.isArray(v)&&v.length===2&&v[0]?.kind==='supporting'&&v[1]?.kind==='main'&&typeof v[0].id==='string';
vi.mock('./useBand',()=>({useBand:()=>band}));
vi.mock('react',async original=>{
  const react=await original<typeof import('react')>();
  return {...react,useState:(first:unknown)=>react.useState(leftRaised&&startsWithBoth(first)?raise(first,first[0].id):first),useSyncExternalStore:<T,>(subscribe:(cb:()=>void)=>()=>void,read:()=>T,server?:()=>T)=>
    react.useSyncExternalStore(subscribe,read,server??read)};
});
const {Workspace}=await import('./Workspace');
const {CaseContext}=await import('./SessionPanels');
beforeEach(()=>{band='wide';leftRaised=false});

const caps=config.layout.panels,bp=config.layout.breakpoints,cap=config.layout.chips.max;
const open=(...kinds:Open['kind'][]):Open[]=>kinds.map((kind,i)=>({id:'p'+(i+1),kind}));
const ids=(list:{id:string}[])=>list.map(p=>p.id);

it('names the band from the configured breakpoints',()=>{
  expect([bp.wide,bp.wide-1,bp.medium,bp.medium-1].map(w=>bandOf(w,bp))).toEqual(['wide','medium','medium','sheet']);
  for(const [name,size] of Object.entries(config.layout.sizes))
    expect(bandOf(size.width,bp),name).toBe({wide:'wide',medium:'medium',tablet:'sheet',phone:'sheet'}[name]);
});
it('keeps one main and the configured supporting panels at wide and folds the oldest into chips',()=>{
  expect(caps).toMatchObject({main:1,supporting:2});
  const full=arrange(open('supporting','supporting','main'),'wide',caps,99);
  expect(full.panels.map(p=>[p.id,p.role,p.opened])).toEqual([['p1','supporting',1],['p2','supporting',2],['p3','main',3]]);
  expect(full.chips).toEqual([]);
  const over=arrange(open('supporting','supporting','main','supporting'),'wide',caps,99);
  expect(ids(over.panels)).toEqual(['p2','p3','p4']);
  expect(over.chips).toEqual([{id:'p1',role:'chip',opened:1}]);
  const twoMains=arrange(open('main','supporting','main'),'wide',caps,99);
  expect(ids(twoMains.panels)).toEqual(['p2','p3']);expect(ids(twoMains.chips)).toEqual(['p1']);
});
it('shows the newest panel alone at medium, and as a sheet below it',()=>{
  const list=open('supporting','main','supporting');
  const medium=arrange(list,'medium',caps,99),sheet=arrange(list,'sheet',caps,99);
  expect(medium.panels).toEqual([{id:'p3',role:'supporting',opened:3}]);
  expect(sheet.panels).toEqual([{id:'p3',role:'sheet',opened:3}]);
  for(const r of [medium,sheet])expect(r.chips.map(p=>[p.id,p.role,p.opened])).toEqual([['p1','chip',1],['p2','chip',2]]);
  expect(arrange(raise(list,'p2'),'medium',caps,99).panels).toEqual([{id:'p2',role:'main',opened:3}]);
});
it('never loses or repeats a panel, whatever is open',()=>{
  const kinds:Open['kind'][]=['main','supporting'];
  for(const b of ['wide','medium','sheet'] as Band[])for(let n=0;n<64;n++){
    const list=open(...[0,1,2,3,4,5].slice(0,n%7).map(i=>kinds[(n>>i)&1])),r=arrange(list,b,caps,99),all=[...r.panels,...r.chips];
    expect(r.closed).toEqual([]);
    expect(ids(all).sort()).toEqual(ids(list).sort());
    expect(all.map(p=>p.opened).sort()).toEqual(list.map((_,i)=>i+1));
    expect(r.panels.filter(p=>p.role==='main').length).toBeLessThanOrEqual(caps.main);
    expect(r.panels.filter(p=>p.role==='supporting').length).toBeLessThanOrEqual(caps.supporting);
    if(b!=='wide')expect(r.panels.length).toBe(Math.min(1,list.length));
    expect(r.panels.every(p=>(p.role==='sheet')===(b==='sheet'))).toBe(true);
  }
  expect(raise(open('main','supporting'),'missing')).toEqual(open('main','supporting'));
});
it('never returns more chips than the chip row has room for, and closes the oldest folded panel first',()=>{
  expect(cap).toBe(3);
  // Chips that are always shown take their places first; Demo data is one of them.
  expect([chipRoom(cap,1),chipRoom(cap,2),chipRoom(cap,3),chipRoom(cap,4)]).toEqual([2,1,0,0]);
  const list=open('supporting','main','supporting','main','supporting');
  const one=arrange(list,'medium',caps,chipRoom(cap,2));
  expect(ids(one.panels)).toEqual(['p5']);expect(ids(one.chips)).toEqual(['p4']);expect(ids(one.closed)).toEqual(['p1','p2','p3']);
  expect(ids(settle(list,one.closed))).toEqual(['p4','p5']);
  expect(arrange(list,'sheet',caps,0).chips).toEqual([]);
  const kinds:Open['kind'][]=['main','supporting'];
  for(const always of [1,2,3])for(const b of ['wide','medium','sheet'] as Band[])for(let n=0;n<128;n++){
    const all=open(...[0,1,2,3,4,5,6].slice(0,n%8).map(i=>kinds[(n>>i)&1])),r=arrange(all,b,caps,chipRoom(cap,always));
    expect(r.chips.length+always).toBeLessThanOrEqual(cap);
    // What closes is older than every chip that stays, and nothing is lost or repeated.
    if(r.closed.length&&r.chips.length)expect(Math.max(...r.closed.map(p=>p.opened))).toBeLessThan(Math.min(...r.chips.map(p=>p.opened)));
    expect(ids([...r.panels,...r.chips,...r.closed]).sort()).toEqual(ids(all).sort());
    // Once settled, the same arrangement closes nothing more.
    const after=arrange(settle(all,r.closed),b,caps,chipRoom(cap,always));
    expect(after.closed).toEqual([]);expect(ids(after.panels)).toEqual(ids(r.panels));expect(ids(after.chips)).toEqual(ids(r.chips));
  }
});

// Every element drawn as a glass panel carries the marker the arrangement gave it.
const glass=/<(section|aside)\b[^>]*class="[^"]*(?:_pane_|_leftWing_|_layers_|_findings_|_boardPane_)[^"]*"[^>]*>/g;
const marks=(h:string,role:string)=>[...h.matchAll(new RegExp('data-layout-role="'+role+'"','g'))].length;
function screen(path:string){
  const r=addresses.get(path)!;if(r.kind!=='screen')throw Error(path);
  const book=wallBookReducer(emptyBook(),{type:'enter',code:r.screen.code});
  return render(<CaseContext.Provider value={{book,dispatch:()=>{}}}><Workspace screen={r.screen} patient={r.patient}
    dockedTools={false} slot={()=>{}} open={()=>{}} play={()=>{}} previousStage=""/></CaseContext.Provider>);
}
it('marks every drawn panel on every screen in every band, within the caps',()=>{
  let seen=0;
  for(const b of ['wide','medium','sheet'] as Band[])for(const [path,r] of addresses){
    if(r.kind!=='screen')continue;band=b;const h=screen(path),panels=[...h.matchAll(glass)].map(m=>m[0]);
    const list=['IN-2','IN-3'].includes(r.screen.code);
    // A case list's board is the screen's one main panel from the medium breakpoint up (the lead's
    // ruling of 6:22 PM MT, 5 December 2026); below it the list is the sheet's content, no panel.
    expect(panels.length,b+' '+path).toBe(list?(b==='sheet'?0:1):b==='wide'?2:1);
    if(b==='sheet'){
      // Below the medium breakpoint the surface is the sheet (the lead's rulings of 10:20 PM and
      // 11:08 PM MT, 4 December 2026): the role "sheet" stands once, on the sheet's own element,
      // which spans it from its resting top to the window's bottom edge, and the pane inside it
      // carries no role. A panel's sheet keeps the panel's opening number; the case lists'
      // sheet (IN-2, IN-3) holds no panel and has none.
      const sheets=[...h.matchAll(/<(\w+)\b[^>]*data-layout-role="sheet"[^>]*>/g)].map(m=>m[0]);
      expect(sheets.length,b+' '+path).toBe(1);
      expect(sheets[0],b+' '+path).toMatch(/^<section\b[^>]*data-phone-sheet="true"/);
      if(list)expect(sheets[0],b+' '+path).not.toContain('data-layout-opened');
      else expect(sheets[0],b+' '+path).toMatch(/data-layout-opened="[1-9]\d*"/);
      for(const tag of panels)expect(tag,b+' '+path).not.toContain('data-layout-role');
      expect(marks(h.slice(h.indexOf(sheets[0])+sheets[0].length),'(?:main|supporting|sheet)'),b+' '+path).toBe(0);
    }else{
      // From the medium breakpoint up the mark stands on the element that draws the glass (the
      // lead's ruling 1 of 10:20 PM MT, 4 December 2026: one surface, one mark; the pane inside
      // carries none). A place draws the glass of the panel it holds, head and foot included; a
      // panel with no place around it (the rail, and the layers beside the wave at wide) draws
      // its own. So each drawn panel is marked once, on its place or else on itself, with its
      // opening number, and a pane inside a place carries no role.
      const marked=[...h.matchAll(/<(\w+)\b[^>]*data-layout-role="(?:main|supporting)"[^>]*>/g)].map(m=>m[0]);
      expect(marked.length,b+' '+path).toBe(panels.length);
      for(const tag of marked)expect(tag,b+' '+path).toMatch(/data-layout-opened="[1-9]\d*"/);
      for(const m of h.matchAll(/<(div|aside)\b[^>]*data-panel-place="true"[^>]*>/g)){
        expect(m[0],b+' '+path).toMatch(/data-layout-role="(main|supporting)"/);
        if(m[1]==='aside')continue;
        const inside=h.slice(m.index!+m[0].length).match(glass)?.[0];
        expect(inside,b+' '+path).toBeTruthy();expect(inside,b+' '+path).not.toContain('data-layout-role');
      }
    }
    expect(marks(h,'main'),b+' '+path).toBe(b==='sheet'?0:1);
    expect(marks(h,'supporting'),b+' '+path).toBe(!list&&b==='wide'?1:0);
    expect(marks(h,'sheet'),b+' '+path).toBe(b==='sheet'?1:0);
    // A folded panel is a chip button with its own open order, not a hidden panel.
    const folds=[...h.matchAll(/<button\b[^>]*data-layout-role="chip"[^>]*data-layout-opened="(\d+)"[^>]*>/g)];
    // Below the medium breakpoint the Layers panel does not fold into a chip: its
    // switches stand in the room as the layer marks, one for each layer it lists.
    const marksRow=b==='sheet'&&/data-layer-marks="[1-9]\d*"/.test(h);
    expect(marksRow,b+' '+path).toBe(b==='sheet'&&r.screen.code==='FI-4'&&r.patient?.data==='wren');
    expect(folds.map(m=>m[1]),b+' '+path).toEqual(list||b==='wide'||marksRow?[]:['1']);
    // Every chip on the screen, always-shown ones included, fits the chip row.
    expect(marks(h,'chip'),b+' '+path).toBeLessThanOrEqual(cap);
    seen+=panels.length;
  }
  expect(seen).toBeGreaterThan(100);
});
it('has each fold chip say its panel is closed and name the place that panel opens in',()=>{
  // The lead's ruling F, 6:42 PM MT, 4 December 2026. A folded panel is not in the page, so
  // the chip's aria-controls names a place that is not there yet; the same screen with
  // both panels open (wide) shows that place carrying that id.
  const ids=(h:string)=>[...h.matchAll(/\bid="(panel-[a-z]+)"/g)].map(m=>m[1]);
  let seen=0;
  for(const [path,r] of addresses){
    if(r.kind!=='screen'||['IN-2','IN-3'].includes(r.screen.code))continue;
    band='medium';const medium=screen(path);band='wide';const wide=screen(path);
    const chips=[...medium.matchAll(/<button\b[^>]*data-layout-role="chip"[^>]*data-layout-opened="\d+"[^>]*>/g)].map(m=>m[0]);
    expect(chips.length,path).toBe(1);
    for(const tag of chips){
      expect(tag,path).toContain('aria-expanded="false"');
      const controls=tag.match(/aria-controls="([^"]+)"/)?.[1];
      expect(controls,path).toMatch(/^panel-[a-z]+$/);
      // The folded panel's place is not drawn at medium; the open one's is, under its own id.
      expect(ids(medium),path).not.toContain(controls);expect(ids(medium).length,path).toBe(1);
      // At wide both places are drawn, each id once, and the chip's is one of them.
      expect(ids(wide).length,path).toBe(2);expect(new Set(ids(wide)).size,path).toBe(2);
      expect(ids(wide),path).toContain(controls);expect(ids(wide),path).toContain(ids(medium)[0]);
      seen++;
    }
    // No fold chip at wide, and so no such attribute on one.
    expect(wide,path).not.toMatch(/<button\b[^>]*data-layout-role="chip"[^>]*aria-controls=/);
  }
  expect(seen).toBeGreaterThan(30);
});
it('moves keyboard focus to the heading of the panel a chip opened',()=>{
  // The lead's ruling, 8:28 PM MT, 4 December 2026: a pressed chip is gone from the next
  // picture, and focus must not fall to the page's body. This suite has no page to press
  // in, so it holds two things: the function that picks the target, against a stand-in
  // page; and that the place of whichever panel is open at medium begins with the panel
  // head, whose h1 takes focus without being a tab stop.
  const calls:unknown[]=[],asked:string[]=[];
  const heading={focus:(o:unknown)=>{calls.push(o)}};
  const page={getElementById:(id:string)=>{asked.push(id);return id==='panel-views'?{querySelector:(q:string)=>{asked.push(q);return heading}}:null}};
  expect(placeId('views')).toBe('panel-views');
  expect(focusOpened(page,'views')).toBe(true);
  expect(asked).toEqual(['panel-views','h1']);expect(calls).toEqual([{preventScroll:true}]);
  expect(focusOpened(page,'working')).toBe(false);expect(calls.length).toBe(1);
  expect(focusOpened({getElementById:()=>({querySelector:()=>null})},'views')).toBe(false);
  let seen=0;
  for(const [path,r] of addresses){
    if(r.kind!=='screen'||['IN-2','IN-3'].includes(r.screen.code))continue;
    band='medium';
    const before=screen(path);leftRaised=true;const after=screen(path);leftRaised=false;
    const chip=(h:string)=>[...h.matchAll(/<button\b[^>]*data-layout-role="chip"[^>]*aria-controls="(panel-[a-z]+)"/g)].map(m=>m[1]);
    const place=(h:string)=>[...h.matchAll(/<(?:div|aside)\b[^>]*\bid="(panel-[a-z]+)"[^>]*>(<div class="[^"]*_panelHead_[^"]*">.*?<h1 tabindex="-1">)?/g)];
    // Before the press the right panel is open and the left one is the chip; after it, the other way round.
    expect(chip(before).length,path).toBe(1);expect(chip(after).length,path).toBe(1);
    expect(place(before).length,path).toBe(1);expect(place(after).length,path).toBe(1);
    expect(place(after)[0][1],path).toBe(chip(before)[0]);expect(chip(after)[0],path).toBe(place(before)[0][1]);
    // The open place begins with the panel head and its h1, in both states, and the page has one h1.
    for(const h of [before,after]){
      expect(place(h)[0][2],path).toBeTruthy();
      expect(place(h)[0][2],path).not.toMatch(/<\/div><\/div>|<section|<aside|<figure/);
      expect(h.match(/<h1\b/g)?.length,path).toBe(1);
    }
    seen++;
  }
  expect(seen).toBeGreaterThan(30);
});
it('marks the top line and the bottom line as chrome, holds the name, the case and the Demo data notice inside the marked top line, and marks each case card as a card',()=>{
  const wave=screen([...addresses].find(([,r])=>r.kind==='screen'&&r.screen.code==='FI-4'&&r.patient?.data==='wren')![0]);
  for(const cls of ['_topline_','_bottomline_','_waveTransport_'])expect(wave).toMatch(new RegExp('class="[^"]*'+cls+'[^"]*"[^>]*data-layout-role="chrome"'));
  // The top line is one surface from edge to edge and carries the one chrome mark (the
  // lead's ruling of 9:36 PM MT, 4 December 2026: one surface, one mark, on the element
  // that spans the whole of it). Its right end, the patient's name, the case and the Demo
  // data notice, stands inside it as content: the group that holds the three carries no
  // mark, and nothing inside the top line is marked chrome a second time.
  for(const b of ['wide','medium'] as Band[]){
    band=b;const h=screen([...addresses].find(([,r])=>r.kind==='screen'&&r.screen.code==='FI-4'&&r.patient?.data==='wren')![0]);
    const top=/<header class="[^"]*_topline_[^"]*"[^>]*data-layout-role="chrome"[^>]*>([\s\S]*?)<\/header>/.exec(h);
    expect(top,b).not.toBeNull();
    const end=/<div class="[^"]*_context_[^"]*"([^>]*)>([\s\S]*?)<\/div>/.exec(top![1]);
    expect(end,b).not.toBeNull();
    expect(end![1],b).not.toContain('data-layout-role');
    expect(end![2],b).toMatch(/^<span>[^<]+<\/span><span>Case [^<]+<\/span><button class="[^"]*_demo_[^"]*" data-layout-role="notice"[^>]*>[\s\S]*<\/button>$/);
    expect(top![1],b).not.toContain('data-layout-role="chrome"');
  }
  band='wide';
  expect(wave).toMatch(/<button class="[^"]*_demo_[^"]*" data-layout-role="notice"/);
  const cases=screen([...addresses].find(([,r])=>r.kind==='screen'&&r.screen.code==='IN-3')![0]);
  const cards=[...cases.matchAll(/<a\b[^>]*class="[^"]*_caseCard_[^"]*"[^>]*>/g)];
  expect(cards.length).toBeGreaterThan(0);for(const [tag] of cards)expect(tag).toContain('data-layout-role="card"');
});
it('lets the beat line fill the bottom row, so its one chrome mark spans the band',async()=>{
  // The lead's ruling of 9:36 PM MT, 4 December 2026: the bottom band is the surface, down
  // to the window's bottom, as the wave screen has it; one mark, on the element that spans
  // the band. The marked section is the row's only child and takes all of the row's height;
  // its controls stay in the middle of it.
  const {readFileSync}=await import('node:fs');
  const css=readFileSync('src/ui/room.module.css','utf8');
  expect(css).toMatch(/\.beatRow>\[data-beat-line\]\{flex:1 1 auto\}/);
  for(const b of ['wide','medium'] as Band[]){
    band=b;const h=screen([...addresses].find(([,r])=>r.kind==='screen'&&r.screen.code==='PL-4')![0]);
    expect(h,b).toMatch(/<div class="_beatRow_[^"]*"><section class="[^"]*"[^>]*data-beat-line="[^"]+"[^>]*data-layout-role="chrome"[^>]*>[\s\S]*?<\/section><\/div>/);
    expect(/<div class="_beatRow_[^"]*"/.exec(h)![0],b).not.toContain('data-layout-role');
  }
});
it('marks the Working copy control as a chip where it stands in the row under the top line, and not where it is the panel\'s content',()=>{
  // The lead's ruling of 9:36 PM MT, 4 December 2026: at wide the foot stands inside the
  // panel and its control is the panel's content, so it carries no chip mark; at medium the
  // same control is a chip in the row and is marked as one.
  const path=[...addresses].find(([,r])=>r.kind==='screen'&&r.screen.code==='PL-4')![0];
  const tools=(h:string)=>[...h.matchAll(/<details class="[^"]*_tools_[^"]*"([^>]*)>/g)].map(m=>m[1]);
  band='wide';expect(tools(screen(path))).toEqual(['']);
  band='medium';expect(tools(screen(path))).toEqual([' data-layout-role="chip"']);
});
it('leaves the Working copy control unmarked where it stands in the sheet\'s foot, below the medium breakpoint',()=>{
  // The lead's ruling of 9:51 PM MT, 4 December 2026, as he quoted it at 11:49 PM MT for the
  // working copy in the sheet's foot: "below 1024 the sheet (section._sheet) carries sheet and
  // the pane and the tools inside it carry none". The sheet is the one surface there; the
  // control inside it is its content and no chip.
  band='sheet';let seen=0;
  for(const [path,r] of addresses){
    if(r.kind!=='screen')continue;const h=screen(path),open=/<section\b[^>]*data-phone-sheet="true"[^>]*>/.exec(h)!;
    const inside=h.slice(open.index+open[0].length,h.lastIndexOf('</section>'));
    const tools=[...h.matchAll(/<details class="[^"]*_tools_[^"]*"([^>]*)>/g)];
    for(const m of tools){
      seen++;expect(inside,path).toContain(m[0]);
      expect(m[1],path).toBe('');
    }
    expect(inside,path).not.toMatch(/data-layout-role="chip"/);
  }
  expect(seen).toBeGreaterThan(0);
});
it('marks a surface opened from a chip or the top line as a popover, and the guide pointer as chrome',async()=>{
  const {Dialog}=await import('../ui/chrome');
  const dialog=render(<Dialog title="Screen index" close={()=>{}}>Body</Dialog>);
  expect(dialog).toMatch(/^<dialog\b[^>]*data-layout-role="popover"/);
  // A popover is not a panel: it carries no open order and takes no place in the caps.
  expect(dialog).not.toContain('data-layout-opened');
  const {readFileSync}=await import('node:fs');
  const entry=readFileSync('src/app/entry.tsx','utf8');
  // The Demo data notice and the Screen index open through that one component.
  expect(entry.match(/<Dialog\b/g)).toHaveLength(1);expect(entry).not.toMatch(/<dialog\b/);
  expect(entry).toMatch(/className=\{css\.guidePointer\} \{\.\.\.fixed\('chrome'\)\}/);
});
it('marks the right wing as the glass the pointer light reads, and nothing else in the room',()=>{
  // The lead's ruling, 8:05 PM and 8:32 PM MT, 4 December 2026: a hook for the scene's
  // pointer light on the element that draws the glass. It changes no look by itself.
  let seen=0;
  for(const [path,r] of addresses){
    if(r.kind!=='screen'||['IN-2','IN-3'].includes(r.screen.code))continue;
    for(const size of ['wide','medium'] as const){
      band=size;const h=screen(path),tags=[...h.matchAll(/<\w+\b[^>]*data-pointer-glass="[^"]*"[^>]*>/g)].map(m=>m[0]);
      const right=/<div\b[^>]*class="[^"]*_rightWing_[^"]*"[^>]*>/.test(h);
      expect(tags.length,path+' '+size).toBe(right?1:0);
      for(const tag of tags){expect(tag).toMatch(/^<div\b[^>]*class="[^"]*_rightWing_/);expect(tag).toContain('data-pointer-glass="true"');expect(tag).toContain('data-panel-place="true"');}
      if(right)seen++;
    }
  }
  expect(seen).toBeGreaterThan(60);
});
