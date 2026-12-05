import {readdirSync,readFileSync} from 'node:fs';
import {parse} from 'postcss';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach,expect,it} from 'vitest';
import {config,patients} from './routes';
import {Findings} from './Wave';
import {arrange,hairlineSource,marker,panelClasses} from './panelLayout';

// Two promises this branch makes to the layers built beside it.
const sheets=[
  ...readdirSync('src/ui').filter(f=>f.endsWith('.module.css')).map(f=>'src/ui/'+f),
  ...readdirSync('src/app').filter(f=>f.endsWith('.module.css')).map(f=>'src/app/'+f),
];
const channel=config.cases.wren.channels[0] as {name:string,anchor?:string};
const named=channel.anchor;
afterEach(()=>{if(named===undefined)delete channel.anchor;else channel.anchor=named});
const findings=()=>renderToStaticMarkup(<Findings patient={patients[0]} layout={marker(arrange([{id:'findings',kind:'main'}],'wide',config.layout.panels,0).panels[0])}/>);

// 1. The scene paints the edge light and the dim veil on ::after of a main or
// supporting panel, so no product rule may give that pseudo-element a use.
// (The reset `.product *:after{box-sizing}` names no panel and sets no content.)
it.each(sheets)('%s: leaves ::after free on main and supporting panels',file=>{
  const taken:string[]=[];
  parse(readFileSync(file,'utf8')).walkRules(rule=>{
    for(const selector of rule.selectors){
      const at=selector.search(/::?after\b/);
      if(at<0)continue;
      // The compound selector the pseudo-element hangs on: everything after the last combinator.
      const subject=selector.slice(0,at).split(/[\s>+~]+/).pop()!;
      if(panelClasses.some(c=>new RegExp('\\.'+c+'(?![\\w-])').test(subject))||subject.includes('data-layout-role'))taken.push(selector);
    }
  });
  expect(taken).toEqual([]);
});

it('draws main and supporting panels only with the classes that promise covers',()=>{
  // Every element that prints a state-made marker carries one of panelClasses.
  for(const file of ['src/app/Workspace.tsx','src/app/Wave.tsx','src/app/SessionPanels.tsx']){
    const source=readFileSync(file,'utf8');
    // A panel spreads the marker it was handed (`layout`, or `leftShown` for the views wing).
    const spreads=source.match(/\{\.\.\.(?:layout|leftShown)\}/g)??[];
    const marked=[...source.matchAll(/className=\{([^}]*)\}[^>]*\{\.\.\.(?:layout|leftShown)\}/g)].map(m=>m[1]);
    expect(spreads.length,file).toBeGreaterThan(0);
    expect(marked.length,file).toBe(spreads.length);
    for(const classes of marked)expect(panelClasses.some(c=>new RegExp('\\.'+c+'(?![\\w-])').test(classes)),file+': '+classes).toBe(true);
  }
});

// 2. A row that owns a line to the heart names its anchor; the id is config's.
it('prints no hairline source for a row that names no anchor',()=>{
  delete channel.anchor;
  expect(hairlineSource(channel)).toBeUndefined();
  expect(findings()).not.toContain('data-hairline-source');
});

it('config names the entrance site for the first channel, and its row prints it once',()=>{
  expect(named).toBe('speed-channel-entrance');
  expect(config.cases.wren.sites.list.map(site=>site.id)).toContain(named);
  expect(hairlineSource(channel)).toBe(named);
  expect(findings().match(/data-hairline-source="speed-channel-entrance"/g)).toHaveLength(1);
});

it('prints the anchor id from config on the channel row and nowhere else',()=>{
  channel.anchor='anchor-under-test';
  expect(hairlineSource(channel)).toBe('anchor-under-test');
  const html=findings();
  expect(html.match(/data-hairline-source=/g)).toHaveLength(1);
  expect(html).toMatch(new RegExp('<div data-highlight="true" data-hairline-source="anchor-under-test"><dt>'+channel.name+'</dt>'));
});
