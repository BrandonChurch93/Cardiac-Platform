import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {expect,it} from 'vitest';
import {LayerMarks,sceneMarks} from './LayerMarks';

const names=['Wave','Scar','Channels','Vessels','Fat'];
const marks=names.map(name=>({name,icon:<svg aria-hidden="true"/>}));
it.each([
  ['', '', [], []],
  ['Scar Channels', 'Channels', ['Scar'], ['Channels']],
  ['Wave Scar Channels', 'Wave', ['Scar','Channels'], ['Wave']],
] as const)('uses the supplied availability %s and accepted off list %s', (available,off,onNames,offNames)=>{
  const h=render(<LayerMarks layers={sceneMarks(marks,{available,off})}/>);
  const actual=(pressed:boolean)=>[...h.matchAll(new RegExp('<button type="button" aria-pressed="'+pressed+'">.*?<i aria-hidden="true"></i>(\\w+)</span></button>','g'))].map(m=>m[1]);
  expect(actual(true)).toEqual(onNames);expect(actual(false)).toEqual(offNames);
  expect(h.match(/title="Not switchable"/g)?.length??0).toBe(5-onNames.length-offNames.length);
  expect(h).not.toContain('tabindex');
});
