import {readFileSync} from 'node:fs';
import {parse,type Rule} from 'postcss';
import {createElement as h} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it,vi} from 'vitest';
import {emptyBook} from '../src/app/caseSession';
import {byCode,config,demo} from '../src/app/routes';
import {CaseContext,SessionPanel} from '../src/app/SessionPanels';
import {wallBookReducer as reduce} from '../src/app/wallPoint';
import {textFloorPx} from '../src/ui/text-floor';
import {Workspace} from '../src/app/Workspace';

// The band the room is drawn in below; the application reads it from the browser.
const at=vi.hoisted(()=>({band:'wide'}));
vi.mock('../src/app/useBand',()=>({useBand:()=>at.band}));

const sheet=parse(readFileSync(new URL('../src/ui/session.module.css',import.meta.url),'utf8'));
const base='[data-screen="PL-4"] .panel:has([data-computed-study])';
const group=base+' dl'; // recorded and calculated definition lists only
const rules:Rule[]=[];sheet.walkRules(r=>{rules.push(r)});
function declarations(selector:string){
  const r=rules.find(r=>r.selector===selector);
  return Object.fromEntries((r?.nodes??[]).flatMap(n=>n.type==='decl'?[[n.prop,n.value]]:[]));
}
it('keeps the comparison in ordinary flow and limits all overrides to a completed wide PL-4 panel',()=>{
  const local=rules.filter(r=>r.selector.startsWith(base));
  expect(local.length).toBeGreaterThan(0);
  for(const r of local){
    expect(r.parent).toMatchObject({name:'media',params:'(min-width:1800px)'});
    expect(r.selector).not.toMatch(/stage|heart|wing|body|select/i);
    for(const n of r.nodes)if(n.type==='decl'){
      expect(n.prop).not.toMatch(/overflow|^(?:(?:max-|min-)?(?:width|height)|order)$|transform|position|visibility|white-space/);
      expect(n.value).not.toMatch(/hidden|nowrap|ellipsis|absolute|fixed/);
    }
  }
  expect(declarations(group)).toMatchObject({display:'grid','grid-template-columns':'repeat(2,minmax(0,1fr))','column-gap':'18px'});
  expect(declarations(group+'>div')).toMatchObject({'grid-template-columns':'minmax(0,1fr)',gap:'2px',padding:'5px 0'});
});
it('models two recorded bands and three calculated bands below the original version selector, without measuring a child frame',()=>{
  const grid=declarations(group),cell=declarations(group+'>div'),label=declarations(group+' dt');
  const cols=grid['grid-template-columns']?.includes('repeat(2,')?2:1;
  const lineLabel=Number.parseFloat(label['font-size']??'19.776')*1.24;
  const lineValue=19.776*1.24; // pane's 1.03vw at 1920
  const band=1+2*parseFloat(cell.padding??'10')+(cols===2?lineLabel+parseFloat(cell.gap)+lineValue:lineValue);
  // Supplied 05: select bottom ~483. Allow 16px below it; 06 confirms six
  // real metric pairs. Budget 1 line of record provenance, 1 study heading,
  // 2 each for scope and Before, and 2 for After (not a font/width proof).
  const p=parseFloat(declarations(base+' p')['margin-block']??'14');
  const top=parseFloat(declarations(base+' .study')['margin-block-start']??'16');
  const [h1,h2]=(declarations(base+' .study h3')['margin-block']??'16px 7px').split(' ').map(parseFloat);
  const after=declarations(base+' [data-computed-study]>h3');
  const afterLine=Math.ceil(parseFloat(after['font-size']??'15')*parseFloat(after['line-height']??'1.45'));
  const y=499+Math.ceil(4/cols)*band+(p+24)+(top+1+4+h1+23)+(p+48)*2+(h1+afterLine*2+h2)+Math.ceil(6/cols)*band;
  console.info(JSON.stringify({model:'1920x1080 assumption, not native',cols,band,estimatedLastBandBottom:y}));
  expect(cols).toBe(2);expect(y).toBeLessThan(1064);
});

