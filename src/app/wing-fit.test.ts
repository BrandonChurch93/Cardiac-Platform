import {readFileSync} from 'node:fs';
import {parse,type AtRule,type Rule} from 'postcss';
import {expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {tellWing,wingDepthVar,wingMost,wingMostVar,wingTurnDeg,wingWidth,wingWidthVar,type Wing} from './wingFit';

// The lead's terms for the wings of a wave screen (script 3, 5 December 2026): a wing's far edge
// keeps one ratio to its near edge at every window, so the depth it turns by is a share of its
// own width and not a length in px. One hook writes each wing's width on it; the share stands in
// one custom property; where no width is written the wings lie flat; the turn stays 12 degrees.
const [least,most]=config.layout.panel.farEdgeRatio;
const wide=`(min-width:${config.layout.breakpoints.wide}px)and(min-height:${config.layout.breakpoints.wideMinHeight}px)`;
const text=readFileSync('src/ui/room.module.css','utf8'),sheet=parse(text);
const flat=(s:string)=>s.replace(/\s+/g,'');
const pick=(selector:string,media:string|null)=>{
  const found:Record<string,string>[]=[];
  sheet.walkRules((rule:Rule)=>{
    const at=rule.parent?.type==='atrule'?flat((rule.parent as AtRule).params):null;
    if(at!==media||!flat(rule.selector).split(/,(?![^(]*\))/).includes(flat(selector)))return;
    const decls:Record<string,string>={};rule.each(d=>{if(d.type==='decl')decls[d.prop]=d.value});found.push(decls);
  });
  return found;
};
const all=(selector:string,media:string|null,prop:string)=>pick(selector,media).filter(d=>prop in d).map(d=>d[prop]);

// A wing as the hook sees it: a laid width and an inline style. `log` keeps the order of what is done to it.
const wing=(offsetWidth:number)=>{
  const held=new Map<string,string>(),log:string[]=[];
  const it:Wing&{log:string[],held:Map<string,string>}={offsetWidth,log,held,style:{
    setProperty(name,value){held.set(name,value);log.push(name+'='+value)},
    removeProperty(name){held.delete(name);log.push('-'+name)},
    getPropertyValue:name=>held.get(name)??''}};
  return it;
};

it('writes a wing\'s laid width in px, and nothing for a wing with no box',()=>{
  expect(wingWidthVar).toBe('--wing-width');
  expect(wingWidth(332)).toBe('332px');
  expect(wingWidth(442.5)).toBe('442.5px');
  for(const none of [0,-1,Number.NaN,Number.POSITIVE_INFINITY])expect(wingWidth(none),String(none)).toBeNull();
});

it('tells a wing its width once, again when it changes, and takes it away when the wing has no box',()=>{
  const right=wing(332),settled:Wing[]=[];
  expect(tellWing(right,w=>settled.push(w))).toBe(true);
  expect(right.held.get('--wing-width')).toBe('332px');
  // The same width again: nothing is written and nothing is asked of the browser.
  const before=right.log.length;
  expect(tellWing(right,w=>settled.push(w))).toBe(false);
  expect(right.log.length).toBe(before);expect(settled.length).toBe(1);
  right.offsetWidth=442;
  expect(tellWing(right,w=>settled.push(w))).toBe(true);
  expect(right.held.get('--wing-width')).toBe('442px');
  // A wing that is not laid out keeps no width from before: its turn has no value and it lies flat.
  right.offsetWidth=0;
  expect(tellWing(right,w=>settled.push(w))).toBe(true);
  expect(right.held.has('--wing-width')).toBe(false);
  // Nothing of the wing's own style is left behind.
  expect([...right.held.keys()]).toEqual([]);
});

it('gives the width with the wing\'s transition off, so the wing is not seen swinging to it',()=>{
  const left=wing(265);let seen='';
  tellWing(left,w=>{seen=[w.style.getPropertyValue('transition'),w.style.getPropertyValue('--wing-width')].join(' ')});
  // The browser is asked for the new turn while the transition is off and the width is there; then the transition is the sheet's again.
  expect(seen).toBe('none 265px');
  expect(left.log).toEqual(['transition=none','--wing-width=265px','-transition']);
});

it('turns both wings of a wave screen by one rule, a share of the wing\'s own width',()=>{
  const turn='perspective(calc(var(--wing-width)*var(--wing-depth))) rotateY(calc(var(--wing-side)*12deg))';
  for(const selector of ['.layerWing','.workmain[data-wave] .rightWing']){
    // One transform at wide, the same for both; no other anywhere but the lift under the pointer or the focus.
    expect(all(selector,wide,'transform').map(flat),selector).toEqual([flat(turn)]);
    expect(all(selector,null,'transform'),selector).toEqual([]);
    expect(all(selector,wide,'transition'),selector).toEqual(['transform var(--snap) var(--ease)']);
  }
  // No width is guessed: the property has no fallback, so the turn has no value and the wing lies flat where none is written.
  expect(text).not.toMatch(/var\(--wing-width\s*,/);
  expect(text.match(/--wing-width/g)).toHaveLength(1);
  // Each wing turns inward about its outer edge.
  expect(all('.layerWing',wide,'--wing-side')).toEqual(['1']);expect(all('.layerWing',wide,'transform-origin')).toEqual(['left center']);
  expect(all('.workmain[data-wave] .rightWing',wide,'--wing-side')).toEqual(['-1']);expect(all('.workmain[data-wave] .rightWing',wide,'transform-origin')).toEqual(['right center']);
  // Lifted flat under the pointer and with the focus inside, as before.
  for(const selector of ['.layerWing:hover','.layerWing:focus-within','.workmain[data-wave] .rightWing:hover','.workmain[data-wave] .rightWing:focus-within'])
    expect(all(selector,wide,'transform'),selector).toEqual(['none']);
});

it('keeps the share in one custom property, and the far edge within the limit by the sheet\'s own figures',()=>{
  const depth=all('.workmain[data-wave] .wings',wide,'--wing-depth');
  expect(depth).toHaveLength(1);
  expect(text.match(/--wing-depth\s*:/g)).toHaveLength(1);
  const share=Number(depth[0]);
  expect(Number.isFinite(share)&&share>0,depth[0]).toBe(true);
  // A wing W wide, turned 12 degrees about one edge at a depth of share*W, shows its far edge at
  // 1/(1+sin(12 deg)/share) of its near edge, whatever W is.
  const ratio=1/(1+Math.sin(12*Math.PI/180)/share);
  expect(ratio).toBeGreaterThanOrEqual(least);expect(ratio).toBeLessThanOrEqual(most);
});

it('measures the wings of a wave screen in the row that holds them, before the first picture',()=>{
  const hook=readFileSync('src/app/wingFit.ts','utf8'),room=readFileSync('src/app/Workspace.tsx','utf8');
  // In the commit that mounts the row, as the sheet's lengths are written; again when a wing changes size or the row's parts change.
  expect(hook).toMatch(/useLayoutEffect\(/);
  expect(hook).toMatch(/new ResizeObserver\(/);expect(hook).toMatch(/new MutationObserver\(/);
  expect(room).toMatch(/useWingFit\(wings,wave\)/);
});

// The lead's ruling (5 December 2026, 8:26): a wing never stands taller than its text can bear.
// A line whose box reaches y from the middle of a turned wing slants by
// tan(slant) = y * tan(turn) / (depth * width); the limit is the kit's (layout.text.maxSlantDeg),
// measured to the far edge of the farthest line's box, not to the wing's outline. Above its
// greatest height the wing does not grow: it keeps it, centred on the row's middle, and what
// does not fit scrolls inside it as before.
const rad=Math.PI/180,limit=config.layout.text.maxSlantDeg;
const sheetDepth=()=>Number(all('.workmain[data-wave] .wings',wide,'--wing-depth')[0]);
// The slant of a line whose box reaches `fromMiddle` px from the middle of a wing `laid` px wide.
const slantDeg=(fromMiddle:number,laid:number,depth:number)=>Math.atan(fromMiddle*Math.tan(wingTurnDeg*rad)/(depth*laid))/rad;
// The right wing of FI-4 at a window 1440 px wide, as read from the build: 332 px laid wide; its
// own edge is the sheet's 1 px of border and clamp(15px,1.6vw,30px) of padding, where no text is.
const laid1440=332,edge1440=1+1440*.016;

it('gives a wing a greatest height: the reach of the limit on each side of its middle, and its own edge',()=>{
  const depth=sheetDepth(),most=wingMost(laid1440,depth,edge1440);
  expect(wingMostVar).toBe('--wing-most');
  expect(most).toMatch(/^\d+px$/);
  const px=Number.parseFloat(most!);
  // Whole px, never over what the limit allows, and within one px of it.
  const exact=2*(laid1440*depth*Math.tan(limit*rad)/Math.tan(wingTurnDeg*rad)+edge1440);
  expect(px).toBeLessThanOrEqual(exact);expect(px).toBeGreaterThan(exact-1);
  // The limit is the kit's and the turn is the sheet's: nothing else is read.
  expect(wingMost(laid1440,depth,edge1440,config.layout.text.maxSlantDeg,wingTurnDeg)).toBe(most);
  expect(Number.parseFloat(wingMost(laid1440,depth,edge1440,limit/2)!)).toBeLessThan(px);
  // The reach is a share of the wing's width: a wing twice as wide may stand twice as far from its middle.
  const reach=(laid:number)=>Number.parseFloat(wingMost(laid,depth,0)!)/2;
  expect(Math.abs(reach(2*laid1440)-2*reach(laid1440))).toBeLessThanOrEqual(1);
  // No height is guessed for a wing with no box, or where the sheet gives no depth.
  for(const none of [0,-1,Number.NaN,Number.POSITIVE_INFINITY])expect(wingMost(none,depth,edge1440),String(none)).toBeNull();
  for(const none of [0,-1,Number.NaN])expect(wingMost(laid1440,none,edge1440),String(none)).toBeNull();
  expect(wingMost(laid1440,depth,Number.NaN)).toBeNull();expect(wingMost(laid1440,depth,-1)).toBeNull();
});

it('holds the 1440x1200 wing at or under the limit, and leaves the 1440x940 wing as it stands',()=>{
  const depth=sheetDepth(),most=Number.parseFloat(wingMost(laid1440,depth,edge1440)!);
  const stands=(rowPx:number)=>Math.min(rowPx,most);
  // 1440x1200, as read from the build before this rule: the wing stood 908 px high, and the far
  // edge of its farthest line's box slanted over the limit.
  expect(slantDeg(908/2-edge1440,laid1440,depth)).toBeGreaterThan(limit);
  expect(stands(908)).toBeLessThan(908);
  expect(slantDeg(stands(908)/2-edge1440,laid1440,depth)).toBeLessThanOrEqual(limit);
  // 1440x940: 760 px high and under the limit already; the greatest height does not bite.
  expect(slantDeg(760/2-edge1440,laid1440,depth)).toBeLessThan(limit);
  expect(stands(760)).toBe(760);
});

// ADDED on the lead's order of 6 December 2026, 3:40 AM MT ("A window at least 1440 wide and at least 800 high is wide."):
// the smallest wide window, 1440x800, as read from the build (one browser, 3:57 AM MT). The right wing of FI-4 is laid
// 367 px wide and 631 px high there, and the hook has told it --wing-width 367px and --wing-most 871px.
const laid1440x800=367,high1440x800=631,told1440x800='871px';

it('holds the 1440x800 wing, the smallest wide window, under the limit as the build tells it',()=>{
  expect([config.layout.breakpoints.wide,config.layout.breakpoints.wideMinHeight]).toEqual([1440,800]);
  const depth=sheetDepth(),most=wingMost(laid1440x800,depth,edge1440);
  // What the hook told the wing in the browser is what the rule gives for the width laid there.
  expect(most).toBe(told1440x800);
  // 631 px high: the greatest height does not bite, and the far edge of the farthest line's box is under the limit.
  expect(high1440x800).toBeLessThan(Number.parseFloat(most!));
  expect(slantDeg(high1440x800/2-edge1440,laid1440x800,depth)).toBeLessThan(limit);
});

it('tells a wing its greatest height with its width, and takes both away together',()=>{
  const right=wing(332),settled:Wing[]=[];
  expect(tellWing(right,w=>settled.push(w),'793px')).toBe(true);
  expect(right.log).toEqual(['transition=none','--wing-width=332px','--wing-most=793px','-transition']);
  // The same again: nothing is written.
  expect(tellWing(right,w=>settled.push(w),'793px')).toBe(false);
  // A new height alone is news.
  expect(tellWing(right,w=>settled.push(w),'801px')).toBe(true);
  expect(right.held.get('--wing-most')).toBe('801px');
  // A wing that is not laid out keeps neither.
  right.offsetWidth=0;
  expect(tellWing(right,w=>settled.push(w),'801px')).toBe(true);
  expect([...right.held.keys()]).toEqual([]);
});

it('caps both wings of a wave screen by that height in the sheet, and by the row where none is written',()=>{
  const selector='.workmain[data-wave][data-room]>.wings>.layerWing,.workmain[data-wave][data-room]>.wings>.rightWing';
  const rules=pick('.workmain[data-wave][data-room]>.wings>.layerWing',wide);
  expect(rules).toEqual(pick('.workmain[data-wave][data-room]>.wings>.rightWing',wide));
  expect(rules.map(d=>flat(d['max-height']??'')),selector).toEqual(['min(100%,var(--wing-most,100%))']);
  expect(text.match(/--wing-most/g)).toHaveLength(1);
  // The row sets its wings on its middle, so a wing that keeps its greatest height stands centred.
  expect(all('.wings',null,'align-items')).toEqual(['center']);
  // The turn the function reckons with is the sheet's own.
  for(const s of ['.layerWing','.workmain[data-wave] .rightWing'])
    expect(all(s,wide,'transform').map(flat),s).toEqual([flat(`perspective(calc(var(--wing-width)*var(--wing-depth))) rotateY(calc(var(--wing-side)*${wingTurnDeg}deg))`)]);
  // The limit is read from the kit, and the hook reads the depth the sheet holds; no product import from tools.
  const hook=readFileSync('src/app/wingFit.ts','utf8');
  expect(hook).toMatch(/config\.layout\.text\.maxSlantDeg/);
  expect(wingDepthVar).toBe('--wing-depth');expect(hook).toMatch(/getPropertyValue\(wingDepthVar\)/);
  expect(hook).not.toMatch(/from\s*'[^']*tools\//);
});
