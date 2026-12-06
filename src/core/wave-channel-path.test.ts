import {expect,it} from 'vitest';
import {LAYER_RULES,makeLevels,wanted} from './tissue-levels';

const {chosen,others,unpicked}=LAYER_RULES.level;
const ask=(screen:string,section:string,channel='',off:string[]=[],state='wave')=>({screen,section,channel,off,state});
it('defaults the Wave label to Channel 1 on FI-4 and S-4 only; explicit picks and Channels-off take precedence',()=>{
  for(const [screen,section] of [['FI-4',''],['','S-4']]){
    expect(wanted(ask(screen,section)).channels).toEqual([chosen,others,others]);
    expect(wanted(ask(screen,section,'3')).channels).toEqual([others,others,chosen]);
    expect(wanted(ask(screen,section,'',['Channels'])).channels).toEqual([0,0,0]);
    expect(wanted(ask(screen,section,'',['Wave'])).channels).toEqual([chosen,others,others]);
  }
  for(const a of [ask('FI-3',''),ask('FI-4','S-5'),ask('','S-3'),ask('FI-4','','',[],'channels')])
    expect(wanted(a).channels).toEqual([unpicked,unpicked,unpicked]);
});
it('uses the existing choose transition when the visitor picks a different path',()=>{
  const l=makeLevels();l.ask(ask('FI-4',''),0,'at once');
  l.ask(ask('FI-4','','2'),100,'moving');
  expect(l.at(100).channels).toEqual([chosen,others,others]);
  const v=l.at(130).channels;expect(v[0]).toBeLessThan(chosen);expect(v[0]).toBeGreaterThan(others);
  expect(v[1]).toBeGreaterThan(others);expect(l.at(1000).channels).toEqual([others,chosen,others]);
});
