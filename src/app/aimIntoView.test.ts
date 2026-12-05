import {afterEach,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {bringIntoView,leastMove,scrollBoxOf,wholeMove} from './aimIntoView';
import {config} from './routes';

// The guide's pointer for a chart point must stand whole inside the visible part of the box that
// scrolls the chart (the lead, 5:03 AM MT, 5 December 2026, PL-2). The box moves by the least that
// does it; a point already whole in view moves nothing. The figures below are plain arithmetic; the
// fault they are taken from was measured by the guide smoke on the built pages.

afterEach(()=>vi.unstubAllGlobals());

it('moves nothing for a stretch that is whole inside, edges included',()=>{
  expect(leastMove(518,529,509.2,770)).toBe(0);
  expect(leastMove(509.2,520.2,509.2,770)).toBe(0);
  expect(leastMove(759,770,509.2,770)).toBe(0);
});
it('moves by the least that brings a stretch above or below the box inside',()=>{
  expect(leastMove(503,514,509.2,770)).toBeCloseTo(-6.2,9);
  expect(leastMove(480,491,509.2,770)).toBeCloseTo(-29.2,9);
  expect(leastMove(764,775,509.2,770)).toBe(5);
  expect(leastMove(900,911,509.2,770)).toBe(141);
});
it('keeps the start of a stretch longer than the box in view',()=>{
  expect(leastMove(100,400,150,200)).toBe(-50);expect(leastMove(160,460,150,200)).toBe(10);
});
it('rounds a movement outward to a whole pixel, so a box that scrolls by whole pixels still clears the edge',()=>{
  expect(wholeMove(-6.2)).toBe(-7);expect(wholeMove(4.1)).toBe(5);expect(wholeMove(-3)).toBe(-3);expect(wholeMove(5)).toBe(5);
  expect(Object.is(wholeMove(0),0)).toBe(true);
});

// A stand-in for the page: a box that scrolls by whole pixels between 0 and its limit, a chart
// inside it, and the pointer's ring with its margin and its size.
function page({top,clientHeight,scrollTop,limit,windowHeight=config.layout.sizes.phone.height,overflowY='auto'}:{top:number,clientHeight:number,scrollTop:number,limit:number,windowHeight?:number,overflowY?:string}){
  let at=scrollTop;
  const box={parentElement:null,clientTop:0,clientHeight,scrollHeight:clientHeight+limit,getBoundingClientRect:()=>({top}),
    get scrollTop(){return at},set scrollTop(v:number){at=Math.min(limit,Math.max(0,Math.round(v)))}};
  const chart={parentElement:box},ring={offsetHeight:11};
  vi.stubGlobal('window',{innerHeight:windowHeight});
  vi.stubGlobal('getComputedStyle',(e:unknown)=>e===ring?{marginTop:'-5px'}:e===box?{overflowY}:{overflowY:'visible'});
  return {box,chart:chart as unknown as Element,ring:ring as unknown as HTMLElement};
}
it('finds the nearest ancestor that scrolls up and down, and none where nothing scrolls',()=>{
  const p=page({top:509.2,clientHeight:260.8,scrollTop:212,limit:400});
  expect(scrollBoxOf(p.chart)).toBe(p.box);
  const q=page({top:509.2,clientHeight:260.8,scrollTop:0,limit:0});
  expect(scrollBoxOf(q.chart)).toBe(null);
  const r=page({top:509.2,clientHeight:260.8,scrollTop:0,limit:400,overflowY:'visible'});
  expect(scrollBoxOf(r.chart)).toBe(null);
});
it('leaves a point alone whose ring is whole in the box',()=>{
  const p=page({top:509.2,clientHeight:260.8,scrollTop:212,limit:400});
  expect(bringIntoView(p.chart,{x:178,y:523.4},p.ring)).toBe(false);expect(p.box.scrollTop).toBe(212);
});
it('scrolls the box up by the least whole pixels for a ring that stands above it, and says it moved',()=>{
  const p=page({top:509.2,clientHeight:260.8,scrollTop:212,limit:400});
  // The ring stands from 503 to 514; the box begins at 509.2: 6.2 px short, 7 whole pixels.
  expect(bringIntoView(p.chart,{x:272,y:507.6},p.ring)).toBe(true);expect(p.box.scrollTop).toBe(205);
});
it('scrolls the box down for a ring that stands below it',()=>{
  const p=page({top:509.2,clientHeight:260.8,scrollTop:10,limit:400});
  // The ring stands from 767 to 778; the box ends at 770: 8 px.
  expect(bringIntoView(p.chart,{x:200,y:772},p.ring)).toBe(true);expect(p.box.scrollTop).toBe(18);
});
it('takes the window\'s edge where the box runs past it',()=>{
  const p=page({top:700,clientHeight:400,scrollTop:10,limit:400,windowHeight:844});
  // The box runs to 1100 but the window ends at 844; the ring stands from 838 to 849.
  expect(bringIntoView(p.chart,{x:200,y:843},p.ring)).toBe(true);expect(p.box.scrollTop).toBe(15);
});
it('says it did not move where the box is at its end already, or where nothing scrolls',()=>{
  const p=page({top:509.2,clientHeight:260.8,scrollTop:0,limit:400});
  expect(bringIntoView(p.chart,{x:272,y:480},p.ring)).toBe(false);expect(p.box.scrollTop).toBe(0);
  const q=page({top:509.2,clientHeight:260.8,scrollTop:0,limit:0});
  expect(bringIntoView(q.chart,{x:272,y:480},q.ring)).toBe(false);
});
it('is used by the guide\'s aim after the chart point is read and before the pointer is placed, and the point is read again',()=>{
  const entry=readFileSync('src/app/entry.tsx','utf8'),from=entry.indexOf('const aim=('),to=entry.indexOf('const cues=cuesFor(',from),aim=entry.slice(from,to);
  expect(from).toBeGreaterThan(0);expect(to).toBeGreaterThan(from);
  const read='let xy=chartScreenPoint(el,c);',mend='if(xy&&pointer.current&&bringIntoView(el,xy,pointer.current))xy=chartScreenPoint(el,c);';
  const scroll=aim.indexOf('frame.scrollIntoView('),first=aim.indexOf(read),again=aim.indexOf(mend),placed=aim.indexOf('pointer.current.style.transform=');
  expect(scroll).toBeGreaterThan(-1);expect(first).toBeGreaterThan(scroll);expect(again).toBeGreaterThan(first);expect(placed).toBeGreaterThan(again);
  expect(entry.split('bringIntoView(').length-1).toBe(1);
  expect(entry).toMatch(/import \{bringIntoView\} from '\.\/aimIntoView';/);
});
it('types no number of its own and reads no measuring readout',()=>{
  const code=readFileSync('src/app/aimIntoView.ts','utf8').split('\n').filter(l=>!l.trim().startsWith('//')).join('\n');
  expect(code.match(/\d+(\.\d+)?/g)?.filter(n=>n!=='0')??[]).toEqual([]);
  expect(code).not.toContain('priorbeatReadout');
});
