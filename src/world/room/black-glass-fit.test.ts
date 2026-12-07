import {describe,expect,it} from 'vitest';
import {ringInCanvas} from './black-glass-fit';
import {blackGlass} from './black-glass';

describe('the B pool in the stationary floor plane',()=>{
  it('uses the rectangle actually painted at each fit, not a copied breakpoint or ring percentage',()=>{
    for(const [left,top,width,height,cx,cy,rx,ry] of [
      [490,-93,940,1058,960,795.84,291.4,32.1],[386,-74,740,843,756,633,229.4,25.5],
      [367,-78,706,882,720,661.65,218.9,26.7],[416,176,448,448,640,588.18,138.9,17.9]]){
      const r=ringInCanvas({left,top,width,height},cx,cy,rx,ry)!;
      expect(left+(r[0]+1)*width/2).toBeCloseTo(cx,8);expect(top+(r[1]+1)*height/2).toBeCloseTo(cy,8);
      expect(width*r[2]/2).toBeCloseTo(rx,8);expect(height*r[3]/2).toBeCloseTo(ry,8);
    }
    expect(ringInCanvas({left:0,top:0,width:0,height:448},15,180,40,8)).toBeNull();
  });
  it('carries no periodic engraving, and gives empty floor exactly zero contribution',()=>{
    expect(blackGlass).not.toContain('sin(');expect(blackGlass).not.toContain('brushed');
    expect(blackGlass).toContain('if(diffuse<=0.&&reflected<=0.)discard;');
    expect(blackGlass).toContain('poolReference.x-worldP.z');
    expect(blackGlass).toContain('pool=(ref-poolRing.xy)/poolRing.zw;');
  });
});
