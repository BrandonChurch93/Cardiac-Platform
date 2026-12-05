import {readdirSync,readFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {parse,type AtRule} from 'postcss';
import {expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {bandOf,bandQueries} from '../app/panelLayout';

// Limit "smallerScreens", a wide window that is short. The lead's order of 10:20 PM MT,
// 4 December 2026: a window at least layout.breakpoints.wide across but shorter than
// layout.breakpoints.wideMinHeight takes the medium arrangement. The band is decided twice,
// by the script (bandOf, useBand) and by the style sheets' media conditions; these tests hold
// both to the two configured numbers. A browser measures the screens.
const bp=config.layout.breakpoints,wide=bp.wide,bound=bp.wideMinHeight,tall=config.layout.sizes.wide.height;
const files=(dir:string):string[]=>readdirSync(dir).flatMap(name=>{
  const path=join(dir,name);
  return statSync(path).isDirectory()?files(path):path.endsWith('.css')?[path]:[];
});
// Every @media condition a style sheet under src writes, once each.
const conditions=[...new Set(files('src').flatMap(file=>{
  const found:string[]=[];
  parse(readFileSync(file,'utf8')).walkAtRules('media',(at:AtRule)=>{found.push(at.params.replace(/\s+/g,''))});
  return found;
}))];
// Whether a condition holds in a window. Only width and height bounds are read; any other
// feature counts as met on both sides of a comparison, so it lets nothing off.
const holds=(condition:string,width:number,height:number)=>condition.replace(/\s+/g,'').split(',').some(branch=>
  [...branch.matchAll(/\((min|max)-(width|height):(\d*\.?\d+)px\)/g)].every(([,side,of,n])=>{
    const have=of==='width'?width:height;
    return side==='min'?have>=Number(n):have<=Number(n);
  }));
const short=[[1440,900],[1600,900],[1920,800]],stays=[[1672,941],[1920,1080]];

it('reads the two numbers from config',()=>{
  expect(bound).toBeGreaterThan(0);
  expect(tall).toBeGreaterThanOrEqual(bound);
  expect(config.layout.sizes.wide.width).toBeGreaterThanOrEqual(wide);
});

it('gives a wide window shorter than the configured height the medium band',()=>{
  for(const [w,h] of short)expect(bandOf(w,bp,h),w+'x'+h).toBe('medium');
  for(const [w,h] of stays)expect(bandOf(w,bp,h),w+'x'+h).toBe('wide');
  expect(bandOf(wide,bp,bound)).toBe('wide');
  expect(bandOf(wide,bp,bound-1)).toBe('medium');
  // The height changes nothing below the wide breakpoint.
  for(const h of [300,bound-1,bound,4000]){
    expect(bandOf(wide-1,bp,h)).toBe('medium');
    expect(bandOf(bp.medium,bp,h)).toBe('medium');
    expect(bandOf(bp.medium-1,bp,h)).toBe('sheet');
  }
});

it('asks the browser for the same band the arithmetic gives',()=>{
  const asked=bandQueries(bp);
  const band=(w:number,h:number)=>holds(asked.wide,w,h)?'wide':holds(asked.medium,w,h)?'medium':'sheet';
  for(const w of [390,bp.medium-1,bp.medium,1280,wide-1,wide,1600,1672,1920,2560])
    for(const h of [600,800,900,bound-1,bound,941,tall,1440])expect(band(w,h),w+'x'+h).toBe(bandOf(w,bp,h));
});

// The one condition that is let off, by name. src/ui/session.module.css line 6 sets PL-4's
// completed calculation in two columns from 1800 px across, whatever the height. The lead
// ruled at 11:36 PM MT, 4 December 2026, that it stays as it is in a short wide window too
// ("B"): there the pane of the one open panel is 521 px wide at 1920x800 and 487 px at 1800x800, wider
// than the 341 px pane that carries the two columns at 1920x1080, and two columns leave
// 195 px and 181 px of the card below the pane's edge where one column leaves 378 px and
// 357 px (author's smoke, built). It changes the columns inside one panel, not the arrangement.
const twoColumns='(min-width:1800px)';

it('styles a short wide window as the widest medium window of its height',()=>{
  expect(conditions.length).toBeGreaterThan(10);
  // The exception is one condition, written in one file, and nothing else is let off.
  expect(conditions.filter(c=>c===twoColumns)).toEqual([twoColumns]);
  expect(files('src').filter(file=>readFileSync(file,'utf8').replace(/\s+/g,'').includes('@media'+twoColumns))).toEqual([join('src','ui','session.module.css')]);
  const differs:string[]=[];
  for(const condition of conditions)
    for(const w of [wide,1600,1672,1799,1800,1920,2560])
      for(const h of [600,800,900,bound-1])
        if(holds(condition,w,h)!==holds(condition,wide-1,h)&&!differs.includes(condition))differs.push(condition);
  expect(differs).toEqual([twoColumns]);
});

it('keeps the wide styles from the configured height up',()=>{
  // The conditions that tell a wide window from a medium one when both are very tall.
  const wideOnly=conditions.filter(c=>[wide,1800,1920].some(w=>holds(c,w,4000)&&!holds(c,wide-1,4000)));
  expect(wideOnly.length).toBeGreaterThanOrEqual(5);
  // Each holds at the configured height wherever it holds one pixel under the wide size's own
  // height: the bound is the configured one, not a larger one. (A condition with a height of
  // its own at the wide size, for one arrangement there, holds at neither.)
  for(const c of wideOnly)for(const w of [wide,1672,1800,1920])expect(holds(c,w,bound),c+' at '+w+'x'+bound).toBe(holds(c,w,tall-1));
  expect(wideOnly.some(c=>holds(c,wide,bound))).toBe(true);
  // And the medium band's own conditions let go there.
  const mediumOnly=conditions.filter(c=>holds(c,wide,bound-1)&&!holds(c,wide,bound));
  expect(mediumOnly.length).toBeGreaterThanOrEqual(1);
  for(const c of mediumOnly)expect(holds(c,wide-1,bound),c).toBe(true);
});
