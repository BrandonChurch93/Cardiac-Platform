import {readFileSync} from 'node:fs';
import {parse,type AtRule,type Rule} from 'postcss';
import {expect,it} from 'vitest';
import config from '../../config/showcase.json';

// Limit "stage": the heart stands in the middle of the screen. The lead's ruling of
// 4 December puts the centre of the heart's outline within 0.05 of the screen's
// width and height of the screen's centre, at wide and medium. Config holds no key
// for that number yet. The outline itself can only be measured in a browser; what
// the style sheet decides, and what is held here, is where the surface the heart is
// drawn on stands at the wide breakpoint and wider.
const middle=0.05;
const sheet=parse(readFileSync('src/ui/room.module.css','utf8'));
const wide=`(min-width:${config.layout.breakpoints.wide}px)`;
const flat=(text:string)=>text.replace(/\s+/g,'');
function declared(selector:string,prop:string,media?:string):string[]{
  const values:string[]=[];
  sheet.walkRules(rule=>{
    const at=rule.parent?.type==='atrule'?flat((rule.parent as AtRule).params):undefined;
    if(at!==media||!flat(rule.selector).split(/,(?![^(]*\))/).includes(flat(selector)))return;
    rule.walkDecls(prop,d=>{values.push(d.value)});
  });
  return values;
}
const svh=(value:string)=>{const m=/^(-?[\d.]+)svh$/.exec(value);if(!m)throw Error('not in svh: '+value);return +m[1]};
const work='.workmain:is([data-screen^="FI-"],[data-screen^="PL-"])',rest='.workmain:not([data-screen^="FI-"],[data-screen^="PL-"])';

it('stands the heart surface of Findings and Plan screens in the middle of a wide screen',()=>{
  const [inset]=declared(work+' .wings>.stage','inset',wide),[top]=declared(work+' .stageSlot>.heart:has(>canvas)','top',wide);
  const [height]=declared(work+' .stageSlot>.heart:has(>canvas)','height',wide),[width]=declared(work+' .wings>.stage','width',wide);
  // The stage hangs from the top of the page; the surface hangs from the top of the stage.
  const [stageTop,right,bottom]=inset.split(/\s+/);
  const centre=(svh(stageTop)+svh(top)+svh(height)/2)/100;
  expect(Math.abs(centre-.5)).toBeLessThanOrEqual(middle);
  // Left and right: the stage is centred by equal side insets and automatic margins.
  expect([right,bottom]).toEqual(['0','auto']);
  expect(declared(work+' .wings>.stage','margin',wide)).toEqual(['0 auto']);
  expect(width).toMatch(/^min\(/);
});

it('keeps the stage of the other screens at the top of its row at its own height, whatever stands beside it',()=>{
  const [rowMin]=declared('.wings','min-height');
  expect(rowMin).toBeTruthy();
  expect(declared(rest+' .wings>.stage','align-self',wide)).toEqual(['start']);
  expect(declared(rest+' .wings>.stage','height',wide)).toEqual([rowMin]);
});
