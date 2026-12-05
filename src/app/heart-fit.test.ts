import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {parse} from 'postcss';
import {canvasFor,heartAimVar,heartFillVar,heartMeasure,heartMiddleVar,slotFor,wholeCanvasFor} from './heartFit';
import {config} from './routes';
import {phoneKeys} from './phoneKeys';

const css=readFileSync(new URL('../ui/phone.module.css',import.meta.url),'utf8');
const product=(name:string)=>readFileSync(new URL(name,import.meta.url),'utf8');

it('puts an outline of the slot\'s height on the slot\'s middle',()=>{
  const m={outlineOverCanvas:0.5,middleBelowCanvasMiddle:0.1},slot={top:100,height:200};
  const canvas=canvasFor(slot,m);
  expect(canvas.height).toBe(400);
  // The outline the scene would draw in that canvas: half its height, a tenth below its middle.
  const middle=canvas.top+canvas.height/2+canvas.height*m.middleBelowCanvasMiddle;
  expect([middle-100,middle+100]).toEqual([slot.top,slot.top+slot.height]);
});
it('keeps the outline at the aim on a phone with a two-row head, and above the least at both sizes',()=>{
  const k=phoneKeys(),{phone,tablet}=config.layout.sizes;
  for(const [name,size] of [['phone',phone],['tablet',tablet]] as const){
    const line=size.height*k.heartTopShare,aim=size.height*k.heartAimShare;
    // The slot is never higher than the aim, whatever the head leaves.
    expect(slotFor(line,size.height,k.heartAimShare,{top:0,bottom:0}).height,name).toBeCloseTo(aim,6);
    // The aim itself fits above the heart's line, and is over the least.
    expect(aim,name).toBeLessThan(line);
    expect(k.heartAimShare,name).toBeGreaterThan(k.heartMinShare[name]);
  }
  expect(slotFor(300,1000,0.416,{top:4,bottom:4})).toEqual({top:4,height:292});
  expect(slotFor(500,1000,0.416,{top:48,bottom:4})).toEqual({top:48+(448-416)/2,height:416});
});
it('holds the two measured figures as shares, with a drift the smoke checks them by',()=>{
  expect(heartMeasure.outlineOverCanvas).toBeGreaterThan(0);expect(heartMeasure.outlineOverCanvas).toBeLessThan(1);
  expect(Math.abs(heartMeasure.middleBelowCanvasMiddle)).toBeLessThan(0.5-heartMeasure.outlineOverCanvas/2);
  expect(heartMeasure.drift).toBe(0.01);
  // The smoke is what measures them: it must compare against these very figures.
  const smoke=product('./verify-phone-sheets.mjs');
  expect(smoke).toContain("ssrLoadModule('/src/app/heartFit.ts')");
  expect(smoke).toMatch(/outlineOverCanvas-measure_\.outlineOverCanvas\)>measure_\.drift/);
  expect(smoke).toMatch(/middleBelowCanvasMiddle-measure_\.middleBelowCanvasMiddle\)>measure_\.drift/);
});
it('sizes the canvas in the style sheet from those figures and the aim, with no size of its own',()=>{
  const decls=new Map<string,Record<string,string>>();
  parse(css).walkRules(r=>{const d=decls.get(r.selector)??{};r.walkDecls(x=>{d[x.prop]=x.value});decls.set(r.selector,d)});
  const stage=decls.get('.stage')!,box=decls.get('.heartBox')!;
  expect(stage['--slot-height']).toContain('var(--room)*var('+heartAimVar+')');
  expect(box.height).toBe('calc(var(--slot-height)/var('+heartFillVar+'))');
  expect(box.translate).toContain('var('+heartMiddleVar+')');
  expect(decls.get('.stage[data-heart-stage=chips]')!['--slot-top']).toContain('var(--touch)');
});
it('never reads the scene\'s readout in product code',()=>{
  for(const file of ['./PhoneRoom.tsx','./PhoneSheet.tsx','./PhoneHead.tsx','./BeatLine.tsx','./LayerMarks.tsx','./beat.ts','./heartFit.ts','./sceneControls.ts','./phoneKeys.ts','./phoneMotion.ts','./sheetPosition.ts'])
    expect(product(file).replace(/\/\/.*$/gm,''),file).not.toContain('priorbeatReadout');
});

