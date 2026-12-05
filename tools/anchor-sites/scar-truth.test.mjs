// The scar's truth instrument, held to account with pictures made here: no browser, no scene.
//
// The instrument (scar-truth.mjs) judges two pictures of the built product. This test proves that its
// judgment can pass and can fail, each way it says it can:
//   - a picture in which nothing changed FAILS ("the scar is not drawn"), never passes;
//   - a change on every cell in sight that is not healthy PASSES;
//   - one changed pixel on healthy muscle, on tissue with no place on the chart, or off the heart FAILS;
//   - a switch the page did not take, or an unsteady picture, FAILS;
// and that its own drawing of the heart is right: the pixel where each label site is drawn carries back to that site's cell.
import {beforeAll,describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import cfg from '../../config/showcase.json';
import {beatSignals,deformPoint} from '../../src/world/heart/beat';
import * as M from './model.mjs';
import {carrier,coverage,differing,judge,lines,outlineOf,rasterFaces,sceneView,screenVertices} from './scar-truth-core.mjs';

// The product's own beat at the resting rate and reference strength, as sites.test.mjs takes it.
const beat=(p,seconds)=>deformPoint(new Vector3(...p),cfg.heart.beat,beatSignals(seconds,cfg.heart.beat)).toArray();
// Half of the key screen's measured canvas (FI-4 at 1920x1080: box [490,-93,940,1058]), to keep the test short.
const W=960,H=540,box=[245,-46.5,470,529],camera={fovDeg:cfg.camera.fovDeg.max,azimuth:0,elevation:0};
const sites=JSON.parse(readFileSync(new URL('./sites.json',import.meta.url),'utf8')).config['cases.wren.sites'].list;

let model,view,S,raster,carry,blank,scar,healthyDeep,noPlace,offHeart,edge;
const picture=pixels=>{const p=new Uint8Array(blank);for(const k of pixels)p[4*k]=255;return p;};
const run=(pixels,{switched=true,again=blank}={})=>{
  const changed=differing(blank,picture(pixels),W,H,box),unsteady=differing(blank,again,W,H,box);
  return judge({changed,unsteady,switched,carry,raster,wall:model.wall});
};
const kind=k=>{const c=carry(k);return c.face<0?'off':!c.ok?'none':c.tissue===1?'healthy':'scar';};
const ring=k=>{const x=k%W,y=(k-x)/W,out=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)out.push((y+dy)*W+x+dx);return out;};
const inBox=k=>{const x=k%W,y=(k-x)/W;return x>=box[0]+2&&x<box[0]+box[2]-2&&y>=2&&y<Math.min(H,box[1]+box[3])-2;};

beforeAll(async()=>{
  model=await M.loadModel();view=sceneView(camera,box);S=screenVertices(model.ext,view,p=>beat(p,0));
  raster=rasterFaces(model.ext,S,W,H);carry=carrier(raster,model.reg,model.wall);blank=new Uint8Array(4*W*H);
  scar=[];
  for(let k=0;k<W*H;k++){
    if(!inBox(k))continue;const mine=kind(k),near=ring(k).map(kind);
    if(mine==='scar')scar.push(k);
    else if(mine==='healthy'&&near.every(n=>n==='healthy'))healthyDeep??=k;
    else if(mine==='healthy'&&near.includes('scar'))edge??=k;
    else if(mine==='none'&&near.every(n=>n==='none'))noPlace??=k;
    else if(mine==='off'&&near.every(n=>n==='off'))offHeart??=k;
  }
},120000);

