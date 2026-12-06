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
  for(const selector of ['.layerWing:hover','.layerWing:has(:focus-visible:not(h1,h2))','.workmain[data-wave] .rightWing:hover','.workmain[data-wave] .rightWing:has(:focus-visible:not(h1,h2))'])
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

// The lead's order (6 December 2026, 7:34): outside Findings, Plan and Wave the row of panels
// has a lens of its own (.wings, perspective:1600px), and a wing turned there is seen through
// both, so its lines slant more than the wing's own lens alone gives. The greatest height counts
// both. Where the row has no lens the height is exactly what it was.
import {wingLens,wingSideVar,wingSteady,type Lens} from './wingFit';

// A point of a turned wing as the browser shows it, by the two lenses one after the other and
// no closed sum: x across from the wing's turning edge, y down from its middle. The wing turns
// by `side` * the turn about that edge at its own depth; the row's lens then stands `far` off,
// its vanishing point `x` across and `y` down from the wing's turning edge (so -x, -y from it).
type Seen={laid:number,depth:number,side:1|-1,far:number,edgeFromPoint:{x:number,y:number}};
const shown=(x:number,y:number,s:Seen)=>{
  const turn=s.side*wingTurnDeg*rad,across=x*Math.cos(turn),deep=-x*Math.sin(turn);
  const own=1-deep/(s.laid*s.depth),both=own-deep/s.far;
  return [(across+s.edgeFromPoint.x*own)/both,(y+s.edgeFromPoint.y*own)/both] as const;
};
// The slant of a line y from the wing's middle: from one end of the wing to the other.
const slantSeen=(y:number,s:Seen)=>{
  const far=shown(s.side*s.laid,y,s),near=shown(0,y,s);
  return Math.atan(Math.abs((far[1]-near[1])/(far[0]-near[0])))/rad;
};
// How the hook hands the same wing to wingMost.
const lensFor=(s:Seen):Lens=>({far:s.far,across:-s.side*s.edgeFromPoint.x,down:s.edgeFromPoint.y});
// Right wings as they stand in a row with the sheet's lens: the row about 1368 px wide at a
// 1440 px window and 1824 px at 1920 px, the wing's turning (right) edge at the row's right
// edge, its middle on the row's middle or a little off it.
const rowLens=1600;
const rightWings:Seen[]=[
  {laid:332,depth:2.27,side:-1,far:rowLens,edgeFromPoint:{x:684,y:0}},
  {laid:332,depth:2.27,side:-1,far:rowLens,edgeFromPoint:{x:684,y:38}},
  {laid:442,depth:2.27,side:-1,far:rowLens,edgeFromPoint:{x:912,y:-52}},
  {laid:240,depth:2.27,side:-1,far:rowLens,edgeFromPoint:{x:500,y:120}},
];

it('gives exactly today\'s greatest height where the row has no lens: Findings, Plan and Wave',()=>{
  // The sheet takes the row's lens away on every Findings and Plan screen; Wave is one of them (FI-4).
  expect(all('.wings',null,'perspective')).toEqual([rowLens+'px']);
  expect(all('.workmain:is([data-screen^="FI-"],[data-screen^="PL-"]) .wings',wide,'perspective')).toEqual(['none']);
  expect(readFileSync('src/app/Workspace.tsx','utf8')).toMatch(/const wave=s\.code==='FI-4'&&/);
  // No lens is read from a row that has none, whatever else the row holds.
  for(const none of ['none','','0px','auto'])expect(wingLens(none,'684px 380px','332px 380px','-1',1036,0),none).toBeNull();
  // And with no lens the height is the one this file gave before, to the px, at every size.
  const depth=sheetDepth();
  for(const laid of [240,265,332,442,442.5,610])for(const edge of [0,16,edge1440,31]){
    const before=Math.floor(2*(laid*depth*Math.tan(limit*rad)/Math.tan(wingTurnDeg*rad)+edge))+'px';
    expect(wingMost(laid,depth,edge),laid+' '+edge).toBe(before);
    expect(wingMost(laid,depth,edge,limit,wingTurnDeg,null),laid+' '+edge).toBe(before);
    expect(wingMost(laid,depth,edge,limit,wingTurnDeg,wingLens('none','684px 380px',laid+'px 380px','-1',1036,0)),laid+' '+edge).toBe(before);
  }
});

