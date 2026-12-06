import {expect,it} from 'vitest';
import * as T from 'three';
import {tissueLayers} from './tissue-layers';
import {withTerm,ANCHORS} from './tissue-term';

it('selects the same resting tissue for Wave and chapter four even when the wave is off; resets on leaving either',()=>{
  const layers=tissueLayers(T,new T.Group()),levels={scar:1,channels:[.18,1,.18] as [number,number,number]};
  try{
    for(const [screen,section,expected] of [
      ['FI-4','',1],['FI-2','',0],['','S-4',1],['','S-5',0],['FI-4','S-3',0],['FI-7','',0],
    ] as const){
      layers.show(levels,screen,undefined,section);
      expect(layers.uniforms.restingWeave?.value,screen+'/'+section).toBe(expected);
      expect(layers.uniforms.waveClock.value[1]).toBe(0);
    }
  }finally{layers.dispose();}
});

it('keeps the fixed channels member-gated and shades their stain with the muscle; the wave itself has no weave multiplier',()=>{
  const shader=withTerm(ANCHORS.vertex,ANCHORS.fragment,{patch:'smoothstep',scar:'smoothstep',channels:'smoothstep'})!.fragmentShader;
  expect(shader).toContain('if(restingWeave>0.)');
  expect(shader).toContain('vec3 tLit=tOf.gba*');
  expect(shader).toContain('muscle+=tissueAccent*tFixed');
  expect(shader).toContain('tissueAccent*waveAt(tPlace,tCell)*tPatch*(1.-fat)');
});
