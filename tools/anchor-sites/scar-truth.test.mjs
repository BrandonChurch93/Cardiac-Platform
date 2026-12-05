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
import {createHash} from 'node:crypto';
import {beforeAll,describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import cfg from '../../config/showcase.json';
import {beatSignals,deformPoint} from '../../src/world/heart/beat';
import * as M from './model.mjs';
import {coverOf} from './page-boxes.mjs';
import {BAND_NAMES,EDGE_CURVES,FADE_CURVES,FLOOR,READOUT_PARTS,READOUT_VERSIONS,RINGS,SHARE,SHOW,STATED,bandIndexOf,boxLimit,carrier,coverage,diagnosisLines,differing,edgeCurveOf,edgeDepthOf,lightOf,lightnessOf,middleOf,ringIndexOf,ringLines,ringNames,ringsOf,exitCodeOf,fadeCurveOf,floorDepthThrough,floorHeight,floorMirror,judge,layerCells,layerOnScreenOf,lines,notOnScreenLine,muscleShowOf,outlineOf,pointWeightOf,programTermsOf,rampsOf,rasterFaces,readoutVersionOf,riseOf,sceneView,screenVertices,showPartOf,stepOf,strengthField,waitForMark} from './scar-truth-core.mjs';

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
    expect(free.pixels).toEqual({own:allPixels,under:0,share:0});expect(free.cells.wholly).toBe(0);expect(free.cells.partly).toBe(0);expect(free.cells.inSight).toBeGreaterThan(100);
    expect(free.heart.under).toBe(0);expect(free.heart.pixels).toBe(raster.face.reduce((n,f)=>n+(f>=0?1:0),0));
    // Every pixel of one scar cell under a box: that cell is wholly under; a single pixel of another: partly.
    const cellOf=k=>carry(k).cell.join(','),first=cellOf(scar[0]),whole=new Set(scar.filter(k=>cellOf(k)===first));
    const other=scar.find(k=>cellOf(k)!==first&&scar.filter(j=>cellOf(j)===cellOf(k)).length>1);
    const under=k=>whole.has(k)||k===other?1:0,l=boxLimit(raster,carry,cells,under);
    // scar holds the pixels inside the test's frame; every pixel of the first cell is among them only if none lies outside it.
    const firstAll=raster.face.reduce((n,f,k)=>n+(f>=0&&kind(k)==='scar'&&cellOf(k)===first?1:0),0);
    expect(l.cells).toEqual({inSight:free.cells.inSight,wholly:firstAll===whole.size?1:0,partly:firstAll===whole.size?1:2});
    expect(l.pixels).toEqual({own:allPixels,under:whole.size+1,share:(whole.size+1)/allPixels});
    // The share left out is printed beside the two counts, as a percent of the layer's own pixels in sight (those under boxes with them).
    expect(l.words).toBe(`the scar's own cells under the page's boxes: ${l.cells.wholly} wholly, ${l.cells.partly} partly, of ${l.cells.inSight} in sight; ${whole.size+1} of their ${allPixels} pixels, ${(100*(whole.size+1)/allPixels).toFixed(2)}% of the layer's own pixels in sight. These are not judged.`);
    expect(free.words.endsWith(`; 0 of their ${allPixels} pixels, 0.00% of the layer's own pixels in sight. These are not judged.`)).toBe(true);
    // The figures of FI-4 at the wide size on 5294fe8: 124 of 22461.
    const few={face:Int32Array.from({length:22461},()=>0)},one=boxLimit(few,()=>({ok:true,cell:[0,0]}),{nx:1,word:'scar',isOwn:()=>true},k=>k<124?1:0);
    expect(one.words).toBe('the scar\'s own cells under the page\'s boxes: 0 wholly, 1 partly, of 1 in sight; 124 of their 22461 pixels, 0.55% of the layer\'s own pixels in sight. These are not judged.');
    // None of the layer's own pixels in sight: no share is made up.
    const none=boxLimit(few,()=>({ok:true,cell:[0,0]}),{nx:1,word:'channels',isOwn:()=>false},()=>1);
    expect(none.pixels).toEqual({own:0,under:0,share:null});
    expect(none.words).toBe('the channels\' own cells under the page\'s boxes: 0 wholly, 0 partly, of 0 in sight; 0 of their 0 pixels, no share (none of the layer\'s own pixels is in sight). These are not judged.');
    // The instrument prints the line on every run that reaches a judgment or a diagnosis: before the diagnoses part ways.
    const tool=readFileSync(new URL('./scar-truth.mjs',import.meta.url),'utf8');
    expect(tool.indexOf('say(limit.words')).toBeGreaterThan(0);expect(tool.indexOf('say(limit.words')).toBeLessThan(tool.indexOf('if(split){'));
  });

  describe('the rise, judged on like base',()=>{
    // Made-up pictures. Two kinds of base under the scar: "bare", where the paint shows in full, and "covered",
    // where something laid over the muscle lets less of it through. The class of a pixel is handed in.
    let s,own,covered,classOf;
    const paint=shade=>{const p=new Uint8Array(blank);for(const k of own)p[4*k]=shade(s(carry(k).uv),covered.has(k));return p;};
    const rise=(p,more={})=>riseOf(raster,carry,cells,s,stepOf(blank,p),{classOf,...more});
    const verdict=(p,r)=>judge({changed:differing(blank,p,W,H,box),unsteady:[],switched:true,carry,raster,cells,mirror,rise:r});
    beforeAll(()=>{
      s=strengthField(cells,{edgeMm:STATED.scar.edgeMm});own=[];covered=new Set();
      for(let k=0;k<W*H;k++)if(raster.face[k]>=0&&kind(k)==='scar')own.push(k);
      // The full band holds far more covered pixels than the bands before it: 7 in 10 against 2 in 10.
      own.forEach((k,i)=>{if(s(carry(k).uv)>=1?i%10<7:i%5===0)covered.add(k);});
      classOf=k=>covered.has(k)?'covered':'bare';
    });

    it('passes a paint that rises inside every class while the mix of classes makes the pooled mean fall',()=>{
      const p=paint((v,cover)=>Math.round((cover?60:200)*v));
      // The old measure, one mean a band over every base: it falls at the full band, and fails.
      const old=riseOf(raster,carry,cells,s,stepOf(blank,p));
      expect(old.judged).toBe(true);expect(old.ok).toBe(false);
      expect(old.bands[4].mean).toBeLessThan(old.bands[3].mean-.15*Math.max(...old.bands.map(b=>b.mean)));
      // The new measure: each class by itself. Both rise.
      const r=rise(p);
      expect(r.judged).toBe(true);expect(r.ok).toBe(true);expect(r.proven).toBe(true);
      expect(r.classes.map(c=>c.name)).toEqual(['bare','covered']);
      for(const c of r.classes){expect(c.judged,c.name).toBe(true);expect(c.ok,c.name).toBe(true);expect(c.bands.every(b=>b.pixels>=20),c.name).toBe(true);}
      expect(r.unjudged).toEqual({pixels:0,of:own.length,share:0,most:.25});
      // The old pooled figure is still there, and still says no.
      expect(r.pooled.judged).toBe(true);expect(r.pooled.ok).toBe(false);expect(r.pooled.bands.map(b=>b.mean)).toEqual(old.bands.map(b=>b.mean));
      const v=verdict(p,r),out=lines(v);
      expect(v.fails).toEqual([]);expect(v.pass).toBe(true);expect(exitCodeOf(v)).toBe(0);
      expect(out.at(-1)).toBe('PASS: every changed pixel is on a scar cell (dead, with a place, over the main chamber), and the change rises inward in every judged class of base');
      expect(out.some(l=>l.startsWith('rise, all bases together (the old measure, not the verdict): ')&&l.endsWith('; it would say: no'))).toBe(true);
      expect(out).toContain('rise, class "bare": rises inward: yes');expect(out).toContain('rise, class "covered": rises inward: yes');
      expect(out).toContain(`own pixels in no judged class of base: 0 of ${own.length} (0.0%); over 25% (PROVISIONAL) the verdict is UNPROVEN`);
    });

    it('fails the twin where the paint truly falls inside one class, and names the class',()=>{
      const p=paint((v,cover)=>cover?Math.round(60*(1-v))+5:Math.round(200*v));
      const r=rise(p);
      expect(r.judged).toBe(true);expect(r.ok).toBe(false);
      expect(r.classes.find(c=>c.name==='bare').ok).toBe(true);expect(r.classes.find(c=>c.name==='covered').ok).toBe(false);
      const v=verdict(p,r);
      expect(v.pass).toBe(false);expect(v.fails).toHaveLength(1);expect(exitCodeOf(v)).toBe(1);
      expect(v.fails[0]).toMatch(/^the scar does not rise inward from its own edge in the class "covered": mean step by computed strength, 0 to 0\.25: /);
      expect(v.fails[0]).not.toMatch(/"bare"/);
      expect(lines(v).at(-1).startsWith('FAIL: the scar does not rise inward from its own edge in the class "covered"')).toBe(true);
      // A flat paint inside one class fails it too: the strongest band must step more than the weakest.
      expect(rise(paint((v,cover)=>cover?60:Math.round(200*v))).classes.find(c=>c.name==='covered').ok).toBe(false);
    });

    it('is UNPROVEN, not PASS, when more than a quarter of the own pixels fall in no judged class',()=>{
      const p=paint((v,cover)=>Math.round((cover?60:200)*v));
      // A third of the pixels are given no class at all.
      const third=new Set(own.filter((_,i)=>i%3===0)),r=rise(p,{classOf:k=>third.has(k)?null:classOf(k)});
      expect(r.ok).toBe(true);expect(r.proven).toBe(false);
      expect(r.unjudged.pixels).toBe(third.size);expect(r.unjudged.share).toBeCloseTo(third.size/own.length,12);
      const v=verdict(p,r),out=lines(v);
      expect(v.fails).toEqual([]);expect(v.pass).toBe(false);expect(v.unproven).toBe(true);expect(exitCodeOf(v)).toBe(3);
      expect(out.at(-1)).toBe(`UNPROVEN: no check failed, but ${third.size} of the scar's ${own.length} own pixels (${(100*third.size/own.length).toFixed(1)}%) fall in no judged class of base; that is over 25% (PROVISIONAL), so the rise is not proven`);
      // A class too small to judge counts the same way: its pixels are not excused.
      const few=new Set(own.filter(k=>!covered.has(k)).slice(0,30)),small=rise(p,{classOf:k=>few.has(k)?'thin':covered.has(k)?'covered':null});
      expect(small.classes.find(c=>c.name==='thin').judged).toBe(false);
      expect(small.unjudged.pixels).toBe(own.length-covered.size);expect(small.proven).toBe(false);
      // One quarter or less is let through, and the share is printed.
      const tenth=new Set(own.filter((_,i)=>i%10===3)),ok=rise(p,{classOf:k=>tenth.has(k)?null:classOf(k)});
      expect(ok.proven).toBe(true);expect(verdict(p,ok).pass).toBe(true);
      expect(lines(verdict(p,ok))).toContain(`own pixels in no judged class of base: ${tenth.size} of ${own.length} (${(100*tenth.size/own.length).toFixed(1)}%); over 25% (PROVISIONAL) the verdict is UNPROVEN`);
      // A fall inside a class is a FAIL whatever the share: unproven never hides a failure.
      const bad=paint((v,cover)=>cover?Math.round(60*(1-v))+5:Math.round(200*v)),both=rise(bad,{classOf:k=>third.has(k)?null:classOf(k)});
      expect(both.ok).toBe(false);expect(verdict(bad,both).unproven).toBe(false);expect(exitCodeOf(verdict(bad,both))).toBe(1);
      // A class where nothing changed is not judged, and its pixels are counted as not judged.
      const hidden=rise(paint((v,cover)=>cover?0:Math.round(200*v)));
      expect(hidden.classes.find(c=>c.name==='covered').judged).toBe(false);expect(hidden.unjudged.pixels).toBe(covered.size);
    });

    it('leaves the old measure as it was when no class is handed in',()=>{
      const p=paint(v=>Math.round(200*v)),r=riseOf(raster,carry,cells,s,stepOf(blank,p));
      expect(r.classes).toBe(null);expect(r.judged).toBe(true);expect(r.ok).toBe(true);
      const v=verdict(p,r);expect(v.pass).toBe(true);expect(v.unproven).toBe(false);expect(exitCodeOf(v)).toBe(0);
      expect(exitCodeOf({pass:false,unproven:false})).toBe(1);
    });

    it('reads a weight of the heart file at a pixel through the pixel\'s triangle',()=>{
      // One triangle, weights 0, 1 and 0.5 at its corners; a pixel a quarter of the way to the second and half to the third.
      const made={face:Int32Array.of(0,-1),b1:Float32Array.of(.25,0),b2:Float32Array.of(.5,0)};
      const at=pointWeightOf(made,Uint32Array.of(0,1,2),Float32Array.of(0,1,.5));
      expect(at(0)).toBeCloseTo(.25*0+.25*1+.5*.5,6);expect(at(1)).toBe(null);
      // Four values a point, as bytes of 255: the third of each.
      const bytes=Uint8Array.of(0,0,255,0, 0,0,0,0, 0,0,51,0);
      expect(pointWeightOf(made,Uint32Array.of(0,1,2),bytes,{size:4,part:2,scale:1/255})(0)).toBeCloseTo(.25*1+.5*.2,6);
      // The real heart: the file gives a fat weight for every point of the drawn mesh, between 0 and 1.
      expect(model.ext.fat.length).toBe(model.ext.positions.length/3);
      const fat=pointWeightOf(raster,model.ext.indices,model.ext.fat);
      for(const k of own.slice(0,200)){const w=fat(k);expect(w).toBeGreaterThanOrEqual(0);expect(w).toBeLessThanOrEqual(1);}
    });

    it('judges by the pooled measure when the classes are asked for as figures only, and prints a fall inside a class as a finding',()=>{
      // The twin: a true fall inside "covered". With the classes not deciding (the channels today), the old measure is the verdict.
      const p=paint((v,cover)=>cover?Math.round(60*(1-v))+5:Math.round(200*v));
      const old=riseOf(raster,carry,cells,s,stepOf(blank,p)),r=rise(p,{classesDecide:false});
      expect(r.classesDecide).toBe(false);expect(r.judged).toBe(old.judged);expect(r.ok).toBe(old.ok);expect(r.proven).toBe(true);
      expect(r.classes.find(c=>c.name==='covered').ok).toBe(false);
      const v=verdict(p,r),o=verdict(p,old),out=lines(v);
      expect(v.pass).toBe(o.pass);expect(v.unproven).toBe(false);expect(v.fails).toEqual(o.fails);
      expect(v.fails.some(f=>f.includes('in the class'))).toBe(false);
      expect(out).toContain('rise, class "covered" (a figure, not the verdict): rises inward: no');
      expect(out).toContain('FINDING, not the verdict: the change does not rise inward inside the class "covered"');
      expect(out.some(l=>l.startsWith('rise, all bases together (the verdict): '))).toBe(true);
      // Many pixels with no class: still no UNPROVEN, because the classes do not decide.
      const third=new Set(own.filter((_,i)=>i%3===0)),good=paint((v,cover)=>Math.round((cover?150:200)*v));
      const g=rise(good,{classesDecide:false,classOf:k=>third.has(k)?null:classOf(k)});
      expect(g.proven).toBe(true);expect(verdict(good,g).pass).toBe(true);expect(exitCodeOf(verdict(good,g))).toBe(0);
      expect(lines(verdict(good,g)).some(l=>l.startsWith('FINDING'))).toBe(false);
    });
  });

  describe('the rise rule: a band is held to every weaker judged band',()=>{
    // Ruled by the lead, 5 December 2026, 3:18 AM MT: each judged band is held to the largest of the weaker judged bands,
    // not only to the one next below it.
    let s,own,covered,classOf;
    const paint=shade=>{const p=new Uint8Array(blank);for(const k of own)p[4*k]=shade(s(carry(k).uv),covered.has(k));return p;};
    const steps=(a,b,c,d,e)=>v=>v<.25?a:v<.5?b:v<.75?c:v<1?d:e;
    const verdict=(p,r)=>judge({changed:differing(blank,p,W,H,box),unsteady:[],switched:true,carry,raster,cells,mirror,rise:r});
    beforeAll(()=>{
      s=strengthField(cells,{edgeMm:STATED.scar.edgeMm});own=[];covered=new Set();
      for(let k=0;k<W*H;k++)if(raster.face[k]>=0&&kind(k)==='scar')own.push(k);
      own.forEach((k,i)=>{if(i%2)covered.add(k);});classOf=k=>covered.has(k)?'covered':'bare';
    });

    it('fails a picture whose bands fall under the line band to band and over it in sum',()=>{
      // 40, 100, 200, then 180 and 160: each step down is 10% of the largest, the two together 20%. The line is 15%.
      const p=paint(steps(40,100,200,180,160)),r=riseOf(raster,carry,cells,s,stepOf(blank,p));
      expect(r.bands.map(b=>b.mean)).toEqual([40,100,200,180,160]);expect(r.bands.every(b=>b.pixels>=20)).toBe(true);
      expect(r.judged).toBe(true);expect(r.ok).toBe(false);
      expect(r.top).toBe(200);expect(r.fall).toBe(40);
      const v=verdict(p,r);expect(v.pass).toBe(false);expect(exitCodeOf(v)).toBe(1);
      expect(v.fails).toEqual(['the scar does not rise inward from its own edge: mean step by computed strength, 0 to 0.25: 40.00; 0.25 to 0.5: 100.00; 0.5 to 0.75: 200.00; 0.75 to 1: 180.00; full (1): 160.00']);
      // Inside the classes the same: both fall so, both fail, both are named.
      const c=riseOf(raster,carry,cells,s,stepOf(blank,p),{classOf});
      expect(c.ok).toBe(false);expect(c.classes.map(x=>[x.name,x.ok,x.top,x.fall])).toEqual([['bare',false,200,40],['covered',false,200,40]]);
      expect(verdict(p,c).fails).toHaveLength(2);
      // Its twins that stay inside the line pass: 12.5% in sum; and exactly 15% in sum, which is not over the line.
      for(const [d,e] of [[185,175],[190,170]]){const q=paint(steps(40,100,200,d,e)),g=riseOf(raster,carry,cells,s,stepOf(blank,q));
        expect(g.judged).toBe(true);expect(g.ok,`${d}, ${e}`).toBe(true);expect(g.fall).toBe(200-e);expect(verdict(q,g).pass).toBe(true);}
      // A band between that is not judged (too few pixels) does not hide the fall: the full band is held to the largest judged band below it.
      const few=new Set(own.filter(k=>{const v=s(carry(k).uv);return v>=.75&&v<1;}).slice(10));
      const h=riseOf(raster,carry,cells,s,stepOf(blank,paint(steps(40,100,200,180,160))),{under:k=>few.has(k)?1:0});
      expect(h.bands[3].pixels).toBe(10);expect(h.ok).toBe(false);expect(h.fall).toBe(40);
      // A rise all the way has no fall.
      const up=riseOf(raster,carry,cells,s,stepOf(blank,paint(steps(40,100,150,180,200))));expect(up.ok).toBe(true);expect(up.fall).toBe(0);expect(up.top).toBe(200);
    });

    it('prints beside every class its largest step, its largest fall and its share of the own pixels',()=>{
      // Bare falls 40 of 200 (fails). Covered is the same paint at a fiftieth: it falls 0.8 of 4, the same share, far under what an eye sees. It fails too: there is no floor.
      const p=paint((v,cover)=>{const x=steps(40,100,200,180,160)(v);return cover?x/40:x;});
      const r=riseOf(raster,carry,cells,s,stepOf(blank,p),{classOf}),out=lines(verdict(p,r));
      const bare=r.classes.find(c=>c.name==='bare'),cov=r.classes.find(c=>c.name==='covered');
      expect([bare.top,bare.fall,cov.top,cov.fall]).toEqual([200,40,5,1]);expect(cov.ok).toBe(false);
      expect(bare.share+cov.share).toBeCloseTo(1,9);expect(bare.share).toBeCloseTo(bare.pixels/own.length,9);
      expect(out).toContain(`rise, class "bare": largest step 200.00 of 255; largest fall under a weaker band 40.00 of 255 (20.0% of the largest); ${(100*bare.share).toFixed(1)}% of the ${own.length} own pixels`);
      expect(out).toContain(`rise, class "covered": largest step 5.00 of 255; largest fall under a weaker band 1.00 of 255 (20.0% of the largest); ${(100*cov.share).toFixed(1)}% of the ${own.length} own pixels`);
      // A part that is not judged: its largest step is over bands of any size, and the print says so.
      const thin=new Set(own.filter(k=>!covered.has(k)).slice(0,30));
      const t=riseOf(raster,carry,cells,s,stepOf(blank,p),{classOf:k=>thin.has(k)?'thin':classOf(k)}),tc=t.classes.find(c=>c.name==='thin');
      expect(tc.judged).toBe(false);
      expect(lines(verdict(p,t))).toContain(`rise, class "thin": largest step ${tc.top.toFixed(2)} of 255 (over bands of any size: the class is not judged); largest fall under a weaker band not judged; ${(100*tc.share).toFixed(1)}% of the ${own.length} own pixels`);
      // As figures only (the channels today) the same lines are printed, marked.
      const f=riseOf(raster,carry,cells,s,stepOf(blank,p),{classOf,classesDecide:false});
      expect(lines(verdict(p,f))).toContain(`rise, class "bare" (a figure, not the verdict): largest step 200.00 of 255; largest fall under a weaker band 40.00 of 255 (20.0% of the largest); ${(100*bare.share).toFixed(1)}% of the ${own.length} own pixels`);
    });

    it('gives a diagnosis, part by part and band by band, with every line headed as no verdict',()=>{
      // The number handed in: 0.3 on covered pixels, 0.9 on bare ones.
      const p=paint((v,cover)=>Math.round((cover?60:200)*v)),numberOf=k=>covered.has(k)?.3:.9;
      const r=riseOf(raster,carry,cells,s,stepOf(blank,p),{classOf,numberOf});
      for(const c of r.classes)for(const b of c.bands)expect(b.number).toBeCloseTo(c.name==='bare'?.9:.3,9);
      for(const b of r.pooled.bands)expect(b.number).toBeCloseTo((.9*r.classes[0].bands[r.pooled.bands.indexOf(b)].pixels+.3*r.classes[1].bands[r.pooled.bands.indexOf(b)].pixels)/b.pixels,9);
      const out=diagnosisLines(r,'the scar');
      expect(out.length).toBe(1+5+2*5+1);
      for(const l of out)expect(l.startsWith('diagnosis, not a verdict: ')).toBe(true);
      const b0=r.classes[0].bands[4];
      expect(out).toContain(`diagnosis, not a verdict: part "bare", strength full (1): ${b0.pixels} own pixels, mean of the number 0.900, mean step ${b0.mean.toFixed(2)} of 255`);
      expect(out.at(-1)).toBe('diagnosis, not a verdict: no cut is moved by these figures and no verdict is taken from them');
      // Without the number there is nothing to diagnose, and that is said by a throw.
      expect(()=>diagnosisLines(riseOf(raster,carry,cells,s,stepOf(blank,p),{classOf}),'the scar')).toThrow(/the number/);
      // The number changes nothing in the judgment.
      const plain=riseOf(raster,carry,cells,s,stepOf(blank,p),{classOf});
      expect([r.ok,r.judged,r.proven,r.classes.map(c=>c.ok)]).toEqual([plain.ok,plain.judged,plain.proven,plain.classes.map(c=>c.ok)]);
    });
  });

  describe('how much of the muscle shows, by weight',()=>{
    const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
    const program=readFileSync(new URL('../../src/world/heart/tissue.ts',import.meta.url),'utf8');
    const reader=readFileSync(new URL('../../src/world/heart/read-atlas.ts',import.meta.url),'utf8');

    it('uses the numbers of the heart\'s own program, and fails when the program changes there',()=>{
      // Each term the number uses, read from its own line of src/world/heart/tissue.ts, is held to SHOW; and the
      // whole stretch from the septa's line to the colour's last line (lines 58 to 81) is pinned as it stood when
      // the number was made. Any change there fails here: a term added, taken away or moved may make the number stale.
      const mine={fat:[SHOW.fat.from,SHOW.fat.to],crownR:[SHOW.crownR.from,SHOW.crownR.to,SHOW.crownR.most],crownG:[SHOW.crownG.from,SHOW.crownG.to,SHOW.crownG.most],
        crownB:[SHOW.crownB],regionWMix:[SHOW.regionWMix],darkening:[SHOW.regionZ,SHOW.regionW],lines:24,sha256:SHOW.programSha256};
      const why='src/world/heart/tissue.ts changed between "float sept=" and "diffuseColor.rgb=". Read the change, bring SHOW and muscleShowOf (scar-truth-core.mjs) and the README into line with it, then set the pin again.';
      expect(programTermsOf(program),why).toEqual(mine);
      // Bitten on made-up text, the program's own with one thing changed, no file touched:
      const changed=(a,b)=>{expect(program.split(a).length,a).toBe(2);return programTermsOf(program.replace(a,b));};
      // a number of a term this tool uses;
      expect(changed('smoothstep(.12,.95,hFat+','smoothstep(.12,.90,hFat+').fat).toEqual([.12,.9]);
      expect(changed('smoothstep(.12,.95,hFat+','smoothstep(.12,.90,hFat+').sha256).not.toBe(SHOW.programSha256);
      expect(changed('flesh*=1.-.24*hC.b;','flesh*=1.-.30*hC.b;').crownB).toEqual([.3]);
      expect(changed('*(1.-.61*hR.z)','*(1.-.50*hR.z)').darkening).toEqual([.5,.24]);
      // a number of a term this tool leaves out (the film): the numbers it uses stand, the pin does not;
      const film=changed('vec3(.52,.285,.207),collagen','vec3(.52,.285,.207),collagen*1.5');
      expect({...film,sha256:0}).toEqual({...mine,sha256:0});expect(film.sha256).not.toBe(SHOW.programSha256);
      // a new term laid over the muscle;
      const added=changed('flesh*=1.-.24*hC.b;','flesh*=1.-.24*hC.b;\n      flesh=mix(flesh,vec3(1.),hC.a);');
      expect(added.lines).toBe(25);expect(added.sha256).not.toBe(SHOW.programSha256);
      // a term taken away, or written twice: it cannot be read, and that is said.
      expect(()=>changed('flesh*=1.-.24*hC.b;','')).toThrow(/crown b: found 0 times/);
      expect(()=>changed('flesh*=1.-.24*hC.b;','flesh*=1.-.24*hC.b;flesh*=1.-.24*hC.b;')).toThrow(/crown b: found 2 times/);
      expect(()=>changed('vec3 flesh=mix(muscle,lipid,fat);','vec3 flesh=muscle;')).toThrow(/the fat laid over the muscle: found 0 times/);
      // The weights reach the program as the heart file gives them: no change on the way.
      expect(program.split('hFat=fatWeight;hRest=position;hR=tissueRegion;hC=coronaryCrown;').length).toBe(2);
      expect(reader.split("g.setAttribute('fatWeight',attr(p.attributes._FAT));").length).toBe(2);
      expect(reader.split("const r=p.attributes._REGION;").length).toBe(2);expect(reader.split("const crown=p.attributes._CROWN;").length).toBe(2);
      expect(reader.split("g.setAttribute('coronaryCrown',crown===undefined?").length).toBe(2);expect(reader.split("g.setAttribute('tissueRegion',r===undefined?").length).toBe(2);
      expect(reader.split('a.normalized===true').length).toBe(2);
      // The heart file: a fat weight, four region weights and four crown weights for every point of the drawn mesh.
      const n=model.ext.positions.length/3;
      expect(model.ext.fat).toBeInstanceOf(Float32Array);expect(model.ext.fat.length).toBe(n);
      expect(model.ext.region).toBeInstanceOf(Uint8Array);expect(model.ext.region.length).toBe(4*n);
      expect(model.ext.crown).toBeInstanceOf(Uint8Array);expect(model.ext.crown.length).toBe(4*n);
      expect(SHOW.parts).toBe(5);
    });

    it('works the number out as the program\'s terms say, from the weights at the pixel',()=>{
      // One triangle; the pixel is a quarter of the way to the second corner and half to the third.
      const made={face:Int32Array.of(0,-1),b1:Float32Array.of(.25,0),b2:Float32Array.of(.5,0)},indices=Uint32Array.of(0,1,2);
      const mesh=(fat,region,crown)=>({indices,fat:Float32Array.from(fat),region:Uint8Array.from(region.flat()),crown:Uint8Array.from(crown.flat())});
      const none=[[0,0,0,0],[0,0,0,0],[0,0,0,0]];
      // Nothing laid over the muscle: all of it shows.
      expect(muscleShowOf(made,mesh([0,0,0],none,none))(0)).toBe(1);expect(muscleShowOf(made,mesh([0,0,0],none,none))(1)).toBe(null);
      // Fat at or under the program's first number covers nothing; at or over its second, everything.
      expect(muscleShowOf(made,mesh([.12,.12,.12],none,none))(0)).toBe(1);
      expect(muscleShowOf(made,mesh([.95,.95,1],none,none))(0)).toBe(0);
      // Each term by itself, then all together.
      const w=(a,b,c)=>.25*a+.25*b+.5*c;
      expect(muscleShowOf(made,mesh([.2,.6,.5],none,none))(0)).toBeCloseTo(1-ss(.12,.95,w(.2,.6,.5)),6);
      const c1=[[255,0,0,0],[0,0,0,0],[51,0,0,0]],c2=[[0,102,0,0],[0,0,0,0],[0,0,0,0]],c3=[[0,0,255,0],[0,0,255,0],[0,0,255,0]];
      expect(muscleShowOf(made,mesh([0,0,0],none,c1))(0)).toBeCloseTo(1-.88*ss(.075,.78,w(1,0,.2)),6);
      expect(muscleShowOf(made,mesh([0,0,0],none,c2))(0)).toBeCloseTo(1-.86*ss(.07,.77,w(.4,0,0)),6);
      expect(muscleShowOf(made,mesh([0,0,0],none,c3))(0)).toBeCloseTo(1-.24,6);
      // The fourth crown weight is not a term of the colour: it changes nothing.
      expect(muscleShowOf(made,mesh([0,0,0],none,[[0,0,0,255],[0,0,0,255],[0,0,0,255]]))(0)).toBe(1);
      const rz=[[0,0,255,0],[0,0,0,0],[0,0,0,0]],rw=[[0,0,0,255],[0,0,0,255],[0,0,0,255]];
      expect(muscleShowOf(made,mesh([0,0,0],rz,none))(0)).toBeCloseTo(1-.61*.25,6);
      expect(muscleShowOf(made,mesh([0,0,0],rw,none))(0)).toBeCloseTo((1-.73)*(1-.24),6);
      // The first two region weights colour the muscle itself; they are not cover and change nothing here.
      expect(muscleShowOf(made,mesh([0,0,0],[[255,255,0,0],[255,255,0,0],[255,255,0,0]],none))(0)).toBe(1);
      const all=muscleShowOf(made,mesh([.2,.6,.5],[[0,0,255,51],[0,0,0,0],[0,0,0,0]],[[255,102,255,0],[0,0,255,0],[51,0,255,0]]))(0);
      expect(all).toBeCloseTo((1-ss(.12,.95,w(.2,.6,.5)))*(1-.88*ss(.075,.78,w(1,0,.2)))*(1-.86*ss(.07,.77,w(.4,0,0)))*(1-.24)*(1-.73*w(.2,0,0))*(1-.61*.25)*(1-.24*w(.2,0,0)),6);
      // A mesh without the weights cannot be classed, and says so.
      expect(()=>muscleShowOf(made,{indices,fat:null,region:null,crown:null})).toThrow(/fat weight/);
    });

    it('puts a pixel in one of five equal parts of the number',()=>{
      const part=showPartOf(k=>[0,.1999,.2,.5,.7999,.8,1,null][k]);
      expect([0,1,2,3,4,5,6].map(part)).toEqual(['muscle showing 0 to 0.2','muscle showing 0 to 0.2','muscle showing 0.2 to 0.4','muscle showing 0.4 to 0.6','muscle showing 0.6 to 0.8','muscle showing 0.8 to 1','muscle showing 0.8 to 1']);
      expect(part(7)).toBe(null);
      // On the real heart every pixel of the scar gets a part, and the number stays between 0 and 1.
      const show=muscleShowOf(raster,model.ext),real=showPartOf(show);let n=0;
      for(let k=0;k<W*H;k++){if(raster.face[k]<0||kind(k)!=='scar')continue;n++;const v=show(k);expect(v).toBeGreaterThanOrEqual(0);expect(v).toBeLessThanOrEqual(1);expect(real(k)).toMatch(/^muscle showing /);}
      expect(n).toBeGreaterThan(1000);
    });
  });
});