// ---------------------------------------------------------------------------------
// The lead's ruling C, 6:42 PM MT, 4 December 2026: from the medium breakpoint up the
// PL-4 and TW-4 card scrolls inside the right panel. These checks read the style
// sheet's own rules and the application's own markup on the CPU. They do not open a
// window, so they measure no pixel: the sizes named are worked out from the numbers
// the rules hold, and the browser readings are reported with the commit, not here.
// ---------------------------------------------------------------------------------
const roomSheet=parse(readFileSync(new URL('../src/ui/room.module.css',import.meta.url),'utf8'));
const roomRules:Rule[]=[];roomSheet.walkRules(r=>{roomRules.push(r)});
const media=(r:Rule)=>{const out:string[]=[];for(let n=r.parent;n&&n.type!=='root';n=n.parent)if(n.type==='atrule')out.unshift(n.name+' '+n.params);return out.join(' | ')};
// Every declaration of the rules with exactly this selector inside exactly this media
// query, later ones winning, as the browser reads them. The rule must exist.
function room(where:string,selector:string){
  const found=roomRules.filter(r=>r.selector.replace(/\s+/g,' ')===selector&&media(r)===where);
  expect(found.length,where+' '+selector).toBeGreaterThan(0);
  return Object.fromEntries(found.flatMap(r=>r.nodes.flatMap(n=>n.type==='decl'?[[n.prop,n.value+(n.important?'!important':'')]]:[])));
}
const up='media (min-width:1024px)',mid='media (min-width:1024px) and (max-width:1439px),(min-width:1440px) and (max-height:939px)',wideOnly='media (min-width:1440px) and (min-height:940px)';
const sizes=config.layout.sizes;

it('makes the page as high as the window from the medium breakpoint up, so a result lengthens the panel, not the page',()=>{
  expect(config.layout.breakpoints.medium).toBe(1024);
  expect(sizes.wide).toMatchObject({width:1920,height:1080});expect(sizes.medium).toMatchObject({width:1280,height:800});
  // The page's surface is one window high and the room is a column inside it.
  expect(room(up,'.surface:has(>.workmain[data-room])')).toMatchObject({height:'100svh'});
  expect(room(up,'.surface>.workmain[data-room]')).toMatchObject({display:'flex','flex-direction':'column','min-height':'0'});
  // The row of panels takes what is left and may not grow past it; the bottom row keeps its height.
  expect(room(up,'.workmain[data-room]>.wings')).toMatchObject({flex:'1 1 0','min-height':'0!important','grid-template-rows':'minmax(0,1fr)'});
  expect(room(up,'.workmain[data-room]>.wings>:not(.stage,[data-hairline-layer])')).toMatchObject({'max-height':'100%','min-height':'0'});
  expect(room('','.beatRow')).toMatchObject({flex:'none',height:'115px'});
  // The place is a column; the card inside it may shrink and scrolls up and down inside itself.
  expect(room(up,'.workmain[data-room] [data-panel-place]:not(.leftWing)')).toMatchObject({display:'flex','flex-direction':'column'});
  expect(room(up,'.workmain[data-room] [data-panel-place]:not(.leftWing)>section')).toMatchObject({flex:'0 1 auto','min-height':'0',overflow:'hidden auto'});
});

