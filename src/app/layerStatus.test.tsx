import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {expect,it} from 'vitest';
import {layerStatus} from './layerStatus';
import {layerCaption} from './layerCaption';
import {LayerMarks,sceneMarks} from './LayerMarks';
import {LAYERS} from '../core/beat-controls';
const marks=LAYERS.map(name=>({name,icon:<svg/>}));
const base={case:'a',screen:'FI-4',heartState:'wave',tissueScope:'a/FI-4/wave',tissueProven:'',tissueLayers:''};
const look=(d:DOMStringMap)=>layerStatus({...base,...d});
const caption=(s:ReturnType<typeof look>,name:string)=>layerCaption(name,s.drawn,s.loading,s.failed,s.unconfirmed);
it('reads both waiting codes, never a timer or inferred absence from an empty mark',()=>{
  for(const code of ['loading','not-drawn-yet']){
    const s=look({tissueReason:code});expect(s.available).toBe('');expect(s.loading).toBe('Wave Scar Channels');
    expect(caption(s,'Wave')).toBe('Loading');expect(caption(s,'Vessels')).toBe('Always shown');expect(caption(s,'Fat')).toBe('Always shown');
    const phone=render(<LayerMarks layers={sceneMarks(marks,s)}/>);expect(phone.match(/title="Loading"/g)).toHaveLength(3);
    expect(phone.match(/>Loading<\/span>/g)).toHaveLength(3);expect(phone).not.toContain('<button');
  }
  const blank=look({tissueProven:undefined});expect(caption(blank,'Wave')).toBe('Loading');expect(caption(blank,'Vessels')).toBe('Loading');
});
it('promotes only overlays proven by a picture, including partial arrival',()=>{
  const partial=look({tissueReason:'loading',tissueProven:'scar channels',tissueLayers:'scar channels'});
  expect(partial.available).toBe('Scar Channels');expect(partial.loading).toBe('Wave');
  const between=look({tissueProven:'scar channels',tissueLayers:'scar channels'});expect(caption(between,'Wave')).toBe('Loading');
  const done=look({tissueProven:'scar channels wave',tissueLayers:'wave scar channels'});expect(done.available).toBe('Wave Scar Channels');expect(done.loading).toBe('');
});
it('retains the proven button through held redraw and all-off; protects new routes from stale draw records',()=>{
  for(const code of ['not-asked','not-drawn-yet']){
    const s=look({layersOff:'Wave Scar Channels',tissueReason:code,tissueProven:'wave scar channels'});
    expect(s.available).toBe('Wave Scar Channels');expect(s.loading).toBe('');
    expect(render(<LayerMarks layers={sceneMarks(marks,s)}/>).match(/aria-pressed="false"/g)).toHaveLength(3);
  }
  const changed=look({case:'b',tissueLayers:'wave',tissueProven:'wave'});expect(changed.available).toBe('');expect(changed.drawn).toBeNull();
});
it('distinguishes known absence and fault from an overlay genuinely on its way',()=>{
  const absent=look({tissueReason:'no-wall'}),fault=look({tissueReason:'worker-failed'});
  expect(caption(absent,'Wave')).toBe('Not in this view');expect(caption(fault,'Wave')).toBe('Unavailable');
  expect(caption(look({tissueReason:'no-heart'}),'Vessels')).toBe('Unavailable');
  expect(layerStatus({},true).failed).toBe('Wave Scar Channels Vessels Fat');
  expect(caption(look({tissueReason:'not-asked',layersOff:'Wave Scar Channels'}),'Wave')).toBeNull();
  expect(caption(look({tissueReason:'loading',screen:'FI-1',heartState:'plain',tissueScope:'a/FI-1/plain'}),'Wave')).toBe('Not in this view');
});
