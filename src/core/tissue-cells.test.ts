import {describe,expect,it} from 'vitest';
import placed from './placed-cells.json';
import {NO_PLACE_LETTER,placeCells,placedCells} from './tissue-cells';

describe('the cells of the chart that have a place: one list, the survey\'s file',()=>{
  it('is the survey\'s own file, and its letter for no place is the file\'s',()=>{
    expect(placedCells).toBe(placed);
    expect((placed.letters as Record<string,string>)[NO_PLACE_LETTER]).toBe('no place');
  });
  it('says of every cell whether it has a place: every letter but the one for no place, cell by cell',()=>{
    const cells=placeCells(),[width,height]=placed.dimensions,wrong:number[]=[];
    expect([cells.width,cells.height]).toEqual([width,height]);expect(cells.has.length).toBe(width*height);
    let none=0;
    for(let i=0;i<width*height;i++){const has=placed.rows[Math.floor(i/width)][i%width]!==NO_PLACE_LETTER;if((cells.has[i]===1)!==has)wrong.push(i);if(!has)none++;}
    expect(wrong).toEqual([]);
    // The file's own count of the cells with no place, and of those with one.
    expect(none).toBe(placed.count.noPlace);expect(width*height-none).toBe(placed.count.placed);
  });
  it('takes the cells as data, and refuses rows that are not of their own dimensions',()=>{
    expect([...placeCells({dimensions:[3,2],rows:['.M.','RR.']}).has]).toEqual([0,1,0,1,1,0]);
    expect(()=>placeCells({dimensions:[3,2],rows:['.M.']})).toThrow();expect(()=>placeCells({dimensions:[3,2],rows:['.M.','RR']})).toThrow();
  });
});
