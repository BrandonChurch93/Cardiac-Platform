// The tissue layers' truth instrument, held to account with pictures made here: no browser, no scene.
//
// The instrument (scar-truth.mjs) judges two pictures of the built product. This test proves that its
// judgment can pass and can fail, each way it says it can:
//   - a picture in which nothing changed FAILS ("the scar is not drawn"), never passes;
//   - a change on every scar cell in sight (dead, with a place, over the main chamber) PASSES;
//   - one changed pixel on any placed cell that is not a scar cell FAILS and is named: healthy, a channel,
//     an entrance, weak, a dead cell over the right chamber; so does one on tissue with no place or off the heart;
//   - the Channels layer is judged the same way against the channels' own cells, and a scar cell fails it;
//   - a change that does not rise inward from the scar's own edge FAILS; the strength is worked out here;
//   - a switch the page did not take, or an unsteady picture, FAILS;
//   - a changed pixel in the heart's mirror on the floor is counted apart and does not fail, with a floor; with no floor it FAILS;
//   - a change in the mirror alone is not a scar on the heart, and FAILS;
//   - a page that never marks the scar as drawn (data-tissue-layers) FAILS as "the scar is not drawn";
//   - a changed pixel under a box of the page (a label, a line, a panel over the canvas) is counted apart and does
//     not fail, whatever lies under it; a change under boxes alone FAILS; the rise and the cells in sight leave
//     such pixels out; and how much of the layer lies under boxes is counted: the limit of what was judged;
// and that its own drawing of the heart is right: the pixel where each label site is drawn carries back to that site's cell.
import {beforeAll,describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import cfg from '../../config/showcase.json';
import {beatSignals,deformPoint} from '../../src/world/heart/beat';
import * as M from './model.mjs';
import {coverOf} from './page-boxes.mjs';
import {FLOOR,STATED,boxLimit,carrier,coverage,differing,floorDepthThrough,floorHeight,floorMirror,judge,layerCells,lines,outlineOf,rasterFaces,riseOf,sceneView,screenVertices,stepOf,strengthField,waitForMark} from './scar-truth-core.mjs';

// The product's own beat at the resting rate and reference strength, as sites.test.mjs takes it.
const beat=(p,seconds)=>deformPoint(new Vector3(...p),cfg.heart.beat,beatSignals(seconds,cfg.heart.beat)).toArray();
// Half of the key screen's measured canvas (FI-4 at 1920x1080: box [490,-93,940,1058]), to keep the test short.
const W=960,H=540,box=[245,-46.5,470,529],camera={fovDeg:cfg.camera.fovDeg.max,azimuth:0,elevation:0};
const sites=JSON.parse(readFileSync(new URL('./sites.json',import.meta.url),'utf8')).config['cases.wren.sites'].list;

const placed=JSON.parse(readFileSync(new URL('../../src/core/placed-cells.json',import.meta.url),'utf8'));

let model,view,S,raster,carry,blank,scar,healthyDeep,noPlace,offHeart,edge,mirror,planeY,mirrorOwn,mirrorBlur,cells,channelCells,channels;
// The first pixel, well inside its own kind, of each kind of placed cell that is not a scar cell.
const deep={};
// The floor's target on the key screen, MEASURED on the built product (floor.targetSize of the readout at 1920x1080).
const target=[341,384];
const picture=pixels=>{const p=new Uint8Array(blank);for(const k of pixels)p[4*k]=255;return p;};
const run=(pixels,{switched=true,again=blank,floor=true,...more}={})=>{
  const changed=differing(blank,picture(pixels),W,H,box),unsteady=differing(blank,again,W,H,box);
  return judge({changed,unsteady,switched,carry,raster,cells,mirror:floor?mirror:null,...more});
};
const kind=k=>{const c=carry(k);return c.face<0?'off':!c.ok||!cells.placedAt(...c.cell)?'none':cells.isOwn(...c.cell)?'scar':cells.nameOf(...c.cell);};
const ring=k=>{const x=k%W,y=(k-x)/W,out=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)out.push((y+dy)*W+x+dx);return out;};
const inBox=k=>{const x=k%W,y=(k-x)/W;return x>=box[0]+2&&x<box[0]+box[2]-2&&y>=2&&y<Math.min(H,box[1]+box[3])-2;};

