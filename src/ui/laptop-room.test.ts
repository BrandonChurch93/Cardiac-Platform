import {readFileSync} from 'node:fs';
import {parse,type AtRule,type Rule} from 'postcss';
import {expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {wingMost,wingTurnDeg} from '../app/wingFit';
import {waveMinHeight} from '../app/panelLayout';

// The laptop room. Lead, 6 December 2026, 7:43 AM MT: "The number is 840, as you measured it." A window at least 1440 wide and
// at least 840 high is wide. These two tests hold the smallest wide window, 1440x840, to the two limits a turned panel answers to: the slant of its text
// (src/app/wing-fit.test.ts holds the rule at 1440x940 and 1440x1200) and the touch size on the turned rail
// (src/ui/turned-touch.test.ts holds it at 1920x1080). They stand in a file of their own, with the same reading of the
// sheet as those two files, so that neither of those files is written in. The figures were read from the build of the
// step at 7:52 AM MT, 6 December 2026, one browser, a fresh arrival at each screen.
const touch=config.layout.minTouchPx,wide=`(min-width:${config.layout.breakpoints.wide}px)and(min-height:${config.layout.breakpoints.wideMinHeight}px)`;
const sheet=parse(readFileSync('src/ui/room.module.css','utf8'));
const waveRoom=`(min-width:${config.layout.breakpoints.wide}px)and(min-height:${waveMinHeight}px)`;
const flat=(text:string)=>text.replace(/\s+/g,'');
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
const first=(selector:string,media:string|null,prop:string)=>pick(selector,media).find(d=>prop in d)?.[prop];
// A length in px from "44px", "var(--name)" or "calc(a + b)" of those, with the names it may use.
const px=(value:string,names:Record<string,string>):number=>{
  const v=value.trim(),sum=/^calc\((.+)\+(.+)\)$/.exec(v),name=/^var\((--[\w-]+)\)$/.exec(v),plain=/^(-?\d+(?:\.\d+)?)px$/.exec(v);
  if(sum)return px(sum[1],names)+px(sum[2],names);
  if(name){expect(names,name[1]).toHaveProperty(name[1]);return px(names[name[1]],names);}
  expect(plain,value).not.toBeNull();return Number(plain![1]);
};
const rad=Math.PI/180,limit=config.layout.text.maxSlantDeg;
const sheetDepth=()=>{const found=all('.workmain[data-room]:not([data-wave],[data-key-room],[data-screen="HO-2"])>.wings',wide,'--wing-depth');expect(found).toHaveLength(1);return Number(found[0])};
// The slant of a line whose box reaches `fromMiddle` px from the middle of a wing `laid` px wide.
const slantDeg=(fromMiddle:number,laid:number,depth:number)=>Math.atan(fromMiddle*Math.tan(wingTurnDeg*rad)/(depth*laid))/rad;
// A wing's own edge at a window 1440 px wide: the sheet's 1 px of border and clamp(15px,1.6vw,30px) of padding, where no text is.
const edge1440=1+1440*.016;

it('holds both FI-4 slabs at the smallest wide window under the kit limit as the build tells them',async()=>{
  expect([config.layout.breakpoints.wide,config.layout.breakpoints.wideMinHeight]).toEqual([1440,840]);
  const {pose,windows}=await import('../app/roomLens.contract'),w=windows[3];
  // FI-4 built on 6 December 2026: 1:35 PM MT, 1440x840, one Chromium.
  // Read row DOMRect, computed tracks, panel offsetWidth/Height and inline lens;
  // CDP border quads gave outer top/bottom and far/near ratios (1:31 PM MT).
  const fix='[data-slab-room][data-wave]',wing='.workmain'+fix+'>.wings',grid=flat(first(wing,waveRoom,'grid-template-columns')!);
  const clamp=(v:string)=>{const m=/^clamp\(([\d.]+)px,([\d.]+)vw,([\d.]+)px\)$/.exec(flat(v));expect(m,v).not.toBeNull();return Math.max(+m![1],Math.min(+m![3],+m![2]*w.width/100))};
  const svh=(prop:string)=>{const v=first(fix+' [data-slab]',waveRoom,prop)!,m=/^([\d.]+)svh$/.exec(v);expect(m,v).not.toBeNull();return +m![1]*w.height/100};
  const tracks=/^minmax\(0,min\(([\d.]+)vw,([\d.]+)px\)\)minmax\(0,1fr\)minmax\(0,([\d.]+)vw\)$/.exec(grid);
  const end=/^(-[\d.]+)vw$/.exec(first(wing,waveRoom,'margin-inline-end')!);expect(tracks).not.toBeNull();expect(end).not.toBeNull();
  const vw=(value:string)=>w.width*Number(value)/100,left=Math.min(vw(tracks![1]),Number(tracks![2])),right=vw(tracks![3]);
  const middle=w.width-2*clamp(first('.workmain',null,'padding-inline')!)-vw(end![1])-2*clamp(first('.wings',null,'column-gap')!)-left-right;
  expect(Math.abs(middle-575.281)).toBeLessThan(1/16);
  const high=svh('height'),margin=svh('margin-bottom');
  // Independent browser row box. Centre the sheet's slab including its trailing margin.
  const row={top:54,height:668},top=row.top+(row.height-margin-high)/2,bottom=top+high;
  expect([Math.round(left),Math.round(right),Math.round(high)]).toEqual([338,396,512]);
  // Compare within one layout unit, then round the derived edges to its 1/64 px grid.
  for(const [a,b] of [[top,68.796875],[bottom,581.1875]])expect(Math.abs(a-b)).toBeLessThan(1/64);
  for(const side of ['left','right'] as const){
    const laid=side==='left'?left:right,q=pose({...w,laid,top:Math.round(top*64)/64,bottom:Math.round(bottom*64)/64},side);
    expect(q.d).toBeCloseTo(754.808,2);expect(q.ratio).toBeCloseTo(side==='left'?.89023:.87366,4);
    for(const slope of q.slopes)expect(Math.abs(slope)).toBeLessThan(limit);
    expect(high).toBeLessThan(2*q.d*Math.tan(limit*rad)/Math.tan(Math.abs(q.yaw)*rad));
  }
  // Preserve the displaced legacy right-wing fixture and its text check.
  const depth=sheetDepth(),most=wingMost(367,depth,edge1440);
  expect(most).toBe('871px');expect(668).toBeLessThan(Number.parseFloat(most!));
  expect(slantDeg(668/2-edge1440,367,depth)).toBeLessThan(limit);
});

// The rail of PL-2 at 1440x840 is turned; its padding is 23.04 px (1.6vw) and its border 1 px; its five links are laid
// 45 px high and show 45.97, 44.81, 45.20, 46.75 and 48.31 px high on the screen.
const linkLaid=45,linkShown=[45.97,44.81,45.20,46.75,48.31];

it('shows the touch size on the turned rail of the smallest wide window, as read from the build',()=>{
  expect([config.layout.breakpoints.wide,config.layout.breakpoints.wideMinHeight]).toEqual([1440,840]);
  const turn=/^perspective\((\d+(?:\.\d+)?)px\) rotateY\((\d+(?:\.\d+)?)deg\)$/.exec(first('.leftWing:not([data-key-room] *)',wide,'transform')??'');
  expect(turn,'the rail turns at wide').not.toBeNull();
  const depth=Number(turn![1]),sin=Math.sin(Number(turn![2])*Math.PI/180),rowDepth=px(first('.wings',null,'perspective')!,{});
  // The rail's own edge at a window 1440 px wide: the share of the width the sheet gives its padding, and its border.
  const pad=/^clamp\((\d+)px,([\d.]+)vw,(\d+)px\)$/.exec(flat(first('.leftWing',null,'padding')??'')),border=/^(\d+)px solid/.exec(first('.leftWing',null,'border')??'');
  expect(pad).not.toBeNull();expect(border).not.toBeNull();
  const near=Math.min(Number(pad![3]),Math.max(Number(pad![1]),1440*Number(pad![2])/100))+Number(border![1]);
  expect(near).toBeCloseTo(24.04,2);
  // The height the sheet lays a link at there is the height the browser laid.
  const names={'--touch':touch+'px'} as Record<string,string>;
  for(const d of pick('.leftWing:not([data-key-room] *)',wide))for(const [prop,value] of Object.entries(d))if(prop.startsWith('--'))names[prop]=value;
  expect(px(first('.leftWing:not([data-key-room] *) .navList a',wide,'min-height')??first('.product a:not(.mark)',null,'min-height')!,names)).toBe(linkLaid);
  // Every link shows the touch size, and none shows less than its near edge, which is the least the turn leaves.
  const least=linkLaid/(1+near*sin/depth)*rowDepth/(rowDepth+near*sin);
  expect(least).toBeGreaterThanOrEqual(touch);
  for(const height of linkShown){expect(height).toBeGreaterThanOrEqual(touch);expect(height).toBeGreaterThanOrEqual(least-.005);}
});
