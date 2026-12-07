import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {arriveMotion,atFirstSign,edgeRatio,fate,firstSigns,leavingSelector,lookFrom,rowDelays,shut} from './arrive';
import {config} from './routes';

type Row={n:number,ms:Record<string,number>,values:Record<string,number>,tokens:Record<string,string>};
const rows=config.motion.interactions as unknown as Row[],row=(n:number)=>rows.find(r=>r.n===n)!;
const tokens=config.motion.tokens as unknown as Record<string,{values?:number[]}>;
const source=readFileSync(new URL('./arrive.ts',import.meta.url),'utf8');

// What is left of a leaving panel `ms` after the press: one less the curve's value there. The curve is a config token's
// four numbers; its value is found by halving on the curve's own x. FRAME is one frame of a 25 a second recording, the
// first moment a visitor can be shown anything; EPS is the arithmetic's own grain and nothing more.
const FRAME=40,EPS=1e-9;
function leftOf([x1,y1,x2,y2]:number[],duration:number){
  const at=(a:number,b:number,u:number)=>3*(1-u)*(1-u)*u*a+3*(1-u)*u*u*b+u*u*u;
  return(ms:number)=>{
    const x=Math.min(1,Math.max(0,ms/duration));if(x===0)return 1;if(x===1)return 0;
    let lo=0,hi=1;for(let i=0;i<80;i++){const u=(lo+hi)/2;if(at(x1,x2,u)<x)lo=u;else hi=u}
    return 1-at(y1,y2,(lo+hi)/2);
  };
}
describe('a change of screen: the times and curves',()=>{
  it('takes every time and curve from config motion, none typed here',()=>{
    expect(arriveMotion.open.ms).toBe(row(1).ms.open);
    expect(arriveMotion.rowStagger).toBe(row(1).ms.rowStagger);
    expect(arriveMotion.scaleFrom).toBe(row(1).values.scaleFrom);
    expect(arriveMotion.startRatio).toBe(row(1).values.startFarEdgeRatio);
    expect(arriveMotion.fade).toBe('cubic-bezier('+tokens[row(1).tokens.fade].values!.join(',')+')');
    expect(arriveMotion.leave.ms).toBe(row(23).ms.interface);
    expect(arriveMotion.leave.easing).toBe('cubic-bezier('+tokens[row(23).tokens.change].values!.join(',')+')');
    expect(arriveMotion.rowMs).toBe(row(23).ms.interface);
    expect(arriveMotion.reducedMs).toBe(config.motion.reduced.fadeMs);
  });
  it('writes no time of its own: no duration, delay or bezier is a typed number in the file',()=>{
    expect(source).not.toMatch(/duration:\s*\d|delay:\s*\d|cubic-bezier\(\s*[\d.]/);
    expect(source).not.toMatch(/setTimeout|setInterval/);
  });
});

describe('the rows of an arriving panel',()=>{
  const m={...arriveMotion,open:{ms:450,easing:'linear'},rowMs:200,rowStagger:30};
  it('come one after another, the stagger apart',()=>{
    expect(rowDelays(4,m)).toEqual([0,30,60,90]);
    expect(rowDelays(0,m)).toEqual([]);
  });
  it('none is still coming after the panel has settled: the late ones come together',()=>{
    const d=rowDelays(30,m);
    expect(Math.max(...d)+m.rowMs).toBeLessThanOrEqual(m.open.ms);
    expect(d.at(-1)).toBe(d.at(-2));
    for(let i=1;i<d.length;i++)expect(d[i]).toBeGreaterThanOrEqual(d[i-1]);
  });
  it('holds for the times in config',()=>{
    const d=rowDelays(40);
    expect(Math.max(...d)+arriveMotion.rowMs).toBeLessThanOrEqual(arriveMotion.open.ms);
  });
});

describe('the turn a panel arrives by',()=>{
  it('reads a flat panel as no turn',()=>{
    expect(edgeRatio('none',300,500,0,250)).toBe(1);
    expect(edgeRatio('matrix(1, 0, 0, 1, 0, 0)',300,500,0,250)).toBe(1);
  });
  it('looks from the distance that leaves the far edge the asked share of the near one',()=>{
    const width=300,height=500,share=0.78,deg=12,d=lookFrom(0,width,share,deg)!;
    // perspective(d) rotateY(deg) about the left edge, written out as the matrix a browser computes.
    const r=deg*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const matrix='matrix3d('+[c,0,-s,s/d,0,1,0,0,s,0,c,-c/d,0,0,0,1].join(', ')+')';
    expect(edgeRatio(matrix,width,height,0,height/2)).toBeCloseTo(share,6);
    // The same about the right edge, turned the other way.
    const other='matrix3d('+[c,0,s,-s/d,0,1,0,0,-s,0,c,-c/d,0,0,0,1].join(', ')+')';
    expect(edgeRatio(other,width,height,width,height/2)).toBeCloseTo(share,6);
  });
  it('asks for no turn where there is none to make',()=>{
    expect(lookFrom(0,300,1,12)).toBeNull();
    expect(lookFrom(0,300,1.2,12)).toBeNull();
    expect(lookFrom(0,0,0.78,12)).toBeNull();
  });
});

describe('the leaving copy cannot be found as a live element',()=>{
  const marks=new Set(['data-layout-role','data-screen','aria-pressed','aria-label','id','type']);
  it('carries no id, name, role, link, tab stop, label, data mark or aria state under its own name',()=>{
    for(const name of ['id','name','role','for','tabindex','title','alt','placeholder','data-layout-role','data-screen','data-testid','data-highlight','aria-label','aria-pressed','aria-current','aria-labelledby','aria-controls']){
      const to=fate(name,'div',marks);
      expect(to===null||to==='data-l-'+name,name).toBe(true);
    }
    expect(fate('href','a',marks)).toBeNull();
  });
  it('carries what a style rule reads under another name, and drops what no rule reads',()=>{
    expect(fate('data-layout-role','div',marks)).toBe('data-l-data-layout-role');
    expect(fate('aria-pressed','button',marks)).toBe('data-l-aria-pressed');
    expect(fate('id','section',marks)).toBe('data-l-id');
    expect(fate('data-testid','div',marks)).toBeNull();
    expect(fate('role','div',marks)).toBeNull();
  });
  it('keeps what only draws',()=>{
    for(const name of ['class','style','type','d','viewBox','src','width','open'])expect(fate(name,'div',marks)).toBe(name);
    expect(fate('href','use',marks)).toBe('href');
  });
  it('writes each style rule to answer to the other names, bound to the copy at no weight',()=>{
    expect(leavingSelector('.a [data-layout-role]:not([data-layout-role=chrome]) *'))
      .toBe('.a [data-l-data-layout-role]:not([data-l-data-layout-role=chrome]) *:where([data-l])');
    expect(leavingSelector('main[data-screen="IN-2"][data-room] > [id="panel-cases"]'))
      .toBe('div[data-l-data-screen="IN-2"][data-l-data-room] > [data-l-id="panel-cases"]:where([data-l])');
    expect(leavingSelector('.x button[aria-pressed=true] i,.y:is(main,.z)>b'))
      .toBe('.x button[data-l-aria-pressed=true] i:where([data-l]),.y:is(div,.z)>b:where([data-l])');
    expect(leavingSelector('.row::before')).toBe('.row:where([data-l])::before');
    expect(leavingSelector('.row:hover::after')).toBe('.row:hover:where([data-l])::after');
    expect(leavingSelector('.row:after')).toBe('.row:where([data-l]):after');
    expect(leavingSelector('.remain .domain')).toBe('.remain .domain:where([data-l])');
    expect(leavingSelector('[type=button],[class*="a,b"]')).toBe('[type=button]:where([data-l]),[class*="a,b"]:where([data-l])');
  });
  it('no written rule can reach a live element: every selector ends at one bound to the copy',()=>{
    for(const s of ['a','main','.p .q',':root','html','body *','.a:not([data-x])'])expect(leavingSelector(s)).toContain(':where([data-l])');
  });
});

describe('the style rules are read before a press can need them',()=>{
  const ear=()=>{const heard=new Map<string,()=>void>();
    return {heard,addEventListener:(name:string,f:()=>void)=>{heard.set(name,f)},removeEventListener:(name:string,f:()=>void)=>{if(heard.get(name)===f)heard.delete(name)}}};
  it('listens for the first pointer move and the first touch, and for no key',()=>{
    const e=ear();atFirstSign(e,()=>{});
    expect([...e.heard.keys()].sort()).toEqual(['pointermove','touchstart']);
    expect(firstSigns.some(name=>name.startsWith('key'))).toBe(false);
  });
  it('reads once at whichever comes first, and then listens no more',()=>{
    for(const first of firstSigns){
      const e=ear();let read=0;atFirstSign(e,()=>{read++});
      e.heard.get(first)!();
      expect(read).toBe(1);expect(e.heard.size).toBe(0);
    }
  });
  it('is asked for where the page starts to listen',()=>{
    expect(source).toMatch(/function listen\(\)\{[^}]*atFirstSign\(window,\(\)=>\{stylesOf\(\)\}\)/);
  });
});

describe('a new panel takes no press until it shows',()=>{
  const panel=(inert=false)=>{const has=new Set<string>(inert?['inert']:[]);
    return {has,hasAttribute:(n:string)=>has.has(n),setAttribute:(n:string)=>{has.add(n)},removeAttribute:(n:string)=>{has.delete(n)}}};
  it('shuts the panels, and opens the same ones again',()=>{
    const a={...panel(),style:{pointerEvents:''}},b={...panel(),style:{pointerEvents:'auto'}},open=shut([a,b]);
    // To the pointer only: a panel made inert would refuse the focus its heading takes after a change by press.
    expect([a.style.pointerEvents,b.style.pointerEvents,a.has.has('inert'),b.has.has('inert')]).toEqual(['none','none',false,false]);
    open();expect([a.style.pointerEvents,b.style.pointerEvents]).toEqual(['','auto']);
  });
  it('leaves shut a panel that was shut before, and opens nothing twice',()=>{
    const a={...panel(true),style:{pointerEvents:''}},b={...panel(),style:{pointerEvents:''}},open=shut([a,b]);
    expect([a.style.pointerEvents,b.style.pointerEvents]).toEqual(['','none']);
    open();expect([a.has.has('inert'),b.style.pointerEvents]).toEqual([true,'']);
    b.style.pointerEvents='none';open();expect(b.style.pointerEvents).toBe('none');
  });
  it('is given back wherever the copy is dropped, and the press is answered at once: by the config curve no more than half of the old panel is left 40 ms after it, and none at its end',()=>{
    expect(source).toMatch(/const dropCopy=\(\)=>\{[^}]*letIn\?\.\(\);letIn=null\}/);
    const left=leftOf(tokens[row(23).tokens.change].values!,row(23).ms.interface),mine=leftOf(arriveMotion.leave.easing.match(/-?[\d.]+/g)!.map(Number),arriveMotion.leave.ms);
    for(const part of [left,mine]){expect(part(FRAME)).toBeLessThanOrEqual(.5+EPS);expect(part(arriveMotion.leave.ms)).toBe(0);expect(part(0)).toBe(1);}
  });
});

