import {expect,it} from 'vitest';
import config from '../../config/showcase.json';

// Each layout limit names the config values it is measured against, as key paths.
// The config file states how a path is read: "A path is written with dots, and a
// name in square brackets picks the entry of a list whose id, code or n is that
// name." So "motion.interactions[3]" is the interaction numbered 3, which is not
// the fourth entry of the list. A path that leads to nothing leaves its limit
// without a number, so every one must lead to a value.
function at(path:string):unknown{
  let value:unknown=config;
  for(const [,name,pick] of path.matchAll(/([^.[\]]+)|\[([^\]]+)\]/g)){
    if(value===null||typeof value!=='object')return undefined;
    if(name!==undefined)value=(value as Record<string,unknown>)[name];
    else if(!Array.isArray(value))return undefined;
    else{
      const found=value.filter(entry=>entry!==null&&typeof entry==='object'&&[entry.id,entry.code,entry.n].some(label=>label!==undefined&&String(label)===pick));
      if(found.length!==1)return undefined;
      value=found[0];
    }
  }
  return value;
}
const limits=config.layout.limits;

it('states the rule for reading a path that this test follows',()=>{
  expect(config.about).toContain('a name in square brackets picks the entry of a list whose id, code or n is that name');
});

it('reads key paths by name and by the id, code or n of a list entry',()=>{
  expect(at('layout.breakpoints.wide')).toBe(config.layout.breakpoints.wide);
  expect(at('motion.interactions[22].ms')).toBe(config.motion.interactions.find(row=>row.n===22)!.ms);
  expect(at('keys[K1]')).toBe(config.keys.find(key=>key.id==='K1'));
  expect(at('layout.noSuchKey')).toBeUndefined();
  expect(at('layout.breakpoints.wide.deeper')).toBeUndefined();
  expect(at('motion.interactions[999].values')).toBeUndefined();
  expect(at('layout.breakpoints[wide]')).toBeUndefined();
});

it('finds a value at every key path a layout limit names',()=>{
  expect(limits.length).toBe(11);
  const missing=limits.flatMap(limit=>limit.keys.filter(key=>at(key)===undefined||at(key)===null).map(key=>limit.id+': '+key));
  expect(missing).toEqual([]);
});

it('leads the light limit to the dimming of the other panels',()=>{
  const light=limits.find(limit=>limit.id==='light')!;
  expect(light.keys.length).toBe(1);
  const turn=config.motion.interactions.find(row=>'othersDim' in row.values)!;
  expect(at(light.keys[0])).toBe((turn.values as {othersDim:number}).othersDim);
  expect(typeof at(light.keys[0])).toBe('number');
});
