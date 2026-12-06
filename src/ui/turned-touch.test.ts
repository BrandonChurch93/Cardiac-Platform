import {readFileSync} from 'node:fs';
import {parse,type AtRule,type Rule} from 'postcss';
import {expect,it} from 'vitest';
import config from '../../config/showcase.json';

// Limit "smallerScreens", the touch size, on a turned surface. The lead's order of 9:43 PM MT,
// 4 December 2026: the 44 px rule reads the screen, so a link on the turned rail measures at
// least layout.minTouchPx high as the window shows it, not only as it is laid out. A browser
// measures the screens; this test holds what produces the reading: it works the link's box on
// the screen out of the style sheet's own turn, and fails while the laid height is too small.
const touch=config.layout.minTouchPx,wide=`(min-width:${config.layout.breakpoints.wide}px)and(min-height:${config.layout.breakpoints.wideMinHeight}px)`;
const sheet=parse(readFileSync('src/ui/room.module.css','utf8'));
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
const first=(selector:string,media:string|null,prop:string)=>pick(selector,media).find(d=>prop in d)?.[prop];
// A length in px from "44px", "var(--name)" or "calc(a + b)" of those, with the names it may use.
const px=(value:string,names:Record<string,string>):number=>{
  const v=value.trim(),sum=/^calc\((.+)\+(.+)\)$/.exec(v),name=/^var\((--[\w-]+)\)$/.exec(v),plain=/^(-?\d+(?:\.\d+)?)px$/.exec(v);
  if(sum)return px(sum[1],names)+px(sum[2],names);
  if(name){expect(names,name[1]).toHaveProperty(name[1]);return px(names[name[1]],names);}
  expect(plain,value).not.toBeNull();return Number(plain![1]);
};

it('lays a link on the turned rail high enough to show the touch size on the screen',()=>{
  // The rail's turn at wide, about its left edge, and the row's own depth behind it.
  const turn=/^perspective\((\d+(?:\.\d+)?)px\) rotateY\((\d+(?:\.\d+)?)deg\)$/.exec(first('.leftWing',wide,'transform')??'');
  expect(turn,'the rail turns at wide').not.toBeNull();
  expect(first('.leftWing',wide,'transform-origin')).toBe('left center');
  const depth=Number(turn![1]),sin=Math.sin(Number(turn![2])*Math.PI/180);
  const rowDepth=px(first('.wings',null,'perspective')!,{});
  // A link's near edge stands the rail's border and padding in from the edge it turns about.
  const padding=first('.leftWing',null,'padding')??'',edge=first('.leftWing',null,'border')??'';
  const pad=/^clamp\(\d+px,[\d.]+vw,(\d+)px\)$/.exec(flat(padding)),border=/^(\d+)px solid/.exec(edge);
  expect(pad,padding).not.toBeNull();expect(border,edge).not.toBeNull();
  const near=Number(pad![1])+Number(border![1]);
  // The turn carries that edge back by near*sin, and both depths make it smaller. A link's box on
  // the screen is as high as its near edge at the least (MEASURED in the browser at 1920x1080,
  // 10:22 PM MT: 43.63 px for a link laid 44 px high, which is this sum).
  const shown=(laid:number)=>laid/(1+near*sin/depth)*rowDepth/(rowDepth+near*sin);
  expect(shown(touch)).toBeCloseTo(43.63,2);
  // What the rail's links are laid at where it turns: the rule of that band, or else every link's.
  const names={'--touch':touch+'px'} as Record<string,string>;
  for(const d of pick('.leftWing',wide))for(const [prop,value] of Object.entries(d))if(prop.startsWith('--'))names[prop]=value;
  const laid=px(first('.leftWing .navList a',wide,'min-height')??first('.product a:not(.mark)',null,'min-height')!,names);
  expect(shown(laid),'a link laid '+laid+' px high on the turned rail').toBeGreaterThanOrEqual(touch);
  // No more than the next whole pixel over what the turn takes.
  expect(shown(laid-1)).toBeLessThan(touch);
});

// ADDED on the lead's order of 6 December 2026, 3:40 AM MT ("A window at least 1440 wide and at least 800 high is wide."):
// the smallest wide window, 1440x800, as read from the build (PL-2, one browser, 3:57 AM MT). The rail is turned there;
// its padding is 23.04 px (1.6vw) and its border 1 px; its five links are laid 45 px high and show 45.98, 44.81, 45.19,
// 46.74 and 48.29 px high on the screen.
const laid1440x800=45,shown1440x800=[45.98,44.81,45.19,46.74,48.29];

it('shows the touch size on the turned rail of the smallest wide window, as read from the build',()=>{
  expect([config.layout.breakpoints.wide,config.layout.breakpoints.wideMinHeight]).toEqual([1440,800]);
  const turn=/^perspective\((\d+(?:\.\d+)?)px\) rotateY\((\d+(?:\.\d+)?)deg\)$/.exec(first('.leftWing',wide,'transform')??'');
  expect(turn,'the rail turns at wide').not.toBeNull();
  const depth=Number(turn![1]),sin=Math.sin(Number(turn![2])*Math.PI/180),rowDepth=px(first('.wings',null,'perspective')!,{});
  // The rail's own edge at a window 1440 px wide: the share of the width the sheet gives its padding, and its border.
  const pad=/^clamp\((\d+)px,([\d.]+)vw,(\d+)px\)$/.exec(flat(first('.leftWing',null,'padding')??'')),border=/^(\d+)px solid/.exec(first('.leftWing',null,'border')??'');
  expect(pad).not.toBeNull();expect(border).not.toBeNull();
  const near=Math.min(Number(pad![3]),Math.max(Number(pad![1]),1440*Number(pad![2])/100))+Number(border![1]);
  expect(near).toBeCloseTo(24.04,2);
  // The height the sheet lays a link at there is the height the browser laid.
  const names={'--touch':touch+'px'} as Record<string,string>;
  for(const d of pick('.leftWing',wide))for(const [prop,value] of Object.entries(d))if(prop.startsWith('--'))names[prop]=value;
  expect(px(first('.leftWing .navList a',wide,'min-height')??first('.product a:not(.mark)',null,'min-height')!,names)).toBe(laid1440x800);
  // Every link shows the touch size, and none shows less than its near edge, which is the least the turn leaves.
  const least=laid1440x800/(1+near*sin/depth)*rowDepth/(rowDepth+near*sin);
  expect(least).toBeGreaterThanOrEqual(touch);
  for(const height of shown1440x800){expect(height).toBeGreaterThanOrEqual(touch);expect(height).toBeGreaterThanOrEqual(least-.005);}
});