// A closed fold-out inside a panel (the tools at the foot of the right panel). Measured in Chromium at 1920x1080,
// 10:37 AM MT, 6 December 2026: once anything had read the page, the first part inside the closed fold-out said a
// box of nothing where its copy said the box it would have had, the copy was dropped for it, and both old panels
// were gone in one picture instead of leaving.
import {undrawn} from './arrive';
describe('what a closed fold-out holds is not drawn, and cannot drop the leaving copy',()=>{
  type Part={localName:string,parentElement:Part|null,hasAttribute(name:string):boolean,children:Part[]};
  const part=(localName:string,kids:Part[]=[],open=false):Part=>{
    const made:Part={localName,parentElement:null,hasAttribute:name=>name==='open'&&open,children:kids};
    for(const kid of kids)kid.parentElement=made;
    return made;
  };
  it('leaves out of the comparison every part inside it but its summary, and nothing else',()=>{
    const word=part('span'),summary=part('summary',[word]),first=part('p'),button=part('button'),row=part('div',[button]);
    const fold=part('details',[summary,first,row]),foot=part('div',[fold]);part('div',[foot]);
    expect([first,row,button].map(undrawn)).toEqual([true,true,true]);
    expect([foot,fold,summary,word].map(undrawn)).toEqual([false,false,false,false]);
    // Open, all of it is drawn and all of it is compared.
    const shown=part('p'),opened=part('details',[part('summary'),shown],true);part('div',[opened]);
    expect([opened,shown].map(undrawn)).toEqual([false,false]);
    // Only the first summary is the fold-out's own; a second one is part of what it holds.
    const second=part('summary');part('details',[part('summary'),second]);
    expect(undrawn(second)).toBe(true);
    // A fold-out inside a closed one is not drawn, its summary neither, though it be open itself.
    const innerHead=part('summary'),inner=part('details',[innerHead,part('p')],true);part('details',[part('summary'),inner]);
    expect([inner,innerHead].map(undrawn)).toEqual([true,true]);
    // The comparison itself: a part that is not drawn passes, before its box is asked for.
    expect(source).toContain('return parts.every((e,k)=>{if(undrawn(e))return true;const r=e.getBoundingClientRect(),b=was[k].box;');
  });
});

