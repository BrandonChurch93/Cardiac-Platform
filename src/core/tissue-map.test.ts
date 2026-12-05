import {describe,expect,it} from 'vitest';
import {inspectWall,caseId} from '../engine/index.mjs';
import {BYTE,CHANNELS,FIELDS,FIELD_MAX_MM,FIELD_MIN_MM,tissueMap,toByte,toMm,type Wall} from './tissue-map';

/** The engine's byte for dead tissue, as the engine's own grid writes it (src/engine: tissue 0). Read from the wall below, not assumed:
 * the test that uses it first shows that the engine's wall holds such cells and that no channel cell is one. */
const DEAD=0,HEALTHY=1;
/** A base for tests: every dead cell of a wall's outside layer. The product's base is data that comes from elsewhere. */
const dead=(w:Wall)=>{const [nx,ny,nz]=w.dimensions,outer=(nz-1)*nx*ny;return Uint8Array.from({length:nx*ny},(_,i)=>w.tissue[outer+i]===DEAD?1:0);};
const real=()=>inspectWall(caseId) as unknown as Wall;
/** A small wall of one layer from rows of text: `.` healthy, `#` dead, a digit a channel's cell. */
function wall(rows:string[]):Wall{
  const w=rows[0].length,h=rows.length,tissue=new Uint8Array(w*h),channel=new Uint8Array(w*h);
  rows.forEach((row,v)=>[...row].forEach((ch,u)=>{const i=v*w+u;if(ch==='#')tissue[i]=DEAD;else if(ch==='.')tissue[i]=HEALTHY;else{tissue[i]=3+Number(ch);channel[i]=Number(ch);}}));
  return {dimensions:[w,h,1],tissue,channel};
}

