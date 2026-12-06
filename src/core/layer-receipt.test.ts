import {expect,it} from 'vitest';
import {layerReceipt} from './layer-receipt';

it('publishes the reason and picture proof only on transitions; an off request is not a draw',()=>{
  const writes:string[]=[],data=new Proxy({} as DOMStringMap,{set(o,k:string,v:string){writes.push(k);o[k]=v;return true}});
  const r=layerReceipt(data);r.begin('case','FI-4','wave');r.reason('loading');
  expect(data.tissueProven).toBeUndefined();r.picture('');expect(data.tissueProven).toBe('');
  r.picture('scar channels');r.picture('wave scar channels');r.reason(null);
  expect(data.tissueProven).toBe('scar channels wave');expect(data.tissueReason).toBeUndefined();
  const n=writes.length;r.picture('wave scar channels');r.reason(null);r.picture('');r.reason('not-asked');r.reason('not-asked');
  expect(writes.slice(n)).toEqual(['tissueReason']);expect(data.tissueProven).toContain('wave');
  r.clear();expect(Object.keys(data)).toEqual([]);
});
it('never lends proof to a different case or view and can restore proven-off controls after revisiting',()=>{
  const data:DOMStringMap={},r=layerReceipt(data);r.begin('a','FI-4','wave');r.picture('wave');
  for(const [id,screen,state] of [['b','FI-4','wave'],['a','FI-1','scar']]){
    r.begin(id,screen,state);expect(data.tissueProven).toBeUndefined();r.picture('');expect(data.tissueProven).toBe('');
  }
  r.begin('a','FI-4','wave');r.picture('');expect(data.tissueProven).toBe('');
  r.begin('b','FI-1','plain');data.layersOff='Wave';r.begin('a','FI-4','wave');r.picture('');expect(data.tissueProven).toBe('wave');
});