it('sizes and places the figure from the window alone, with its caption ending above the bottom row',()=>{
  const row=parseFloat(room('','.beatRow').height);
  // Wide: out of the flow, top and height in shares of the window's height.
  const w=room(wideOnly,'.workmain:is([data-screen^="FI-"],[data-screen^="PL-"]) .wings>.stage');
  expect(w.position).toBe('absolute');
  const share=(v:string)=>{const m=/^round\(([\d.]+)svh,1px\)$/.exec(v);expect(m,v).not.toBeNull();return Number(m![1])};
  const top=Math.round(share(w.top)*sizes.wide.height/100),height=Math.round(share(w.height)*sizes.wide.height/100);
  expect(w.width).not.toMatch(/auto|content/);expect(w.left).toBe(w.right);
  // The caption stands inside the figure, on its bottom edge.
  expect(room(wideOnly,'.workmain:is([data-screen^="FI-"],[data-screen^="PL-"]) .stage figcaption')).toMatchObject({position:'absolute',inset:'auto 0 0'});
  expect([top,top+height]).toEqual([58,918]);
  expect(top+height).toBeLessThanOrEqual(sizes.wide.height-row);
  // Medium: an even square from the window, out of the flow; the caption hangs under it.
  const side=room(mid+' | supports (width:round(1px,1px))','.workmain>.wings')['--stage'];
  const m=/^round\(min\(([\d.]+)svh,([\d.]+)vw\),2px\)$/.exec(side);expect(m,side).not.toBeNull();
  const square=2*Math.round(Math.min(Number(m![1])*sizes.medium.height,Number(m![2])*sizes.medium.width)/200);
  const stage=room(mid,'.workmain>.wings>.stage');
  expect(stage).toMatchObject({position:'absolute',width:'var(--stage)',height:'var(--stage)'});
  expect(room(mid+' | supports (width:round(1px,1px))','.workmain>.wings>.stage').inset).toBe('round(calc(50svh - var(--stage)/2),1px) auto auto round(calc(50% - var(--stage)/2),1px)');
  const caption=room(mid,'.workmain>.wings>.stage figcaption');
  expect(caption).toMatchObject({position:'absolute',inset:'100% 0 auto'});
  expect(room(up,'.workmain[data-room] .stage figcaption')['line-height']).toBe('round(1.45em,1px)');
  const figureBottom=Math.round(sizes.medium.height/2-square/2)+square;
  // One line of the caption's text, which at this width is the smallest the page allows
  // (the text limit's own floor), 1.45 high and rounded, with the caption's 9px above and
  // below. A caption that wrapped to a second line is not seen here; the browser reading is.
  expect(room('','.stage figcaption')).toMatchObject({'font-size':'max(clamp(10px,.72vw,14px),var(--text-min))',padding:'9px 6px'});
  const line=Math.round(1.45*Math.max(10,textFloorPx(config.layout.text.minCapShare,sizes.medium.height)));
  expect([square,figureBottom,figureBottom+line+18]).toEqual([448,624,660]);
  expect(figureBottom+line+18).toBeLessThanOrEqual(sizes.medium.height-row);
});