describe('the tissue map',()=>{
  it('is as large as the engine\'s wall and keeps four fields a cell',()=>{
    const w=real(),m=tissueMap(w,dead(w));
    expect([m.width,m.height]).toEqual([w.dimensions[0],w.dimensions[1]]);expect(FIELDS).toBe(1+CHANNELS);expect(m.data.length).toBe(m.width*m.height*FIELDS);
  });
  it('on the engine\'s wall: no healthy cell is of any layer, every dead cell is scar, and each channel\'s cells are the engine\'s',()=>{
    const w=real(),[nx,ny,nz]=w.dimensions,outer=(nz-1)*nx*ny,m=tissueMap(w,dead(w));
    const seen={dead:0,healthy:0,channel:new Array(CHANNELS+1).fill(0)};
    for(let v=0;v<ny;v++)for(let u=0;u<nx;u++){
      const tissue=w.tissue[outer+v*nx+u],channel=w.channel[outer+v*nx+u],of=[0,1,2,3].map(f=>m.member(f,u,v));
      if(tissue===HEALTHY){seen.healthy++;expect(of,`healthy cell ${u},${v}`).toEqual([false,false,false,false]);
        for(let f=0;f<FIELDS;f++){expect(m.data[(v*nx+u)*FIELDS+f]).toBe(toByte(FIELD_MIN_MM));expect(m.depthMm(f,u,v)).toBe(FIELD_MIN_MM);}}
      if(tissue===DEAD){seen.dead++;expect(channel,`a dead cell in a channel at ${u},${v}`).toBe(0);expect(of).toEqual([true,false,false,false]);}
      if(channel){seen.channel[channel]++;expect(of).toEqual([false,channel===1,channel===2,channel===3]);}
      else expect(of.slice(1)).toEqual([false,false,false]);
      // A cell is of one layer at most, and a cell of a layer is at least half a cell inside it.
      expect(of.filter(Boolean).length).toBeLessThanOrEqual(1);
      of.forEach((is,f)=>{if(is)expect(m.depthMm(f,u,v)).toBeGreaterThanOrEqual(-FIELD_MIN_MM-1e-9);});
    }
    // The engine's wall holds all of these: the test above is not empty.
    expect(seen.dead).toBeGreaterThan(0);expect(seen.healthy).toBeGreaterThan(0);for(let c=1;c<=CHANNELS;c++)expect(seen.channel[c],'channel '+c).toBeGreaterThan(0);
  });
  it('which cells are scar is the caller\'s data, not the map\'s',()=>{
    const w=wall(['..##','.1##']);
    expect(tissueMap(w,dead(w)).member(0,2,0)).toBe(true);expect(tissueMap(w,new Uint8Array(8)).member(0,2,0)).toBe(false);
    const only=tissueMap(w,[0,0,0,1,0,0,0,1]);expect(only.member(0,2,0)).toBe(false);expect(only.member(0,3,0)).toBe(true);
    // A dead cell left out of the base is not scar and holds the least: nothing is painted on it.
    expect(only.depthMm(0,2,0)).toBe(FIELD_MIN_MM);expect(only.depthMm(0,2,1)).toBe(FIELD_MIN_MM);
    // A channel's cell is the channel's, whatever the base says.
    const all=tissueMap(w,new Uint8Array(8).fill(1));expect(all.member(0,1,1)).toBe(false);expect(all.member(1,1,1)).toBe(true);expect(all.member(0,0,0)).toBe(true);
    expect(()=>tissueMap(w,new Uint8Array(3))).toThrow();
  });
  it('an alive path one cell wide through the scar is clear, of its true width, and the scar rises again on each side of it',()=>{
    const w=wall(['#########','#########','.........','#########','#########']),m=tissueMap(w,dead(w));
    for(let u=0;u<9;u++){expect(m.member(0,u,2)).toBe(false);expect(m.depthMm(0,u,2)).toBe(FIELD_MIN_MM);expect(m.member(0,u,1)).toBe(true);expect(m.member(0,u,3)).toBe(true);
      // Half way between the path's middle and its neighbour's the field passes nought: the scar begins at the path's own edge.
      expect((m.depthMm(0,u,1)+m.depthMm(0,u,2))/2).toBeCloseTo(0,1);expect((m.depthMm(0,u,3)+m.depthMm(0,u,2))/2).toBeCloseTo(0,1);}
  });
  it('a field says how far inside the layer a cell is, less half a cell, and minus half a cell outside it',()=>{
    const box=wall(['.........','.#######.','.#######.','.#######.','.#######.','.#######.','.........']),m=tissueMap(box,dead(box));
    expect(m.depthMm(0,0,0)).toBe(FIELD_MIN_MM);expect(m.depthMm(0,4,0)).toBe(FIELD_MIN_MM);
    const step=(FIELD_MAX_MM-FIELD_MIN_MM)/BYTE;
    expect(m.depthMm(0,1,3)).toBeCloseTo(.5,1);expect(Math.abs(m.depthMm(0,1,3)-.5)).toBeLessThanOrEqual(step/2+1e-12);
    expect(Math.abs(m.depthMm(0,2,3)-1.5)).toBeLessThanOrEqual(step/2+1e-12);expect(Math.abs(m.depthMm(0,4,3)-2.5)).toBeLessThanOrEqual(step/2+1e-12);
    // Between a cell of the layer on its edge and its neighbour outside, the field passes nought half way: on the cell's own edge.
    expect((m.depthMm(0,1,3)+m.depthMm(0,0,3))/2).toBeCloseTo(0,1);
    // Never more than the most a field can say, and a layer that reaches the chart's edge ends there.
    const all=wall(Array.from({length:30},()=>'#'.repeat(30))),wide=tissueMap(all,dead(all));
    expect(wide.depthMm(0,15,15)).toBe(FIELD_MAX_MM);expect(Math.abs(wide.depthMm(0,0,15)-.5)).toBeLessThanOrEqual(step/2+1e-12);
  });
  it('stores a depth in a byte and reads it back to within half a step',()=>{
    for(const mm of [FIELD_MIN_MM,0,.5,1,2.25,FIELD_MAX_MM])expect(Math.abs(toMm(toByte(mm))-mm)).toBeLessThanOrEqual((FIELD_MAX_MM-FIELD_MIN_MM)/BYTE/2+1e-12);
    expect(toByte(-9)).toBe(0);expect(toByte(99)).toBe(BYTE);
    // A cell of a layer is told from a cell outside it by its byte alone.
    expect(toByte(-FIELD_MIN_MM)).toBeGreaterThan(toByte(0));expect(toByte(0)).toBeGreaterThan(toByte(FIELD_MIN_MM));
  });
  it('answers nothing outside the chart',()=>{
    const two=wall(['##','##']),m=tissueMap(two,dead(two));
    expect(m.member(0,-1,0)).toBe(false);expect(m.member(0,2,0)).toBe(false);expect(m.member(0,.5,0)).toBe(false);expect(m.depthMm(0,0,2)).toBe(FIELD_MIN_MM);
  });
});