describe('the scar truth instrument',()=>{
  it('draws the heart where the model puts it: each label site is carried back to its own cell',()=>{
    for(const s of sites){
      const [a,b,c]=[0,1,2].map(i=>{const v=model.ext.indices[3*s.face+i];return beat([0,1,2].map(j=>model.ext.positions[3*v+j]),0);});
      const p=view.toScreen([0,1,2].map(j=>s.bary[0]*a[j]+s.bary[1]*b[j]+s.bary[2]*c[j])),got=carry(Math.floor(p[1])*W+Math.floor(p[0]));
      expect(got.ok,s.id).toBe(true);
      // Half a pixel here is under a tenth of a cell, so the cell is the site's own or, on a cell's border, its neighbour.
      expect(Math.max(Math.abs(got.cell[0]-s.chart[0]),Math.abs(got.cell[1]-s.chart[1])),s.id).toBeLessThanOrEqual(1);
    }
    const o=outlineOf(S);let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
    for(let k=0;k<W*H;k++)if(raster.face[k]>=0){const x=k%W,y=(k-x)/W;l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);}
    for(const [mine,theirs] of [[l,o[0]],[t,o[1]],[r,o[2]],[b,o[3]]])expect(Math.abs(mine-theirs)).toBeLessThanOrEqual(1.5);
  });
  it('has pixels of every kind to judge with',()=>{
    expect(scar.length).toBeGreaterThan(1000);
    for(const k of [healthyDeep,noPlace,offHeart,edge])expect(k).toBeGreaterThanOrEqual(0);
  });
  it('fails when nothing is drawn: no changed pixel is never a pass',()=>{
    const r=run([]);expect(r.pass).toBe(false);expect(r.count.changed).toBe(0);
    expect(lines(r).at(-1)).toBe('FAIL: the scar is not drawn: no pixel changed between Scar on and Scar off');
  });
  it('passes when every changed pixel is on a cell that is not healthy',()=>{
    const r=run(scar);expect(r.fails).toEqual([]);expect(r.pass).toBe(true);
    expect(r.count).toEqual({changed:scar.length,scar:scar.length,byNeighbour:0,healthy:0,noPlace:0,offHeart:0});
    expect(lines(r).at(-1)).toBe('PASS: every changed pixel is on a cell that is not healthy');
    const cover=coverage(raster,carry,differing(blank,picture(scar),W,H,box),model.wall);
    for(const v of Object.values(cover)){expect(v.cellsChanged).toBe(v.cellsInSight);expect(v.pixelsChanged).toBe(v.pixels);}
    // Dead tissue and all three channels are in sight on the key screen.
    for(const t of [0,4,5,6])expect(cover[t].cellsInSight,String(t)).toBeGreaterThan(0);
  });
  it('lets an edge pixel be carried by its neighbour, and says how many',()=>{
    const r=run([...scar,edge]);expect(r.pass).toBe(true);expect(r.count.byNeighbour).toBe(1);expect(r.count.scar).toBe(scar.length+1);
  });
  it('fails on one changed pixel of healthy muscle',()=>{
    const r=run([...scar,healthyDeep]);expect(r.pass).toBe(false);expect(r.count.healthy).toBe(1);
    expect(lines(r).at(-1)).toBe('FAIL: 1 changed pixels are not scar: 1 on healthy cells, 0 on tissue with no place on the chart, 0 off the heart');
  });
  it('fails on one changed pixel of tissue with no place on the chart',()=>{
    const r=run([...scar,noPlace]);expect(r.pass).toBe(false);expect(r.count.noPlace).toBe(1);expect(Object.values(r.reasons)).toEqual([1]);
  });
  it('fails on one changed pixel off the heart',()=>{
    const r=run([...scar,offHeart]);expect(r.pass).toBe(false);expect(r.count.offHeart).toBe(1);
  });
  it('fails when the page did not take the switch, and when the picture is not steady',()=>{
    const a=run(scar,{switched:false});expect(a.pass).toBe(false);expect(a.fails[0]).toMatch(/^the switch was not taken/);
    const b=run(scar,{again:picture([scar[0]])});expect(b.pass).toBe(false);expect(b.fails[0]).toBe('the picture is not steady: 1 pixels differ between two pictures of the same state');
  });
});
