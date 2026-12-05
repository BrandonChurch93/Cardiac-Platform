import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {parse} from 'postcss';
import {canvasFor,heartAimVar,heartFillVar,heartMeasure,heartMiddleVar,slotFor} from './heartFit';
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
