import {describe,expect,it} from 'vitest';
import {inspectWall} from '../engine/index.mjs';
import {caseMap,deadCells} from './tissue-wall';
import type {Wall} from './tissue-map';

const CASE='c-0417';
describe('the tissue map of the case the heart carries',()=>{
  it('is made from the engine\'s own wall, one texel a cell',()=>{
    const wall=inspectWall(CASE) as unknown as Wall,map=caseMap(CASE)!;
    expect([map.width,map.height]).toEqual([wall.dimensions[0],wall.dimensions[1]]);
    expect(map.data.length).toBe(map.width*map.height*4);
  });
  it('is null for a case the engine holds no wall for: no layer is drawn then',()=>{
    expect(caseMap('no-such-case')).toBeNull();expect(caseMap('')).toBeNull();
  });
  it('takes the scar\'s base as data, one value a cell: a cell the base leaves out is no scar cell',()=>{
    const wall=inspectWall(CASE) as unknown as Wall,cells=wall.dimensions[0]*wall.dimensions[1];
    const dead=deadCells(wall);expect(dead.length).toBe(cells);
    // The provisional base is the cells the engine leaves dead, no more.
    const outer=(wall.dimensions[2]-1)*cells,wrong:number[]=[];
    for(let i=0;i<cells;i++)if((dead[i]===1)!==(wall.tissue[outer+i]===0))wrong.push(i);
    expect(wrong).toEqual([]);
    // With an empty base no cell is a scar cell; the channels are untouched.
    const none=caseMap(CASE,()=>new Uint8Array(cells))!,all=caseMap(CASE)!;
    let scar=0,scarAll=0,channelsDiffer=0;
    for(let i=0;i<cells;i++){scar+=none.data[i*4]>0?1:0;scarAll+=all.data[i*4]>0?1:0;for(let c=1;c<4;c++)if(none.data[i*4+c]!==all.data[i*4+c])channelsDiffer++;}
    expect(scar).toBe(0);expect(scarAll).toBeGreaterThan(0);expect(channelsDiffer).toBe(0);
  });
});
