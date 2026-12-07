import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import * as T from 'three';
import cfg from '../../../config/showcase.json';
import {readAtlas} from './read-atlas';
import {deformPoint} from './visitor-beat';

const c=cfg.heart.beat;
const smooth=(a:number,b:number,x:number)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);};
// Isolate the squeeze-driven Y displacement by holding atrial load fixed. This is the
// original axial pull and two tissue pads, independent of the distances to either neck.
function originalSqueezeY(p:T.Vector3){
  const {x,y,z}=p,h=Math.min(1,Math.max(0,(y+58)/77)),upper=smooth(6,33,y);
  const ring=c.ringToTipMm.septum+(c.ringToTipMm.sideWall-c.ringToTipMm.septum)*smooth(-15,30,x);
  const pad=2-smooth(9,64,(x+23.02)**2+(y-4.15)**2+(z-36.81)**2)-smooth(9,64,(x-18.2)**2+(y+11.34)**2+(z-45.92)**2);
  return -h*(.42*76*c.longAxisShortening+.58*ring)*.96*(1-.65*upper)+.92*pad;
}
it('retains the original axial squeeze of every vertex of all four chamber meshes',()=>{
  const meshes=readAtlas(T,readFileSync('src/world/heart/cardiac-atlas.glb')),p=new T.Vector3(),v=new T.Vector3();
  for(const name of ['LV','RV','RA','LA']){
    const points=meshes.find(m=>m.name===name)!.g.getAttribute('position');let error=0;
    for(let i=0;i<points.count;i++){
      p.fromBufferAttribute(points,i);const start=deformPoint(p,c,{vent:0,atrial:-.25},v).y,end=deformPoint(p,c,{vent:1,atrial:-.25},v).y;
      error=Math.max(error,Math.abs((end-start)-originalSqueezeY(p)));
    }
    expect(error,name).toBeLessThan(1e-10);
  }
});
it('both covered distal lips still descend but do not inherit the full axial pull',()=>{
  // Four witnesses, in atlas mm, on the registered aortic and pulmonary cut rims.
  for(const xyz of [[-.906,50.936,12.071],[-14.017,45.05,16.678],[16.326,33.148,24.025],[15.161,44.561,5.483]]){
    const p=new T.Vector3(...xyz),ratio=(deformPoint(p,c,{vent:.5,atrial:0}).y-p.y)/(.5*originalSqueezeY(p));
    expect(ratio).toBeGreaterThan(.46);expect(ratio).toBeLessThan(.52);
  }
});