it('reads the row\'s lens as a wing meets it: how far off, and where the wing\'s turning edge stands from its vanishing point',()=>{
  expect(wingSideVar).toBe('--wing-side');
  // A right wing 332 px wide laid 1036 px in and 60 px down in a row 1368x900: its turning edge is
  // its right one, 684 px right of the row's middle; its middle is 30 px under the row's.
  expect(wingLens('1600px','684px 450px','332px 420px','-1',1036,60)).toEqual({far:1600,across:684,down:30});
  // A left wing at the row's left edge stands as far out on its own side.
  expect(wingLens('1600px','684px 450px','0px 420px','1',0,60)).toEqual({far:1600,across:684,down:30});
  // A side the sheet does not give is not guessed in the wing's favour.
  expect(wingLens('1600px','684px 450px','332px 420px','',1036,60)).toEqual({far:1600,across:-684,down:30});
  // Lengths the browser has not resolved to px give no height at all, not a guessed one.
  const loose=wingLens('1600px','50% 50%','332px 420px','-1',1036,60);
  expect(loose).not.toBeNull();
  expect(wingMost(332,2.27,24,limit,wingTurnDeg,loose)).toBeNull();
  for(const bad of [{far:0,across:684,down:0},{far:-1,across:684,down:0},{far:Number.NaN,across:684,down:0},{far:1600,across:Number.NaN,down:0},{far:1600,across:684,down:Number.POSITIVE_INFINITY}])
    expect(wingMost(332,2.27,24,limit,wingTurnDeg,bad),JSON.stringify(bad)).toBeNull();
});

it('holds a wing\'s farthest line at or under the limit through the row\'s lens and its own',()=>{
  for(const s of rightWings){
    const edge=24,name=JSON.stringify(s);
    // The height this file gave before counts the wing's own lens only: through both, the far
    // edge of the farthest line's box slants over the limit.
    const before=Number.parseFloat(wingMost(s.laid,s.depth,edge)!);
    const worst=(high:number)=>Math.max(slantSeen(high/2-edge,s),slantSeen(-(high/2-edge),s));
    expect(worst(before),name).toBeGreaterThan(limit);
    // With the row's lens counted the wing is lower, its farthest line is at or under the limit,
    // and no more height is given away than the whole px it is rounded down by.
    const most=Number.parseFloat(wingMost(s.laid,s.depth,edge,limit,wingTurnDeg,lensFor(s))!);
    expect(most,name).toBeLessThan(before);
    expect(worst(most),name).toBeLessThanOrEqual(limit);
    expect(worst(most+1),name).toBeGreaterThan(limit);
  }
  // The same holds for a left wing, which turns the other way about its left edge.
  const left:Seen={laid:265,depth:2.27,side:1,far:rowLens,edgeFromPoint:{x:-684,y:-20}};
  const most=Number.parseFloat(wingMost(left.laid,left.depth,16,limit,wingTurnDeg,lensFor(left))!);
  expect(Math.max(slantSeen(most/2-16,left),slantSeen(-(most/2-16),left))).toBeLessThanOrEqual(limit);
  expect(Math.max(slantSeen((most+1)/2-16,left),slantSeen(-((most+1)/2-16),left))).toBeGreaterThan(limit);
  // A row lens very far off is no lens: the height comes back to the one without it.
  expect(Number.parseFloat(wingMost(332,2.27,24,limit,wingTurnDeg,{far:1e12,across:684,down:38})!)).toBe(Number.parseFloat(wingMost(332,2.27,24)!));
  // A wing so far from the vanishing point that its middle line is over the limit keeps its edge and no room for text.
  expect(wingMost(332,2.27,24,limit,wingTurnDeg,{far:1600,across:684,down:2000})).toBe('48px');
});

it('does not raise a wing\'s greatest height by a px or two, so the fit comes to rest',()=>{
  // The wing's place is read in whole px and moves as the wing changes height: the lower height is kept.
  expect(wingSteady('640px','641px')).toBe('640px');
  expect(wingSteady('640px','642px')).toBe('640px');
  // Lower is always taken; so is a real rise, a first height, and none.
  expect(wingSteady('640px','639px')).toBe('639px');
  expect(wingSteady('640px','643px')).toBe('643px');
  expect(wingSteady('640px','640px')).toBe('640px');
  expect(wingSteady('','641px')).toBe('641px');
  expect(wingSteady('640px',null)).toBeNull();
});