beforeAll(async()=>{
  model=await M.loadModel();view=sceneView(camera,box);S=screenVertices(model.ext,view,p=>beat(p,0));
  raster=rasterFaces(model.ext,S,W,H);carry=carrier(raster,model.reg,model.wall);blank=new Uint8Array(4*W*H);
  cells=layerCells(model.wall,placed,'Scar');channelCells=layerCells(model.wall,placed,'Channels');
  scar=[];channels=[];
  for(let k=0;k<W*H;k++){
    if(!inBox(k))continue;const mine=kind(k),near=ring(k).map(kind);
    if(mine==='scar')scar.push(k);
    else if(mine==='healthy'&&near.every(n=>n==='healthy'))healthyDeep??=k;
    else if(mine==='healthy'&&near.includes('scar'))edge??=k;
    else if(mine==='none'&&near.every(n=>n==='none'))noPlace??=k;
    if(!['scar','none','off'].includes(mine)&&near.every(n=>n===mine))deep[mine]??=k;
    if(mine.startsWith('channel '))channels.push(k);
  }
  planeY=floorHeight(model.ext);mirror=floorMirror(model.ext,view,p=>beat(p,0),planeY,W,H,box,target);mirror.carry=carrier(mirror.raster,model.reg,model.wall);
  for(let k=0;k<W*H;k++){
    if(!inBox(k)||kind(k)!=='off'||!ring(k).every(n=>kind(n)==='off'))continue;
    const m=mirror.at(k);
    if(m===2)mirrorOwn??=k;else if(m===1)mirrorBlur??=k;else offHeart??=k;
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
    for(const k of [healthyDeep,noPlace,offHeart,edge,mirrorOwn,mirrorBlur])expect(k).toBeGreaterThanOrEqual(0);
  });
  it('fails when nothing is drawn: no changed pixel is never a pass',()=>{
    const r=run([]);expect(r.pass).toBe(false);expect(r.count.changed).toBe(0);
    expect(lines(r).at(-1)).toBe('FAIL: the scar is not drawn: no pixel changed between Scar on and Scar off');
  });
  it('knows the scar\'s cells and the channels\' cells from the engine and the published places, not from the scene',()=>{
    // The lead's base: dead, has a place, over the main chamber. 1,533 today.
    expect(cells.count).toBe(1533);expect(cells.parts).toEqual({'dead, over the main chamber':1533});
    // Each channel's own cells, with a place. The entrance is channel 1's own (the lead's ruling, 5 December 2026):
    // the engine's channel field gives its cells the number 1, and the case's channel 1 (34 by 9 mm) holds them.
    const [nx,ny,nz]=model.wall.dimensions,by={};
    for(let v=0;v<ny;v++)for(let u=0;u<nx;u++){const at=u+nx*(v+ny*(nz-1)),t=model.wall.tissue[at],has=placed.rows[v][u]!=='.';
      expect(cells.isOwn(u,v)).toBe(t===0&&placed.rows[v][u]==='M');
      expect(channelCells.isOwn(u,v)).toBe(t>=3&&t<=6&&has);
      expect(channelCells.isOwn(u,v)).toBe(model.wall.channel[at]!==0&&has);
      if(t===3)expect(model.wall.channel[at]).toBe(1);
      const name=t===3?'channel 1, its entrance':'channel '+(t-3);
      if(channelCells.isOwn(u,v)){expect(channelCells.nameOf(u,v)).toBe(name);by[name]=(by[name]??0)+1;}}
    expect(channelCells.parts).toEqual(by);
    expect(by).toEqual({'channel 1':261,'channel 1, its entrance':45,'channel 2':126,'channel 3':85});
    expect(channelCells.count).toBe(517);
    expect(channelCells.channels).toEqual({'channel 1':306,'channel 2':126,'channel 3':85});
    expect(cells.channels).toBeUndefined();
    expect(()=>layerCells(model.wall,placed,'Fat')).toThrow(/no rule/);
    expect(()=>layerCells(model.wall,{...placed,dimensions:[4,4]},'Scar')).toThrow(/not of this chart/);
  });
  it('passes when every changed pixel is on a scar cell',()=>{
    const r=run(scar);expect(r.fails).toEqual([]);expect(r.pass).toBe(true);
    expect(r.count).toEqual({changed:scar.length,own:scar.length,byNeighbour:0,other:0,noPlace:0,offHeart:0,mirror:0});
    expect(lines(r).at(-1)).toBe('PASS: every changed pixel is on a scar cell (dead, with a place, over the main chamber)');
    const cover=coverage(raster,carry,differing(blank,picture(scar),W,H,box),cells);
    expect(Object.keys(cover)).toEqual(['dead, over the main chamber']);
    for(const v of Object.values(cover)){expect(v.cellsChanged).toBe(v.cellsInSight);expect(v.pixelsChanged).toBe(v.pixels);expect(v.cellsInSight).toBeGreaterThan(100);}
  });
  it('lets an edge pixel be carried by its neighbour, and says how many',()=>{
    const r=run([...scar,edge]);expect(r.pass).toBe(true);expect(r.count.byNeighbour).toBe(1);expect(r.count.own).toBe(scar.length+1);
  });
  it('fails on one changed pixel of healthy muscle',()=>{
    const r=run([...scar,healthyDeep]);expect(r.pass).toBe(false);expect(r.count.other).toBe(1);expect(r.byOther).toEqual({healthy:1});
    expect(lines(r).at(-1)).toBe('FAIL: 1 changed pixels are not scar: 1 on placed cells that are not the layer\'s own (healthy 1), 0 on tissue with no place on the chart, 0 off the heart');
  });
  it('fails on one changed pixel of every other kind of placed cell: a channel, an entrance, weak, dead over the right chamber',()=>{
    // Every kind the key screen shows, well inside its own kind so that no neighbour can carry it.
    const kinds=Object.keys(deep).sort();
    expect(kinds).toEqual(expect.arrayContaining(['channel 1','channel 1, its entrance','channel 2','channel 3','healthy','weak return']));
    for(const name of kinds){
      const r=run([...scar,deep[name]]);expect(r.pass,name).toBe(false);expect(r.byOther,name).toEqual({[name]:1});expect(r.count.own,name).toBe(scar.length);
    }
    // A dead cell over the right chamber is not a scar cell, in sight or not: judged by the cell, with a carrier that says so.
    const [nx]=model.wall.dimensions,right=[];
    for(let v=0;v<placed.rows.length;v++)for(let u=0;u<nx;u++)if(placed.rows[v][u]==='R'&&model.tissueAt(u,v)===0)right.push([u,v]);
    expect(right.length).toBeGreaterThan(0);expect(cells.nameOf(...right[0])).toBe('dead, over the right chamber');expect(cells.isOwn(...right[0])).toBe(false);
    const k=scar[0],there=q=>q===k?{face:0,ok:true,cell:right[0],uv:right[0],tissue:0}:{face:-1};
    const r=judge({changed:[k],unsteady:[],switched:true,carry:there,raster,cells});
    expect(r.pass).toBe(false);expect(r.byOther).toEqual({'dead, over the right chamber':1});
  });
  it('judges the Channels layer the same way, against the channels\' own cells',()=>{
    expect(channels.length).toBeGreaterThan(100);
    const go=pixels=>judge({changed:differing(blank,picture(pixels),W,H,box),unsteady:[],switched:true,carry,raster,cells:channelCells,mirror});
    const r=go(channels);expect(r.fails).toEqual([]);expect(Object.keys(r.byPart).sort()).toEqual(['channel 1','channel 1, its entrance','channel 2','channel 3']);
    expect(lines(r).at(-1)).toBe('PASS: every changed pixel is on a channel\'s own cell');
    // A scar cell, well inside the scar, is not a channel's.
    const inScar=scar.find(k=>ring(k).every(n=>kind(n)==='scar'));
    const bad=go([...channels,inScar]);expect(bad.pass).toBe(false);expect(bad.byOther).toEqual({'dead, over the main chamber':1});
    expect(lines(bad).at(-1)).toBe('FAIL: 1 changed pixels are not channels: 1 on placed cells that are not the layer\'s own (dead, over the main chamber 1), 0 on tissue with no place on the chart, 0 off the heart');
    // The entrance is channel 1's own cell: paint on it alone passes, and is counted as the entrance.
    const e=go([deep['channel 1, its entrance']]);expect(e.fails).toEqual([]);expect(e.pass).toBe(true);expect(e.byPart).toEqual({'channel 1, its entrance':1});
    // Under Scar the same pixel fails: the entrance is not a scar cell.
    const s=run([...scar,deep['channel 1, its entrance']]);expect(s.pass).toBe(false);expect(s.byOther).toEqual({'channel 1, its entrance':1});
    expect(go([]).fails).toEqual(['the channels are not drawn: no pixel changed between Channels on and Channels off']);
  });
  it('works out the strength itself: nothing outside the layer\'s own cells, rising from its own edge',()=>{
    // A made-up chart, 12 by 9, every cell placed but the last column. Own: columns 1 to 9 of rows 1 to 7, less an alive path one cell wide (column 5).
    const nx=12,ny=9,own=new Uint8Array(nx*ny),has=new Uint8Array(nx*ny).fill(1);
    for(let v=0;v<ny;v++){has[11+nx*v]=0;for(let u=1;u<=9;u++)if(v>=1&&v<=7&&u!==5)own[u+nx*v]=1;}
    const made={nx,ny,own,has},s=strengthField(made,{edgeMm:1.5});
    // Not the layer's own: 0, on the path and outside, wherever in the cell.
    for(const p of [[5,4],[5.49,4],[4.51,4],[0,4],[10,4],[3,0],[-3,4],[3,40]])expect(s(p),String(p)).toBe(0);
    // Own cells beside the path: 0 at the border, then up with the distance over 1.5 mm.
    expect(s([4.5,4])).toBeCloseTo(0,9);expect(s([4,4])).toBeCloseTo(.5/1.5,9);expect(s([3.75,4])).toBeCloseTo(.5,9);expect(s([3,4])).toBeCloseTo(1,9);
    // The middle of the left block is 1.5 mm or more from every border only on its middle column and rows.
    expect(s([2.5,4])).toBeCloseTo(1,9);expect(s([1,4])).toBeCloseTo(.5/1.5,9);
    // A corner: the straight distance to the nearest cell that is not the layer's, here the one across the corner.
    expect(s([1,1])).toBeCloseTo(.5/1.5,9);expect(s([1.2,1.3])).toBeCloseTo(Math.min(.7,.8)/1.5,9);
    // The fade where the placed cells end: column 11 has no place; its border is at 10.5.
    const f=strengthField(made,{edgeMm:1.5,fadeMm:4});
    expect(f([8,4])).toBeCloseTo(1*(2.5/4),9);expect(f([7,4])).toBeCloseTo(1*(3.5/4),9);
    // The chart's own edge is an end of the placed cells too: the left edge's border is at -0.5.
    expect(f([3,4])).toBeCloseTo(1*(3.5/4),9);expect(f([1,4])).toBeCloseTo((.5/1.5)*(1.5/4),9);
    // The stated rise for the scar until the config holds one.
    expect(STATED.scar.edgeMm).toBe(1.5);
  });
  it('judges the rise: passes when the change grows with the computed strength, fails when it is flat or falls',()=>{
    const s=strengthField(cells,{edgeMm:STATED.scar.edgeMm});
    const paint=shade=>{const p=new Uint8Array(blank);for(const k of scar)p[4*k]=shade(s(carry(k).uv));return p;};
    const rise=p=>riseOf(raster,carry,cells,s,stepOf(blank,p));
    // As ruled: 0 at the edge, full inside.
    const good=rise(paint(v=>Math.round(200*v)));
    expect(good.judged).toBe(true);expect(good.ok).toBe(true);expect(good.bands.map(b=>b.pixels).every(n=>n>=20)).toBe(true);
    expect(good.bands.reduce((a,b)=>a+b.pixels,0)).toBe(raster.face.reduce((n,f,k)=>n+(f>=0&&kind(k)==='scar'?1:0),0));
    const means=good.bands.map(b=>b.mean);for(let i=1;i<means.length;i++)expect(means[i]).toBeGreaterThan(means[i-1]);
    expect(means[4]).toBeCloseTo(200,6);
    const changed=differing(blank,paint(v=>Math.round(200*v)),W,H,box);
    const pass=judge({changed,unsteady:[],switched:true,carry,raster,cells,mirror,rise:good});
    expect(pass.fails).toEqual([]);expect(lines(pass).at(-1)).toBe('PASS: every changed pixel is on a scar cell (dead, with a place, over the main chamber), and the change rises inward');
    expect(lines(pass).some(l=>l==='the change rises inward from the scar\'s own edge: yes')).toBe(true);
    // Flat: the same step on every scar cell, hard to its edge.
    const flat=rise(paint(()=>200));expect(flat.judged).toBe(true);expect(flat.ok).toBe(false);
    const fail=judge({changed:scar,unsteady:[],switched:true,carry,raster,cells,mirror,rise:flat});
    expect(fail.pass).toBe(false);expect(fail.fails).toHaveLength(1);expect(fail.fails[0]).toMatch(/^the scar does not rise inward from its own edge: mean step by computed strength, 0 to 0\.25: 200\.00; /);
    // Falling: strongest at the edge.
    expect(rise(paint(v=>Math.round(200*(1-v)))).ok).toBe(false);
    // Too little to judge is said, and does not fail by itself.
    const few=riseOf(raster,carry,cells,()=>1,stepOf(blank,paint(()=>200)));
    expect(few.judged).toBe(false);expect(few.ok).toBe(true);
    expect(lines(judge({changed:scar,unsteady:[],switched:true,carry,raster,cells,rise:few})).some(l=>l.startsWith('the rise is not judged: '))).toBe(true);
    // Nothing drawn: the rise has nothing to say, and the verdict stays "not drawn" alone.
    const none=riseOf(raster,carry,cells,s,stepOf(blank,blank));expect(none.judged).toBe(false);
    const empty=judge({changed:[],unsteady:[],switched:true,carry,raster,cells,rise:none});
    expect(empty.fails).toEqual(['the scar is not drawn: no pixel changed between Scar on and Scar off']);
    expect(lines(empty)).toContain('the rise is not judged: no pixel on the layer\'s own cells changed');
  });
  it('fails on one changed pixel of tissue with no place on the chart',()=>{
    const r=run([...scar,noPlace]);expect(r.pass).toBe(false);expect(r.count.noPlace).toBe(1);expect(Object.values(r.reasons)).toEqual([1]);
  });
  it('fails on one changed pixel off the heart',()=>{
    const r=run([...scar,offHeart]);expect(r.pass).toBe(false);expect(r.count.offHeart).toBe(1);
  });
  it('holds the floor to the scene: its numbers are the scene file\'s, and it lies under the heart\'s lowest point',()=>{
    const source=readFileSync(new URL('../../src/world/room/heart-floor.ts',import.meta.url),'utf8');
    const [,gap,rise]=source.match(/const GAP=([\d.]+),EXTENT=[\d.]+,RESOLUTION=[\d.]+,RISE=([\d.]+)[,;]/);
    expect(Number(gap)).toBe(FLOOR.gapMm);expect(Number(rise)).toBe(FLOOR.riseMm);
    // The widest of the eight taps that the floor's blur takes away from its middle one, in texels of its own target.
    const taps=[...source.matchAll(/tap\(uv,vec2\(([-\d.]+),([-\d.]+)\)/g)].flatMap(m=>[Math.abs(Number(m[1])),Math.abs(Number(m[2]))]);
    expect(taps.length).toBe(16);expect(Math.max(...taps)).toBe(FLOOR.reachTexels);
    // The heart at rest stands GAP above the floor, and the lowest moved point is seen above the floor's own point under it.
    let tip=Infinity;for(let i=1;i<model.ext.positions.length;i+=3)tip=Math.min(tip,model.ext.positions[i]);
    expect(planeY).toBeCloseTo(tip-1.1,9);
    let low=0;for(let i=0;i<S.length;i+=3)if(S[i+1]>S[low+1])low=i;
    const lowest=beat([0,1,2].map(j=>model.ext.positions[low+j]),0),depth=floorDepthThrough(view,lowest,planeY);
    expect(lowest[1]).toBeGreaterThan(planeY);expect(depth).toBeGreaterThan(S[low+2]);
    // The key screen, built, MEASURED: floor 322.753 and heart 311.744 on that ray at 940x1058; the half-size canvas has the same shape.
    expect(depth).toBeCloseTo(322.753,1);expect(S[low+2]).toBeCloseTo(311.744,1);
  });
  it('draws the mirror under the heart: below the floor line, as wide as the lowest band, and only that band',()=>{
    expect(mirror.pixels).toBeGreaterThan(100);
    const o=outlineOf(S);let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
    for(let k=0;k<W*H;k++)if(mirror.own[k]){const x=k%W,y=(k-x)/W;l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}
    // The mirror starts below the heart's lowest row, and below the floor's own line at the heart's far side;
    // it runs no further down than the band's height turned over, seen at the heart's near side.
    let zFar=Infinity,zNear=-Infinity;for(let i=0;i<model.ext.positions.length;i+=3){const z=beat([0,1,2].map(j=>model.ext.positions[i+j]),0)[2];zFar=Math.min(zFar,z);zNear=Math.max(zNear,z);}
    const floorRow=view.toScreen([0,planeY,zFar])[1],bandRow=view.toScreen([0,planeY-FLOOR.riseMm,zNear])[1];
    expect(t).toBeGreaterThan(o[3]-1);expect(t).toBeGreaterThan(floorRow-1);expect(b).toBeLessThan(bandRow+1);
    expect(l).toBeGreaterThan(o[0]);expect(r).toBeLessThan(o[2]);
    // The reach for the blur: 2.4 texels and half a texel for the nearest-texel tap, in page px, and one more.
    expect(mirror.reachPx).toBe(Math.ceil(2.9*Math.max(box[2]/target[0],box[3]/target[1]))+1);
  });
  it('counts a changed pixel in the heart\'s mirror apart, and does not fail on it',()=>{
    const r=run([...scar,mirrorOwn,mirrorBlur]);expect(r.fails).toEqual([]);expect(r.pass).toBe(true);
    expect(r.count.mirror).toBe(2);expect(r.count.offHeart).toBe(0);expect(r.count.own).toBe(scar.length);
    expect(r.inMirror.blurOnly).toBe(1);expect(r.inMirror.own+r.inMirror.other+r.inMirror.noPlace).toBe(1);
    expect(lines(r).at(-1)).toBe('PASS: every changed pixel on the heart is on a scar cell (dead, with a place, over the main chamber); 2 in the heart\'s mirror on the floor were counted apart');
    expect(lines(r).some(l=>l.startsWith('  in the heart\'s mirror on the floor, counted apart, not judged: 2 '))).toBe(true);
    // Anything else off the heart fails as before, mirror or no mirror.
    const far=run([...scar,mirrorOwn,offHeart]);expect(far.pass).toBe(false);expect(far.count.offHeart).toBe(1);expect(far.count.mirror).toBe(1);
  });
  it('lets nothing off the heart through when the page draws no floor',()=>{
    const r=run([...scar,mirrorOwn],{floor:false});expect(r.pass).toBe(false);expect(r.count.offHeart).toBe(1);expect(r.count.mirror).toBe(0);
  });
  it('fails when the only change is in the mirror: that is not a scar on the heart',()=>{
    const r=run([mirrorOwn,mirrorBlur]);expect(r.pass).toBe(false);
    expect(lines(r).at(-1)).toBe('FAIL: the scar is not drawn on the heart: all 2 changed pixels are in the heart\'s mirror on the floor');
  });
  it('fails as "the scar is not drawn" when the page never marks the scar as drawn',()=>{
    const r=run(scar,{marked:false,markLimitMs:30000});expect(r.pass).toBe(false);
    expect(lines(r).at(-1)).toBe('FAIL: the scar is not drawn: the page did not mark it as drawn (data-tissue-layers holds no "scar") in 30 s');
    const kept=run(scar,{stillMarked:true});expect(kept.pass).toBe(false);expect(kept.fails[0]).toMatch(/^the switch was not taken: the page still marks the scar as drawn/);
  });
  it('waits for the page\'s mark, and gives up at the time limit',async()=>{
    // A clock of its own: each look at the page costs 100 ms.
    const clock=marks=>{let t=0,i=0;return [async()=>marks[Math.min(i++,marks.length-1)],{now:()=>t,sleep:async ms=>{t+=ms;},stepMs:100,limitMs:1000}];};
    // The worker's place comes late: no mark, an empty mark, then the word.
    let [read,o]=clock([null,'','','scar channels']);
    expect(await waitForMark(read,'scar',o)).toEqual({ok:true,mark:'scar channels',waitedMs:300});
    // "scars" or "scar-channels" is not the word.
    [read,o]=clock(['scars scar-channels']);
    expect(await waitForMark(read,'scar',o)).toEqual({ok:false,mark:'scars scar-channels',waitedMs:1000});
    // No mark at all, as the product is today: the limit runs out.
    [read,o]=clock([null]);
    expect(await waitForMark(read,'scar',o)).toEqual({ok:false,mark:null,waitedMs:1000});
    // Waiting for the word to go: gone at once when it was never there, and when the page drops it.
    [read,o]=clock(['scar channels','channels']);
    expect(await waitForMark(read,'scar',{...o,want:false})).toEqual({ok:true,mark:'channels',waitedMs:100});
    [read,o]=clock(['scar']);
    expect((await waitForMark(read,'scar',{...o,want:false})).ok).toBe(false);
  });
  it('fails when the page did not take the switch, and when the picture is not steady',()=>{
    const a=run(scar,{switched:false});expect(a.pass).toBe(false);expect(a.fails[0]).toMatch(/^the switch was not taken/);
    const b=run(scar,{again:picture([scar[0]])});expect(b.pass).toBe(false);expect(b.fails[0]).toBe('the picture is not steady: 1 pixels differ between two pictures of the same state');
  });
});