// The application's own markup of a working screen in the room, in the named band.
function drawn(code:string,band:'wide'|'medium'){
  at.band=band;
  return renderToStaticMarkup(h(CaseContext.Provider,{value:{book:reduce(emptyBook(),{type:'enter',code}),dispatch:()=>{throw Error('Static read dispatched an action')},phoneChart:true}},
    h(Workspace,{screen:byCode(code),patient:demo,dockedTools:false,slot:()=>{},open:()=>{},play:()=>{},previousStage:'Plan'})));
}
it('takes the repeated eyebrow and heading out of the PL-4 and TW-4 card in the room; the panel head carries them',()=>{
  for(const code of ['PL-4','TW-4'])for(const band of ['wide','medium'] as const){
    const html=drawn(code,band),where=code+' '+band,title=byCode(code).name.split(': ').at(-1)!;
    // The right panel's place. At wide: the panel head, then the card (one section), then the
    // panel foot. At medium the place ends with the card: the panel has no foot there (the
    // lead's ruling of 9:31 PM MT, 4 December 2026, which amends the links' place at medium).
    const place=(band==='wide'
      ?/<div class="_rightWing_[^"]*" id="panel-working"[^>]*data-layout-role="main"[^>]*>(<div class="_panelHead_[^"]*">[\s\S]*?<\/div>)(<section\b(?![^>]*data-layout-role)[^>]*>[\s\S]*?<\/section>)<div class="_panelFoot_/
      :/<div class="_rightWing_[^"]*" id="panel-working"[^>]*data-layout-role="main"[^>]*>(<div class="_panelHead_[^"]*">[\s\S]*?<\/div>)(<section\b(?![^>]*data-layout-role)[^>]*>[\s\S]*?<\/section>)<\/div><\/div><div class="_beatRow_/).exec(html);
    expect(place,where).not.toBeNull();
    // Previous, next, Model limits and Working copy stand once each in the markup, in that
    // order and in one holder: at wide the panel's foot, after the panel's section; at medium
    // the row under the top line, where they stand first in the one line that ends with the
    // fold chips, so the row ends against the chips at the right (the lead's ruling of
    // 9:36 PM MT the same day).
    const cut=html.indexOf('</header>')+'</header>'.length,header=html.slice(0,cut),below=html.slice(cut);
    const holder=band==='wide'
      ?/<div class="_panelFoot_[^"]*">([\s\S]*?)<\/div><\/div><\/div><div class="_beatRow_/.exec(below)
      :/<div class="_folds_[^"]*"><div class="_footRow_[^"]*">([\s\S]*?)<\/div><button\b[^>]*data-layout-role="chip"[^>]*>[\s\S]*?<\/div><\/header>$/.exec(header);
    expect(holder,where).not.toBeNull();
    expect(holder![1],where).toMatch(/^<div class="_workflow_[^"]*"><a class="_quietLink_[^"]*" href="[^"]+"><svg\b[\s\S]*?<\/svg>[^<]+<\/a><a class="_next_[^"]*" href="[^"]+">[^<]+<svg\b[\s\S]*?<\/svg><\/a><\/div><a class="_limitsLink_[^"]*" href="[^"]+">Model limits<\/a><details class="_tools_[^"]*"[^>]*><summary>Working copy <span>[^<]+<\/span><\/summary>[\s\S]*<\/details>$/);
    for(const once of [/class="_workflow_/g,/class="_quietLink_/g,/class="_next_/g,/class="_limitsLink_/g,/<details class="_tools_/g,/class="_(?:panelFoot|footRow)_/g])
      expect((html.match(once)??[]).length,where+' '+once).toBe(1);
    expect(band==='wide'?header:below,where).not.toMatch(/_panelFoot_|_footRow_|_workflow_|_limitsLink_|<details class="_tools_/);
    const [,head,card]=place!;
    // The head carries the eyebrow and the screen's one heading.
    expect(head,where).toMatch(/^<div class="_panelHead_[^"]*"><div class="_eyebrow_[^"]*">[^<]+<b>\/<\/b>[^<]+<\/div><h1 tabindex="-1">[^<]+<\/h1>/);
    expect((html.match(/<h1\b/g)??[]).length,where).toBe(1);
    // The card repeats neither: no "Working copy / ..." line, no second-level heading, and
    // it starts with its own first part. It keeps its name for a screen reader.
    // PL-4's first part is the result's holder since 5 December 2026 (the lead's order of
    // 12:13 AM MT: the answer stands first), and the state line follows it directly; TW-4's
    // first part is its review flow, as before.
    const first=code==='PL-4'?'<div class="_study_[^"]*"><p>No calculation saved for this selection\\. <a href="[^"]+">Open the run screen →</a></p></div><div class="_state_':'<div class="_reviewFlow_';
    expect(card,where).toMatch(new RegExp('^<section\\b[^>]*aria-label="'+title+'"[^>]*>'+first));
    expect(card,where).not.toMatch(/_instrument_|Working copy|<h2\b/);
  }
  // Where no panel head stands over it (the sheet below the medium breakpoint draws the
  // card without `headed`), the card keeps its own eyebrow and heading, as before.
  for(const code of ['PL-4','TW-4']){
    const alone=renderToStaticMarkup(h(CaseContext.Provider,{value:{book:reduce(emptyBook(),{type:'enter',code}),dispatch:()=>{throw Error('Static read dispatched an action')},phoneChart:true}},
      h(SessionPanel,{screen:byCode(code),layout:{'data-layout-role':'main','data-layout-opened':1}})));
    expect(alone,code).toMatch(/^<section\b[^>]*><div class="_instrument_[^"]*"><span class="_light_[^"]*"><\/span>Working copy \/ [^<]+<\/div><h2>[^<]+<\/h2>/);
  }
  // Every other working screen in the room is as it was: its card keeps both.
  const other=drawn('PL-1','wide');
  expect(/<div class="_rightWing_[^"]*"[^>]*data-layout-role="main"[^>]*><div class="_panelHead_[^"]*">[\s\S]*?<\/div><section\b(?![^>]*data-layout-role)[^>]*>([\s\S]*?)<\/section>/.exec(other)?.[1]).toMatch(/^<div class="_instrument_[^"]*">[\s\S]*?<\/div><h2>/);
});
