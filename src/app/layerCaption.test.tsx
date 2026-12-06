import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {LayerMarks,sceneMarks} from './LayerMarks';
import {layerCaption} from './layerCaption';

it('distinguishes an integral surface feature from an absent overlay, without claiming a draw before it is known',()=>{
  expect(layerCaption('Vessels','wave scar channels vessels fat')).toBe('Always shown');
  expect(layerCaption('Fat','vessels fat')).toBe('Always shown');
  expect(layerCaption('Wave','vessels fat')).toBe('Not in this view');
  expect(layerCaption('Scar',null)).toBeNull();
});
it('gives a reference the same title and accessible caption, without a switch or a tab stop',()=>{
  const layers=['Vessels','Channels'].map(name=>({name,icon:<svg/>}));
  const markup=renderToStaticMarkup(<LayerMarks layers={sceneMarks(layers,{available:'',off:'',drawn:'vessels'})}/>);
  for(const words of ['Always shown','Not in this view']){expect(markup).toContain('title="'+words+'"');expect(markup).toContain('>'+words+'</span>')}
  expect(markup).not.toMatch(/<button|aria-pressed|tabindex|Not switchable/);
});
