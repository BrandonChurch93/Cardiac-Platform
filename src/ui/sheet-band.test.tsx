import {readFileSync} from 'node:fs';
import {parse,type AtRule} from 'postcss';
import React from 'react';
import {expect,it,vi} from 'vitest';
import config from '../../config/showcase.json';
import {mountProduct} from '../app/entry';
import {fitMark,heartShareVar,screenVar,sheetFit,stageTopVar} from '../app/useSheetFit';

// Limit "smallerScreens", below the medium breakpoint: panels are flat sheets that
// rise from the bottom while the heart keeps the top layout.phone.heartTopShare of
// the screen. A browser measures the heart's outline and the sheet's box; these
// tests hold what produces them: the share reaches the style sheet from config and
// from nowhere else, the stage ends on that line, and the sheet fills the rest of
// the screen flat, edge to edge, down to the bottom edge.
const share=config.layout.phone.heartTopShare;
const below=`(max-width:${config.layout.breakpoints.medium-1}px)`;
const css=readFileSync('src/ui/room.module.css','utf8'),sheet=parse(css);
const flat=(text:string)=>text.replace(/\s+/g,'');
const row=`.workmain>.wings[${fitMark}]:not(:has([data-wall-workspace="phone"]))`;
function rules(selector:string){
  const found:{media:string,decls:Record<string,string>}[]=[];
  sheet.walkRules(rule=>{
    if(rule.parent?.type!=='atrule'||!flat(rule.selector).split(/,(?![^(]*\))/).includes(flat(selector)))return;
    const decls:Record<string,string>={};rule.walkDecls(d=>{decls[d.prop]=d.value});
    found.push({media:flat((rule.parent as AtRule).params),decls});
  });
  return found;
}
const one=(selector:string,media=below)=>{const hit=rules(selector).filter(r=>r.media===media);expect(hit).toHaveLength(1);return hit[0].decls};
// Work out one of this band's lengths in px for a screen height and what the hook wrote.
function px(value:string,room:string,vars:{height:number,stageTop:number,screen:number|null}):number{
  const text=value.replaceAll('var(--room)','('+room+')')
    .replace(/var\(--screen,([^()]+)\)/g,(_,otherwise)=>vars.screen===null?otherwise:String(vars.screen))
    .replaceAll(`var(${heartShareVar})`,String(share)).replaceAll(`var(${stageTopVar})`,String(vars.stageTop))
    .replace(/([\d.]+)svh/g,(_,n)=>String(vars.height*n/100)).replace(/([\d.]+)px/g,'$1').replace(/\bcalc\(/g,'(').replace(/\bmax\(/g,'Math.max(');
  if(!/^[\d\s.()+\-*/,Mathmx]*$/.test(text))throw Error('cannot work out "'+value+'"');
  return Function('return '+text)() as number;
}
const small=Object.entries(config.layout.sizes).filter(([,s])=>s.width<config.layout.breakpoints.medium);

it('takes the heart share of the screen from config and nowhere else',()=>{
  expect(small.length).toBeGreaterThan(0);
  const room=one(row)['--room'];
  expect(room).toBe(`var(${screenVar},100svh)`);
  const stage=one(row+'>.stage').height,panel=one(row+' [data-layout-role=sheet]').height;
  expect(stage).toContain(`var(${heartShareVar})`);expect(panel).toContain(`var(${heartShareVar})`);
  // No rule in the band writes the share, or what is left of the screen, as a number.
  const percent=(n:number)=>String(Math.round(n*100));
  for(const value of [stage,panel])expect(value).not.toMatch(new RegExp('(^|[^\\d.])0?\\.('+percent(share)+'|'+percent(1-share)+')|\\b('+percent(share)+'|'+percent(1-share)+')(svh|vh|dvh|%)'));
});

it.each(small)('%s: the stage ends on the share line and the sheet fills the screen below it',(_,size)=>{
  const room=one(row)['--room'],stage=one(row+'>.stage').height,panel=one(row+' [data-layout-role=sheet]').height;
  // The page scrolls in the window; then in a box of its own that leaves room for a strip below it.
  for(const box of [null,{top:0,scrolled:0,height:size.height-45}])for(const above of [221,300]){
    const fit=sheetFit(above,box,0),screen=fit.screen??size.height,vars={height:size.height,...fit};
    const stageBottom=fit.stageTop+px(stage,room,vars),sheetBottom=stageBottom+px(panel,room,vars);
    expect(stageBottom).toBeCloseTo(share*screen,6);
    expect(stageBottom).toBeLessThanOrEqual(share*size.height+1e-6);
    expect(sheetBottom).toBeCloseTo(screen,6);
  }
  // Nothing stands between the stage and the sheet.
  expect(one(row).gap).toBe('0');
});

it('measures the stage from the top of the screen at rest, however far the page has scrolled',()=>{
  expect(sheetFit(300,null,0)).toEqual({stageTop:300,screen:null});
  expect(sheetFit(180,null,120)).toEqual({stageTop:300,screen:null});
  expect(sheetFit(196,{top:16,scrolled:120,height:799}).stageTop).toBe(300);
  expect(sheetFit(196,{top:16,scrolled:120,height:799}).screen).toBe(799);
});

it('lays the sheet flat, edge to edge, scrolling inside itself',()=>{
  const panel=one(row+' [data-layout-role=sheet]');
  expect(panel.transform).toBe('none');
  expect(panel['border-radius']).toBe('0');
  expect(panel.overflow).toBe('hidden auto');
  // The sheet's side margins undo the page's side padding, in each band that sets one.
  const phone='(max-width:650px)';
  const padding=(media:string)=>rules('.workmain').filter(r=>r.media===media&&r.decls['padding-inline']).map(r=>r.decls['padding-inline']);
  expect(padding(below)).toEqual(['20px']);expect(padding(phone)).toEqual(['16px']);
  expect(panel.margin).toBe('0 -20px');
  expect(one(row+' [data-layout-role=sheet]',phone)['margin-inline']).toBe('-16px');
});

it('leaves a chart opened as its own phone workspace alone',()=>{
  const fitted:string[]=[];
  sheet.walkRules(rule=>{if(rule.selector.includes('['+fitMark+']'))fitted.push(...flat(rule.selector).split(/,(?![^(]*\))/))});
  expect(fitted.length).toBeGreaterThan(0);
  for(const selector of fitted)expect(selector.startsWith(flat(row))).toBe(true);
});

const capture=vi.hoisted(()=>vi.fn());
vi.mock('react-dom/client',()=>({createRoot:()=>({render:capture,unmount(){}}),hydrateRoot:()=>({render:capture,unmount(){}})}));

it('hands the share to the style sheet on the product root',()=>{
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
    expect(styles.map(s=>s[heartShareVar])).toContain(share);
    vi.unstubAllGlobals();
  });
});
