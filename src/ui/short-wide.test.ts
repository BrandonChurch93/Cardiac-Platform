import {readdirSync,readFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {parse,type AtRule} from 'postcss';
import {expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {bandOf,bandQueries,waveMinHeight} from '../app/panelLayout';
import {mediaHolds} from './media-condition';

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
// feature counts as met on both sides of a comparison, so it lets nothing off. Since
// 5 December 2026 the reader is src/ui/media-condition.ts, which decides `not` and brackets
// as well: the medium band's condition is now written as "not the wide one".
const holds=mediaHolds;
const short=[[1440,839],[1600,800],[1920,800]],stays=[[1440,840],[1512,860],[1440,900],[1600,900],[1672,941],[1920,1080]];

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
// The second condition that is let off, by name: the Cases arc. By the lead's word of 7:52 AM MT, 6 December 2026
// (quoted in src/ui/wide-pair.test.ts), the arc shows from the wide width and from 940 high; under that height Cases
// shows the travelling rail in the wide room. It has a floor of its own above the wide line; src/ui/wide-pair.test.ts
// says why and holds that floor to the Cases board's own figure.
const arc='(min-width:1440px)and(min-height:940px)';
const waveRoom=`(min-width:${wide}px)and(min-height:${waveMinHeight}px)`;

it('styles a short wide window as the widest medium window of its height',()=>{
  expect(conditions.length).toBeGreaterThan(10);
  // The exception is one condition, written in one file, and nothing else is let off.
  expect(conditions.filter(c=>c===twoColumns)).toEqual([twoColumns]);
  expect(files('src').filter(file=>readFileSync(file,'utf8').replace(/\s+/g,'').includes('@media'+twoColumns))).toEqual([join('src','ui','session.module.css')]);
  const differs:string[]=[];
  for(const condition of conditions)
    for(const w of [wide,1600,1672,1799,1800,1920,2560])
      for(const h of [600,800,bound-1])
        if(holds(condition,w,h)!==holds(condition,wide-1,h)&&!differs.includes(condition))differs.push(condition);
  // Exact set, independent of file traversal order. The extra room must be FI-4 alone.
  expect(new Set(differs)).toEqual(new Set([twoColumns,waveRoom]));
  expect(conditions.filter(c=>c===waveRoom)).toEqual([waveRoom]);
  const found:string[]=[];
  for(const file of files('src'))parse(readFileSync(file,'utf8')).walkAtRules('media',at=>{
    if(at.params.replace(/\s+/g,'')!==waveRoom)return;
    found.push(file);
    at.walkRules(rule=>{for(const selector of rule.selectors)
      expect(selector,selector).toMatch(/\[data-(?:slab-room|compact-wave|room-air|slab-identity|wave-rail)\]/)});
  });
  expect(found).toEqual([join('src','ui','room.module.css')]);
  expect([wide,waveMinHeight]).toEqual([1440,700]);
  expect(holds(waveRoom,wide,waveMinHeight)).toBe(true);
  expect(holds(waveRoom,wide,waveMinHeight-1)).toBe(false);
  expect(holds(waveRoom,wide-1,waveMinHeight)).toBe(false);
});

it('keeps the wide styles from the configured height up',()=>{
  // The conditions that tell a wide window from a medium one when both are very tall.
  const wideOnly=conditions.filter(c=>[wide,1800,1920].some(w=>holds(c,w,4000)&&!holds(c,wide-1,4000)));
  expect(wideOnly.length).toBeGreaterThanOrEqual(5);
  // Each holds at the configured height wherever it holds one pixel under the wide size's own
  // height: the bound is the configured one, not a larger one. (A condition with a height of
  // its own at the wide size, for one arrangement there, holds at neither.)
  for(const c of wideOnly.filter(c=>c!==arc))for(const w of [wide,1672,1800,1920])expect(holds(c,w,bound),c+' at '+w+'x'+bound).toBe(holds(c,w,tall-1));
  // The arc's let-off is one condition, written once among all the sheets under src, in one file, and nothing else is let off.
  const arcIn=files('src').flatMap(file=>Array.from({length:readFileSync(file,'utf8').replace(/\s+/g,'').split('@media'+arc+'{').length-1},()=>file));
  expect(arcIn).toEqual([join('src','app','CaseRail.module.css')]);
  // It holds at no window under the wide line: it can take the arc from a wide room, and can add nothing to a medium one.
  for(const w of [bp.medium,wide-1,wide,1600,1920,2560])for(const h of [300,600,bound-1,bound,900,939,940,4000])
    if(bandOf(w,bp,h)!=='wide')expect(holds(arc,w,h),arc+' at '+w+'x'+h).toBe(false);
  // And it holds at the kit's wide size, so the let-off can never hide the arc going missing from the approved frame.
  expect(holds(arc,config.layout.sizes.wide.width,config.layout.sizes.wide.height)).toBe(true);
  expect(wideOnly.some(c=>holds(c,wide,bound))).toBe(true);
  // And the medium band's own conditions let go there.
  const mediumOnly=conditions.filter(c=>holds(c,wide,bound-1)&&!holds(c,wide,bound));
  expect(mediumOnly.length).toBeGreaterThanOrEqual(1);
  for(const c of mediumOnly)expect(holds(c,wide-1,bound),c).toBe(true);
});

// Between two whole pixels. A window can be a fraction of a pixel wide or tall (a zoomed
// page, a scaled display). Until 5 December 2026 the medium band's condition was written
// with its own upper bounds, one pixel under the wide band's lower ones, so a window
// 939.5 px tall or 1439.5 px wide met neither and took the rules of no band, while the
// script called it medium. The lead's order of 12:36 AM MT: the medium band is written as
// what the wide band is not, so nothing can stand between them.
const halves:[number,number][]=[[wide,bound-.5],[1920,bound-.5],[wide-.5,tall],[wide-.5,4000],[wide-.5,bound-.5]];
const wideBand='(min-width:'+wide+'px)and(min-height:'+bound+'px)',between='(min-width:'+bp.medium+'px)and(not((min-width:'+wide+'px)and(min-height:'+bound+'px)))';

it('reads a condition the way a browser decides it, "not" and brackets included',()=>{
  expect(holds('(min-width:1024px) and (max-width:1439px),(min-width:1440px) and (max-height:939px)',1440,939)).toBe(true);
  expect(holds('(min-width:1024px) and (max-width:1439px),(min-width:1440px) and (max-height:939px)',1440,939.5)).toBe(false);
  expect(holds('(min-width:1024px) and (max-width:1439px),(min-width:1440px) and (max-height:939px)',1439.5,2000)).toBe(false);
  const not='(min-width:1024px) and (not ((min-width:1440px) and (min-height:940px)))';
  for(const [w,h,want] of [[1440,939,true],[1440,939.5,true],[1439.5,2000,true],[1439,2000,true],[1280,800,true],[1024,300,true],[1440,940,false],[1920,1080,false],[1023,800,false],[1023.5,2000,false]] as [number,number,boolean][])
    expect(holds(not,w,h),w+'x'+h).toBe(want);
  expect(holds('screen and (min-width:1024px)',1280,800)).toBe(true);
  expect(holds('(prefers-reduced-motion:reduce)',390,844)).toBe(true);
  expect(holds('(max-width:650px),(min-width:1800px)',1280,800)).toBe(false);
  expect(holds('(max-width:650px) or (min-width:1800px)',1920,800)).toBe(true);
  // "not" over a part it does not understand would let something off: it refuses.
  expect(()=>holds('not (hover:hover)',1280,800)).toThrow();
  expect(()=>holds('(min-width:1024px) and (not ((hover:hover) and (min-width:1440px)))',1280,800)).toThrow();
  expect(()=>holds('not screen and (min-width:1024px)',1280,800)).toThrow();
  expect(()=>holds('(min-width:1024px',1280,800)).toThrow();
});

it('calls a window half a pixel under either bound medium, in the script',()=>{
  for(const [w,h] of halves)expect(bandOf(w,bp,h),w+'x'+h).toBe('medium');
  const asked=bandQueries(bp);
  for(const [w,h] of halves)expect(holds(asked.wide,w,h)?'wide':holds(asked.medium,w,h)?'medium':'sheet',w+'x'+h).toBe('medium');
});

it('leaves no window between the medium band and the wide one in the style sheets',()=>{
  // The two conditions are written out, from config, and each is in use.
  expect(conditions).toContain(wideBand);
  expect(conditions).toContain(between);
  // From the medium breakpoint up, exactly one of them holds, and it is the script's band.
  for(const w of [bp.medium,1280,wide-1,wide-.5,wide,1672,1920,2560])
    for(const h of [300,800,bound-1,bound-.5,bound,941,tall,4000]){
      expect(holds(wideBand,w,h)!==holds(between,w,h),w+'x'+h).toBe(true);
      expect(holds(between,w,h),w+'x'+h).toBe(bandOf(w,bp,h)==='medium');
    }
  // And every condition in every sheet styles the half pixel as the whole pixel under it.
  const differs:string[]=[];
  for(const c of conditions){
    for(const w of [wide,1672,1920])if(holds(c,w,bound-.5)!==holds(c,w,bound-1))differs.push(c+' at '+w+'x'+(bound-.5));
    for(const h of [bound-1,bound,tall,4000])if(holds(c,wide-.5,h)!==holds(c,wide-1,h))differs.push(c+' at '+(wide-.5)+'x'+h);
  }
  expect(differs).toEqual([]);
  // No sheet writes the old upper bounds any more.
  expect(conditions.filter(c=>c.includes('(max-width:'+(wide-1)+'px)')||c.includes('(max-height:'+(bound-1)+'px)'))).toEqual([]);
});
