import {describe,expect,it} from 'vitest';
import {patients,resolveRoute,screenPath,type Route} from '../routes';
import {matches,screenCommands,shortcut,viewForKey} from './catalog';
const route=(path:string)=>resolveRoute(path) as Extract<Route,{kind:'screen'}>;
const trigger=(key:string,extra={})=>shortcut({key,repeat:false,isComposing:false,shiftKey:false,altKey:false,ctrlKey:false,metaKey:false,defaultPrevented:false,...extra});
describe('commands use existing case routes only',()=>{
  it('resolves each key from the active case, preserving alternate-case addresses',()=>{
    const r=route(screenPath('FI-4',patients[0]));
    expect(['1','2','3'].map(k=>viewForKey(r,k))).toEqual(['FI-4','FI-7','FI-9'].map(c=>screenPath(c,patients[0])));
    const p=patients.find(p=>p.screens.includes('FI-8'))!,q=route(screenPath('FI-8',p));
    expect(viewForKey(q,'2')).toBe(screenPath('FI-7',p));expect(viewForKey(q,'1')).toBeUndefined();expect(viewForKey(q,'3')).toBeUndefined();
  });
  it('never sends a case to a different patient, or a general screen to an arbitrary patient',()=>{
    for(const p of patients)for(const code of p.screens){
      const r=route(screenPath(code,p));
      expect(screenCommands(r).map(x=>x.code)).toEqual(p.screens);
      for(const row of screenCommands(r))expect(route(row.href).patient?.slug).toBe(p.slug);
    }
    const r=route('/app/cases/');expect(viewForKey(r,'1')).toBeUndefined();expect(screenCommands(r).every(s=>!route(s.href).patient)).toBe(true);
  });
  it('filters by all words; reserves unmodified digits and exactly Ctrl/Cmd K',()=>{
    expect(matches('Rhythm: wave FI-4 Screens','fi-4 rhythm')).toBe(true);expect(matches('Flow: map','flow wave')).toBe(false);
    expect(trigger('k',{ctrlKey:true})).toBe('commands');expect(trigger('K',{metaKey:true})).toBe('commands');
    expect(trigger('2')).toBe('2');
    for(const opts of [{isComposing:true},{repeat:true},{shiftKey:true},{altKey:true},{ctrlKey:true},{metaKey:true},{defaultPrevented:true}])expect(trigger('2',opts)).toBeUndefined();
  });
});
it('provides a single key opener and preserves the smaller rhythm case’s own view',()=>{
  expect(trigger('/')).toBe('commands');expect(trigger('/',{ctrlKey:true})).toBeUndefined();
  const p=patients.find(p=>p.screens.includes('FI-11'))!,r=route(screenPath('PL-7',p));
  expect(viewForKey(r,'1')).toBe(screenPath('FI-11',p));expect(viewForKey(r,'2')).toBeUndefined();
});
