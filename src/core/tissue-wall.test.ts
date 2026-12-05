import {describe,expect,it} from 'vitest';
import {inspectWall} from '../engine/index.mjs';
import placed from '../../tools/anchor-sites/placed-cells.json';
import {SCAR_LETTER,caseMap,scarCells} from './tissue-wall';
import {CHANNELS,type Wall} from './tissue-map';

const CASE='c-0417';
const wall=()=>inspectWall(CASE) as unknown as Wall;
describe('the tissue map of the case the heart carries',()=>{
  it('is made from the engine\'s own wall, one texel a cell',()=>{
    const w=wall(),map=caseMap(CASE)!;
    expect([map.width,map.height]).toEqual([w.dimensions[0],w.dimensions[1]]);
    expect(map.data.length).toBe(map.width*map.height*4);
  });
  it('is null for a case the engine holds no wall for: no layer is drawn then',()=>{
    expect(caseMap('no-such-case')).toBeNull();expect(caseMap('')).toBeNull();
  });
  it('a scar cell is dead, has a place and lies where the survey\'s letter says; no other cell is one',()=>{
    const w=wall(),[width,height,layers]=w.dimensions,cells=width*height,outer=(layers-1)*cells,base=scarCells(w),wrong:number[]=[];
    expect(base.length).toBe(cells);
    // Worked out again here from the two sources, cell by cell. Which cells have a place and where they lie is the survey's
    // data and the survey's test; nothing of that is tested here.
    expect(Object.keys(placed.letters)).toContain(SCAR_LETTER);
    for(let i=0;i<cells;i++){const is=w.tissue[outer+i]===0&&placed.rows[Math.floor(i/width)][i%width]===SCAR_LETTER;if((base[i]===1)!==is)wrong.push(i);}
    expect(wrong).toEqual([]);expect(base.some(v=>v===1)).toBe(true);
  });
  it('the map shows the scar on the scar\'s cells that no channel has, and on no other cell',()=>{
    const w=wall(),[width,height,layers]=w.dimensions,cells=width*height,outer=(layers-1)*cells,base=scarCells(w),map=caseMap(CASE)!,wrong:number[]=[];
    for(let i=0;i<cells;i++){
      const channel=w.channel[outer+i],own=base[i]===1&&!(channel>=1&&channel<=CHANNELS);
      if(map.member(0,i%width,Math.floor(i/width))!==own||(map.data[i*4]>0)!==own)wrong.push(i);
    }
    expect(wrong).toEqual([]);
  });
  it('takes the base as data: with another base the scar is other cells, and the channels are untouched',()=>{
    const cells=wall().dimensions[0]*wall().dimensions[1];
    const none=caseMap(CASE,()=>new Uint8Array(cells))!,all=caseMap(CASE)!;
    let scar=0,channelsDiffer=0;
    for(let i=0;i<cells;i++){scar+=none.data[i*4]>0?1:0;for(let c=1;c<4;c++)if(none.data[i*4+c]!==all.data[i*4+c])channelsDiffer++;}
    expect(scar).toBe(0);expect(channelsDiffer).toBe(0);
  });
  it('makes no map when the survey\'s data is not of this wall\'s chart',()=>{
    const w=wall();
    expect(()=>scarCells(w,{dimensions:[w.dimensions[0]+1,w.dimensions[1]],rows:placed.rows})).toThrow();
    expect(()=>scarCells(w,{dimensions:placed.dimensions,rows:placed.rows.slice(1)})).toThrow();
    expect(caseMap(CASE,()=>{throw Error('no base');})).toBeNull();
  });
});
