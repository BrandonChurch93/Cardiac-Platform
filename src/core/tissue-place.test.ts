import {describe,expect,it} from 'vitest';
import {registerExterior} from '../engine/registration/surface.mjs';
import config from '../../config/showcase.json';
import placedFile from './placed-cells.json';
import {insideMm,patchCurve,patchFade,placedVertices} from './tissue-place';
import {placeCells} from './tissue-cells';
import {chartFrame,chartPlace,inBox} from './tissue-chart';
import {muscle} from './tissue-mesh.fixture';

/** A flat strip of squares, each cut in two faces: `columns` squares along x, one square high, `step` mm a square. */
function strip(columns:number,step=1){
  const positions=new Float32Array((columns+1)*2*3),indices=new Uint32Array(columns*6);
  for(let i=0;i<=columns;i++){positions.set([i*step,0,0],6*i);positions.set([i*step,step,0],6*i+3);}
  for(let i=0;i<columns;i++)indices.set([2*i,2*i+2,2*i+1, 2*i+1,2*i+2,2*i+3],6*i);
  return {positions,indices};
}

describe('how far inside the chart\'s patch a vertex is',()=>{
  it('asks the registration of every vertex in the pin\'s box, and of no other',()=>{
    const frame=chartFrame({originMm:[0,0,0],normalDirection:[0,0,1],chartOrigin:[0,0],xyzBoundsMm:[[0,2],[0,1],[-1,1]]}),{positions}=strip(4),asked:number[][]=[];
    const placed=placedVertices({fromRest:p=>{asked.push(p);return {ok:p[0]>=1};}},positions,frame);
    expect(asked.length).toBe(6);expect(asked.every(p=>inBox(frame,p as [number,number,number]))).toBe(true);
    expect([...placed]).toEqual([0,0,1,1,1,1,0,0,0,0]);
  });
  // A chart laid flat on x and y, a cell a millimetre, its first cell at the origin: a place at rest (x, y, 0) falls on the chart at (x, y).
  const flat=(box:number)=>chartFrame({originMm:[0,0,0],normalDirection:[0,0,1],chartOrigin:[0,0],xyzBoundsMm:[[-box,box],[-box,box],[-1,1]]});
  /** A chart `size` cells square, every cell with a place but those named. */
  const chart=(size:number,...none:[number,number][])=>{const has=new Uint8Array(size*size).fill(1);for(const [u,v] of none)has[u+size*v]=0;return {width:size,height:size,has};};
  const at=(...places:[number,number][])=>Float32Array.from(places.flatMap(([x,y])=>[x,y,0]));
  it('is nought on a cell with no place, and elsewhere the straight distance on the chart to the nearest one, at the patch\'s edge or inside it',()=>{
    // One cell with no place inside the patch, at (15, 15): it reaches half a cell each way.
    const cells=chart(30,[15,15]),positions=at([15,15],[15.4,15.4],[15.6,15],[17,15],[17,17],[15,12]),inside=insideMm(positions,new Uint8Array(6).fill(1),cells,99,flat(40));
    expect(inside[0]).toBe(0);expect(inside[1]).toBe(0);
    expect(inside[2]).toBeCloseTo(.1,6);expect(inside[3]).toBeCloseTo(1.5,6);expect(inside[4]).toBeCloseTo(Math.hypot(1.5,1.5),6);expect(inside[5]).toBeCloseTo(2.5,6);
    // Beyond the chart no cell has a place: the chart's own edge is an edge of the patch.
    const edge=insideMm(at([0,15],[1,15],[15,28.25],[29,29]),new Uint8Array(4).fill(1),chart(30),99,flat(40));
    expect(edge[0]).toBeCloseTo(.5,6);expect(edge[1]).toBeCloseTo(1.5,6);expect(edge[2]).toBeCloseTo(1.25,6);expect(edge[3]).toBeCloseTo(.5,6);
  });
  it('is nought on a vertex the registration refuses, wherever it lies, and no more than the reach',()=>{
    const cells=chart(30,[15,15]),positions=at([20,15],[20,15],[18,15],[15,15]),placed=Uint8Array.from([1,0,1,0]);
    expect([...insideMm(positions,placed,cells,3,flat(40))]).toEqual([3,0,2.5,0]);
    // A reach of nothing: every vertex is at nought.
    expect([...insideMm(positions,placed,cells,0,flat(40))]).toEqual([0,0,0,0]);
  });
  it('on the pinned heart: the survey\'s cells and the registration, vertex by vertex, worked again here over the whole chart',async()=>{
    const {positions,indices}=muscle(),reg=await registerExterior({positions,indices}),frame=chartFrame(),reach=config.look.layers.patchFadeMm,cells=placeCells();
    const placed=placedVertices(reg,positions,frame),inside=insideMm(positions,placed,cells,reach,frame);
    // The cells with no place, and a ring of cells beyond the chart as wide as the reach: the test's own list, from the file's rows.
    const ring=Math.ceil(reach)+1,none:[number,number][]=[];
    for(let v=-ring;v<cells.height+ring;v++)for(let u=-ring;u<cells.width+ring;u++)
      if(u<0||v<0||u>=cells.width||v>=cells.height||placedFile.rows[v][u]==='.')none.push([u,v]);
    let placedCount=0,deep=0,onNoPlace=0,between=0;
    for(let i=0;i<placed.length;i++){
      const p:[number,number,number]=[positions[3*i],positions[3*i+1],positions[3*i+2]];
      // The registration's own answer, asked again here, vertex by vertex.
      expect(placed[i]===1).toBe(inBox(frame,p)&&reg.fromRest(p).ok);
      if(!placed[i]){expect(inside[i]).toBe(0);continue;}
      placedCount++;
      const [x,y]=chartPlace(frame,p);let best=reach;
      for(const [u,v] of none){const d=Math.hypot(Math.max(Math.abs(x-u)-.5,0),Math.max(Math.abs(y-v)-.5,0));if(d<best)best=d;}
      expect(inside[i],`vertex ${i}`).toBeCloseTo(best,4);
      if(inside[i]===reach)deep++;else if(inside[i]===0)onNoPlace++;else between++;
    }
    // The pinned heart has all of these: the checks above are not empty.
    expect(placedCount).toBeGreaterThan(0);expect(deep).toBeGreaterThan(0);expect(onNoPlace).toBeGreaterThan(0);expect(between).toBeGreaterThan(0);
    // THE NAMED LIMIT of this way: a face with a refused corner is painted, falling toward nought at that corner.
    let falling=0;
    for(let f=0;f<indices.length;f+=3){const v=[indices[f],indices[f+1],indices[f+2]];if(v.some(i=>!placed[i])&&v.some(i=>inside[i]>0))falling++;}
    expect(falling).toBeGreaterThan(0);
  },60000);
  it('the fade is nought at nought, full from the fade\'s width, and never falls on the way, by either curve the config may name',()=>{
    for(const curve of ['smoothstep','linear'] as const){
      expect(patchFade(0,6,curve)).toBe(0);expect(patchFade(6,6,curve)).toBe(1);expect(patchFade(9,6,curve)).toBe(1);expect(patchFade(3,6,curve)).toBeCloseTo(.5,12);
      let last=0;for(let mm=0;mm<=7;mm+=.05){const s=patchFade(mm,6,curve);expect(s).toBeGreaterThanOrEqual(last);last=s;}
      expect(patchFade(0,0,curve)).toBe(0);expect(patchFade(.1,0,curve)).toBe(1);
    }
    // A quarter of the way: the straight curve is a quarter, the smooth step t*t*(3-2t).
    expect(patchFade(1.5,6,'linear')).toBeCloseTo(.25,12);expect(patchFade(1.5,6,'smoothstep')).toBeCloseTo(.25*.25*(3-2*.25),12);
  });
  it('knows the two names and no other; the config names one of them',()=>{
    expect(patchCurve('smoothstep')).toBe('smoothstep');expect(patchCurve('linear')).toBe('linear');
    for(const name of ['cubic','',undefined,null,'Smoothstep','toString'])expect(patchCurve(name),String(name)).toBeNull();
    expect(patchCurve(config.look.layers.patchFadeCurve)).not.toBeNull();
  });
});