describe('the readout\'s version',()=>{
  it('knows versions 1 and 2 and stops on any other, saying which it read',()=>{
    expect(READOUT_VERSIONS).toEqual([1,2]);
    expect(readoutVersionOf({version:1})).toEqual({version:1,known:true,words:'the scene\'s readout says version 1, which this instrument knows'});
    // Version 2 (the scene's 56343de, src/core/scene-readout.ts): its keys were read before it was added.
    expect(readoutVersionOf({version:2})).toEqual({version:2,known:true,words:'the scene\'s readout says version 2, which this instrument knows'});
    const three=readoutVersionOf({version:3});
    expect(three.known).toBe(false);expect(three.version).toBe(3);
    expect(three.words).toBe('the scene\'s readout says version 3, and this instrument knows versions 1, 2 only: its keys have not been read for that version');
    // No version at all, a version that is not a number, no readout: not known, and the words say what was read.
    expect(readoutVersionOf({})).toEqual({version:null,known:false,words:'the scene\'s readout gives no version, and this instrument knows versions 1, 2 only: its keys have not been read for that version'});
    expect(readoutVersionOf({version:'2'}).known).toBe(false);expect(readoutVersionOf({version:'2'}).words.startsWith('the scene\'s readout says version "2" (not a number)')).toBe(true);
    expect(readoutVersionOf(null).known).toBe(false);expect(readoutVersionOf({version:1.5}).known).toBe(false);expect(readoutVersionOf({version:0}).known).toBe(false);
  });
  it('takes from the readout only the keys that were read for every version it knows',()=>{
    const tool=readFileSync(new URL('./scar-truth.mjs',import.meta.url),'utf8');
    // The parts taken from the page's readout, in one place. A part added here is to be read in every known version first.
    expect(READOUT_PARTS).toEqual(['version','canvas','heart','camera','frame','floor']);
    expect(tool.split('readout:r?{'+READOUT_PARTS.map(k=>k+':r.'+k).join(',')+'}:null').length).toBe(2);
    // No other part of the readout is named anywhere in the instrument.
    for(const part of ['quality','depthOrder','light','anchors','route','scene','tissue'])
      for(const way of ['r.'+part,'readout.'+part,'readout?.'+part])expect(tool.includes(way),way).toBe(false);
  });
  it('is asked by the instrument before the first picture, and the instrument stops with "cannot judge"',()=>{
    const tool=readFileSync(new URL('./scar-truth.mjs',import.meta.url),'utf8');
    // The version is taken from the page's readout with the other keys.
    expect(tool.split('version:r.version').length).toBe(2);
    // It is printed, and an unknown one stops the run, before any picture is taken.
    const ask=tool.indexOf('readoutVersionOf(before.readout)'),stopAt=tool.indexOf('if(!version.known)stop(version.words)'),first=tool.indexOf('const on=await picture()');
    expect(ask).toBeGreaterThan(0);expect(stopAt).toBeGreaterThan(ask);expect(first).toBeGreaterThan(stopAt);
    expect(tool.includes('say(version.words)')).toBe(true);
  });
});