describe('the page over the canvas',()=>{
  // A box of the page laid over pixel k and its eight neighbours, as page-boxes.mjs gives it: no grace here, the box is exact.
  const boxOver=(...ks)=>coverOf(ks.map((k,i)=>({name:'p.label "box '+i+'"',kind:'words',rect:[k%W-1,Math.floor(k/W)-1,k%W+2,Math.floor(k/W)+2]})),W,H,{grace:0});
  it('counts a changed pixel under a box of the page apart, and does not fail on it',()=>{
    expect(run([...scar,healthyDeep]).pass).toBe(false);
    const under=boxOver(healthyDeep),r=run([...scar,healthyDeep],{under:under.at});
    expect(r.fails).toEqual([]);expect(r.pass).toBe(true);
    expect(r.count.other).toBe(0);expect(r.boxes.changed).toBe(1);expect(r.boxes.onHeart).toBe(1);
    expect(lines(r)).toContain('  under the page\'s boxes, counted apart, not judged: 1 (on the heart: 1; off it: 0)');
    expect(lines(r).at(-1)).toBe('PASS: every changed pixel that is not under a box of the page is on a scar cell (dead, with a place, over the main chamber); 1 under the page\'s boxes were counted apart');
    // Off the heart too: a label beside the heart that changes with the switch is the page's, not the scene's.
    const beside=run([...scar,offHeart],{under:boxOver(offHeart).at});
    expect(beside.pass).toBe(true);expect(beside.boxes.changed).toBe(1);expect(beside.boxes.onHeart).toBe(0);expect(beside.count.offHeart).toBe(0);
    // A pixel beside the box is judged as ever.
    const two=run([...scar,healthyDeep,noPlace],{under:under.at});expect(two.pass).toBe(false);expect(two.count.noPlace).toBe(1);
  });
  it('says nothing of boxes when it was given none, and counts as before',()=>{
    const r=run(scar);expect(r.boxes).toBe(null);expect(lines(r).some(l=>l.includes('box'))).toBe(false);
    const none=run(scar,{under:()=>0});expect(none.boxes.changed).toBe(0);expect(none.pass).toBe(true);
    expect(lines(none)).toContain('  under the page\'s boxes, counted apart, not judged: 0');
    expect(lines(none).at(-1)).toBe('PASS: every changed pixel is on a scar cell (dead, with a place, over the main chamber)');
  });
  it('fails when the only change is under the page\'s boxes: that is not a scar seen on the heart',()=>{
    const some=scar.slice(0,3),r=run(some,{under:boxOver(...some).at});
    expect(r.pass).toBe(false);
    expect(lines(r).at(-1)).toBe('FAIL: the scar is not seen on the heart: all 3 changed pixels are under the page\'s boxes or in the heart\'s mirror on the floor');
    const withMirror=run([...some,mirrorOwn],{under:boxOver(...some).at});
    expect(withMirror.pass).toBe(false);expect(withMirror.fails[0]).toMatch(/^the scar is not seen on the heart: all 4 changed pixels are under the page's boxes or in the heart's mirror/);
  });
  it('an unsteady pixel under a box is the page\'s and is counted apart; one beside it still fails',()=>{
    const under=boxOver(healthyDeep).at;
    const a=run(scar,{again:picture([healthyDeep]),under});expect(a.fails).toEqual([]);expect(a.unsteady).toBe(0);expect(a.boxes.unsteady).toBe(1);
    expect(lines(a)).toContain('pixels that differ between two pictures of Scar on: 0 (and 1 under the page\'s boxes, counted apart)');
    const b=run(scar,{again:picture([healthyDeep,scar[0]]),under});expect(b.pass).toBe(false);
    expect(b.fails[0]).toBe('the picture is not steady: 1 pixels differ between two pictures of the same state');
  });
  it('leaves pixels under a box out of the rise and out of the cells in sight',()=>{
    const s=strengthField(cells,{edgeMm:STATED.scar.edgeMm}),paint=new Uint8Array(blank);for(const k of scar)paint[4*k]=Math.round(200*s(carry(k).uv));
    const all=riseOf(raster,carry,cells,s,stepOf(blank,paint)),hidden=new Set(scar.slice(0,500)),under=k=>hidden.has(k)?1:0;
    const less=riseOf(raster,carry,cells,s,stepOf(blank,paint),{under});
    const total=r=>r.bands.reduce((a,b)=>a+b.pixels,0);
    expect(total(all)-total(less)).toBe(500);
    const sum=o=>Object.values(o).reduce((a,v)=>a+v.pixels,0);
    expect(sum(coverage(raster,carry,scar,cells))-sum(coverage(raster,carry,scar,cells,under))).toBe(500);
  });
  it('counts how much of the layer lies under the page\'s boxes: the limit of what it judged',()=>{
    // No box: nothing is under one.
    const allPixels=raster.face.reduce((n,f,k)=>n+(f>=0&&kind(k)==='scar'?1:0),0);
    const free=boxLimit(raster,carry,cells,()=>0);
    expect(free.pixels).toEqual({own:allPixels,under:0});expect(free.cells.wholly).toBe(0);expect(free.cells.partly).toBe(0);expect(free.cells.inSight).toBeGreaterThan(100);
    expect(free.heart.under).toBe(0);expect(free.heart.pixels).toBe(raster.face.reduce((n,f)=>n+(f>=0?1:0),0));
    // Every pixel of one scar cell under a box: that cell is wholly under; a single pixel of another: partly.
    const cellOf=k=>carry(k).cell.join(','),first=cellOf(scar[0]),whole=new Set(scar.filter(k=>cellOf(k)===first));
    const other=scar.find(k=>cellOf(k)!==first&&scar.filter(j=>cellOf(j)===cellOf(k)).length>1);
    const under=k=>whole.has(k)||k===other?1:0,l=boxLimit(raster,carry,cells,under);
    // scar holds the pixels inside the test's frame; every pixel of the first cell is among them only if none lies outside it.
    const firstAll=raster.face.reduce((n,f,k)=>n+(f>=0&&kind(k)==='scar'&&cellOf(k)===first?1:0),0);
    expect(l.cells).toEqual({inSight:free.cells.inSight,wholly:firstAll===whole.size?1:0,partly:firstAll===whole.size?1:2});
    expect(l.pixels).toEqual({own:allPixels,under:whole.size+1});
    expect(l.words).toBe(`the scar's own cells under the page's boxes: ${l.cells.wholly} wholly, ${l.cells.partly} partly, of ${l.cells.inSight} in sight; ${whole.size+1} of their ${allPixels} pixels. These are not judged.`);
  });
});
