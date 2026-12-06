import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {outside,readSliceMeshes,section,type Segment} from '../app/sliceMesh';
import {sectionMesh,sectionNormal} from './atlas-section';
import {initial,measuringRim,setting,station} from './structure-measure';

const box=(x:number,y:number,w:number,h:number):Segment[]=>[[x,y,x+w,y],[x+w,y,x+w,y+h],[x+w,y+h,x,y+h],[x,y+h,x,y]];
describe('the atlas caliper',()=>{
  it('uses the dominant open cavity, never the outer boundary or a saved measurement',()=>{
    const [nx,,nz]=sectionNormal,cut={index:1,y:7,rad:80,lines:{[outside]:box(-45,-60,90,120),sliver:box(-50,-18,.4,78),chamber:box(-8,-10,20,30)}};
    const rim=measuringRim(cut)!;
    for(const n of [0,20,50,80,100])for(const end of [false,true]){
      const p=rim(n,end)!;
      expect(nx*p[0]+nz*p[2]).toBeCloseTo(7,7);
      expect(nz*p[0]-nx*p[2]).toBeCloseTo(end?12:-8,7);
      expect(p[1]).toBeCloseTo(-10+30*(.15+.70*n/100),7);
    }
    expect(measuringRim({...cut,lines:{[outside]:cut.lines[outside]}})).toBeNull();
  });
  it('chooses both sides of one span when a horizontal line cuts two separate openings',()=>{
    const r=measuringRim({index:1,y:0,rad:40,lines:{[outside]:[],cavity:[...box(-12,-7,4,14),...box(1,-7,16,14)]}})!;
    const a=r(50,false)!,b=r(50,true)!;expect(Math.hypot(...a.map((v,i)=>v-b[i]))).toBeCloseTo(16,6);
  });
  it('anchors both ends on real triangle intersections across the available peel interval',()=>{
    const parts=readSliceMeshes(readFileSync('src/world/heart/cardiac-atlas.glb')).map(m=>sectionMesh(m.name,{xyz:m.xyz,index:m.idx}));
    const [nx,,nz]=sectionNormal;
    for(const v of [0,25,46,75,100]){
      const s=section(parts,station(v),160),rim=measuringRim(s)!;
      const lines=Object.entries(s.lines).filter(([id])=>id!==outside).flatMap(([,segments])=>segments);
      for(const end of [false,true])for(const v of [0,40,52,100]){
        const [x,y,z]=rim(v,end)!,u=nz*x-nx*z;
        const nearest=Math.min(...lines.map(([a,b,c,d])=>{const t=Math.min(1,Math.max(0,((u-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2||1)));
          return Math.hypot(u-(a+t*(c-a)),y-(b+t*(d-b)));}));
        expect(nearest).toBeLessThan(1e-5);expect(nx*x+nz*z).toBeCloseTo(s.y,5);
      }
    }
  });
  it('bounds user input without changing the saved defaults or accepting an unknown control',()=>{
    expect(setting(initial,'a',120)).toEqual({...initial,a:100});expect(setting(initial,'depth',-2)).toEqual({...initial,depth:0});
    expect(setting(initial,'a',NaN)).toBe(initial);expect(setting(initial,'mm',22)).toBe(initial);expect(initial.depth).toBe(46);
  });
});
