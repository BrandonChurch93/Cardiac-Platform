import {readdirSync,readFileSync} from 'node:fs';
import {parse,type Rule} from 'postcss';
import {expect,it} from 'vitest';
import config from '../../config/showcase.json';

// Limit "accentColor": one accent per view, from config look.accents. Warm amber in
// Rhythm and outside the views, pale ice in Flow, bone white in Structure. The style
// sheet states the three colours; this test holds them equal to config.
const sheets=[
  ...readdirSync('src/ui').filter(f=>f.endsWith('.module.css')).map(f=>'src/ui/'+f),
  ...readdirSync('src/app').filter(f=>f.endsWith('.module.css')).map(f=>'src/app/'+f),
];
const declared=sheets.flatMap(file=>{
  const found:{file:string,selector:string,value:string}[]=[];
  parse(readFileSync(file,'utf8')).walkDecls('--accent',d=>{found.push({file,selector:(d.parent as Rule).selector,value:d.value.trim()})});
  return found;
});

it('has a colour in config for each of the three accents',()=>{
  const {rhythm,flow,structure}=config.look.accents;
  for(const accent of [rhythm,flow,structure])expect(accent.color,accent.name).toMatch(/^#[0-9a-f]{6}$/);
  expect(new Set([rhythm.color,flow.color,structure.color]).size).toBe(3);
});

it('states exactly those three accents in the style sheets, each on its own view',()=>{
  const {rhythm,flow,structure}=config.look.accents;
  expect(declared).toEqual([
    {file:'src/ui/room.module.css',selector:'.product',value:rhythm.color},
    {file:'src/ui/room.module.css',selector:'.product[data-view=flow]',value:flow.color},
    {file:'src/ui/room.module.css',selector:'.product[data-view=structure]',value:structure.color},
  ]);
});
