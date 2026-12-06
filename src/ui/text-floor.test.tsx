import {readdirSync,readFileSync} from 'node:fs';
import {parse,type AtRule,type Container,type Document} from 'postcss';
import React from 'react';
import {expect,it,vi} from 'vitest';
import config from '../../config/showcase.json';
import {mountProduct} from '../app/entry';
import {capRatio,textFloor,textFloorPx} from './text-floor';
import {mediaHolds} from './media-condition';

// Limit "text": the painted height of a capital letter is at least
// layout.text.minCapShare of the screen's height at every configured size.
// A browser measures the painted letter; these tests hold the arithmetic that
// produces it: every font size the product declares, worked out at each
// configured size, is at least the floor derived from config.
const share=config.layout.text.minCapShare;
const sizes=Object.entries(config.layout.sizes);
const sheets=[
  ...readdirSync('src/ui').filter(f=>f.endsWith('.module.css')).map(f=>'src/ui/'+f),
  ...readdirSync('src/app').filter(f=>f.endsWith('.module.css')).map(f=>'src/app/'+f),
];

// Work out a CSS length in px for a screen. Lengths relative to the element's own
// parent (em, %) have no fixed value; they count as 0, so they pass only inside a
// max() with the floor.
function px(value:string,width:number,height:number):number{
  const text=value.replace(/!important/g,'').trim();let at=0;
  const fail=():never=>{throw new Error('cannot read font size "'+value+'"');};
  const skip=()=>{while(text[at]===' ')at++;};
  function term():number{
    skip();
    const call=/^(max|min|clamp|calc|var)\(/.exec(text.slice(at));
    if(call){
      at+=call[0].length;
      if(call[1]==='var'){
        const end=text.indexOf(')',at),name=text.slice(at,end).trim();at=end+1;
        return name==='--text-min'?textFloorPx(share,height):fail();
      }
      const args=[sum()];skip();
      while(text[at]===','){at++;args.push(sum());skip();}
      if(text[at++]!==')')fail();
      if(call[1]==='max')return Math.max(...args);
      if(call[1]==='min')return Math.min(...args);
      if(call[1]==='clamp')return args.length===3?Math.max(args[0],Math.min(args[1],args[2])):fail();
      return args.length===1?args[0]:fail();
    }
    const n=/^(\d*\.?\d+)(px|rem|vw|vh|svh|dvh|lvh|em|%)?/.exec(text.slice(at));
    if(!n)return fail();
    at+=n[0].length;const v=Number(n[1]);
    switch(n[2]){
      case 'px':return v;
      case 'rem':return v*16;
      case 'vw':return v*width/100;
      case 'vh':case 'svh':case 'dvh':case 'lvh':return v*height/100;
      case 'em':case '%':return 0;
      default:return fail();
    }
  }
  function sum():number{
    let v=term();skip();
    while(text[at]==='+'||text[at]==='-'){const op=text[at++];const r=term();v=op==='+'?v+r:v-r;skip();}
    return v;
  }
  const v=sum();skip();if(at!==text.length)fail();
  return v;
}
// Every font-size declaration with the @media conditions around it.
function fontSizes(file:string){
  const found:{value:string,media:string[]}[]=[];
  parse(readFileSync(file,'utf8')).walkDecls('font-size',d=>{
    const media:string[]=[];
    for(let p=d.parent as Container|Document|undefined;p;p=p.parent as Container|Document|undefined)
      if(p.type==='atrule'&&(p as AtRule).name==='media')media.push((p as AtRule).params);
    found.push({value:d.value.trim(),media});
  });
  return found;
}
// Whether a declaration can apply on a screen. Only width and height bounds are
// read; any other condition counts as met, so nothing is let off by a condition
// this test does not understand.
function applies(media:string[],width:number,height:number){
  return media.every(query=>mediaHolds(query,width,height));
}

it('reads lengths the way a browser would',()=>{
  expect(px('14px',1920,1080)).toBe(14);
  expect(px('clamp(14px,1.03vw,20px)',1920,1080)).toBeCloseTo(19.776);
  expect(px('max(.875rem,var(--text-min))',390,844)).toBe(14);
  expect(px('max(10px,var(--text-min))',1920,1080)).toBeCloseTo(1080*share/capRatio);
  expect(px('.8333em',1920,1080)).toBe(0);
});

it('derives the floor from the configured share and the screen height, not from a pixel size',()=>{
  expect(textFloor(share)).toBe('calc(100vh*'+share+'/'+capRatio+')');
  for(const [,size] of sizes)expect(textFloorPx(share,size.height)*capRatio).toBeCloseTo(share*size.height,9);
  // Margin for other system faces: the assumed ratio sits below every cap-height
  // ratio listed in text-floor.ts, the lowest of which is 0.693.
  expect(capRatio).toBeLessThan(0.693);
});

it('sets a capital at the floor tall enough to paint the next whole row of ink',()=>{
  // A capital is judged twice: by the face's own capital height and by the whole
  // pixel rows of ink it paints. The limit is a share of height (10.8 px at
  // 1920x1080) and ink comes in whole rows, so the capital must reach the next
  // whole number: 11, 8, 12 and 9 rows at the four configured sizes.
  expect(sizes.map(([name,size])=>[name,Math.ceil(share*size.height-1e-9)])).toEqual([['wide',11],['medium',8],['tablet',12],['phone',9]]);
  // 0.714 is the capital-height ratio read from the font file of the face the
  // build machine paints with (Noto Sans); see text-floor.ts.
  const measuredFace=0.714;
  expect(capRatio).toBeLessThan(measuredFace);
  for(const [name,size] of sizes)
    expect(textFloorPx(share,size.height)*measuredFace,name).toBeGreaterThanOrEqual(Math.ceil(share*size.height-1e-9));
});

it('applies a declaration only on screens its media conditions admit',()=>{
  expect(applies([],390,844)).toBe(true);
  expect(applies(['(min-width:1800px)'],1920,1080)).toBe(true);
  expect(applies(['(min-width:1800px)'],1280,800)).toBe(false);
  expect(applies(['(min-width:1024px) and (max-width:1439px)'],1280,800)).toBe(true);
  expect(applies(['(min-width:1024px) and (max-width:1439px) and (max-height:840px)'],1280,900)).toBe(false);
  // The medium band, written as what the wide band is not.
  const medium='(min-width:1024px) and (not ((min-width:1440px) and (min-height:800px)))';
  expect(applies([medium],1280,800)).toBe(true);
  expect(applies([medium],1920,799)).toBe(true);
  expect(applies([medium],1920,800)).toBe(false);
  expect(applies([medium],1440,799.5)).toBe(true);
  expect(applies([medium],1920,1080)).toBe(false);
  expect(applies([medium],834,1194)).toBe(false);
  expect(applies(['(prefers-reduced-motion:reduce)'],390,844)).toBe(true);
  expect(applies(['(max-width:650px)','(min-width:350px)'],390,844)).toBe(true);
});

it('finds the font sizes the product declares',()=>{
  expect(sheets).toContain('src/ui/room.module.css');
  expect(fontSizes('src/ui/room.module.css').length).toBeGreaterThan(60);
  expect(fontSizes('src/ui/session.module.css').length).toBeGreaterThan(10);
});

it.each(sheets)('%s: every declared font size reaches the floor at every configured size',file=>{
  const under:string[]=[];
  for(const {value,media} of fontSizes(file))for(const [name,size] of sizes){
    if(!applies(media,size.width,size.height))continue;
    const got=px(value,size.width,size.height),need=textFloorPx(share,size.height);
    if(got<need-1e-9)under.push(name+': font-size:'+value+' is '+got.toFixed(2)+' px, needs '+need.toFixed(2));
  }
  expect(under).toEqual([]);
});

it.each(sheets)('%s: no font shorthand sets a size outside the floor',file=>{
  const shorthands=[...readFileSync(file,'utf8').matchAll(/(?:^|[;{\s])font\s*:\s*([^;}]+)/g)].map(m=>m[1].trim());
  for(const value of shorthands)expect(value).toBe('inherit');
});

const capture=vi.hoisted(()=>vi.fn());
vi.mock('react-dom/client',()=>({createRoot:()=>({render:capture,unmount(){}}),hydrateRoot:()=>({render:capture,unmount(){}})}));

it('hands the floor to the style sheet on the product root',()=>{
  vi.stubGlobal('window',{matchMedia:()=>({matches:false}),scrollTo(){}});
  vi.stubGlobal('location',new URL('/app/case/c-0417/findings/','http://localhost'));
  mountProduct({hasAttribute:()=>false,firstElementChild:null} as unknown as HTMLElement);
  const product=capture.mock.lastCall![0] as React.ReactElement<object>;
  const styles:Record<string,unknown>[]=[];
  function Probe(){
    const body=(product.type as (props:object)=>React.ReactNode)(product.props);
    (function walk(node:React.ReactNode){
      for(const n of React.Children.toArray(node))if(React.isValidElement<{style?:Record<string,unknown>,children?:React.ReactNode}>(n)){
        if(n.props.style)styles.push(n.props.style);walk(n.props.children);
      }
    })(body);
    return null;
  }
  return import('react-dom/server').then(({renderToStaticMarkup})=>{
    renderToStaticMarkup(<Probe/>);
    expect(styles.map(s=>s['--text-min'])).toContain(textFloor(share));
    vi.unstubAllGlobals();
  });
});
