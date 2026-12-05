import {describe,expect,it} from 'vitest';
import {LAYERS,beatControls} from './beat-controls';

const none={transport:false,layers:false,time:false};
describe('the time controls of the heart\'s clock',()=>{
  it('starts running at full speed unless told otherwise, with every layer on',()=>{
    expect(beatControls(833).state()).toEqual({playing:true,speed:1,layersOff:[]});
    expect(beatControls(833,{playing:false,speed:.25}).state()).toEqual({playing:false,speed:.25,layersOff:[]});
  });
  it('pause stops scene time and play starts it again',()=>{
    const c=beatControls(833);expect(c.advance(.1)).toBeCloseTo(.1,12);
    expect(c.apply({transport:'pause',positionMs:212,speed:1})).toEqual({transport:true,layers:false,time:true,seekSeconds:.212});
    expect(c.playing()).toBe(false);expect(c.advance(.1)).toBe(0);
    expect(c.apply({transport:'pause',positionMs:212,speed:1})).toEqual({transport:false,layers:false,time:true,seekSeconds:.212});
    expect(c.apply({transport:'play',positionMs:212,speed:1})).toEqual({transport:true,layers:false,time:true,seekSeconds:.212});
    expect(c.advance(.1)).toBeCloseTo(.1,12);
  });
  it('speed multiplies scene time: a quarter, a half, one',()=>{
    const c=beatControls(833);
    expect(c.apply({speed:.25})).toEqual({transport:true,layers:false,time:true});expect(c.advance(.2)).toBeCloseTo(.05,12);
    c.apply({speed:.5});expect(c.advance(.2)).toBeCloseTo(.1,12);
    c.apply({speed:1});expect(c.advance(.2)).toBeCloseTo(.2,12);expect(c.apply({speed:1})).toEqual({transport:false,layers:false,time:true});
  });
  it('a scrub sets the time in the beat and neither starts nor stops the clock',()=>{
    const c=beatControls(833);
    expect(c.apply({positionMs:400})).toEqual({transport:false,layers:false,time:true,seekSeconds:.4});expect(c.playing()).toBe(true);
    c.apply({transport:'pause'});expect(c.apply({positionMs:0})).toEqual({transport:false,layers:false,time:true,seekSeconds:0});expect(c.playing()).toBe(false);
  });
  it('holds a scrub inside the beat: under 0 is 0, past the end is the end',()=>{
    const c=beatControls(833);
    expect(c.apply({positionMs:-5}).seekSeconds).toBe(0);expect(c.apply({positionMs:5000}).seekSeconds).toBe(.833);expect(c.apply({positionMs:833}).seekSeconds).toBe(.833);
  });
  it('ignores what is not a control: no detail, wrong types, speeds of 0, below 0, above 1 or not a number',()=>{
    const c=beatControls(833);
    for(const detail of [undefined,null,7,'play',{},{transport:'stop'},{speed:0},{speed:-1},{speed:2},{speed:NaN},{speed:'0.5'},{positionMs:'12'},{positionMs:Infinity},
      {layer:'Fat'},{layer:'Fat',enabled:'no'},{layer:'muscle',enabled:false},{layer:'fat',enabled:false}])
      expect(c.apply(detail),JSON.stringify(detail)).toEqual(none);
    expect(c.state()).toEqual({playing:true,speed:1,layersOff:[]});
  });
  it('keeps which of the five layers are switched off, in the kit\'s order, and nothing else about them',()=>{
    const c=beatControls(833);expect(LAYERS).toEqual(['Wave','Scar','Channels','Vessels','Fat']);
    expect(c.apply({layer:'Fat',enabled:false})).toEqual({transport:false,layers:true,time:false});
    expect(c.apply({layer:'Wave',enabled:false})).toEqual({transport:false,layers:true,time:false});
    expect(c.apply({layer:'Wave',enabled:false})).toEqual(none);
    expect(c.state().layersOff).toEqual(['Wave','Fat']);
    expect(c.apply({layer:'Fat',enabled:true})).toEqual({transport:false,layers:true,time:false});expect(c.apply({layer:'Scar',enabled:true})).toEqual(none);
    expect(c.state()).toEqual({playing:true,speed:1,layersOff:['Wave']});
  });
  it('gives out a copy of its state, not the state',()=>{
    const c=beatControls(833),s=c.state();s.playing=false;s.layersOff.push('Fat');expect(c.state()).toEqual({playing:true,speed:1,layersOff:[]});
  });
});