it('reads the row\'s lens in the hook, and fits again when the row changes size',()=>{
  const hook=readFileSync('src/app/wingFit.ts','utf8');
  expect(hook).toMatch(/\.perspective\b/);expect(hook).toMatch(/\.perspectiveOrigin\b/);expect(hook).toMatch(/\.transformOrigin\b/);
  expect(hook).toMatch(/getPropertyValue\(wingSideVar\)/);
  // The wing's place in the row is its laid one, not the turned one the screen shows.
  expect(hook).toMatch(/\.offsetLeft\b/);expect(hook).toMatch(/\.offsetTop\b/);expect(hook).not.toMatch(/getBoundingClientRect/);
  // The limit hangs on where the wing stands in the row, so the row is watched with the wings.
  expect(hook).toMatch(/sizes\?\.observe\(row\)/);
  // The steadying is for a row with a lens only: without one the height is written as it is reckoned.
  expect(hook).toMatch(/lens\?wingSteady\(/);
});

// The lead's terms for the row's watch (6 December 2026, 7:40): the fit runs again when the row
// changes and the wing does not; where no row lens stands a row change writes nothing; and the
// row's watch ends where the wing's own ends. The hook is run here as it stands, with the
// browser's parts stood in for: its effect is taken from React and called, the two observers
// keep what they are given to watch and can be fired, and each element answers with the style
// the browser would hold for it.
import {vi} from 'vitest';
type Watcher={kind:'size'|'parts',seen:Set<unknown>,run:()=>void};
const room=async(lens:string)=>{
  const made:Watcher[]=[];
  const watcher=(kind:Watcher['kind'])=>class{
    seen=new Set<unknown>();
    constructor(run:()=>void){made.push({kind,seen:this.seen,run})}
    observe(target:unknown){this.seen.add(target)}
    disconnect(){this.seen.clear()}
  };
  // A right wing 332 px wide at the right edge of a row 1368x900, its middle on the row's middle.
  const row={clientLeft:0,clientTop:0,offsetLeft:36,offsetTop:200,computed:{perspective:lens,perspectiveOrigin:'684px 450px'},querySelectorAll:()=>[right]};
  const right=Object.assign(wing(332),{offsetLeft:1036,offsetTop:60,offsetParent:row,parentElement:row,computed:{
    borderTopWidth:'1px',paddingTop:'23px',borderBottomWidth:'1px',paddingBottom:'23px',transformOrigin:'332px 390px',transform:'none',
    getPropertyValue:(name:string)=>name==='--wing-depth'?'2.27':name==='--wing-side'?'-1':''}});
  vi.stubGlobal('ResizeObserver',watcher('size'));vi.stubGlobal('MutationObserver',watcher('parts'));
  vi.stubGlobal('getComputedStyle',(element:{computed:unknown})=>element.computed);
  let effect:(()=>unknown)|null=null;
  vi.resetModules();vi.doMock('react',()=>({useLayoutEffect:(run:()=>unknown)=>{effect=run}}));
  const fresh=await import('./wingFit');
  fresh.useWingFit(row as unknown as HTMLElement,true);
  const leave=effect!() as ()=>void;
  // An observer speaks only of what it was given to watch.
  const fire=(kind:Watcher['kind'],target:unknown)=>{for(const w of made)if(w.kind===kind&&w.seen.has(target))w.run()};
  const done=()=>{vi.doUnmock('react');vi.unstubAllGlobals();vi.resetModules()};
  // The window narrows by 300 px: the row is 1068 px wide, the wing as wide as before and 300 px further left.
  const narrow=()=>{row.computed.perspectiveOrigin='534px 450px';right.offsetLeft=736};
  return {row,right,made,fire,leave,done,narrow};
};

it('fits a wing again when the row changes width and the wing\'s own size does not',async()=>{
  const {row,right,fire,done,narrow}=await room('1600px');
  try{
    const first=wingMost(332,2.27,24,limit,wingTurnDeg,{far:1600,across:684,down:0});
    expect(right.held.get('--wing-most')).toBe(first);
    narrow();
    // Only the row has changed size, so only the row's watch speaks.
    fire('size',row);
    const second=wingMost(332,2.27,24,limit,wingTurnDeg,{far:1600,across:534,down:0});
    expect(Number.parseFloat(second!)).toBeLessThan(Number.parseFloat(first!)-2);
    expect(right.held.get('--wing-most')).toBe(second);
    expect(right.held.get('--wing-width')).toBe('332px');
  }finally{done()}
});

it('writes nothing on a row change where no row lens stands: Findings, Plan and Wave',async()=>{
  for(const screen of ['Findings','Plan','Wave']){
    const {row,right,made,fire,done,narrow}=await room('none');
    try{
      // The height is the one this file gave before, and the row is watched all the same.
      expect(right.held.get('--wing-most'),screen).toBe(wingMost(332,2.27,24));
      expect(made.filter(w=>w.kind==='size'&&w.seen.has(row)),screen).toHaveLength(1);
      const before=right.log.length;
      narrow();fire('size',row);
      row.offsetTop=260;row.computed.perspectiveOrigin='534px 300px';right.offsetTop=10;fire('size',row);
      expect(right.log.length,screen).toBe(before);
      expect(right.held.get('--wing-most'),screen).toBe(wingMost(332,2.27,24));
    }finally{done()}
  }
});

it('ends the row\'s watch where the wing\'s own ends, and leaves nothing watching',async()=>{
  const {row,right,made,fire,leave,done,narrow}=await room('1600px');
  try{
    // One observer of sizes holds the row and the wing together; one of parts holds the row.
    const sizes=made.filter(w=>w.kind==='size'),parts=made.filter(w=>w.kind==='parts');
    expect(sizes).toHaveLength(1);expect(parts).toHaveLength(1);
    expect([...sizes[0].seen]).toEqual([row,right]);expect([...parts[0].seen]).toEqual([row]);
    // The row's parts change (a panel opened or closed): both are watched again, each once.
    fire('parts',row);
    expect([...sizes[0].seen]).toEqual([row,right]);
    // The view changes: the effect is left. Nothing is watched, the wing keeps nothing, and a later change does nothing.
    leave();
    for(const w of made)expect(w.seen.size,w.kind).toBe(0);
    expect([...right.held.keys()]).toEqual([]);
    const after=right.log.length;
    narrow();fire('size',row);fire('size',right);fire('parts',row);
    expect(right.log.length).toBe(after);
    expect(made).toHaveLength(2);
  }finally{done()}
});
