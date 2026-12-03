import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {resolveRoute} from './routes';
import {signed} from '../copy/record';
import {Workspace} from './Workspace';

it.each([
  ['/app/cases/find/', 'Demo workspace'],
  ['/app/case/c-0417/handoff/review/', 'Invented case / C-0417'],
  ['/app/case/c-0419/findings/flow/narrowing/', 'Invented case / C-0419'],
  ['/app/case/c-0417/plan/safety/', 'Invented case / C-0417'],
])('identifies the visitor workspace on %s without a build label or borrowed identity',(path,label)=>{
  const route=resolveRoute(path);
  if(route.kind!=='screen')throw Error('Missing visitor route: '+path);
  const html=renderToStaticMarkup(<Workspace screen={route.screen} patient={route.patient} dockedTools={false}
    slot={()=>{}} open={()=>{}} play={()=>{}} previousStage=""/>);
  const foot=html.match(/<footer\b[^>]*>(.*?)<\/footer>/s)?.[1];
  if(!foot)throw Error('Missing visitor footer');
  const cells=Array.from(foot.matchAll(/<span\b[^>]*>(.*?)<\/span>/gs),m=>m[1].replace(/<[^>]+>/g,'').trim());
  expect(cells).toEqual([label,signed.name+' / '+signed.role]);
  expect(foot).not.toMatch(/Screen-flow study|Phase 01/i);
  expect(html).toMatch(/<button[^>]*aria-haspopup="dialog"[^>]*><i[^>]*><\/i>Demo data<\/button>/);
});
