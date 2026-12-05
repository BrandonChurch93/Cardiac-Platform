import {readFileSync} from 'node:fs';
import {parse,type AtRule,type Rule} from 'postcss';
import {expect,it} from 'vitest';
import config from '../../config/showcase.json';

// Limit "stage": the heart stands in the middle of the screen. The lead's rulings of
// 4 December: left and right, the centre of the heart's outline is within 0.05 of
// the screen's width of the middle. Up and down, a wide screen follows the approved
// key screen K1 (kit/02-SUBJECT.md line 61, "Wide screen layout: as `K1`"), whose
// outline centre the lead measured at 0.411 of the height, give or take 0.05; the
// band below wide is held to the middle of the screen. Config holds no keys for
// these numbers yet. The outline itself can only be measured in a browser; what the
// style sheet decides, and what is held here, is where the surface the heart is
// drawn on stands, at the wide breakpoint and wider and in the band below it.
const middle=0.05,keyScreenY=0.411;
const sheet=parse(readFileSync('src/ui/room.module.css','utf8'));
// A wide window is wide only from layout.breakpoints.wideMinHeight up; a shorter one takes the medium band's rules.
const wide=`(min-width:${config.layout.breakpoints.wide}px)and(min-height:${config.layout.breakpoints.wideMinHeight}px)`;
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

it('stands the heart surface of Findings and Plan screens where the key screen has it, on a wide screen',()=>{
  const [inset]=declared(work+' .wings>.stage','inset',wide),[top]=declared(work+' .stageSlot>.heart:has(>canvas)','top',wide);
  const [height]=declared(work+' .stageSlot>.heart:has(>canvas)','height',wide),[width]=declared(work+' .wings>.stage','width',wide);
  // The stage hangs from the top of the page; the surface hangs from the top of the stage.
  const [stageTop,right,bottom]=inset.split(/\s+/);
  const centre=(svh(stageTop)+svh(top)+svh(height)/2)/100;
  expect(Math.abs(centre-keyScreenY)).toBeLessThanOrEqual(middle);
  // The outline's centre stood 0.013 of the height under the surface's on 4 December (smoke); it too must stay in the band.
  expect(centre).toBeLessThan(keyScreenY+middle-.013);
  // Left and right: the stage is centred by equal side insets and automatic margins.
  expect([right,bottom]).toEqual(['0','auto']);
  expect(declared(work+' .wings>.stage','margin',wide)).toEqual(['0 auto']);
  expect(width).toMatch(/^min\(/);
});

it('keeps the stage of the other screens at the top of its row at its own height, whatever stands beside it',()=>{
  const [rowMin]=declared('.wings','min-height');
  expect(rowMin).toBeTruthy();
  expect(declared(rest+' .wings>.stage','align-self',wide)).toEqual(['start']);
  // The row's own length first, as the fallback, then the same length in whole pixels.
  expect(declared(rest+' .wings>.stage','height',wide)).toEqual([rowMin,`round(${rowMin},1px)`]);
});

// Between the medium and wide breakpoints: one panel at a time, the stage a square
// out of the page's flow with its middle on the middle of the screen.
const band=`(min-width:${config.layout.breakpoints.medium}px)and(max-width:${config.layout.breakpoints.wide-1}px),(min-width:${config.layout.breakpoints.wide}px)and(max-height:${config.layout.breakpoints.wideMinHeight-1}px)`;
function length(value:string,screen:{width:number,height:number},vars:Record<string,string>={}):number{
  const text=flat(value).replace(/var\((--[\w-]+)\)/g,(_,name)=>{if(!(name in vars))throw Error('no '+name);return '('+vars[name]+')'});
  const js=text.replace(/calc\(/g,'(').replace(/min\(/g,'Math.min(')
    .replace(/(-?[\d.]+)svh/g,(_,n)=>String(+n*screen.height/100)).replace(/(-?[\d.]+)vw/g,(_,n)=>String(+n*screen.width/100)).replace(/(-?[\d.]+)px/g,'$1');
  if(!/^[\d.+\-*/(),Mathmin ]+$/.test(js))throw Error('cannot read '+value);
  return Function('return '+js)() as number;
}

it('reads the lengths the style sheet writes',()=>{
  const screen={width:1000,height:500};
  expect(length('calc(50svh - var(--s)/2)',screen,{'--s':'min(56svh,44vw)'})).toBe(250-140);
  expect(length('min(56svh, 44vw)',screen)).toBe(280);
  expect(()=>length('var(--missing)',screen)).toThrow();
  expect(()=>length('12em',screen)).toThrow();
});

it('stands the stage in the middle of the screen between the medium and wide breakpoints',()=>{
  const stage='.workmain>.wings>.stage',row='.workmain>.wings';
  const [size]=declared(row,'--stage',band),[inset]=declared(stage,'inset',band);
  expect(declared(stage,'position',band)).toEqual(['absolute']);
  expect(declared(stage,'margin',band)).toEqual(['0 auto']);
  // inset: top, then 0 on both sides and no bottom; the top is itself a calc() with spaces.
  const m=/^(.*)\s0\sauto$/.exec(inset.trim());
  expect(m,inset).not.toBeNull();
  const widths=[config.layout.breakpoints.medium,config.layout.sizes.medium.width,config.layout.breakpoints.wide-1];
  for(const width of widths)for(const height of [600,config.layout.sizes.medium.height,1366]){
    const screen={width,height},vars={'--stage':size};
    const top=length(m![1],screen,vars),high=length(declared(stage,'height',band)[0],screen,vars),across=length(declared(stage,'width',band)[0],screen,vars);
    expect(Math.abs((top+high/2)/height-.5),width+'x'+height).toBeLessThanOrEqual(middle);
    // Centred left and right by equal insets and automatic margins, and it fits the screen.
    expect(across,width+'x'+height).toBeLessThanOrEqual(width);
    expect(top,width+'x'+height).toBeGreaterThanOrEqual(0);
    // The row is tall enough to hold the stage and its caption above whatever follows.
    const rowMin=length(declared(row,'min-height',band)[0],screen,vars);
    expect(220+rowMin,width+'x'+height).toBeGreaterThanOrEqual(top+high+44);
  }
});

it('stands the one open panel beside the stage, above it in the stack',()=>{
  const panel='.workmain>.wings>:not(.stage,[data-hairline-layer])';
  expect(declared(panel,'grid-column',band)).toEqual(['2']);
  expect(declared(panel,'z-index',band)).toEqual(['1']);
});