describe('the fade\'s curve',()=>{
  // The lead's ruling of 4:50 AM, Dec 5: the fade's curve is named in the config of the build that is judged
  // (look.layers.patchFadeCurve, beside patchFadeMm). "linear" is the straight line; "smoothstep" is the smooth step.
  // Any other name, or no key, stops the instrument with "cannot judge". No cut and no band moves.
  const nx=20,ny=15,cells={nx,ny,own:Uint8Array.from({length:nx*ny},(_,i)=>Math.floor(i/nx)===7?1:0),has:Uint8Array.from({length:nx*ny},(_,i)=>i%nx?1:0)};
  it('knows "linear" and "smoothstep", and says which name or no name it read of any other config',()=>{
    expect(Object.keys(FADE_CURVES)).toEqual(['linear','smoothstep']);
    expect(fadeCurveOf({patchFadeMm:6,patchFadeCurve:'linear'})).toEqual({name:'linear',known:true,words:'the fade\'s curve, by the config of this build (look.layers.patchFadeCurve): "linear", which this instrument knows'});
    expect(fadeCurveOf({patchFadeMm:6,patchFadeCurve:'smoothstep'})).toEqual({name:'smoothstep',known:true,words:'the fade\'s curve, by the config of this build (look.layers.patchFadeCurve): "smoothstep", which this instrument knows'});
    // No key: the sentence says the key is not there.
    const none=fadeCurveOf({patchFadeMm:6});
    expect(none.known).toBe(false);expect(none.name).toBe(null);
    expect(none.words).toBe('the config of this build names no curve for the fade (look.layers.patchFadeCurve is not there), and this instrument measures by a named curve only: "linear" or "smoothstep"');
    expect(fadeCurveOf(undefined).words).toBe(none.words);expect(fadeCurveOf(null).known).toBe(false);
    // Another name: the sentence says the name it read.
    const other=fadeCurveOf({patchFadeMm:6,patchFadeCurve:'cosine'});
    expect(other.known).toBe(false);expect(other.name).toBe('cosine');
    expect(other.words).toBe('the config of this build names the fade\'s curve "cosine" (look.layers.patchFadeCurve), and this instrument knows "linear" and "smoothstep" only');
    // Not a name at all, a name in other letters, a name every object has: not known.
    for(const odd of [1,true,null,'','Linear','SMOOTHSTEP','smoothstep ','toString','constructor'])expect(fadeCurveOf({patchFadeCurve:odd}).known,JSON.stringify(odd)).toBe(false);
    expect(fadeCurveOf({patchFadeCurve:null}).words).toBe('the config of this build names the fade\'s curve null (look.layers.patchFadeCurve), and this instrument knows "linear" and "smoothstep" only');
  });
  it('measures the fade by the named curve: the straight line, or the smooth step beside it',()=>{
    const smooth=t=>t*t*(3-2*t);
    // At x = 3.5 the first column (no place) ends at 0.5: 3 mm away of 6, half way. Both curves give a half there.
    expect(rampsOf(cells,{edgeMm:1.5,fadeMm:6,fadeCurve:'linear'})([3.5,7])).toEqual({edge:.5/1.5,fade:.5});
    expect(rampsOf(cells,{edgeMm:1.5,fadeMm:6,fadeCurve:'smoothstep'})([3.5,7])).toEqual({edge:.5/1.5,fade:.5});
    // At 1.5 mm of 6: a quarter by the straight line, 0.15625 by the smooth step. At 4.5 mm: 0.75 and 0.84375.
    for(const [x,t] of [[2,.25],[5,.75],[1.1,.1],[6.2,.95]]){
      expect(rampsOf(cells,{edgeMm:1.5,fadeMm:6,fadeCurve:'linear'})([x,7]).fade,'linear at '+x).toBeCloseTo(t,12);
      expect(rampsOf(cells,{edgeMm:1.5,fadeMm:6,fadeCurve:'smoothstep'})([x,7]).fade,'smoothstep at '+x).toBeCloseTo(smooth(t),12);
    }
    expect(smooth(.25)).toBe(.15625);expect(smooth(.75)).toBe(.84375);
    // Both are nought where the cells with no place begin and full from fadeMm on; the smooth step is never over 1.
    for(const fadeCurve of ['linear','smoothstep']){
      const r=rampsOf(cells,{edgeMm:1.5,fadeMm:6,fadeCurve});
      expect(r([.5,7]).fade,fadeCurve).toBe(0);expect(r([6.5,7]).fade,fadeCurve).toBe(1);expect(r([12,7]).fade,fadeCurve).toBe(1);
      // With no fade width there is no fade, whatever the curve.
      expect(rampsOf(cells,{edgeMm:1.5,fadeCurve})([3.5,7]).fade).toBe(1);
      // The strength is the product still; with no name given for the edge its ramp is the straight line.
      expect(strengthField(cells,{edgeMm:1.5,fadeMm:6,fadeCurve})([2,7])).toBeCloseTo(.5/1.5*r([2,7]).fade,12);
    }
    // The largest gap between the two curves at one distance: 0.096, at 0.211 and 0.789 of the width.
    let gap=0;for(let i=0;i<=1000;i++)gap=Math.max(gap,Math.abs(FADE_CURVES.smoothstep(i/1000)-FADE_CURVES.linear(i/1000)));
    expect(gap).toBeCloseTo(.0962,3);
    // With no name given the measure is the straight line, as every earlier reading was made.
    expect(rampsOf(cells,{edgeMm:1.5,fadeMm:6})([2,7]).fade).toBeCloseTo(.25,12);
    // A name it does not know is never measured by.
    expect(()=>rampsOf(cells,{edgeMm:1.5,fadeMm:6,fadeCurve:'cosine'})).toThrow('no curve named "cosine"');
    expect(()=>strengthField(cells,{edgeMm:1.5,fadeMm:6,fadeCurve:'toString'})).toThrow('no curve named "toString"');
  });
  it('is read by the instrument from the config before the first picture, stops it with "cannot judge", and goes into every strength it works out',()=>{
    const tool=readFileSync(new URL('./scar-truth.mjs',import.meta.url),'utf8');
    // Read from the config of the tree the instrument stands in: the build it judges.
    const ask=tool.indexOf('const curve=fadeCurveOf(M.config.look?.layers)'),stopAt=tool.indexOf('const unnamed=[curve,edgeCurve].filter(c=>!c.known);if(unnamed.length)stop('),first=tool.indexOf('const on=await picture()');
    expect(ask).toBeGreaterThan(0);expect(stopAt).toBeGreaterThan(ask);expect(first).toBeGreaterThan(stopAt);
    expect(tool.includes('say(curve.words)')).toBe(true);
    // After the readout's version, which is printed first.
    expect(ask).toBeGreaterThan(tool.indexOf('say(version.words)'));
    // Every strength and every pair of ramps in the instrument is made with the name: none is left on the straight line by default.
    const made=tool.split(/(?:strengthField|rampsOf)\(cells,/).slice(1);
    expect(made.length).toBe(4);
    for(const m of made)expect(m.startsWith('{edgeMm,fadeMm,fadeCurve:curve.name,'),m.slice(0,60)).toBe(true);
    // The split's note says the curve it measured by, and no longer that both ramps are straight.
    expect(tool.includes('both straight')).toBe(false);
  });
  it('moves no cut and no band',()=>{
    // The bands of strength and the parts of the muscle's show are what they were.
    expect(BAND_NAMES).toEqual(['0 to 0.25','0.25 to 0.5','0.5 to 0.75','0.75 to 1','full (1)']);
    expect([0,.2499,.25,.4999,.5,.7499,.75,.9999,1].map(bandIndexOf)).toEqual([0,0,1,1,2,2,3,3,4]);
    expect(SHOW.parts).toBe(5);
  });
});

describe('the edge\'s curve',()=>{
  // The lead's ruling of 5:23 AM, Dec 5: the config names the curve of each layer's rise from its own edge,
  // "edgeCurve" beside each edgeMm (look.layers.<layer>.edgeCurve). "linear" is the straight line; "smoothstep"
  // is the smooth step. No key, or any other name, stops the instrument with "cannot judge". No cut and no band moves.
  // Rows 3 to 11 are the layer's own: its edge lies at 2.5 and at 11.5. Every cell has a place.
  const nx=20,ny=15,cells={nx,ny,own:Uint8Array.from({length:nx*ny},(_,i)=>{const v=Math.floor(i/nx);return v>=3&&v<=11?1:0;}),has:new Uint8Array(nx*ny).fill(1)};
  it('knows "linear" and "smoothstep" for the layer asked, and says which name or no name it read of any other config',()=>{
    expect(Object.keys(EDGE_CURVES)).toEqual(['linear','smoothstep']);
    const layers={scar:{edgeMm:1.5,edgeCurve:'smoothstep'},channels:{edgeMm:1,edgeCurve:'linear'},patchFadeMm:6};
    expect(edgeCurveOf(layers,'scar')).toEqual({name:'smoothstep',known:true,words:'the curve of the rise from the edge, by the config of this build (look.layers.scar.edgeCurve): "smoothstep", which this instrument knows'});
    expect(edgeCurveOf(layers,'channels')).toEqual({name:'linear',known:true,words:'the curve of the rise from the edge, by the config of this build (look.layers.channels.edgeCurve): "linear", which this instrument knows'});
    // No key beside the layer's edgeMm: the sentence says the key is not there. One layer's key does not stand for another's.
    const none=edgeCurveOf({scar:{edgeMm:1.5},channels:{edgeMm:1,edgeCurve:'smoothstep'}},'scar');
    expect(none.known).toBe(false);expect(none.name).toBe(null);
    expect(none.words).toBe('the config of this build names no curve for the rise from the edge (look.layers.scar.edgeCurve is not there), and this instrument measures by a named curve only: "linear" or "smoothstep"');
    expect(edgeCurveOf(undefined,'scar').words).toBe(none.words);expect(edgeCurveOf({},'scar').known).toBe(false);expect(edgeCurveOf({scar:null},'scar').known).toBe(false);
    // A key that is not beside the layer's edgeMm is not read: not one level up, not the fade's.
    expect(edgeCurveOf({edgeCurve:'smoothstep',patchFadeCurve:'smoothstep',scar:{edgeMm:1.5}},'scar').known).toBe(false);
    // Another name: the sentence says the name it read.
    const other=edgeCurveOf({scar:{edgeMm:1.5,edgeCurve:'cosine'}},'scar');
    expect(other.known).toBe(false);expect(other.name).toBe('cosine');
    expect(other.words).toBe('the config of this build names the curve of the rise from the edge "cosine" (look.layers.scar.edgeCurve), and this instrument knows "linear" and "smoothstep" only');
    for(const odd of [1,true,null,'','Linear','SMOOTHSTEP','smoothstep ','toString','constructor'])expect(edgeCurveOf({scar:{edgeCurve:odd}},'scar').known,JSON.stringify(odd)).toBe(false);
  });
  it('measures the rise by the named curve: the straight line, or the smooth step beside it',()=>{
    const smooth=t=>t*t*(3-2*t);
    // Over 3 mm: at 1.5 mm in, half way, both curves give a half. At 0.75 mm: a quarter and 0.15625. At 2.25 mm: 0.75 and 0.84375.
    for(const [y,t] of [[4,.5],[3.25,.25],[4.75,.75],[2.8,.1],[5.35,.95]]){
      expect(rampsOf(cells,{edgeMm:3,edgeCurve:'linear'})([10,y]).edge,'linear at '+y).toBeCloseTo(t,12);
      expect(rampsOf(cells,{edgeMm:3,edgeCurve:'smoothstep'})([10,y]).edge,'smoothstep at '+y).toBeCloseTo(smooth(t),12);
    }
    for(const edgeCurve of ['linear','smoothstep']){
      const r=rampsOf(cells,{edgeMm:3,fadeMm:6,fadeCurve:'smoothstep',edgeCurve});
      // Nought at the edge itself, full from edgeMm in, never over 1; off the layer's own cells there is no ramp.
      expect(r([10,2.5]).edge,edgeCurve).toBe(0);expect(r([10,5.5]).edge,edgeCurve).toBe(1);expect(r([10,7]).edge,edgeCurve).toBe(1);expect(r([10,2.4]),edgeCurve).toBe(null);
      // The strength is the product still, and the fade keeps its own curve.
      expect(strengthField(cells,{edgeMm:3,fadeMm:6,fadeCurve:'smoothstep',edgeCurve})([2,4])).toBeCloseTo(r([2,4]).edge*smooth(2.5/6),12);
    }
    // With no name given the rise is the straight line, as every earlier reading was made.
    expect(rampsOf(cells,{edgeMm:3})([10,3.25]).edge).toBeCloseTo(.25,12);
    // A name it does not know is never measured by.
    expect(()=>rampsOf(cells,{edgeMm:3,edgeCurve:'cosine'})).toThrow('no curve named "cosine" is known for the rise from the edge');
    expect(()=>strengthField(cells,{edgeMm:3,edgeCurve:'toString'})).toThrow('no curve named "toString"');
  });
  it('is read by the instrument from the config before the first picture, stops it with "cannot judge", and goes into every strength it works out',()=>{
    const tool=readFileSync(new URL('./scar-truth.mjs',import.meta.url),'utf8');
    // Read beside the layer's own edgeMm, in the config of the tree the instrument stands in: the build it judges.
    const ask=tool.indexOf('const edgeCurve=edgeCurveOf(M.config.look?.layers,word)'),first=tool.indexOf('const on=await picture()');
    expect(ask).toBeGreaterThan(0);expect(first).toBeGreaterThan(ask);
    // One stop names every curve the config does not name, so a build that lacks both keys is told of both at once.
    const stopAt=tool.indexOf("const unnamed=[curve,edgeCurve].filter(c=>!c.known);if(unnamed.length)stop(unnamed.map(c=>c.words).join('; and '))");
    expect(stopAt).toBeGreaterThan(ask);expect(first).toBeGreaterThan(stopAt);
    expect(tool.includes('say(edgeCurve.words)')).toBe(true);
    const made=tool.split(/(?:strengthField|rampsOf)\(cells,/).slice(1);
    expect(made.length).toBe(4);
    for(const m of made)expect(m.startsWith('{edgeMm,fadeMm,fadeCurve:curve.name,edgeCurve:edgeCurve.name})'),m.slice(0,80)).toBe(true);
    // No line of the instrument says the edge ramp is straight any more: it says the curve it measured by.
    expect(/edge ramp over \$\{edgeMm\} mm, straight/.test(tool)).toBe(false);
    expect(tool.includes('an edge ramp over ${edgeMm} mm by the curve "${edgeCurve.name}"')).toBe(true);
  });
  it('moves no cut and no band',()=>{
    expect(BAND_NAMES).toEqual(['0 to 0.25','0.25 to 0.5','0.5 to 0.75','0.75 to 1','full (1)']);
    expect([0,.2499,.25,.4999,.5,.7499,.75,.9999,1].map(bandIndexOf)).toEqual([0,0,1,1,2,2,3,3,4]);
    expect(SHOW.parts).toBe(5);
  });
});

describe('the rings of the full band, and the lightness beside the change',()=>{
  // Asked by the lead, 5 December 2026, 6:20 AM MT: a reading, nothing tuned, no verdict changed by it.
  const HEAD='diagnosis, not a verdict: ';
  let s,own,covered,classOf,depth;
  beforeAll(()=>{
    s=strengthField(cells,{edgeMm:STATED.scar.edgeMm});depth=edgeDepthOf(cells);own=[];covered=new Set();
    for(let k=0;k<W*H;k++)if(raster.face[k]>=0&&kind(k)==='scar')own.push(k);
    own.forEach((k,i)=>{if(i%2)covered.add(k);});classOf=k=>covered.has(k)?'covered':'bare';
  });

  it('measures how far inside the layer\'s own edge a place lies, by the same squares as the strength, and does not stop at the edge\'s width',()=>{
    const ramps=rampsOf(cells,{edgeMm:3});let deepest=0;
    for(const k of own){const uv=carry(k).uv,d=depth(uv);
      expect(d).toBeGreaterThanOrEqual(0);expect(ramps(uv).edge).toBeCloseTo(Math.min(1,d/3),9);deepest=Math.max(deepest,d);}
    // The scar is deeper than any edge width asked of it so far: the depth goes on where the ramp stands at 1.
    expect(deepest).toBeGreaterThan(4);
    // Off the layer's own cells there is no depth.
    expect(depth(carry(healthyDeep).uv)).toBe(null);expect(depth([-3,-3])).toBe(null);
  });

  it('cuts the full band in three rings by that depth, the cuts PROVISIONAL and named in mm',()=>{
    expect(RINGS.cutsMm).toEqual([2.5,4]);expect(RINGS.provisional).toBe(true);
    expect([1.5,2.4999,2.5,3.9999,4,7.5].map(mm=>ringIndexOf(mm))).toEqual([0,0,1,1,2,2]);
    expect(ringNames()).toEqual(['ring 1 (under 2.5 mm inside the edge)','ring 2 (2.5 to 4 mm inside the edge)','ring 3 (4 mm inside the edge and deeper)']);
  });

  it('reads the lightness of a pixel as CIE L*, from the picture\'s own red, green and blue',()=>{
    const p=Uint8Array.of(0,0,0,255, 255,255,255,255, 119,119,119,255, 255,0,0,255, 0,0,255,255),L=lightnessOf(p);
    expect(L(0)).toBe(0);expect(L(1)).toBeCloseTo(100,6);
    // The middle grey of the screen's curve, and the two ends of the eye's weighting: red is lighter than blue.
    expect(L(2)).toBeGreaterThan(49.5);expect(L(2)).toBeLessThan(50.5);
    expect(L(3)).toBeCloseTo(53.24,1);expect(L(4)).toBeCloseTo(32.30,1);
  });

  it('gives each band and each ring of each part its pixels, its mean step and its mean lightness on and off',()=>{
    // Off: a grey of 60 on bare pixels, 30 on covered ones. On: the grey lifted by 100 times the strength, and at full strength by less the deeper it lies.
    const off=new Uint8Array(blank),on=new Uint8Array(blank);
    for(const k of own){const base=covered.has(k)?30:60,v=s(carry(k).uv),d=depth(carry(k).uv),lift=v<1?Math.round(100*v):Math.round(100-10*ringIndexOf(d));
      for(let j=0;j<3;j++){off[4*k+j]=base;on[4*k+j]=base+lift;}}
    const step=stepOf(on,off),r=ringsOf(raster,carry,cells,s,depth,step,{classOf,lightOn:lightnessOf(on),lightOff:lightnessOf(off)});
    const rise=riseOf(raster,carry,cells,s,step,{classOf});
    expect(r.own).toBe(own.length);expect(r.parts.map(p=>p.name)).toEqual(['every part together','bare','covered']);
    for(const part of r.parts){
      expect(part.rows.map(x=>x.name)).toEqual([...BAND_NAMES,...ringNames().map(n=>'full (1), '+n)]);
      // The five bands are the verdict's own: the same pixels and the same mean step as the rise counts.
      const bands=part.name==='every part together'?rise.pooled.bands:rise.classes.find(c=>c.name===part.name).bands;
      part.rows.slice(0,5).forEach((row,i)=>{expect(row.pixels,part.name+' '+row.name).toBe(bands[i].pixels);if(row.pixels)expect(row.step).toBeCloseTo(bands[i].mean,9);});
      // The three rings are the full band and nothing else.
      const full=part.rows[4],rings=part.rows.slice(5);
      expect(rings.reduce((n,x)=>n+x.pixels,0)).toBe(full.pixels);
      expect(rings.reduce((n,x)=>n+x.pixels*(x.step??0),0)/full.pixels).toBeCloseTo(full.step,9);
      // The made-up paint: 100, 90, 80 from the first ring to the core.
      rings.forEach((x,i)=>{expect(x.pixels,part.name+' '+x.name).toBeGreaterThan(0);expect(x.step).toBeCloseTo(100-10*i,9);});
    }
    // The lightness: off is the base's own, on is lighter, and the two parts are told apart.
    const L=g=>lightnessOf(Uint8Array.of(g,g,g,255))(0),bare=r.parts[1].rows,cov=r.parts[2].rows;
    expect(bare[5].off).toBeCloseTo(L(60),9);expect(bare[5].on).toBeCloseTo(L(160),9);expect(bare[7].on).toBeCloseTo(L(140),9);
    expect(cov[5].off).toBeCloseTo(L(30),9);expect(cov[6].on).toBeCloseTo(L(120),9);
    // A pixel under a box of the page is left out, as the rise leaves it out; a pixel with no class is in "every part together" only.
    const hid=new Set(own.slice(0,50)),h=ringsOf(raster,carry,cells,s,depth,step,{classOf:k=>k===own[60]?null:classOf(k),under:k=>hid.has(k)?1:0,lightOn:lightnessOf(on),lightOff:lightnessOf(off)});
    expect(h.own).toBe(own.length-50);expect(h.unclassed).toBe(1);
    expect(h.parts.slice(1).reduce((n,p)=>n+p.rows.slice(0,5).reduce((m,x)=>m+x.pixels,0),0)).toBe(own.length-51);
  });

  it('prints them with every line headed as no verdict, the cuts and the lightness named',()=>{
    const off=new Uint8Array(blank),on=new Uint8Array(blank);
    for(const k of own)for(let j=0;j<3;j++){off[4*k+j]=60;on[4*k+j]=60+Math.round(100*s(carry(k).uv));}
    const r=ringsOf(raster,carry,cells,s,depth,stepOf(on,off),{classOf,lightOn:lightnessOf(on),lightOff:lightnessOf(off)}),out=ringLines(r,{own:'the Scar layer',layer:'Scar'});
    for(const l of out)expect(l.startsWith(HEAD),l.slice(0,60)).toBe(true);
    expect(out.length).toBe(2+3*8+1);
    expect(out[0]).toContain(`${own.length} own pixels of the Scar layer`);expect(out[0]).toContain('under 2.5 mm, 2.5 to 4 mm, 4 mm and deeper');expect(out[0]).toContain('PROVISIONAL');
    expect(out[1]).toContain('CIE L*');expect(out[1]).toContain('with Scar on and with Scar off');
    const x=r.parts[1].rows[6],sign=x.on-x.off>=0?'+':'';
    expect(out).toContain(`${HEAD}part "bare", strength full (1), ring 2 (2.5 to 4 mm inside the edge): ${x.pixels} own pixels, mean step ${x.step.toFixed(2)} of 255, lightness off ${x.off.toFixed(2)}, on ${x.on.toFixed(2)} (${sign}${(x.on-x.off).toFixed(2)})`);
    // A ring that holds no pixel says so and gives no mean.
    const none=ringsOf(raster,carry,cells,s,depth,stepOf(on,off),{classOf:()=>'one',under:k=>{const c=carry(k);return c.ok&&cells.isOwn(...c.cell)&&s(c.uv)>=1&&ringIndexOf(depth(c.uv))===2?1:0;},lightOn:lightnessOf(on),lightOff:lightnessOf(off)});
    expect(ringLines(none,{own:'the Scar layer',layer:'Scar'})).toContain(`${HEAD}part "one", strength full (1), ring 3 (4 mm inside the edge and deeper): 0 own pixels`);
    expect(out.at(-1)).toBe(HEAD+'no cut is moved by these figures and no verdict is taken from them');
  });

  // Asked by the lead, 5 December 2026, 6:37 AM MT: the scar's own strength told from the ground it lies on. For each
  // pixel the light of the picture with the layer on over its light with the layer off, and the middle value of that
  // share in every row. A mean lightness cannot tell them apart: with the layer off the ground under the full band is darker.
  it('reads the light of a pixel as linear luminance from sRGB, the same light the lightness is made of',()=>{
    const p=Uint8Array.of(0,0,0,255, 255,255,255,255, 119,119,119,255, 255,0,0,255, 0,0,255,255, 10,10,10,255),Y=lightOf(p),L=lightnessOf(p);
    expect(Y(0)).toBe(0);expect(Y(1)).toBeCloseTo(1,9);expect(Y(2)).toBeCloseTo(.1845,3);expect(Y(3)).toBeCloseTo(.2126,9);expect(Y(4)).toBeCloseTo(.0722,9);
    for(const k of [1,2,3,4])expect(116*Math.cbrt(Y(k))-16).toBeCloseTo(L(k),9);
    // The floor: a light too small to divide by. This tool's own choice, PROVISIONAL: the light of the grey 10 of 255.
    expect(SHARE.provisional).toBe(true);expect(SHARE.floorGrey).toBe(10);expect(SHARE.floor).toBeCloseTo(Y(5),12);expect(SHARE.floor).toBeCloseTo(10/255/12.92,12);
  });

  it('takes the middle value, which one wild pixel does not move',()=>{
    expect(middleOf([])).toBe(null);expect(middleOf([3])).toBe(3);expect(middleOf([5,1,3])).toBe(3);expect(middleOf([4,1,3,2])).toBe(2.5);
    expect(middleOf([2,2,2,2,900])).toBe(2);
    const v=[3,1,2];middleOf(v);expect(v).toEqual([3,1,2]);
  });

  it('gives each row the middle share of light on over off, and counts the pixels too dark to divide by',()=>{
    // The same made-up paint as above: off a grey of 60 on bare pixels and 30 on covered ones; on, the grey lifted.
    const off=new Uint8Array(blank),on=new Uint8Array(blank);
    for(const k of own){const base=covered.has(k)?30:60,v=s(carry(k).uv),d=depth(carry(k).uv),lift=v<1?Math.round(100*v):Math.round(100-10*ringIndexOf(d));
      for(let j=0;j<3;j++){off[4*k+j]=base;on[4*k+j]=base+lift;}}
    const ask=(on,off,more={})=>ringsOf(raster,carry,cells,s,depth,stepOf(on,off),{classOf,lightOn:lightnessOf(on),lightOff:lightnessOf(off),shareOn:lightOf(on),shareOff:lightOf(off),...more});
    const r=ask(on,off),Y=g=>lightOf(Uint8Array.of(g,g,g,255))(0),bare=r.parts[1].rows,cov=r.parts[2].rows;
    expect(r.floor).toBe(SHARE.floor);
    // In a ring every pixel of a part has one grey off and one on: the middle share is that one share.
    for(const i of [0,1,2]){
      expect(bare[5+i].share).toEqual({middle:expect.closeTo(Y(160-10*i)/Y(60),9),pixels:bare[5+i].pixels,left:0});
      expect(cov[5+i].share.middle).toBeCloseTo(Y(130-10*i)/Y(30),9);
    }
    // The same paint on a darker ground is a larger share: the share tells the ground from the paint, the step does not.
    expect(cov[5].share.middle).toBeGreaterThan(bare[5].share.middle);expect(cov[5].step).toBeCloseTo(bare[5].step,9);
    // The full band holds its three rings' pixels, and all parts together hold both parts'.
    expect(bare[4].share.pixels).toBe(bare[5].share.pixels+bare[6].share.pixels+bare[7].share.pixels);
    expect(r.parts[0].rows[4].share.pixels).toBe(bare[4].share.pixels+cov[4].share.pixels);
    // One wild pixel does not move the middle; it moves the mean step.
    const ring1=own.filter(k=>!covered.has(k)&&s(carry(k).uv)>=1&&ringIndexOf(depth(carry(k).uv))===0),wild=new Uint8Array(on);
    expect(ring1.length).toBeGreaterThan(4);for(let j=0;j<3;j++)wild[4*ring1[0]+j]=255;
    const w=ask(wild,off).parts[1].rows[5];expect(w.share.middle).toBeCloseTo(bare[5].share.middle,9);expect(w.step).toBeGreaterThan(bare[5].step);
    // A pixel whose light with the layer off is under the floor is left out of the share and counted; at the floor it is kept.
    const dark=new Uint8Array(off);for(let j=0;j<3;j++){dark[4*ring1[0]+j]=0;dark[4*ring1[1]+j]=9;dark[4*ring1[2]+j]=10;}
    const d=ask(on,dark).parts[1].rows[5];
    expect(d.pixels).toBe(bare[5].pixels);expect(d.share.left).toBe(2);expect(d.share.pixels).toBe(bare[5].pixels-2);
    expect(Number.isFinite(d.share.middle)).toBe(true);
    // Another floor can be asked for by name, and none left over is no middle at all.
    const high=ask(on,off,{floor:2}).parts[1].rows[5];expect(high.share).toEqual({middle:null,pixels:0,left:bare[5].pixels});
    // Without the two lights no share is made, as before.
    expect(ringsOf(raster,carry,cells,s,depth,stepOf(on,off),{classOf,lightOn:lightnessOf(on),lightOff:lightnessOf(off)}).parts[1].rows[5].share).toBe(null);
  });

  it('prints the share beside each row, with the floor named PROVISIONAL and the pixels left out',()=>{
    const off=new Uint8Array(blank),on=new Uint8Array(blank);
    for(const k of own)for(let j=0;j<3;j++){off[4*k+j]=60;on[4*k+j]=60+Math.round(100*s(carry(k).uv));}
    const full=own.filter(k=>s(carry(k).uv)>=1&&ringIndexOf(depth(carry(k).uv))===1&&classOf(k)==='bare');for(let j=0;j<3;j++)off[4*full[0]+j]=0;
    const r=ringsOf(raster,carry,cells,s,depth,stepOf(on,off),{classOf,lightOn:lightnessOf(on),lightOff:lightnessOf(off),shareOn:lightOf(on),shareOff:lightOf(off)}),out=ringLines(r,{own:'the Scar layer',layer:'Scar'});
    for(const l of out)expect(l.startsWith(HEAD),l.slice(0,60)).toBe(true);
    expect(out.length).toBe(3+3*8+1);
    expect(out[2]).toBe(`${HEAD}the share is, for each pixel, the light of the picture with Scar on over its light with Scar off, the light being linear luminance from sRGB (0 black to 1 white); each row gives the middle value of its pixels' shares; a pixel whose light with Scar off is under ${SHARE.floor.toFixed(6)} (the light of the grey ${SHARE.floorGrey} of 255) is left out of the share and counted; this floor is PROVISIONAL and this tool's own choice`);
    const x=r.parts[1].rows[6],sign=x.on-x.off>=0?'+':'';
    expect(x.share.left).toBe(1);
    expect(out).toContain(`${HEAD}part "bare", strength full (1), ring 2 (2.5 to 4 mm inside the edge): ${x.pixels} own pixels, mean step ${x.step.toFixed(2)} of 255, lightness off ${x.off.toFixed(2)}, on ${x.on.toFixed(2)} (${sign}${(x.on-x.off).toFixed(2)}), share of light on over off: middle value ${x.share.middle.toFixed(3)} over ${x.share.pixels} pixels, 1 left out`);
    expect(out.at(-1)).toBe(HEAD+'no cut is moved by these figures and no verdict is taken from them');
    // The instrument hands both lights over.
    const tool=readFileSync(new URL('./scar-truth.mjs',import.meta.url),'utf8');
    expect(tool.includes('shareOn:lightOf(on),shareOff:lightOf(off)')).toBe(true);
  });

  it('is asked of the instrument with --rings, which gives no verdict and moves nothing in the rise',()=>{
    const tool=readFileSync(new URL('./scar-truth.mjs',import.meta.url),'utf8');
    expect(tool.includes("rings=process.argv.includes('--rings')")).toBe(true);
    expect(tool.includes('ringLines(ringsOf(raster,carry,cells,')).toBe(true);
    // The rule's own numbers stay where they were.
    expect(riseOf.toString().includes('least=20,slack=.15')).toBe(true);expect(riseOf.toString().includes('unjudgedMost=.25')).toBe(true);
  });
});

describe('a layer the screen does not hold',()=>{
  // Ruled by the lead, 5 December 2026, 6:20 AM MT: FI-2 does not carry the channels (kit/02A-SCREENS.md lines 111 to 113), so
  // asking it for them is not a FAIL of the product. The config of the judged build says which states hold which layers
  // (heart.layers.<layer>.states) and which state a screen asks for (screens[].heartState). This tool builds no table of its own.
  const made={screens:[{code:'FI-1',heartState:'rest'},{code:'FI-2',heartState:'scar'},{code:'FI-3',heartState:'channels'},{code:'XX-1'}],
    heart:{layers:{about:'words',scar:{states:['scar','channels','wave']},channels:{states:['channels','wave']}}}};
  const text=JSON.stringify(made,null,2),lineOf=needle=>text.slice(0,text.indexOf(needle)).split('\n').length;

  it('reads from the config whether the screen\'s state holds the layer',()=>{
    const no=layerOnScreenOf(made,'FI-2','channels');
    expect([no.says,no.holds,no.state,no.states]).toEqual([true,false,'scar',['channels','wave']]);
    expect(no.words).toBe('the config of this build gives the screen FI-2 the state "scar" (screens[code FI-2].heartState), and that state does not hold the channels layer (heart.layers.channels.states: channels, wave)');
    const yes=layerOnScreenOf(made,'FI-3','channels');
    expect([yes.says,yes.holds,yes.state]).toEqual([true,true,'channels']);
    expect(yes.words).toBe('the config of this build gives the screen FI-3 the state "channels" (screens[code FI-3].heartState), and that state holds the channels layer (heart.layers.channels.states: channels, wave)');
    expect(layerOnScreenOf(made,'FI-2','scar').holds).toBe(true);
    // The plain tissue: a state in neither list.
    expect(layerOnScreenOf(made,'FI-1','scar').holds).toBe(false);expect(layerOnScreenOf(made,'FI-1','channels').holds).toBe(false);
  });

  it('names the config\'s own lines when it is given the config\'s text',()=>{
    const no=layerOnScreenOf(made,'FI-2','channels',text);
    expect(no.lines.state).toBe(lineOf('"heartState": "scar"'));
    expect(no.lines.states).toBe(text.slice(0,text.indexOf('"states"',text.indexOf('"channels": {'))).split('\n').length);
    expect(no.words).toBe(`the config of this build gives the screen FI-2 the state "scar" (config/showcase.json line ${no.lines.state}: screens[code FI-2].heartState), and that state does not hold the channels layer (line ${no.lines.states}: heart.layers.channels.states: channels, wave)`);
    // The scar's own list is not taken for the channels'.
    expect(layerOnScreenOf(made,'FI-2','scar',text).lines.states).toBe(text.slice(0,text.indexOf('"states"',text.indexOf('"scar": {'))).split('\n').length);
    // A text that is not this config's gives no line, and the words go without one.
    expect(layerOnScreenOf(made,'FI-2','channels','{}').lines).toEqual({state:null,states:null});
    expect(layerOnScreenOf(made,'FI-2','channels','{}').words).toBe(layerOnScreenOf(made,'FI-2','channels').words);
  });

  it('finds the screen\'s line in an entry that holds braces in its words, as the product\'s config does',()=>{
    // MEASURED on the build of 3512f71, 5 December 2026: every screen has "pattern": "case/{case}/...", and the first
    // cut of this reader took the brace in it for the entry's end, so the screen's line went unnamed.
    const braces={screens:[{code:'FI-1',pattern:'case/{case}/a/',heartState:'rest',view:'a'},{code:'FI-2',pattern:'case/{case}/b/',heartState:'scar',view:'b'},
      {heartState:'channels',pattern:'case/{case}/c/',code:'FI-3'}],heart:made.heart,films:{one:{code:'F-1',heartState:'wave'}}};
    const t=JSON.stringify(braces,null,2),rows=t.split('\n'),row=(code)=>layerOnScreenOf(braces,code,'channels',t).lines.state;
    expect(rows[row('FI-2')-1].trim()).toBe('"heartState": "scar",');
    expect(rows[row('FI-1')-1].trim()).toBe('"heartState": "rest",');
    // The key before the code, in the same entry.
    expect(rows[row('FI-3')-1].trim()).toBe('"heartState": "channels",');
    expect(layerOnScreenOf(braces,'FI-2','channels',t).words).toContain(`(config/showcase.json line ${row('FI-2')}: screens[code FI-2].heartState)`);
    // A line that does not carry the state the config gave is not named: here the text is another config's.
    const other=t.replace('"heartState": "scar"','"heartState": "rest"');
    expect(layerOnScreenOf(braces,'FI-2','channels',other).lines.state).toBe(null);
  });

  it('says so when the config does not say, and guesses nothing',()=>{
    for(const [c,screen,why] of [
      [{screens:made.screens},'FI-2','heart.layers.channels.states is not there'],
      [{screens:made.screens,heart:{layers:{channels:{states:'channels'}}}},'FI-2','heart.layers.channels.states is not there'],
      [{heart:made.heart},'FI-2','it lists no screens'],
      [made,'FI-9','it names no screen FI-9'],
      [made,'XX-1','it gives the screen XX-1 no heartState'],
      [made,undefined,'the page names no screen'],
      [null,'FI-2','it lists no screens']]){
      const r=layerOnScreenOf(c,screen,'channels');
      expect(r.says,why).toBe(false);expect(r.holds).toBe(null);
      expect(r.words).toBe('the config of this build does not say whether this screen holds the channels layer: '+why);
    }
  });

  it('prints NOT ON THIS SCREEN with the state and the config\'s line',()=>{
    const no=layerOnScreenOf(made,'FI-2','channels',text);
    expect(notOnScreenLine(no,{layer:'Channels',mark:'scar'})).toBe(`NOT ON THIS SCREEN: ${no.words}; the page marks no "channels" (data-tissue-layers: "scar"). Nothing was judged`);
    expect(notOnScreenLine(no,{layer:'Channels',mark:null})).toBe(`NOT ON THIS SCREEN: ${no.words}; the page marks no "channels" (data-tissue-layers: not there). Nothing was judged`);
    // It is said only of a screen whose state does not hold the layer.
    expect(()=>notOnScreenLine(layerOnScreenOf(made,'FI-3','channels'),{layer:'Channels',mark:'scar'})).toThrow();
    expect(()=>notOnScreenLine(layerOnScreenOf({},'FI-3','channels'),{layer:'Channels',mark:'scar'})).toThrow();
  });

  it('leaves with the cannot-judge code only when the page marks no such layer and the config says the screen does not hold it',()=>{
    const tool=readFileSync(new URL('./scar-truth.mjs',import.meta.url),'utf8');
    const ask=tool.indexOf("const onScreen=layerOnScreenOf(M.config,before.screen,word,readFileSync(new URL('../../config/showcase.json',import.meta.url),'utf8'))");
    const leave=tool.indexOf("if(!drawn.ok&&onScreen.says&&!onScreen.holds)leave(notOnScreenLine(onScreen,{layer,mark:drawn.mark}))");
    const first=tool.indexOf('const on=await picture()'),curves=tool.indexOf('const curve=fadeCurveOf(M.config.look?.layers)');
    expect(ask).toBeGreaterThan(0);expect(leave).toBeGreaterThan(ask);
    // Before any curve is asked for and before any picture: a screen without the layer needs neither.
    expect(curves).toBeGreaterThan(leave);expect(first).toBeGreaterThan(leave);
    expect(tool.includes("leave=line=>{say(line);process.exit(2);}")).toBe(true);
    expect(tool.includes('say(onScreen.words)')).toBe(true);
    // Where the state holds the layer and the page marks none, it FAILS as before: the judge is still told what the page marked.
    expect(tool.includes('judge({changed,unsteady,switched,carry,raster,cells,mirror,marked:drawn.ok,')).toBe(true);
  });
});
