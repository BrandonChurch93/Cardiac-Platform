import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {expect,it} from 'vitest';
import {LAYERS} from '../core/beat-controls';
import {sceneMarks,LayerMarks} from './LayerMarks';
import {layerStatus} from './layerStatus';
const bare={case:'a',screen:'FI-4',heartState:'wave',tissueScope:'a/FI-4/wave',tissueProven:'',tissueLayers:''};
const read=(extra:DOMStringMap)=>layerStatus({...bare,...extra});
it('offers only explicitly off wanted overlays before proof, even when all were suppressed',()=>{
  const single=read({layersOff:'Wave Vessels Fat',tissueReason:'loading'});expect(single.available).toBe('Wave');expect(single.loading).toBe('Scar Channels');
  const all=read({layersOff:'Wave Scar Channels',tissueReason:'not-asked'});expect(all.available).toBe('Wave Scar Channels');
  const h=render(<LayerMarks layers={sceneMarks(LAYERS.map(name=>({name,icon:<svg/>})),all)}/>);
  expect(h.match(/aria-pressed="false"/g)).toHaveLength(3);expect(h).not.toContain('aria-pressed="true"');expect(h).not.toContain('title="Not in this view"');
  for(const tissueReason of ['no-wall','worker-failed'])expect(read({layersOff:'Wave Scar Channels',tissueReason}).available).toBe('');
  expect(read({screen:'FI-1',heartState:'rest',tissueScope:'a/FI-1/rest',layersOff:'Wave',tissueReason:'not-asked'}).available).toBe('');
});
it('an early-off recovery press owes its first picture, not an already checked control',()=>{
  expect(read({layersOff:'Wave',tissueReason:'not-drawn-yet'}).available).toBe('Wave');
  const asked=read({layersOff:'',tissueReason:'not-drawn-yet'});expect(asked.available).toBe('');expect(asked.loading).toContain('Wave');
  expect(read({layersOff:'',tissueProven:'wave',tissueLayers:'wave'}).available).toBe('Wave');
});