// The old screen's lines, dots and labels (the hairline layer) were taken out of the copy and cut. The new screen's
// layer drops them at the change, so they leave here or nowhere: in the copy, with the panels.
import {linesMark,stands} from './arrive';
describe('the old screen\'s lines leave in the copy, with the panels',()=>{
  it('stays in the copy under a name of the copy\'s own, and is shown as the panels are',()=>{
    expect(source).not.toMatch(/\[data-hairline-layer\]'\)\.forEach\(e=>e\.remove\(\)\)/);
    expect(linesMark.startsWith('data-l-')).toBe(true);
    expect(source).toMatch(/copy\.querySelector<HTMLElement>\('\[data-hairline-layer\]'\)\?\.setAttribute\(linesMark,''\)/);
    expect(source).toMatch(/a\.name==='data-l-panel'\|\|a\.name===linesMark\?a\.name:fate\(/);
    expect(source).toMatch(/if\(lines\)lines\.style\.visibility='visible'/);
  });
  it('keeps the place the layer had: the page\'s rules for a panel reach its copy, which no longer carries the layer\'s name',()=>{
    // Measured (Chromium, 1920x1080, Rhythm: wave, 8:15 PM MT, 6 December 2026): without this the copy of the layer
    // was a panel to the room's rule for every child of the wings but the stage and the layer. It stood in the row,
    // 548.14 px right and 27.05 px up, and every piece with it.
    expect(source).toMatch(/const placed=\['position','zIndex','gridColumnStart','gridColumnEnd','maxHeight','minHeight'\] as const;/);
    expect(source).toMatch(/linePlace=drawnLines\?placed\.map\(k=>getComputedStyle\(drawnLines\)\[k\]\):\[\]/);
    expect(source).toMatch(/if\(lines\)placed\.forEach\(\(k,n\)=>\{lines\.style\[k\]=linePlace\[n\]\}\)/);
  });
  it('fades on the panels\' own time and curve, opacity only: no turn, and no time of its own',()=>{
    const fade=source.match(/lines\.animate\(([^;]*)\);/)?.[1]??'';
    expect(fade).toBe("[{opacity:getComputedStyle(lines).opacity},{opacity:0}],{duration:ms,easing,fill:'forwards'}");
    expect(source.match(/lines\.animate\(/g)).toHaveLength(1);
    // After the panels have been found to stand, and on the same `ms` and `easing` the ghosts are given.
    const ghosts=source.indexOf("last=g.animate([{opacity:getComputedStyle(g).opacity},{opacity:0}],{duration:ms,easing,fill:'forwards'})");
    expect(source.indexOf('if(!same){dropCopy();return 0}')).toBeGreaterThan(-1);
    expect(source.indexOf('lines.animate(')).toBeGreaterThan(source.indexOf('if(!same){dropCopy();return 0}'));
    expect(ghosts).toBeGreaterThan(-1);
  });
  it('is shown only where every piece stands where it stood, to the pixel; where one does not, the lines alone are taken out',()=>{
    expect(stands([10,20,300,1],[10.4,19.2,300.9,0])).toBe(true);
    expect(stands([10,20,300,1],[10,20,300,1])).toBe(true);
    for(const off of [[11.5,20,300,1],[10,18.9,300,1],[10,20,301.2,1],[10,20,300,2.1]])expect(stands(off,[10,20,300,1]),off.join()).toBe(false);
    expect(source).toMatch(/parts\.length===was\.length&&parts\.every\(\(e,k\)=>stands\(boxOf\(e\),was\[k\]\)\)\)lines\.animate\(/);
    expect(source).toMatch(/else lines\.remove\(\)/);
  });
});

// A rule that finds its element by `#name` did not reach the copy, which carries no id. Measured (Chromium,
// 1920x1080, the case home of c-0417, 8:27 PM MT, 6 December 2026): the right panel is written by `#panel-record`
// (no padding above it); its copy took the rule before that one (12 px), stood 12 px high and 24 px tall, and the
// whole copy was dropped: nothing left on the first press most visitors make.
describe('a rule that names an element by its id reaches the copy, at the weight it had',()=>{
  it('answers `#name` by the id the copy carries under another name, with one id\'s weight and no more',()=>{
    expect(leavingSelector('main[data-room] > [data-case-home] > #panel-record[data-panel-place]'))
      .toBe('div[data-l-data-room] > [data-l-data-case-home] > :where([data-l-id="panel-record"]):not(#l)[data-l-data-panel-place]:where([data-l])');
    expect(leavingSelector('#a.b')).toBe(':where([data-l-id="a"]):not(#l).b:where([data-l])');
    expect(leavingSelector('.x:is(#a,#b-2) i')).toBe('.x:is(:where([data-l-id="a"]):not(#l),:where([data-l-id="b-2"]):not(#l)) i:where([data-l])');
    // As many ids in the answer as in the rule: `:where()` weighs nothing, `:not(#l)` weighs one id. No element of
    // the copy carries an id, so `:not(#l)` turns none away.
    for(const s of ['#a','#a #b>.c','main #a:hover::after','.x:not(#a) [id="b"]']){
      const ids=(t:string)=>(t.match(/#[\w-]+/g)??[]).length;
      expect(ids(leavingSelector(s)),s).toBe(ids(s));
    }
  });
  it('leaves a `#` that is no id as written: inside a value, and a name written with an escape',()=>{
    expect(leavingSelector('a[href="#top"] b')).toBe('a[data-l-href="#top"] b:where([data-l])');
    expect(leavingSelector("[class*='#x'] i")).toBe("[class*='#x'] i:where([data-l])");
    expect(leavingSelector('#\\31 0 b')).toBe('#\\31 0 b:where([data-l])');
  });
  it('carries the id under its other name wherever a rule names one so',()=>{
    expect(source).toMatch(/if\(idsAnswered\(s\)!==s\)marks\.add\('id'\)/);
    expect(fate('id','div',new Set(['id']))).toBe('data-l-id');
  });
});


// The leaving copy's panels went flat. Measured (Chromium, 1920x1080, Rhythm: wave to Rhythm: wall, 9:18 PM MT,
// 6 December 2026): the room's lens is a hook called before this file's, so its take-down ran first and took
// `--slab-lens`, `--slab-hinge`, `--slab-high` and `--slab-offset` off the panels. The left panel, drawn 382 px wide
// under its turn at the press (matrix a 0.9613, c -0.2756), was copied with no transform at all, 450.2 px wide, and
// the leaving began from flat panels.
import * as whole from './arrive';
describe('the copy is taken before another hook takes its own writing off the panels',()=>{
  const takeDown=source.slice(source.indexOf('export function useLeave(key:string){'),source.indexOf('export function useArrive(key:string){'));
  const mount=source.slice(source.indexOf('export function useArrive(key:string){'));
  it('has a take-down hook of its own, for the workspace to call before the hooks that write on the panels',()=>{
    expect(typeof (whole as Record<string,unknown>).useLeave).toBe('function');
    expect(source.indexOf('export function useLeave(key:string){')).toBeGreaterThan(-1);
    // The copy is made in its take-down, and nowhere else.
    expect(takeDown).toMatch(/useLayoutEffect\(\(\)=>\{\s*return\(\)=>\{[\s\S]*copyOf\(main\)[\s\S]*\};\s*\},\[key\]\);/);
    expect(source.match(/copyOf\(main\)/g)).toHaveLength(1);
  });
  it('takes one copy for a change, the first asked for: the hook that arrives asks too, last, and is then answered by what was taken',()=>{
    expect(takeDown).toMatch(/return\(\)=>\{\s*if\(left\)return;/);
    expect(mount).toMatch(/^export function useArrive\(key:string\)\{\s*useLeave\(key\);\s*useLayoutEffect\(/);
    expect(mount).not.toContain('copyOf(');
  });
  it('still reads the address before it takes anything, on the one line the pack knows',()=>{
    expect(source.split('\n').filter(line=>line==="      if(resolveRoute(location.pathname,location.hash).kind!=='screen')return;")).toHaveLength(1);
    expect(takeDown).toContain("      if(resolveRoute(location.pathname,location.hash).kind!=='screen')return;");
  });
});

// Old words stood over the new foot bar. Measured (Chromium, 1920x1080, the case home of c-0417 to Rhythm: wave,
// 9:43 PM MT, 6 December 2026): the copy of the entrance band stood at 444.59, 827.94, 887.91 wide and 171.73 high,
// its foot at 999.67; the new screen's foot bar, shown at once, began at 967.9. For the 200 ms of the leaving the
// band's words were read over the bar. The two panels beside the heart ended at 790.69 and 817.33 and crossed nothing.
describe('nothing of the old screen is read over what the new screen already shows',()=>{
  const {crosses,shownAtOnce}=whole as unknown as {crosses(a:number[],b:number[]):boolean,shownAtOnce<T>(main:{children:T[]}):T[]};
  const bar=[73,967.9,1774.1,112.1];
  it('knows a box that stands over another by more than a pixel each way',()=>{
    expect(crosses([444.59,827.94,887.91,171.73],bar)).toBe(true);
    expect(crosses([72.95,317.31,346.69,473.38],bar)).toBe(false);
    expect(crosses([1357.45,290.66,489.59,526.67],bar)).toBe(false);
    // Side by side, one above the other, and a pixel's edge shared: not over it.
    expect(crosses([0,0,100,100],[100,0,100,100])).toBe(false);
    expect(crosses([0,0,100,100],[0,99.5,100,50])).toBe(false);
    expect(crosses([0,0,100,100],[99.5,20,100,50])).toBe(false);
    expect(crosses([0,0,100,100],[0,98,100,50])).toBe(true);
    expect(crosses([0,0,100,100],[40,40,10,10])).toBe(true);
    // A part that is not drawn has no box and nothing stands over it.
    expect(crosses([0,0,100,100],[0,0,0,0])).toBe(false);
  });
  it('takes as shown at once what stands in the new main after its panels: the foot, never the panels or the heart',()=>{
    const kid=(name:string,panels=false)=>({name,matches:()=>panels});
    const names=(kids:{name:string}[])=>shownAtOnce({children:kids}).map(k=>k.name);
    expect(names([kid('wings',true),kid('transport')])).toEqual(['transport']);
    expect(names([kid('wings',true),kid('utilities'),kid('beat')])).toEqual(['utilities','beat']);
    expect(names([kid('heart'),kid('board',true),kid('beat')])).toEqual(['beat']);
    expect(names([kid('wings',true)])).toEqual([]);
    // No panels found: nothing is known to be the foot, and nothing is cut for it.
    expect(names([kid('heart'),kid('beat')])).toEqual([]);
    expect(source).toMatch(/matches\('\.'\+css\.wings\+',\[data-panel-place\]'\)/);
  });
  it('cuts the panel that stands over it at the press, lets the others leave, and drops the copy where none is left',()=>{
    const cut=source.indexOf("const shown=shownAtOnce(main).map(boxOf),leaving=ghosts.filter(g=>{const over=shown.some(b=>crosses(boxOf(g),b));if(over)g.style.opacity='0';return !over});");
    expect(cut).toBeGreaterThan(source.indexOf('if(!same){dropCopy();return 0}'));
    expect(source.indexOf('if(!leaving.length){dropCopy();return 0}')).toBeGreaterThan(cut);
    // Only what is left is given a fade and a turn: the cut panel has no move at all.
    expect(source).toContain('for(const g of leaving){');
    expect(source).not.toContain('for(const g of ghosts){');
  });
});

// Where the browser draws rarely the copy stood for seconds over the new screen. The label holder's readings (case
// home to Rhythm: wave, 1920x1080, software drawing, 6 December 2026): the copy in the page at 115.8 ms, every
// strength still 1 at 1987.4 ms, 0.9 at 2020.8, no callback from then to 7470.6, the copy out at 7480.3. A fade made
// without a start is counted by the browser from the first picture it draws with it; the 200 ms began two seconds
// after the press, and ended at whatever picture came next.
describe('every fade of a change is counted from one clock, read at the change',()=>{
  type Made={startTime:number|null};
  const {fromOne}=whole as unknown as {fromOne(at:number|null,made:Made[]):void};
  it('gives each fade the same start, the one read at the change, and gives none a start where no clock could be read',()=>{
    const fades:Made[]=[{startTime:null},{startTime:null},{startTime:7}],kept=[...fades];
    fromOne(1234.5,kept);
    expect(fades.map(a=>a.startTime)).toEqual([1234.5,1234.5,1234.5]);
    // The list is emptied: a fade is started once, and none is carried to the next change.
    expect(kept).toEqual([]);
    const others:Made[]=[{startTime:null},{startTime:7}],held=[...others];
    fromOne(null,held);
    expect(others.map(a=>a.startTime)).toEqual([null,7]);
    expect(held).toEqual([]);
  });
  it('reads the time once, when the last fade of the change has been made, and starts them all from it',()=>{
    const body=source.slice(source.indexOf('function arrive(from:Left,m=arriveMotion){'),source.indexOf('// The old workspace\'s take-down'));
    const emptied=body.indexOf('moves=[];'),moved=body.indexOf('come(from,main,m);'),started=body.indexOf('fromOne(startOf(document.timeline.currentTime,performance.now()),moves);');
    expect(emptied).toBeGreaterThan(-1);expect(moved).toBeGreaterThan(emptied);expect(started).toBeGreaterThan(moved);
    expect(source.match(/document\.timeline\.currentTime/g)).toHaveLength(1);
    expect(source.match(/performance\.now\(\)/g)).toHaveLength(1);
    // No timer: the standing rule above holds. And the time of day is not read.
    expect(source).not.toMatch(/Date\.now|new Date/);
  });
  it('takes the page\'s running time, not the timeline\'s, which between two pictures still tells the last one\'s',()=>{
    // Measured, Chromium, in a task 7.6 ms after a picture: the timeline told 171.2, the running time 178.8, and the
    // next picture came at 187.8. Started from 178.8 the fade was 9 ms in at that picture; from 171.2, 16.6 ms.
    const {startOf}=whole as unknown as {startOf(told:unknown,now:number):number|null};
    expect(startOf(171.2,178.8)).toBe(178.8);
    // Firefox tells the running time in whole milliseconds: the timeline's is then the later, and is kept.
    expect(startOf(324.06,324)).toBe(324.06);
    // No timeline time, no start: the browser counts as it did.
    expect(startOf(null,178.8)).toBeNull();
    expect(startOf(undefined,178.8)).toBeNull();
  });
  it('leaves out no fade and no turn: every one this file makes is made between the reading and the start, and is kept for it',()=>{
    const leaving=source.indexOf('function leave(from:Left,main:HTMLElement,reduced:boolean,m=arriveMotion):number{'),coming=source.indexOf('function come(from:Left,main:HTMLElement,m=arriveMotion){'),arriving=source.indexOf('function arrive(from:Left,m=arriveMotion){');
    expect(leaving).toBeGreaterThan(-1);expect(coming).toBeGreaterThan(leaving);expect(arriving).toBeGreaterThan(coming);
    // None is made anywhere else, and the leaving and the coming are each run from one place.
    expect(source.slice(0,leaving)+source.slice(arriving)).not.toMatch(/\.animate\(/);
    expect(source.match(/[^\w]leave\(from,main,reduced,m\)/g)).toHaveLength(1);
    expect(source.match(/[^\w]come\(from,main,m\)/g)).toHaveLength(1);
    // The leaving: all that moves in the copy, the lines with the panels, is kept once the last of it is made.
    const leave=source.slice(leaving,coming),kept=leave.indexOf('moves.push(...(copy.getAnimations?.({subtree:true})??[]));');
    expect(kept).toBeGreaterThan(leave.lastIndexOf('.animate('));
    expect(kept).toBeLessThan(leave.indexOf('last.finished.then('));
    // The coming: each fade and turn of a new panel, a row or the sheet is kept as it is made.
    const come=source.slice(coming,arriving),all=come.match(/\.animate\(/g)??[];
    expect(all.length).toBeGreaterThan(0);
    expect(come.match(/move\((?:rows\[i\]|sheet|p)\.animate\(/g)).toHaveLength(all.length);
  });
});

// The workspace takes the copy before any hook of its own that writes on the panels: a workspace's take-downs run in
// the order its hooks are called, and such a hook takes its writing off in its own. Measured (Rhythm: wave to wall,
// 1920x1080): taken after the room's lens, the copy stood flat, 450.2 px wide where the live panel was 382 px under
// its turn. The key room writes each panel's width, height and lens and takes them off the same way.
describe('where the workspace takes the leaving copy',()=>{
  const workspace=readFileSync(new URL('./Workspace.tsx',import.meta.url),'utf8');
  it('calls the take-down hook once, with the key the arriving is called with',()=>{
    expect(workspace).toContain("import {useArrive,useLeave} from './arrive';");
    expect(workspace.match(/[^\w]useLeave\(/g)).toHaveLength(1);
    const key=workspace.match(/[^\w]useArrive\(([^;]+)\);/)?.[1];
    expect(key).toBeTruthy();
    expect(workspace).toContain('  useLeave('+key+');\n');
  });
  it('calls it before the key room, the room\'s lens and the wing fit, which write on the panels and take it off',()=>{
    const at=workspace.indexOf('  useLeave(');
    expect(at).toBeGreaterThan(-1);
    for(const hook of ['useKeyFamilyRoom(','useRoomLens(','useWingFit(']){
      const first=workspace.search(new RegExp('[^\\w{,]'+hook.replace('(','\\(')));
      expect(first,hook).toBeGreaterThan(-1);
      expect(at,hook).toBeLessThan(first);
    }
  });
});