// The lead's order, 8:23 PM MT, 4 December 2026: the box the canvas fills on whole
// pixels below the medium breakpoint, nothing more than 1 px from where it stood.
// A browser measures the boxes (src/app/verify-phone-box.mjs); these hold the sum
// and the declarations that produce them.
const phoneSheet=parse(css);
function declared(selector:string,inSupports:boolean){
  const found:Record<string,string[]>={};
  phoneSheet.walkRules(r=>{
    const at=r.parent?.type==='atrule'?r.parent as import('postcss').AtRule:null;
    if(r.selector!==selector||!!at!==inSupports)return;
    if(at)expect(at.name+' '+at.params.replace(/\s+/g,'')).toBe('supports (width:round(1px,1px))');
    r.walkDecls(d=>{(found[d.prop]??=[]).push(d.value)});
  });
  return found;
}
it('puts the canvas box on whole pixels, each edge no more than half a pixel from the unrounded sum',()=>{
  const k=phoneKeys();let most=0,n=0;
  // Every stage height from a short phone's to a tall tablet's, in steps no browser length falls on, with and without a chip.
  for(const screen of [640,667,800,844,896,932,1024,1180,1194])for(let stage=120;stage<screen*k.heartTopShare;stage+=0.37)for(const top of [4,48,3.8,48.29]){
    const slot=slotFor(stage,screen,k.heartAimShare,{top,bottom:4}),plain=canvasFor(slot),whole=wholeCanvasFor(slot);
    expect(Number.isInteger(whole.top)&&Number.isInteger(whole.height)).toBe(true);
    most=Math.max(most,Math.abs(whole.top-plain.top),Math.abs(whole.top+whole.height-plain.top-plain.height));n++;
  }
  expect(n).toBeGreaterThan(30000);expect(most).toBeLessThanOrEqual(0.5);
  // A half goes down the screen at both edges, above the stage's start as below it.
  expect(wholeCanvasFor({top:0,height:1},{outlineOverCanvas:1,middleBelowCanvasMiddle:0.5})).toEqual({top:0,height:1});
  expect(wholeCanvasFor({top:-3,height:1},{outlineOverCanvas:1,middleBelowCanvasMiddle:0.5})).toEqual({top:-3,height:1});
  expect(wholeCanvasFor({top:10.2,height:100.4},{outlineOverCanvas:1,middleBelowCanvasMiddle:0})).toEqual({top:10,height:101});
});
it('leaves the slot where it stood when the head\'s whole line moves the stage\'s start',()=>{
  // The head ended at 102.8 and now ends at 103: the stage starts 0.2 lower and is 0.2 shorter; the inset gives the 0.2 back.
  const k=phoneKeys(),screen=844,line=screen*k.heartTopShare;
  for(const [head,inset] of [[102.8,4],[146.8,48],[107.703,4],[104.609,48]]){
    const moved=Math.round(head)-head,was=slotFor(line-head,screen,k.heartAimShare,{top:inset,bottom:4}),now=slotFor(line-head-moved,screen,k.heartAimShare,{top:inset-moved,bottom:4});
    expect(head+moved+now.top).toBeCloseTo(head+was.top,9);expect(now.height).toBeCloseTo(was.height,9);
  }
});
it('rounds in the style sheet the same way, behind a round() check, after the plain rule',()=>{
  // The plain rule, for a browser that does not know round(), is the one the test above this block reads.
  const plain=declared('.heartBox',false);
  expect(plain.top).toEqual(['var(--slot-middle)']);expect(plain.translate).toEqual(['0 calc(-50% - 100%*var('+heartMiddleVar+'))']);
  // The unrounded sum once more, as lengths from the stage's start.
  const stage=declared('.main>.stage',true);
  expect(stage['--canvas-height']).toEqual(['calc(var(--slot-height)/var('+heartFillVar+'))']);
  expect(stage['--canvas-top']).toEqual(['calc(var(--slot-middle) - var(--canvas-height)*(.5 + var('+heartMiddleVar+')))']);
  // Top edge and bottom edge each to the nearest pixel; the translate is off.
  expect(declared('.stage>.heartBox',true)).toEqual({top:['round(var(--canvas-top),1px)'],
    height:['calc(round(var(--canvas-top) + var(--canvas-height),1px) - round(var(--canvas-top),1px))'],translate:['none']});
  // The stage starts on a whole pixel: the name's line is whole, after its plain value, and is the same line the stage is told of.
  const name=declared('.whoName',false),size=name['font-size'][0];
  expect(name['line-height']).toEqual(['1.2','round(1.2em,1px)']);
  expect(declared('.room',false)['--name-line']).toEqual(['calc(1.2*'+size+')']);
  expect(declared('.room:has(.whoName) .stage',true)).toEqual({'--head-moved':['calc(round(var(--name-line),1px) - var(--name-line))']});
  // The slot's inset takes that move off again, with a chip and without; where there is no name it is nothing.
  expect(declared('.stage',false)['--head-moved']).toEqual(['0px']);
  expect(declared('.stage',false)['--slot-top']).toEqual(['calc(4px - var(--head-moved))']);
  expect(declared('.stage[data-heart-stage=chips]',false)['--slot-top']).toEqual(['calc(var(--touch) + 4px - var(--head-moved))']);
  // Left and width: the stage's own, which is the window's width.
  expect(plain.left).toEqual(['0']);expect(plain.width).toEqual(['100%']);
});
