import {describe,expect,it} from 'vitest';
import {registerExterior} from '../engine/registration/surface.mjs';
import {insideMm,patchFade,placedVertices} from './tissue-place';
import {chartFrame,inBox} from './tissue-chart';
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
  it('is 0 on a vertex with no place and on every vertex of a face that touches one, and grows along the edges from there',()=>{
    const {positions,indices}=strip(8),placed=new Uint8Array(18).fill(1);placed[0]=placed[1]=0;
    const inside=insideMm(positions,indices,placed,99);
    // The first square touches the vertices with no place: its other two corners are the rim.
    expect([...inside.subarray(0,4)]).toEqual([0,0,0,0]);
    for(let i=2;i<=8;i++){expect(inside[2*i]).toBeCloseTo(i-1,6);expect(inside[2*i+1]).toBeCloseTo(i-1,6);}
  });
  it('is no more than the reach, and an island with no edge to its rim is at the reach',()=>{
    const {positions,indices}=strip(8),placed=new Uint8Array(18).fill(1);placed[0]=placed[1]=0;
    const inside=insideMm(positions,indices,placed,3);
    expect(Math.max(...inside)).toBe(3);expect(inside[16]).toBe(3);
    expect([...insideMm(positions,indices,new Uint8Array(18).fill(1),5)]).toEqual(new Array(18).fill(5));
    expect([...insideMm(positions,indices,new Uint8Array(18),5)]).toEqual(new Array(18).fill(0));
  });
  it('on the pinned heart: only placed vertices are inside, a face that touches tissue with no place is 0 all over, and the number never jumps',async()=>{
    const {positions,indices}=muscle(),reg=await registerExterior({positions,indices}),frame=chartFrame(),reach=6;
    const placed=placedVertices(reg,positions,frame),inside=insideMm(positions,indices,placed,reach);
    let placedCount=0,deep=0,touching=0,whole=0;
    for(let i=0;i<placed.length;i++){
      const p:[number,number,number]=[positions[3*i],positions[3*i+1],positions[3*i+2]];
      // The registration's own answer, asked again here, vertex by vertex.
      expect(placed[i]===1).toBe(inBox(frame,p)&&reg.fromRest(p).ok);
      if(placed[i])placedCount++;else expect(inside[i]).toBe(0);
      expect(inside[i]).toBeGreaterThanOrEqual(0);expect(inside[i]).toBeLessThanOrEqual(reach);if(inside[i]===reach)deep++;
    }
    const length=(a:number,b:number)=>Math.hypot(positions[3*a]-positions[3*b],positions[3*a+1]-positions[3*b+1],positions[3*a+2]-positions[3*b+2]);
    for(let f=0;f<indices.length;f+=3){
      const v=[indices[f],indices[f+1],indices[f+2]],count=v.reduce((s,i)=>s+placed[i],0);
      if(count<3){if(count>0)touching++;for(const i of v)expect(inside[i],`face ${f/3}`).toBe(0);continue;}
      whole++;
      // Along an edge of a face inside the patch the number changes by no more than the edge's length: a smooth fade, no step.
      for(let k=0;k<3;k++){const a=v[k],b=v[(k+1)%3];expect(Math.abs(inside[a]-inside[b])).toBeLessThanOrEqual(length(a,b)+1e-4);}
    }
    // The pinned heart has all of these: the checks above are not empty.
    expect(placedCount).toBeGreaterThan(0);expect(deep).toBeGreaterThan(0);expect(touching).toBeGreaterThan(0);expect(whole).toBeGreaterThan(0);
  },30000);
  it('the fade is 0 on the rim, 1 from the fade\'s width in, and never falls on the way',()=>{
    expect(patchFade(0,6)).toBe(0);expect(patchFade(6,6)).toBe(1);expect(patchFade(9,6)).toBe(1);expect(patchFade(3,6)).toBeCloseTo(.5,12);
    let last=0;for(let mm=0;mm<=7;mm+=.05){const s=patchFade(mm,6);expect(s).toBeGreaterThanOrEqual(last);last=s;}
    expect(patchFade(0,0)).toBe(0);expect(patchFade(.1,0)).toBe(1);
  });
});
