import {readFileSync} from 'node:fs';
import {parse,type AtRule,type Rule} from 'postcss';
import {expect,it} from 'vitest';
import config from '../../config/showcase.json';

// The element the heart's canvas fills stands on whole pixels from the medium
// breakpoint up (the lead's ruling A2, 6:42 PM MT, 4 December 2026). A browser
// measures the boxes; these tests hold the declarations that produce them, and
// that each one keeps a plain value for a browser that does not know round().
const sheet=parse(readFileSync('src/ui/room.module.css','utf8'));
// A wide window is wide only from layout.breakpoints.wideMinHeight up; a shorter one takes the medium band's rules.
const wide='(min-width:'+config.layout.breakpoints.wide+'px)and(min-height:'+config.layout.breakpoints.wideMinHeight+'px)',medium='(min-width:'+config.layout.breakpoints.medium+'px)';
// The values a property is given, in order, by the rules with this selector inside this @media.
function values(media:string,selector:string,prop:string){
  const found:string[]=[];
  sheet.walkRules(rule=>{
    const at=rule.parent as AtRule|undefined;
    if(at?.type!=='atrule'||at.name!=='media'||at.params.replace(/\s+/g,'')!==media)return;
    if((rule as Rule).selector.replace(/\s+/g,' ').trim()!==selector)return;
    rule.walkDecls(prop,d=>{found.push(d.value.replace(/\s+/g,' ').trim())});
  });
  return found;
}
const fiPl='.workmain:is([data-screen^="FI-"],[data-screen^="PL-"])',others='.workmain[data-room]:not([data-screen^="FI-"],[data-screen^="PL-"])';

it('rounds the Findings and Plan slot and drawing surface, after the plain values',()=>{
  expect(values(wide,fiPl+' .stageSlot','height')).toEqual(['93.2%','round(93.2%,1px)']);
  expect(values(wide,fiPl+' .stageSlot>.heart:has(>canvas), .workmain[data-key-family="FI"] .stageSlot>.heart','top')).toEqual(['-14svh','round(-14svh,1px)']);
  expect(values(wide,fiPl+' .stageSlot>.heart:has(>canvas), .workmain[data-key-family="FI"] .stageSlot>.heart','height')).toEqual(['98svh','round(98svh,1px)']);
});

it('gives the other screens a whole padding, gap and side columns at wide, so the middle column is whole',()=>{
  const padding=sheet.nodes.flatMap(n=>n.type==='rule'&&n.selector.split(',').includes('.workmain')?n.nodes.flatMap(d=>d.type==='decl'&&d.prop==='padding-inline'?[d.value]:[]):[]);
  expect(padding.length).toBe(1);
  expect(values(wide,others,'padding-inline')).toEqual(['round('+padding[0]+',1px)']);
  const row=sheet.nodes.flatMap(n=>n.type==='rule'&&n.selector==='.wings'?[n]:[])[0];
  const gap=row.nodes.flatMap(d=>d.type==='decl'&&d.prop==='column-gap'?[d.value]:[])[0],columns=row.nodes.flatMap(d=>d.type==='decl'&&d.prop==='grid-template-columns'?[d.value]:[])[0];
  // The row's own shares and smallest widths, read from its plain rule.
  const [,leftMin,left,middle,rightMin,right]=columns.match(/^minmax\((\d+px),(\.?\d*\.?\d+)fr\) minmax\(0,(\d*\.?\d+)fr\) minmax\((\d+px),(\d*\.?\d+)fr\)$/)!;
  const whole='round('+gap+',1px)',shares='('+left+' + '+middle+' + '+right+')';
  expect(values(wide,others+'>.wings','column-gap')).toEqual([whole]);
  expect(values(wide,others+'>.wings','grid-template-columns')).toEqual([
    'max('+leftMin+',round(calc((100% - 2*'+whole+')*'+left+'/'+shares+'),1px)) minmax(0,1fr) max('+rightMin+',round(calc((100% - 2*'+whole+')/'+shares+'),1px))']);
  expect(Number(right)).toBe(1);
});

it('rounds the case lists\' figure and the caption\'s line from the medium breakpoint',()=>{
  expect(values(medium,'.workmain[data-room]>.directoryStage','right')).toEqual(['4%','round(4%,1px)']);
  expect(values(medium,'.workmain[data-room]>.directoryStage','width')).toEqual(['26%','round(26%,1px)']);
  expect(values(medium,'.workmain[data-room]>.directoryStage:has(+.caseBoard .caseRail)','height')).toEqual(['min(57svh,640px)','round(min(57svh,640px),1px)']);
  // The caption's line: the page's own line height of its own size, rounded.
  const page=sheet.nodes.flatMap(n=>n.type==='rule'&&n.selector==='.product'?n.nodes.flatMap(d=>d.type==='decl'&&d.prop==='line-height'?[d.value]:[]):[]);
  expect(page.length).toBe(1);
  expect(values(medium,'.workmain[data-room] .stage figcaption','line-height')).toEqual(['round('+page[0]+'em,1px)']);
});

it('puts the medium square on whole pixels in any window, behind a round() check, after the plain values',()=>{
  // The lead's ruling, 8:23 PM MT, 4 December 2026: the four sizes are where the box is
  // measured, not the only windows where it must be whole.
  // The medium band is what the wide band is not (5 December 2026), so no window stands between them.
  const between='(min-width:'+config.layout.breakpoints.medium+'px)and(not('+wide+'))';
  const plain=values(between,'.workmain>.wings','--stage');
  expect(plain.length).toBe(1);
  expect(values(between,'.workmain>.wings>.stage','inset')).toEqual(['calc(50svh - var(--stage)/2) 0 auto']);
  const inside:Record<string,Record<string,string>>={};let after=false;
  sheet.walkAtRules('supports',at=>{
    const media=at.parent as AtRule|undefined;
    if(media?.type!=='atrule'||media.name!=='media'||media.params.replace(/\s+/g,'')!==between)return;
    expect(at.params.replace(/\s+/g,'')).toBe('(width:round(1px,1px))');
    // After the plain rules in the same @media, so it wins where round() is known.
    const plainRule=media.nodes!.findIndex(n=>n.type==='rule'&&n.selector==='.workmain>.wings>.stage');
    after=plainRule>=0&&media.nodes!.indexOf(at)>plainRule;
    at.walkRules(r=>{inside[r.selector]=Object.fromEntries(r.nodes.flatMap(d=>d.type==='decl'?[[d.prop,d.value]]:[]))});
  });
  expect(after).toBe(true);
  // An even side: half of it is whole, so the middle of the square can sit on the middle of the screen.
  expect(inside['.workmain>.wings']).toEqual({'--stage':'round('+plain[0]+',2px)'});
  expect(inside['.workmain>.wings>.stage']).toEqual({inset:'round(calc(50svh - var(--stage)/2),1px) auto auto round(calc(50% - var(--stage)/2),1px)',margin:'0'});
});
