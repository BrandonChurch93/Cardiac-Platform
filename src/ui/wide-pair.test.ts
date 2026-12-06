import {readFileSync} from 'node:fs';
import {parse,type AtRule} from 'postcss';
import {expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {bandOf,bandQueries,waveMinHeight} from '../app/panelLayout';

// Lead, 6 December 2026, 7:43 AM MT: "The number is 840, as you measured it." A window at least 1440 wide and at least
// 840 high is wide; a window 1440 wide and under 840 high is medium.
// The style sheets cannot read the config, so each wide rule writes the pair as two literal figures. This test holds
// every such pair to layout.breakpoints.wide and layout.breakpoints.wideMinHeight, so that the line cannot move in the
// config and stay behind in a sheet, or move in one rule and not in the next.
const {wide,wideMinHeight}=config.layout.breakpoints;
const pair=`(min-width:${wide}px)and(min-height:${wideMinHeight}px)`;
const flat=(s:string)=>s.replace(/\s+/g,'');
const sheets=['src/ui/room.module.css','src/app/CaseRail.module.css','src/app/CaseHome.module.css','src/ui/session.module.css'];
// Every media rule of a sheet that names a least height, with spaces taken out.
const tall=(file:string)=>{
  const found:string[]=[];
  parse(readFileSync(file,'utf8')).walkAtRules('media',(rule:AtRule)=>{if(/min-height/.test(rule.params))found.push(flat(rule.params))});
  return found;
};
// A wide rule: the two figures stand together, or with only the width's upper end between them.
const figures=(params:string)=>{
  const widths=[...params.matchAll(/\(min-width:(\d+(?:\.\d+)?)px\)/g)].map(m=>Number(m[1]));
  const heights=[...params.matchAll(/\(min-height:(\d+(?:\.\d+)?)px\)/g)].map(m=>Number(m[1]));
  return {widths,heights};
};
const holdsPair=(params:string)=>params.replace(/and\(max-width:\d+px\)/,'').includes(pair);

// The Cases arc stands apart from the wide line. Lead, 6 December 2026, 7:52 AM MT: "The Cases arc shows only from
// 1440 wide and 940 high. In a wide room under 940 high, Cases shows the travelling rail." 940 is also the Cases
// board's own figure (the rule at 1024 wide and 940 high in CaseRail.module.css), and this file holds the two together.
// What the arc needs: all eight cards and the whole "Case gallery" row with its two round buttons inside the panel,
// with nothing cut. Why it stands apart from the wide line: the arc's cards are 310 px high at the least and the
// panel's head stands above them, so in a wide room that is short the row is cut (MEASURED about 4 AM MT, 6 December
// 2026, in the build of that hour with the arc at the wide line, and not read again since: at 1440x800 six cards and
// the row are cut; the least heights with nothing cut are 906 at 1440 wide, 913 at 1512, 910 at 1680 and 934 at 1920).
// From 940 high the board's own rule sizes the panel to what it holds, and the arc fits at each of those widths. The
// exception falls away when the cards fit a short room: the arc's rule then takes the wide pair, and its name is
// struck from the list below.
const arcFloor=940,arc=`(min-width:${wide}px)and(min-height:${arcFloor}px)`;
// Rules that name a least height and are NOT the wide line. Each stands by the lead's word of 6 December 2026, given
// here in this file's own words: the rule at 1440 wide and 1080 high in room.module.css and the one in
// session.module.css stay; the Cases board's own rule (1024 wide and 940 high) stays; the Cases arc as above; the rule
// for a window at least 1920 wide and 1080 high is the full-size room, above the line.
const board='(min-width:1024px)and(min-height:940px)';
// Lead, 6 December 2026, 3:17 PM MT: FI-4's standing room, and no other screen's, opens from 1440 wide and 700 high.
// Every other screen keeps the wide line at 1440 by 840. Under 700 high or under 1440 wide, FI-4 is the medium room as before.
const waveRoom=`(min-width:${wide}px)and(min-height:${waveMinHeight}px)`;
const others:Record<string,string[]>={
  'src/ui/room.module.css':['(min-width:1440px)and(min-height:1080px)','(min-width:1920px)and(min-height:1080px)',waveRoom],
  'src/app/CaseRail.module.css':[board,arc],
  'src/app/CaseHome.module.css':[],
  'src/ui/session.module.css':['(min-width:1440px)and(min-height:1080px)'],
};
const wideSheets=['src/ui/room.module.css','src/app/CaseHome.module.css'];

it('holds the config to the ruling: wide is 1440 wide and 840 high',()=>{
  expect([wide,wideMinHeight]).toEqual([1440,840]);
});

it('holds every wide rule\'s literal pair in the sheets to the config',()=>{
  for(const file of sheets){
    const rules=tall(file),named=others[file];
    // Each named other rule is there, once: the list names no rule that is gone.
    for(const other of named)expect(rules.filter(r=>r===other),file+' '+other).toHaveLength(1);
    const lines=rules.filter(r=>!named.includes(r));
    if(wideSheets.includes(file))expect(lines.length,file+' has a wide rule').toBeGreaterThan(0);
    for(const params of lines){
      // Not a named other rule: it is the wide line, with the config's two figures and no other least height.
      expect(holdsPair(params),file+' '+params).toBe(true);
      const {widths,heights}=figures(params);
      expect(heights,file+' '+params).toEqual([wideMinHeight]);
      expect(widths.filter(w=>w!==config.layout.breakpoints.medium),file+' '+params).toEqual([wide]);
    }
  }
});

it('gives the Cases arc the wide width and its own floor, never one under the wide line',()=>{
  // The arc's width is the wide line's: no window that is not wide shows the arc.
  expect(tall('src/app/CaseRail.module.css').filter(r=>r===arc)).toHaveLength(1);
  expect(arcFloor).toBeGreaterThanOrEqual(wideMinHeight);
  // Its floor is the height from which the board's own rule sizes the panel to what it holds, so the two cannot part.
  expect(arc.slice(arc.indexOf('and(min-height'))).toBe(board.slice(board.indexOf('and(min-height')));
  // The arc is switched on in that rule and in no other.
  const sheet=parse(readFileSync('src/app/CaseRail.module.css','utf8')),on:string[]=[];
  sheet.walkDecls('--arc-overview',d=>{if(d.value.trim()!=='1')return;let at=d.parent;while(at&&at.type!=='atrule')at=at.parent as typeof at;on.push(at?flat((at as AtRule).params):'no media rule')});
  expect(on).toEqual([arc]);
});

it('lays the medium band in the sheet as everything from the medium width that is not the wide pair',()=>{
  const medium=`(min-width:${config.layout.breakpoints.medium}px)and(not(${pair}))`;
  const rules=tall('src/ui/room.module.css').filter(r=>r.includes('not('));
  expect(rules.length).toBeGreaterThan(0);
  for(const params of rules)expect(params).toBe(medium);
});

it('asks the browser the same question the sheets write, and reads both sides of the line',()=>{
  // The product's own query for the wide band, made from the config, is the sheets' pair.
  expect(flat(bandQueries(config.layout.breakpoints).wide)).toBe(pair);
  // The product's own band for a window: the pair is wide; one pixel under either figure is medium.
  const band=(width:number,height:number)=>bandOf(width,config.layout.breakpoints,height);
  expect(band(wide,wideMinHeight)).toBe('wide');
  expect(band(1512,860)).toBe('wide');
  expect(band(wide,wideMinHeight-1)).toBe('medium');
  expect(band(wide-1,wideMinHeight)).toBe('medium');
  expect(band(wide-1,900)).toBe('medium');
});
