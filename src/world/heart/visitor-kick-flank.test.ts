import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import * as T from 'three';
import cfg from '../../../config/showcase.json';
import {readAtlas} from './read-atlas';
import {visitorBeat} from './visitor-profile';

const atlas=readAtlas(T,readFileSync('src/world/heart/cardiac-atlas.glb')),c=cfg.heart.beat;
const shell=atlas.find(x=>x.name==='Fused epicardium and outflow walls')!.g;
function chamberVolume(g:T.BufferGeometry,atrial:number){
  const p=g.getAttribute('position'),index=g.getIndex()!,v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3();
  const xyz=new Float64Array(3*p.count);
  for(let i=0;i<p.count;i++)visitorBeat.deformPoint(v.fromBufferAttribute(p,i),c,{vent:0,atrial},v).toArray(xyz,3*i);
  let sum=0;for(let i=0;i<index.count;i+=3){a.fromArray(xyz,3*index.getX(i));b.fromArray(xyz,3*index.getX(i+1));d.fromArray(xyz,3*index.getX(i+2));sum+=a.dot(b.cross(d));}
  return Math.abs(sum)/6000;
}
describe('kick taper on the outer LV flank',()=>{
  it('does not overlap any baked outflow or lumen vertex',()=>{
    const p=shell.getAttribute('position'),r=shell.getAttribute('tissueRegion');let outflow=0;
    for(let i=0;i<p.count;i++)if(r.getY(i)>0||r.getW(i)>0){
      outflow++;expect(p.getX(i)<=32||p.getY(i)>=15).toBe(true);
    }
    expect(outflow).toBeGreaterThan(1000);
  });
  it('never reverses either ventricular volume during continuous refill, including between frames',()=>{
    // Vent is zero after ejection. On each side of atrial=0 each vertex is then affine in atrial;
    // enclosed volume is a cubic (sum of determinants). Check the minimum of its quadratic derivative.
    for(const name of ['LV','RV'])for(const [a,b] of [[-.65,0],[0,1]]){
      const vol=(s:number)=>chamberVolume(atlas.find(m=>m.name===name)!.g,a+(b-a)*s/3);
      const [v0,v1,v2,v3]=[0,1,2,3].map(vol),d1=v1-v0,d2=v2-2*v1+v0,d3=v3-3*v2+3*v1-v0;
      const B=d1-d2/2+d3/3,C=d2/2-d3/2,D=d3/6;
      const slope=(s:number)=>B+2*C*s+3*D*s*s;
      const middle=D!==0?-C/(3*D):NaN,list=[slope(0),slope(3)];
      if(middle>0&&middle<3)list.push(slope(middle));
      for(const s of [.375,1.5,2.625])expect(Math.abs(vol(s)-(v0+B*s+C*s*s+D*s*s*s))).toBeLessThan(1e-8);
      expect(Math.min(...list),name+' minimum volume derivative').toBeGreaterThan(0);
    }
  });
});
