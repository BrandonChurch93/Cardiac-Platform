import {describe,expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {LAYER_MOTION,LAYER_RULES,SWITCH,makeLevels,shownNames,wanted} from './tissue-levels';

const level=config.look.layers.channels.level,states=config.heart.states as unknown as readonly string[];
const scarStates=config.heart.layers.scar.states,channelStates=config.heart.layers.channels.states;
const ask=(state:string,off:string[]=[],channel='')=>({state,off,channel});

describe('what the tissue is asked to show',()=>{
  it('reads its states, times and levels from config',()=>{
    expect(LAYER_RULES.scarStates).toBe(scarStates);expect(LAYER_RULES.channelStates).toBe(channelStates);expect(LAYER_RULES.level).toBe(level);
    const row=config.motion.interactions.find(r=>r.n===23)!;
    expect(LAYER_MOTION.comeMs).toBe((row.ms as {surface:number}).surface);expect(LAYER_MOTION.chooseMs).toBe(config.motion.layers.ms.choose);
    expect(LAYER_MOTION.reducedMs).toBe(config.motion.reduced.fadeMs);
    // Every state the lists name is one of the heart's states.
    for(const s of [...scarStates,...channelStates])expect(states,s).toContain(s);
  });
  it('shows a layer in the states its list names and in no other, for every state of the heart',()=>{
    for(const s of states){const w=wanted(ask(s));
      expect(w.scar,s).toBe(scarStates.includes(s)?1:0);expect(w.channels,s).toEqual(channelStates.includes(s)?[level.unpicked,level.unpicked,level.unpicked]:[0,0,0]);}
    expect(wanted(ask('a state nobody named'))).toEqual({scar:0,channels:[0,0,0]});
  });
  it('takes any names the lists hold: no state\'s name is in the code',()=>{
    const rules={scarStates:['alpha'],channelStates:['beta'],level};
    expect(wanted(ask('alpha'),rules)).toEqual({scar:1,channels:[0,0,0]});expect(wanted(ask('beta'),rules).scar).toBe(0);
    expect(wanted(ask('beta'),rules).channels).toEqual([level.unpicked,level.unpicked,level.unpicked]);
    for(const s of scarStates)expect(wanted(ask(s),rules)).toEqual({scar:0,channels:[0,0,0]});
  });
  it('a layer switched off does not show; the other does',()=>{
    const both=channelStates.find(s=>scarStates.includes(s))!;
    expect(wanted(ask(both,[SWITCH.scar]))).toEqual({scar:0,channels:[level.unpicked,level.unpicked,level.unpicked]});
    expect(wanted(ask(both,[SWITCH.channels]))).toEqual({scar:1,channels:[0,0,0]});
    expect(wanted(ask(both,[SWITCH.scar,SWITCH.channels,'Wave']))).toEqual({scar:0,channels:[0,0,0]});
    expect(wanted(ask(both,['Wave','Fat','Vessels']))).toEqual(wanted(ask(both)));
  });
  it('the chosen channel is lit and the others dim; with none chosen all three are alike',()=>{
    const s=channelStates[0];
    expect(wanted(ask(s,[],'2')).channels).toEqual([level.others,level.chosen,level.others]);
    expect(wanted(ask(s,[],'1')).channels).toEqual([level.chosen,level.others,level.others]);
    expect(wanted(ask(s,[],'3')).channels).toEqual([level.others,level.others,level.chosen]);
    for(const none of ['','0','4','x','1.5',' 1'])expect(wanted(ask(s,[],none)).channels,JSON.stringify(none)).toEqual([level.unpicked,level.unpicked,level.unpicked]);
    expect(level.chosen).toBeGreaterThan(level.unpicked);expect(level.unpicked).toBeGreaterThan(level.others);expect(level.others).toBeGreaterThan(0);
  });
  it('names the layers that show, lower case, in the kit\'s order',()=>{
    expect(shownNames({scar:0,channels:[0,0,0]})).toBe('');expect(shownNames({scar:.01,channels:[0,0,0]})).toBe('scar');
    expect(shownNames({scar:1,channels:[0,.2,0]})).toBe('scar channels');expect(shownNames({scar:0,channels:[0,0,.2]})).toBe('channels');
  });
});

describe('how the layers come, go and are chosen',()=>{
  const scarOnly=scarStates.find(s=>!channelStates.includes(s))!,both=channelStates.find(s=>scarStates.includes(s))!,plain=states.find(s=>!scarStates.includes(s)&&!channelStates.includes(s))!;
  it('the config has a state for each case the tests below need',()=>{expect(scarOnly).toBeTruthy();expect(both).toBeTruthy();expect(plain).toBeTruthy();});
  it('a layer comes in row 23\'s time, from nothing, never falling on the way, and stays',()=>{
    const l=makeLevels();expect(l.at(0)).toEqual({scar:0,channels:[0,0,0]});expect(l.moving(0)).toBe(false);
    expect(l.ask(ask(scarOnly),1000,'moving')).toBe(true);expect(l.at(1000).scar).toBe(0);expect(l.moving(1000)).toBe(true);
    let last=0;for(let t=1000;t<=1000+LAYER_MOTION.comeMs;t+=10){const s=l.at(t).scar;expect(s).toBeGreaterThanOrEqual(last);expect(s).toBeLessThanOrEqual(1);last=s;}
    expect(l.at(1000+LAYER_MOTION.comeMs).scar).toBe(1);expect(l.moving(1000+LAYER_MOTION.comeMs)).toBe(false);expect(l.at(9e9).scar).toBe(1);
    expect(l.at(1000+LAYER_MOTION.comeMs-1).scar).toBeLessThan(1);
    // The same ask again changes nothing and starts nothing.
    expect(l.ask(ask(scarOnly),5000,'moving')).toBe(false);expect(l.moving(5000)).toBe(false);
  });
  it('a layer goes the same way, by a switch as by a state, and a move cut short goes on from where it was',()=>{
    for(const leave of [ask(scarOnly,[SWITCH.scar]),ask(plain)]){
      const l=makeLevels();l.ask(ask(scarOnly),0,'at once');expect(l.at(0).scar).toBe(1);
      l.ask(leave,100,'moving');const mid=l.at(100+LAYER_MOTION.comeMs/2).scar;expect(mid).toBeGreaterThan(0);expect(mid).toBeLessThan(1);
      // Asked back half way: it starts from exactly what was shown. Nothing jumps.
      l.ask(ask(scarOnly),100+LAYER_MOTION.comeMs/2,'moving');expect(l.at(100+LAYER_MOTION.comeMs/2).scar).toBe(mid);
      expect(l.at(100+LAYER_MOTION.comeMs/2+LAYER_MOTION.comeMs).scar).toBe(1);
    }
  });
  it('choosing a channel takes the choose time: the chosen one brightens while the others dim, and none passes through nothing',()=>{
    const l=makeLevels();l.ask(ask(both),0,'at once');expect(l.at(0).channels).toEqual([level.unpicked,level.unpicked,level.unpicked]);
    expect(l.ask(ask(both,[],'2'),0,'moving')).toBe(true);
    let last=l.at(0).channels;
    for(let t=0;t<=LAYER_MOTION.chooseMs;t+=8){const c=l.at(t).channels;expect(c[1]).toBeGreaterThanOrEqual(last[1]);expect(c[0]).toBeLessThanOrEqual(last[0]);expect(c[2]).toBe(c[0]);
      expect(Math.min(...c)).toBeGreaterThanOrEqual(level.others);last=c;}
    expect(l.at(LAYER_MOTION.chooseMs).channels).toEqual([level.others,level.chosen,level.others]);expect(l.moving(LAYER_MOTION.chooseMs)).toBe(false);
    expect(l.at(LAYER_MOTION.chooseMs-1).channels[1]).toBeLessThan(level.chosen);expect(l.at(0).scar).toBe(1);
  });
  it('with reduced motion every change is one even fade of the reduced time',()=>{
    const l=makeLevels();l.ask(ask(scarOnly),0,'reduced');
    expect(l.at(LAYER_MOTION.reducedMs/2).scar).toBeCloseTo(.5,12);expect(l.at(LAYER_MOTION.reducedMs/4).scar).toBeCloseTo(.25,12);expect(l.at(LAYER_MOTION.reducedMs).scar).toBe(1);
  });
  it('on a held page the ask is what is shown, at once, and nothing is on its way',()=>{
    const l=makeLevels();expect(l.ask(ask(both,[],'3'),0,'at once')).toBe(true);
    expect(l.at(0)).toEqual({scar:1,channels:[level.others,level.others,level.chosen]});expect(l.moving(0)).toBe(false);
    expect(l.ask(ask(both,[],'3'),0,'at once')).toBe(false);
    expect(l.ask(ask(both,[SWITCH.scar],'3'),0,'at once')).toBe(true);expect(l.at(0).scar).toBe(0);expect(l.moving(0)).toBe(false);
    // A move under way is ended where it was going.
    const m=makeLevels();m.ask(ask(scarOnly),0,'moving');expect(m.ask(ask(scarOnly),10,'at once')).toBe(true);expect(m.at(10).scar).toBe(1);expect(m.moving(10)).toBe(false);
  });
});
