import {readFileSync} from 'node:fs';
import {parse,type AtRule,type Rule} from 'postcss';
import {expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {tellWing,wingWidth,wingWidthVar,type Wing} from './wingFit';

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
