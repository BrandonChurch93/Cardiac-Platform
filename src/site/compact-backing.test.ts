import {readFileSync} from 'node:fs';
import {parse} from 'postcss';
import {expect,it} from 'vitest';

it('gives only the S-1 compact header a fully opaque backing without changing its fade',()=>{
  const sheet=parse(readFileSync(new URL('./story-frame.css',import.meta.url),'utf8'));
  const selector='.pb-story[data-active-section="S-1"][data-compact-nav] > .pb-navbar';
  const matches:string[]=[];
  sheet.walkRules(selector,rule=>{
    rule.walkDecls(d=>{matches.push(d.prop+': '+d.value);});
  });
  expect(matches).toEqual(['background: linear-gradient(115deg, rgb(27 26 23), rgb(24 23 21))']);
});
