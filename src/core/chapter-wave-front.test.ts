import {expect,it} from 'vitest';
import * as T from 'three';
import {tissueLayers} from './tissue-layers';
import {ANCHORS,withTerm} from './tissue-term';
import {WAVE_LOOK} from './wave-look';

it('gives only the fourth chapter a front spanning adjacent pictures; returning to Wave restores all its coefficients',()=>{
  const layer=tissueLayers(T,new T.Group()),levels={scar:0,channels:[0,0,0] as [number,number,number]};
  const field=()=>layer.uniforms.waveEnvelope?.value;
  const regular=[WAVE_LOOK.riseMs,WAVE_LOOK.coreEndMs,WAVE_LOOK.coreLight,WAVE_LOOK.shoulderLight];
  try{
    layer.show(levels,undefined,undefined,'S-4');
    expect(field(),'S-4 envelope').toBeDefined();
    const [rise,end,peak,tail]=field()!;
    expect(rise).toBeGreaterThan(1000/30);expect(end-rise).toBeGreaterThan(1000/30);
    expect(peak).toBeLessThan(regular[2]);expect(tail).toBeLessThan(regular[3]/3);
    for(const [screen,section] of [['FI-4',''],['','S-3'],['','S-5']]){
      layer.show(levels,screen,undefined,section);expect(field()).toEqual(screen==='FI-4'?[rise,end,peak,tail]:regular);
    }
    const shader=withTerm(ANCHORS.vertex,ANCHORS.fragment,{patch:'smoothstep',scar:'smoothstep',channels:'smoothstep'})!.fragmentShader;
    expect(shader).toContain('smoothstep(0.,waveEnvelope.x,age)');
    expect(shader).toContain('smoothstep(waveEnvelope.x,waveEnvelope.y,age)');
    expect(shader).toContain('waveEnvelope.z*core+waveEnvelope.w*(1.-cooling)');
  }finally{layer.dispose();}
});
