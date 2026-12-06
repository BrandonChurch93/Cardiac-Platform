import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {blackGlassRig} from './black-glass';
import {directoryReflectionEnd} from './black-glass-fit';

describe('section and phone limits on the B room',()=>{
  it('only closes the right rake, restores it, and does not change the ordinary environment',()=>{
    const scene=new T.Scene(),prior=new T.Texture();scene.environment=prior;
    const rig=blackGlassRig(scene),left=[...rig.lights].find(l=>l.position.x<0)!,right=[...rig.lights].find(l=>l.position.x>0)!;
    try{
      rig.show(true);const warm=scene.environment;expect(warm).not.toBe(prior);
      const [leftPower,rightPower]=[left.intensity,right.intensity];
      rig.section(true);expect([left.intensity,right.intensity,right.visible,scene.environment]).toEqual([leftPower,0,true,warm]);
      rig.section(false);expect(right.intensity).toBe(rightPower);
      rig.section(true);rig.show(false);expect(scene.environment).toBe(prior);
      rig.show(true);rig.section(false);expect([left.intensity,right.intensity,scene.environment]).toEqual([leftPower,rightPower,warm]);
    }finally{rig.dispose();prior.dispose();}
  });
  it('uses the directory band actually painted, in CSS canvas coordinates',()=>{
    function host(screen:string,top:number|null,bandHeight=44){
      return {dataset:{screen},closest:()=>({querySelector:()=>top===null?null:({getBoundingClientRect:()=>({top,height:bandHeight})})}),
        getBoundingClientRect:()=>({top:42,height:301})} as unknown as HTMLElement;
    }
    expect(directoryReflectionEnd(host('IN-2',310.859375))).toBeCloseTo((310.859375-2-42)/301,9);
    expect(directoryReflectionEnd(host('IN-2',296))).toBeCloseTo(252/301,9);
    expect(directoryReflectionEnd(host('IN-2',null))).toBe(2);
    expect(directoryReflectionEnd(host('IN-2',0,0))).toBe(2);
    expect(directoryReflectionEnd(host('FI-9',296))).toBe(2);
  });
});
